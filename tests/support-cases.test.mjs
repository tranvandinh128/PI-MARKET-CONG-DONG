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
    addSupportCaseMessage,
    createSupportCase,
    getMySupportCase,
    getSuperAdminSupportCase,
    listMySupportCases,
    listSuperAdminSupportCases,
    setSupportCaseStatus,
    SupportCaseError,
} = await import("../lib/support/cases.ts");
const { purgeExpiredSupportCases } = await import(
    "../lib/support/retention.ts"
);
const {
    getSupportRuntimeGate,
    setSupportCaseIntake,
    SupportRuntimeGateError,
} = await import("../lib/support/runtime-gate.ts");
const { updateSupportPolicyGate } = await import(
    "../lib/support/policy-gate.ts"
);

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
    "../migrations/0013_support_case_intake.sql",
];

function createDatabase() {
    const sqlite = new DatabaseSync(":memory:");
    sqlite.exec("PRAGMA foreign_keys = ON");

    function statement(query, values = []) {
        return {
            query,
            values,
            bind(...nextValues) {
                return statement(query, nextValues);
            },
            async all() {
                return { results: sqlite.prepare(query).all(...values) };
            },
            async first() {
                return sqlite.prepare(query).get(...values) ?? null;
            },
            async run() {
                const result = sqlite.prepare(query).run(...values);
                return {
                    meta: {
                        changes: Number(result.changes),
                    },
                };
            },
        };
    }

    return {
        sqlite,
        d1: {
            prepare(query) {
                return statement(query);
            },
            async batch(statements) {
                sqlite.exec("BEGIN");
                try {
                    const results = statements.map((item) => {
                        const result = sqlite
                            .prepare(item.query)
                            .run(...item.values);
                        return {
                            meta: {
                                changes: Number(result.changes),
                            },
                        };
                    });
                    sqlite.exec("COMMIT");
                    return results;
                } catch (error) {
                    sqlite.exec("ROLLBACK");
                    throw error;
                }
            },
        },
        close() {
            sqlite.close();
        },
    };
}

const approvedRetentionPolicy = {
    caseRetentionDays: 30,
    caseRetentionPolicy:
        "Giữ hồ sơ sau khi đóng trong thời hạn đã duyệt và xóa theo lịch.",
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
         VALUES
            ('super-admin', 'Super Admin', 'active', 1),
            ('requester', 'Requester', 'active', 1),
            ('other-user', 'Other User', 'active', 1)`,
    ).run();
    fixture.sqlite.prepare(
        `INSERT INTO user_roles (
            id, user_id, role_id, granted_by, status, expires_at
         ) VALUES (
            'super-admin-role', 'super-admin', 'role_super_admin',
            'super-admin', 'active', NULL
         )`,
    ).run();

    return fixture;
}

test("support case intake starts disabled and requires approved retention", async () => {
    const fixture = await setup();
    try {
        assert.equal(
            (await getSupportRuntimeGate(fixture.d1)).case_intake_enabled,
            0,
        );
        await assert.rejects(
            setSupportCaseIntake(fixture.d1, "super-admin", true),
            (error) =>
                error instanceof SupportRuntimeGateError &&
                error.code === "retention_policy_required",
        );
        await assert.rejects(
            createSupportCase(fixture.d1, "requester", {
                category: "Tài khoản",
                subject: "Cần hỗ trợ đăng nhập",
                message: "Tôi không thể đăng nhập vào tài khoản.",
            }),
            (error) =>
                error instanceof SupportCaseError &&
                error.code === "intake_disabled",
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS total FROM support_cases")
                .get().total,
            0,
        );
    } finally {
        fixture.close();
    }
});

test("Super Admin enables text-only cases, users see only their own cases, and replies are audited", async () => {
    const fixture = await setup();
    try {
        await updateSupportPolicyGate(
            fixture.d1,
            "super-admin",
            approvedRetentionPolicy,
        );
        await assert.rejects(
            setSupportCaseIntake(fixture.d1, "requester", true),
            /support_runtime_super_admin_required/,
        );
        await setSupportCaseIntake(fixture.d1, "super-admin", true);

        const caseId = await createSupportCase(fixture.d1, "requester", {
            category: "Tài khoản",
            subject: "Cần hỗ trợ đăng nhập",
            message: "Tôi không thể đăng nhập vào tài khoản.",
        });
        const ownCases = await listMySupportCases(fixture.d1, "requester");
        assert.equal(ownCases.length, 1);
        assert.equal(ownCases[0].id, caseId);
        assert.equal(
            await getMySupportCase(fixture.d1, caseId, "other-user"),
            null,
        );

        await addSupportCaseMessage(
            fixture.d1,
            caseId,
            "super-admin",
            "Chúng tôi đang kiểm tra yêu cầu này.",
            true,
        );
        const detail = await getMySupportCase(
            fixture.d1,
            caseId,
            "requester",
        );
        assert.equal(detail.messages.length, 2);
        assert.equal(
            detail.messages.some((message) => message.is_staff === 1),
            true,
        );

        const adminList = await listSuperAdminSupportCases(
            fixture.d1,
            "super-admin",
            null,
            0,
            50,
        );
        assert.equal(adminList.total, 1);
        assert.equal(adminList.cases[0].id, caseId);
        assert.deepEqual(adminList.statusCounts, {
            open: 1,
            in_progress: 0,
            waiting_on_user: 0,
            resolved: 0,
            closed: 0,
        });
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS total
                     FROM support_case_events
                     WHERE event_code = 'case.admin_viewed'`,
                )
                .get().total,
            1,
        );
    } finally {
        fixture.close();
    }
});

test("only Super Admin changes status; closed cases reject messages and purge after retention", async () => {
    const fixture = await setup();
    try {
        await updateSupportPolicyGate(
            fixture.d1,
            "super-admin",
            approvedRetentionPolicy,
        );
        await setSupportCaseIntake(fixture.d1, "super-admin", true);
        const caseId = await createSupportCase(fixture.d1, "requester", {
            category: "Thanh toán",
            subject: "Cần kiểm tra trạng thái thanh toán",
            message: "Tôi cần được hỗ trợ kiểm tra giao dịch.",
        });

        await setSupportCaseStatus(
            fixture.d1,
            caseId,
            "super-admin",
            "closed",
        );
        await assert.rejects(
            addSupportCaseMessage(
                fixture.d1,
                caseId,
                "requester",
                "Tôi muốn bổ sung thông tin.",
                false,
            ),
            (error) =>
                error instanceof SupportCaseError &&
                error.code === "closed",
        );
        await assert.rejects(
            setSupportCaseStatus(
                fixture.d1,
                caseId,
                "requester",
                "open",
            ),
            /support_case_super_admin_update_required/,
        );
        assert.equal(await purgeExpiredSupportCases(fixture.d1), 0);

        fixture.sqlite.prepare(
            `UPDATE support_cases
             SET closed_at = '2000-01-01T00:00:00.000Z',
                 updated_by_user_id = 'super-admin'
             WHERE id = ?`,
        ).run(caseId);
        assert.equal(await purgeExpiredSupportCases(fixture.d1), 1);
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS total FROM support_cases")
                .get().total,
            0,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS total
                     FROM support_case_events
                     WHERE case_id = ? AND event_code = 'case.expired'`,
                )
                .get(caseId).total,
            1,
        );
    } finally {
        fixture.close();
    }
});

test("revoking retention approval automatically disables intake", async () => {
    const fixture = await setup();
    try {
        await updateSupportPolicyGate(
            fixture.d1,
            "super-admin",
            approvedRetentionPolicy,
        );
        await setSupportCaseIntake(fixture.d1, "super-admin", true);
        await updateSupportPolicyGate(fixture.d1, "super-admin", {
            ...approvedRetentionPolicy,
            caseRetentionApproved: false,
        });

        const gate = await getSupportRuntimeGate(fixture.d1);
        assert.equal(gate.case_intake_enabled, 0);
        assert.equal(gate.case_retention_approved, 0);
    } finally {
        fixture.close();
    }
});
