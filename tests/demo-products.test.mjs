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
    createDemoProduct,
    deleteDemoProduct,
    DemoProductError,
    listDemoProducts,
    setDemoProductActive,
    updateDemoProduct,
} = await import("../lib/catalog/demo-products.ts");

const migrationPaths = [
    "../migrations/0001_accounts_and_roles.sql",
    "../migrations/0002_sellers_and_shops.sql",
    "../migrations/0003_catalog_products_inventory.sql",
    "../migrations/0004_admin_governance.sql",
    "../migrations/0005_seller_application_pending_unique.sql",
    "../migrations/0006_shopping_cart_items.sql",
    "../migrations/0007_catalog_demo_products.sql",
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
                        return {
                            results: statement.all(),
                        };
                    },
                    bind(...values) {
                        return {
                            async all() {
                                return {
                                    results: statement.all(...values),
                                };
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

function insertSuperAdmin(sqlite) {
    sqlite.prepare(
        `INSERT INTO users (id, display_name, status, email_verified)
         VALUES ('super-admin', 'Super Admin', 'active', 1)`,
    ).run();
    sqlite.prepare(
        `INSERT INTO user_roles (
            id, user_id, role_id, granted_by, status, expires_at
         ) VALUES (
            'super-admin-role', 'super-admin', 'role_super_admin',
            'super-admin', 'active', NULL
         )`,
    ).run();
}

const validInput = {
    productName: "Sản phẩm minh họa mới",
    categoryName: "Gia dụng",
    description: "Chỉ dùng minh họa, không bán.",
    icon: "🧺",
    displayOrder: 5,
};

test("demo catalog is seeded, editable and removable by audited service operations", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSuperAdmin(fixture.sqlite);

        const seeded = await listDemoProducts(fixture.d1);
        assert.equal(seeded.length, 4);
        assert.ok(seeded.every((product) => product.is_active === 1));

        await updateDemoProduct(
            fixture.d1,
            "super-admin",
            "demo-reusable-tote",
            {
                ...validInput,
                displayOrder: 1,
            },
        );
        let auditCount = fixture.sqlite
            .prepare(
                `SELECT COUNT(*) AS count
                 FROM privileged_operation_audit_logs
                 WHERE action_code = 'catalog.demo.update'
                   AND actor_user_id = 'super-admin'`,
            )
            .get().count;
        assert.equal(auditCount, 1);

        await setDemoProductActive(
            fixture.d1,
            "super-admin",
            "demo-water-bottle",
            false,
        );
        assert.equal(
            (await listDemoProducts(fixture.d1)).some(
                (product) => product.id === "demo-water-bottle",
            ),
            false,
        );
        assert.equal(
            (await listDemoProducts(fixture.d1, true)).length,
            4,
        );

        await createDemoProduct(fixture.d1, "super-admin", {
            id: "demo-new",
            ...validInput,
        });
        assert.ok(
            (await listDemoProducts(fixture.d1, true)).some(
                (product) => product.id === "demo-new",
            ),
        );

        await deleteDemoProduct(
            fixture.d1,
            "super-admin",
            "demo-new",
        );
        assert.equal(
            (await listDemoProducts(fixture.d1, true)).some(
                (product) => product.id === "demo-new",
            ),
            false,
        );

        auditCount = fixture.sqlite
            .prepare(
                `SELECT COUNT(*) AS count
                 FROM privileged_operation_audit_logs
                 WHERE action_code IN (
                    'catalog.demo.create',
                    'catalog.demo.update',
                    'catalog.demo.delete'
                 )
                   AND actor_user_id = 'super-admin'`,
            )
            .get().count;
        assert.equal(auditCount, 5);
    } finally {
        fixture.close();
    }
});

test("demo catalog writes require an actor and preserve data on invalid operations", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSuperAdmin(fixture.sqlite);

        assert.throws(
            () =>
                fixture.sqlite
                    .prepare(
                        `INSERT INTO catalog_demo_products (
                            id, product_name, category_name, description,
                            icon, updated_by_user_id
                         ) VALUES (
                            'unattributed', 'No Actor', 'Demo', 'No actor',
                            '◇', NULL
                         )`,
                    )
                    .run(),
            /catalog_demo_actor_required/,
        );

        await assert.rejects(
            updateDemoProduct(
                fixture.d1,
                "super-admin",
                "not-found",
                validInput,
            ),
            (error) =>
                error instanceof DemoProductError &&
                error.code === "not_found",
        );
        await assert.rejects(
            createDemoProduct(fixture.d1, "super-admin", {
                id: "bad-input",
                ...validInput,
                productName: " ",
            }),
            (error) =>
                error instanceof DemoProductError &&
                error.code === "invalid_input",
        );

        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS count FROM catalog_demo_products")
                .get().count,
            4,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM privileged_operation_audit_logs`,
                )
                .get().count,
            0,
        );
    } finally {
        fixture.close();
    }
});

test("demo product mutation rolls back if privileged audit cannot be written", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSuperAdmin(fixture.sqlite);
        fixture.sqlite.exec(
            `CREATE TRIGGER test_fail_demo_audit
             BEFORE INSERT ON privileged_operation_audit_logs
             WHEN NEW.action_code = 'catalog.demo.update'
             BEGIN
                SELECT RAISE(ABORT, 'demo_audit_failed');
             END`,
        );

        await assert.rejects(
            updateDemoProduct(
                fixture.d1,
                "super-admin",
                "demo-reusable-tote",
                {
                    ...validInput,
                    displayOrder: 1,
                },
            ),
            /demo_audit_failed/,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT product_name
                     FROM catalog_demo_products
                     WHERE id = 'demo-reusable-tote'`,
                )
                .get().product_name,
            "Túi vải tái sử dụng",
        );
    } finally {
        fixture.close();
    }
});
