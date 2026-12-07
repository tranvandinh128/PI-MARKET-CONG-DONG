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
    createSellerApplication,
    getOwnSellerApplications,
    SellerApplicationError,
} = await import("../lib/seller/applications.ts");

const migrationPaths = [
    "../migrations/0001_accounts_and_roles.sql",
    "../migrations/0002_sellers_and_shops.sql",
    "../migrations/0003_catalog_products_inventory.sql",
    "../migrations/0004_admin_governance.sql",
    "../migrations/0005_seller_application_pending_unique.sql",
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
                    bind(...values) {
                        return {
                            async first() {
                                return statement.get(...values) ?? null;
                            },
                            async all() {
                                return {
                                    results: statement.all(...values),
                                };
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
            async batch(statements) {
                sqlite.exec("BEGIN");
                try {
                    const results = [];
                    for (const statement of statements) {
                        results.push(await statement.run());
                    }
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

async function applyMigrations(sqlite) {
    for (const migrationPath of migrationPaths) {
        const sql = await readFile(
            new URL(migrationPath, import.meta.url),
            "utf8",
        );
        sqlite.exec(sql);
    }
}

function insertUser(sqlite, userId) {
    sqlite.prepare(
        `INSERT INTO users (id, display_name, status, email_verified)
         VALUES (?, ?, 'active', 1)`,
    ).run(userId, userId);
}

const validApplication = {
    applicantName: "Nguyen Van A",
    phone: "+84 912 345 678",
    businessType: "individual",
    businessName: "Cua hang A",
};

test("seller applications are private, unique while open, and retain history", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertUser(fixture.sqlite, "seller-one");
        insertUser(fixture.sqlite, "seller-two");

        const created = await createSellerApplication(
            fixture.d1,
            "seller-one",
            "seller-one@example.test",
            validApplication,
        );
        assert.equal(created.status, "pending");

        const ownApplications = await getOwnSellerApplications(
            fixture.d1,
            "seller-one",
        );
        const otherApplications = await getOwnSellerApplications(
            fixture.d1,
            "seller-two",
        );
        assert.equal(ownApplications.length, 1);
        assert.equal(ownApplications[0].id, created.id);
        assert.deepEqual(otherApplications, []);

        const stored = fixture.sqlite
            .prepare(
                `SELECT email, identity_number, tax_code
                 FROM seller_applications
                 WHERE id = ?`,
            )
            .get(created.id);
        assert.equal(stored.email, "seller-one@example.test");
        assert.equal(stored.identity_number, null);
        assert.equal(stored.tax_code, null);

        await assert.rejects(
            createSellerApplication(
                fixture.d1,
                "seller-one",
                "seller-one@example.test",
                validApplication,
            ),
            (error) =>
                error instanceof SellerApplicationError &&
                error.code === "application_already_open",
        );

        fixture.sqlite.prepare(
            `UPDATE seller_applications
             SET application_status = 'rejected'
             WHERE id = ?`,
        ).run(created.id);

        const resubmitted = await createSellerApplication(
            fixture.d1,
            "seller-one",
            "seller-one@example.test",
            validApplication,
        );
        assert.notEqual(resubmitted.id, created.id);
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM seller_applications
                     WHERE user_id = 'seller-one'`,
                )
                .get().count,
            2,
        );
    } finally {
        fixture.close();
    }
});

test("seller application and submission history roll back together", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertUser(fixture.sqlite, "seller-one");
        fixture.sqlite.exec(
            `CREATE TRIGGER test_fail_seller_review
             BEFORE INSERT ON seller_application_reviews
             BEGIN
                SELECT RAISE(ABORT, 'review_write_failed');
             END`,
        );

        await assert.rejects(
            createSellerApplication(
                fixture.d1,
                "seller-one",
                "seller-one@example.test",
                validApplication,
            ),
            /review_write_failed/,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM seller_applications
                     WHERE user_id = 'seller-one'`,
                )
                .get().count,
            0,
        );
    } finally {
        fixture.close();
    }
});

test("seller application input rejects malformed phone and overlong text", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertUser(fixture.sqlite, "seller-one");

        await assert.rejects(
            createSellerApplication(
                fixture.d1,
                "seller-one",
                "seller-one@example.test",
                { ...validApplication, phone: "12" },
            ),
            (error) =>
                error instanceof SellerApplicationError &&
                error.code === "invalid_input",
        );
        await assert.rejects(
            createSellerApplication(
                fixture.d1,
                "seller-one",
                "seller-one@example.test",
                {
                    ...validApplication,
                    businessName: "x".repeat(151),
                },
            ),
            (error) =>
                error instanceof SellerApplicationError &&
                error.code === "invalid_input",
        );
    } finally {
        fixture.close();
    }
});
