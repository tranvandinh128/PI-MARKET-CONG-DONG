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
    createDemandRegistration,
    deleteDemandRegistration,
    getOpenRegistrationCampaign,
    listRegistrationRecords,
    RegistrationError,
    updateRegistrationCampaign,
} = await import("../lib/registration/demand-registration.ts");
const { hashToken } = await import("../lib/auth/security.ts");
const { purgeExpiredDemandRegistrations } = await import(
    "../lib/registration/retention.ts"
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
        `UPDATE registration_campaigns
         SET status = 'open',
             opens_at = '2000-01-01T00:00:00.000Z',
             closes_at = '2999-01-01T00:00:00.000Z',
             updated_by_user_id = 'super-admin'
         WHERE id = 'fireworks-tet-2027'`,
    ).run();
    return fixture;
}

const validRegistration = {
    fullName: "Nguyen Van A",
    phone: "+84901234567",
    email: "person@example.com",
    province: "Ha Noi",
    quantity: 3,
    preferredDeliveryTime: "Truoc Tet 1 tuan",
    consent: true,
};

test("public registration requires consent and stores only a hashed deletion token", async () => {
    const fixture = await setup();
    try {
        await assert.rejects(
            createDemandRegistration(fixture.d1, "fireworks-tet-2027", {
                ...validRegistration,
                consent: false,
            }),
            (error) =>
                error instanceof RegistrationError &&
                error.code === "invalid_input",
        );

        const receipt = await createDemandRegistration(
            fixture.d1,
            "fireworks-tet-2027",
            validRegistration,
        );
        const record = fixture.sqlite
            .prepare(
                `SELECT id, delete_token_hash, consent_version
                 FROM demand_registrations`,
            )
            .get();
        assert.equal(record.id, receipt.id);
        assert.equal(record.delete_token_hash, await hashToken(receipt.deleteToken));
        assert.notEqual(record.delete_token_hash, receipt.deleteToken);
        assert.equal(record.consent_version, "registration-notice-v1");
    } finally {
        fixture.close();
    }
});

test("deletion token removes only the matching registration", async () => {
    const fixture = await setup();
    try {
        const receipt = await createDemandRegistration(
            fixture.d1,
            "fireworks-tet-2027",
            validRegistration,
        );
        assert.equal(
            await deleteDemandRegistration(
                fixture.d1,
                receipt.id,
                "0".repeat(64),
            ),
            false,
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS total FROM demand_registrations")
                .get().total,
            1,
        );
        assert.equal(
            await deleteDemandRegistration(
                fixture.d1,
                receipt.id,
                receipt.deleteToken,
            ),
            true,
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS total FROM demand_registrations")
                .get().total,
            0,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT event_code FROM registration_audit_events
                     WHERE event_code = 'submission.deleted'`,
                )
                .get().event_code,
            "submission.deleted",
        );
    } finally {
        fixture.close();
    }
});

test("public intake is unavailable outside an open campaign window", async () => {
    const fixture = await setup();
    try {
        fixture.sqlite.prepare(
            `UPDATE registration_campaigns
             SET status = 'draft', opens_at = NULL, closes_at = NULL,
                 closed_at = NULL, updated_by_user_id = 'super-admin'
             WHERE id = 'fireworks-tet-2027'`,
        ).run();

        assert.equal(
            await getOpenRegistrationCampaign(
                fixture.d1,
                "fireworks-tet-2027",
            ),
            null,
        );
        await assert.rejects(
            updateRegistrationCampaign(fixture.d1, "super-admin", {
                status: "open",
                opensAt: "2000-01-01T00:00:00.000Z",
                closesAt: "2001-01-01T00:00:00.000Z",
                retentionDays: 30,
            }),
            (error) =>
                error instanceof RegistrationError &&
                error.code === "invalid_input",
        );
        await assert.rejects(
            createDemandRegistration(
                fixture.d1,
                "fireworks-tet-2027",
                validRegistration,
            ),
            (error) =>
                error instanceof RegistrationError &&
                error.code === "campaign_unavailable",
        );
    } finally {
        fixture.close();
    }
});

test("Super Admin campaign updates and PII views are audited", async () => {
    const fixture = await setup();
    try {
        await updateRegistrationCampaign(fixture.d1, "super-admin", {
            status: "open",
            opensAt: "2000-01-01T00:00:00.000Z",
            closesAt: "2999-01-01T00:00:00.000Z",
            retentionDays: 180,
        });
        await createDemandRegistration(
            fixture.d1,
            "fireworks-tet-2027",
            validRegistration,
        );

        const result = await listRegistrationRecords(
            fixture.d1,
            "super-admin",
            {
                offset: 0,
                limit: 50,
                eventCode: "admin.viewed",
            },
        );
        assert.equal(result.total, 1);
        assert.equal(result.records.length, 1);
        assert.equal(result.records[0].email, validRegistration.email);
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT record_count FROM registration_audit_events
                     WHERE event_code = 'admin.viewed'`,
                )
                .get().record_count,
            1,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT retention_days FROM registration_campaigns
                     WHERE id = 'fireworks-tet-2027'`,
                )
                .get().retention_days,
            180,
        );
    } finally {
        fixture.close();
    }
});

test("closing campaign preserves the original retention start when settings change", async () => {
    const fixture = await setup();
    try {
        const closedCampaign = await updateRegistrationCampaign(
            fixture.d1,
            "super-admin",
            {
                status: "closed",
                opensAt: null,
                closesAt: null,
                retentionDays: 30,
            },
        );
        assert.ok(closedCampaign.closed_at);

        fixture.sqlite.prepare(
            `UPDATE registration_campaigns
             SET closed_at = '2000-01-01T00:00:00.000Z'
             WHERE id = 'fireworks-tet-2027'`,
        ).run();

        const updatedCampaign = await updateRegistrationCampaign(
            fixture.d1,
            "super-admin",
            {
                status: "closed",
                opensAt: null,
                closesAt: null,
                retentionDays: 45,
            },
        );
        assert.equal(
            updatedCampaign.closed_at,
            "2000-01-01T00:00:00.000Z",
        );
        assert.equal(updatedCampaign.retention_days, 45);
    } finally {
        fixture.close();
    }
});

test("scheduled retention purge deletes only records past the campaign deadline", async () => {
    const fixture = await setup();
    try {
        await createDemandRegistration(
            fixture.d1,
            "fireworks-tet-2027",
            validRegistration,
        );
        fixture.sqlite.prepare(
            `UPDATE registration_campaigns
             SET status = 'closed',
                 closed_at = '2000-01-01T00:00:00.000Z',
                 updated_by_user_id = 'super-admin'
             WHERE id = 'fireworks-tet-2027'`,
        ).run();

        assert.equal(
            await purgeExpiredDemandRegistrations(fixture.d1),
            1,
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS total FROM demand_registrations")
                .get().total,
            0,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS total
                     FROM registration_audit_events
                     WHERE event_code = 'submission.expired'`,
                )
                .get().total,
            1,
        );
    } finally {
        fixture.close();
    }
});
