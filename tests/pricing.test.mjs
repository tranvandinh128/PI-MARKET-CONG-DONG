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
    getPublicPricingSettings,
    PricingSettingsError,
    quoteProductPriceInPi,
    recordOkxMarketRate,
    saveGlobalPricingSettings,
} = await import("../lib/pricing/settings.ts");

const { quoteGoodsInPi } = await import("../src/lib/pricing.ts");

const migrationPaths = [
    "../migrations/0001_accounts_and_roles.sql",
    "../migrations/0002_sellers_and_shops.sql",
    "../migrations/0003_catalog_products_inventory.sql",
    "../migrations/0004_admin_governance.sql",
    "../migrations/0005_seller_application_pending_unique.sql",
    "../migrations/0006_shopping_cart_items.sql",
    "../migrations/0007_catalog_demo_products.sql",
    "../migrations/0008_global_pricing_settings.sql",
    "../migrations/0022_automated_okx_market_snapshots.sql",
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
                    async first() {
                        return statement.get() ?? null;
                    },
                    async all() {
                        return { results: statement.all() };
                    },
                    bind(...values) {
                        return {
                            async first() {
                                return statement.get(...values) ?? null;
                            },
                            async all() {
                                return { results: statement.all(...values) };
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

async function applyMigrations(sqlite) {
    for (const migrationPath of migrationPaths) {
        sqlite.exec(
            await readFile(
                new URL(migrationPath, import.meta.url),
                "utf8",
            ),
        );
    }
}

function insertSuperAdmin(sqlite) {
    sqlite.prepare(
        `INSERT INTO users (id, display_name, status, email_verified)
         VALUES ('pricing-admin', 'Pricing Admin', 'active', 1)`,
    ).run();
    sqlite.prepare(
        `INSERT INTO user_roles (
            id, user_id, role_id, granted_by, status, expires_at
         ) VALUES (
            'pricing-admin-role', 'pricing-admin', 'role_super_admin',
            'pricing-admin', 'active', NULL
         )`,
    ).run();
}

test("pricing starts fail-closed and fixed rate changes are audited and versioned", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSuperAdmin(fixture.sqlite);

        const initial = await getPublicPricingSettings(fixture.d1);
        assert.equal(initial.enabled, false);
        assert.equal(initial.displayMode, "BOTH");
        assert.equal(initial.rate, null);

        await saveGlobalPricingSettings(
            fixture.d1,
            "pricing-admin",
            {
                pricingMode: "FIXED",
                displayMode: "BOTH",
                enabled: true,
                fixedVndPerPi: "25000",
                usdtVndRate: null,
                roundingMode: "half_up",
                piDecimals: 4,
                marketMaxAgeSeconds: null,
                version: 0,
            },
        );

        const active = await getPublicPricingSettings(fixture.d1);
        assert.equal(active.enabled, true);
        assert.equal(active.rate?.mode, "FIXED");
        assert.equal(
            quoteProductPriceInPi(100000, active),
            "4",
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM privileged_operation_audit_logs
                     WHERE action_code = 'pricing.config.update'
                       AND actor_user_id = 'pricing-admin'`,
                )
                .get().count,
            1,
        );

        await assert.rejects(
            saveGlobalPricingSettings(
                fixture.d1,
                "pricing-admin",
                {
                    pricingMode: "FIXED",
                    displayMode: "PI",
                    enabled: true,
                    fixedVndPerPi: "25000",
                    usdtVndRate: null,
                    roundingMode: "half_up",
                    piDecimals: 4,
                    marketMaxAgeSeconds: null,
                    version: 0,
                },
            ),
            (error) =>
                error instanceof PricingSettingsError &&
                error.code === "version_conflict",
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    "SELECT version FROM global_pricing_settings WHERE id = 1",
                )
                .get().version,
            1,
        );
    } finally {
        fixture.close();
    }
});

test("OKX mode requires an explicit conversion and a fresh market snapshot", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSuperAdmin(fixture.sqlite);

        await assert.rejects(
            saveGlobalPricingSettings(
                fixture.d1,
                "pricing-admin",
                {
                    pricingMode: "OKX_REFERENCE",
                    displayMode: "BOTH",
                    enabled: true,
                    fixedVndPerPi: null,
                    usdtVndRate: "25000",
                    roundingMode: "ceil",
                    piDecimals: 4,
                    marketMaxAgeSeconds: 60,
                    version: 0,
                },
            ),
            (error) =>
                error instanceof PricingSettingsError &&
                error.code === "market_rate_unavailable",
        );

        const observedAt = new Date().toISOString();
        await recordOkxMarketRate(
            fixture.d1,
            "pricing-admin",
            "2.5",
            observedAt,
        );
        await saveGlobalPricingSettings(
            fixture.d1,
            "pricing-admin",
            {
                pricingMode: "OKX_REFERENCE",
                displayMode: "BOTH",
                enabled: true,
                fixedVndPerPi: null,
                usdtVndRate: "25000",
                roundingMode: "ceil",
                piDecimals: 4,
                marketMaxAgeSeconds: 60,
                version: 0,
            },
        );

        const active = await getPublicPricingSettings(fixture.d1);
        assert.equal(active.rate?.mode, "OKX_REFERENCE");
        assert.equal(quoteProductPriceInPi(125000, active), "2");
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM privileged_operation_audit_logs
                     WHERE action_code = 'pricing.market.refresh'
                       AND actor_user_id = 'pricing-admin'`,
                )
                .get().count,
            1,
        );
        fixture.sqlite
            .prepare(
                `UPDATE pricing_rate_snapshots
                 SET observed_at = ?
                 WHERE source = 'OKX'`,
            )
            .run(new Date(Date.now() - 120000).toISOString());
        const stale = await getPublicPricingSettings(fixture.d1);
        assert.equal(stale.rate, null);
        assert.match(stale.unavailableReason, /quá thời hạn/);

        const exactQuote = quoteGoodsInPi(
            100000,
            {
                mode: "FIXED",
                fixedVndPerPi: "30000",
                roundingMode: "floor",
                observedAt,
            },
            2,
        );
        assert.equal(exactQuote.goodsPiFormatted, "3.33");
        assert.equal(exactQuote.goodsPiScaled, "333");
    } finally {
        fixture.close();
    }
});

test("a broken market refresh audit trigger rolls back the rate snapshot", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSuperAdmin(fixture.sqlite);
        fixture.sqlite.exec(
            `CREATE TRIGGER test_fail_pricing_audit
             BEFORE INSERT ON privileged_operation_audit_logs
             WHEN NEW.action_code = 'pricing.market.refresh'
             BEGIN
                SELECT RAISE(ABORT, 'pricing_audit_failed');
             END`,
        );

        await assert.rejects(
            recordOkxMarketRate(
                fixture.d1,
                "pricing-admin",
                "2.5",
                new Date().toISOString(),
            ),
            /pricing_audit_failed/,
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS count FROM pricing_rate_snapshots")
                .get().count,
            0,
        );
    } finally {
        fixture.close();
    }
});
