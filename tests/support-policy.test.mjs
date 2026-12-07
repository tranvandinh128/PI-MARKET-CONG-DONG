import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier.startsWith("@/")) {
            return nextResolve(
                new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href,
                context,
            );
        }

        return nextResolve(specifier, context);
    },
});

const {
    SupportPolicyError,
    getSupportPolicyGate,
    listSupportPolicyVersions,
    updateSupportPolicyGate,
} = await import("../lib/support/policy-gate.ts");

const migrationPaths = [
    "../migrations/0001_accounts_and_roles.sql",
    "../migrations/0002_sellers_and_shops.sql",
    "../migrations/0003_catalog_products_inventory.sql",
    "../migrations/0004_admin_governance.sql",
    "../migrations/0005_seller_application_pending_unique.sql",
    "../migrations/0006_shopping_cart_items.sql",
    "../migrations/0007_catalog_demo_products.sql",
    "../migrations/0008_global_pricing_settings.sql",
    "../migrations/0009_product_pricing_proposals_and_moderation.sql",
    "../migrations/0010_cms_content.sql",
    "../migrations/0011_fireworks_demand_registration.sql",
    "../migrations/0012_support_policy_gate.sql",
];

function createDatabase() {
    const sqlite = new DatabaseSync(":memory:");
    sqlite.exec("PRAGMA foreign_keys = ON");

    return {
        sqlite,
        d1: {
            prepare(query) {
                const statement = sqlite.prepare(query);
                return {
                    async all() {
                        return { results: statement.all() };
                    },
                    async first() {
                        return statement.get() ?? null;
                    },
                    bind(...values) {
                        return {
                            async all() {
                                return { results: statement.all(...values) };
                            },
                            async first() {
                                return statement.get(...values) ?? null;
                            },
                            async run() {
                                const result = statement.run(...values);
                                return {
                                    meta: {
                                        changes: Number(result.changes),
                                    },
                                };
                            },
                        };
                    },
                };
            },
        },
        close() {
            sqlite.close();
        },
    };
}

async function setup() {
    const fixture = createDatabase();
    for (const migrationPath of migrationPaths) {
        const sql = await readFile(
            new URL(migrationPath, import.meta.url),
            "utf8",
        );
        fixture.sqlite.exec(sql);
    }

    fixture.sqlite.prepare(
        `INSERT INTO users (id, display_name, status, email_verified)
         VALUES ('super-admin', 'Super Admin', 'active', 1)`,
    ).run();
    fixture.sqlite.prepare(
        `INSERT INTO user_roles (
            id, user_id, role_id, granted_by, status, expires_at
         ) VALUES (
            'super-admin-role', 'super-admin', 'role_super_admin',
            'super-admin', 'active', NULL
         )`,
    ).run();
    fixture.sqlite.prepare(
        `INSERT INTO users (id, display_name, status, email_verified)
         VALUES ('admin-user', 'Admin', 'active', 1)`,
    ).run();
    fixture.sqlite.prepare(
        `INSERT INTO user_roles (
            id, user_id, role_id, granted_by, status, expires_at
         ) VALUES (
            'admin-user-role', 'admin-user', 'role_admin',
            'super-admin', 'active', NULL
         )`,
    ).run();

    return fixture;
}

const validPolicy = {
    caseRetentionDays: 30,
    caseRetentionPolicy:
        "Giữ hồ sơ sau khi đóng, xử lý yêu cầu xóa theo chính sách đã duyệt.",
    caseRetentionApproved: true,
    severitySlaPolicy: "",
    severitySlaApproved: false,
    assignmentPolicy: "",
    assignmentApproved: false,
    attachmentPolicy: "",
    attachmentApproved: false,
    emailPolicy: "",
    emailApproved: false,
    aiPolicy: "",
    aiApproved: false,
};

test("support policy migration starts disabled and adds no intake surface", async () => {
    const fixture = await setup();
    try {
        const policy = await getSupportPolicyGate(fixture.d1);
        assert.equal(policy?.operations_enabled, 0);
        assert.equal(policy?.case_retention_approved, 0);
        assert.equal(policy?.attachment_approved, 0);
        assert.equal(policy?.email_approved, 0);
        assert.equal(policy?.ai_approved, 0);
        assert.equal((await listSupportPolicyVersions(fixture.d1)).length, 0);
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT name FROM sqlite_master
                     WHERE type = 'table' AND name = 'support_cases'`,
                )
                .get(),
            undefined,
        );
    } finally {
        fixture.close();
    }
});

test("registration retention keeps the approved 30-day default without an unapproved upper cap", async () => {
    const fixture = await setup();
    try {
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT retention_days
                     FROM registration_campaigns
                     WHERE id = 'fireworks-tet-2027'`,
                )
                .get().retention_days,
            30,
        );

        fixture.sqlite.prepare(
            `UPDATE registration_campaigns
             SET retention_days = 500,
                 updated_by_user_id = 'super-admin'
             WHERE id = 'fireworks-tet-2027'`,
        ).run();

        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT retention_days
                     FROM registration_campaigns
                     WHERE id = 'fireworks-tet-2027'`,
                )
                .get().retention_days,
            500,
        );
        assert.throws(
            () =>
                fixture.sqlite.prepare(
                    `UPDATE registration_campaigns
                     SET retention_days = 0
                     WHERE id = 'fireworks-tet-2027'`,
                ).run(),
            /CHECK constraint failed/,
        );
    } finally {
        fixture.close();
    }
});

test("only an active Super Admin can save an approved policy and audit its version", async () => {
    const fixture = await setup();
    try {
        await assert.rejects(
            updateSupportPolicyGate(fixture.d1, "admin-user", validPolicy),
            /support_policy_super_admin_required/,
        );

        await updateSupportPolicyGate(
            fixture.d1,
            "super-admin",
            validPolicy,
        );

        const policy = await getSupportPolicyGate(fixture.d1);
        assert.equal(policy?.case_retention_days, 30);
        assert.equal(policy?.case_retention_approved, 1);
        assert.equal(policy?.operations_enabled, 0);

        const versions = await listSupportPolicyVersions(fixture.d1);
        assert.equal(versions.length, 1);
        assert.equal(versions[0].version_number, 1);
        assert.equal(versions[0].changed_by_user_id, "super-admin");

        const audit = fixture.sqlite
            .prepare(
                `SELECT action_code, before_state, after_state
                 FROM privileged_operation_audit_logs
                 WHERE action_code = 'support.policy_gate.updated'`,
            )
            .get();
        assert.equal(audit.action_code, "support.policy_gate.updated");
        assert.equal(audit.before_state.includes("30 ngày"), false);
        assert.equal(audit.after_state.includes("30 ngày"), false);
        assert.equal(JSON.parse(audit.after_state).operationsEnabled, 0);
        assert.equal(
            fixture.sqlite
                .prepare(
                    "SELECT case_retention_policy FROM support_policy_versions",
                )
                .get().case_retention_policy,
            validPolicy.caseRetentionPolicy,
        );
    } finally {
        fixture.close();
    }
});

test("approved policies require sufficient text and an explicit retention period", async () => {
    const fixture = await setup();
    try {
        await assert.rejects(
            updateSupportPolicyGate(fixture.d1, "super-admin", {
                ...validPolicy,
                caseRetentionDays: null,
            }),
            (error) =>
                error instanceof SupportPolicyError &&
                error.code === "invalid_input",
        );

        await assert.rejects(
            updateSupportPolicyGate(fixture.d1, "super-admin", {
                ...validPolicy,
                aiPolicy: "AI hỗ trợ",
                aiApproved: true,
            }),
            (error) =>
                error instanceof SupportPolicyError &&
                error.code === "invalid_input",
        );

        assert.equal((await listSupportPolicyVersions(fixture.d1)).length, 0);
    } finally {
        fixture.close();
    }
});

test("policy revisions are append-only and preserve previous decisions", async () => {
    const fixture = await setup();
    try {
        await updateSupportPolicyGate(
            fixture.d1,
            "super-admin",
            validPolicy,
        );
        await updateSupportPolicyGate(fixture.d1, "super-admin", {
            ...validPolicy,
            caseRetentionDays: 500,
            caseRetentionPolicy:
                "Giữ hồ sơ sau khi đóng, xử lý yêu cầu xóa theo chính sách đã duyệt.",
        });

        const versions = await listSupportPolicyVersions(fixture.d1);
        assert.deepEqual(
            versions.map((version) => version.version_number),
            [2, 1],
        );

        assert.throws(
            () =>
                fixture.sqlite
                    .prepare(
                        `DELETE FROM support_policy_versions
                         WHERE version_number = 1`,
                    )
                    .run(),
            /support_policy_versions_are_append_only/,
        );
        assert.throws(
            () =>
                fixture.sqlite
                    .prepare(
                        `UPDATE support_policy_versions
                         SET case_retention_days = 99
                         WHERE version_number = 1`,
                    )
                    .run(),
            /support_policy_versions_are_append_only/,
        );
    } finally {
        fixture.close();
    }
});
