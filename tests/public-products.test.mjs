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

const { listPublicProducts } = await import(
    "../lib/catalog/public-products.ts"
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
        const sql = await readFile(
            new URL(migrationPath, import.meta.url),
            "utf8",
        );
        sqlite.exec(sql);
    }
}

function insertSellerShop(sqlite, userId, suffix) {
    sqlite.prepare(
        `INSERT INTO users (id, display_name, status, email_verified)
         VALUES (?, ?, 'active', 1)`,
    ).run(userId, userId);

    sqlite.prepare(
        `INSERT INTO user_roles (id, user_id, role_id, status)
         VALUES (?, ?, 'role_seller', 'active')`,
    ).run(`role-${suffix}`, userId);

    sqlite.prepare(
        `INSERT INTO seller_applications (
            id, user_id, applicant_name, phone, business_type,
            application_status
         ) VALUES (?, ?, ?, '+84912345678', 'individual', 'approved')`,
    ).run(`application-${suffix}`, userId, userId);

    sqlite.prepare(
        `INSERT INTO shops (
            id, owner_user_id, application_id, shop_name, shop_slug,
            contact_name, contact_phone, province, street_address,
            shop_status
         ) VALUES (?, ?, ?, ?, ?, ?, '+84912345678', 'Hà Nội', 'Địa chỉ kiểm thử', 'active')`,
    ).run(
        `shop-${suffix}`,
        userId,
        `application-${suffix}`,
        `Shop ${suffix}`,
        `shop-${suffix}`,
        userId,
    );
}

function insertProduct(sqlite, {
    id,
    shopId,
    status,
}) {
    sqlite.prepare(
        `INSERT INTO products (
            id, shop_id, category_id, product_name, product_slug,
            short_description, price_vnd, product_status, published_at
         ) VALUES (?, ?, 'cat-home', ?, ?, 'Mô tả công khai', 100000, ?, CURRENT_TIMESTAMP)`,
    ).run(id, shopId, `Sản phẩm ${id}`, `slug-${id}`, status);
}

test("public catalog exposes only approved products from eligible active shops", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");
        insertSellerShop(fixture.sqlite, "seller-two", "two");

        insertProduct(fixture.sqlite, {
            id: "approved-product",
            shopId: "shop-one",
            status: "approved",
        });
        insertProduct(fixture.sqlite, {
            id: "draft-product",
            shopId: "shop-one",
            status: "draft",
        });
        insertProduct(fixture.sqlite, {
            id: "paused-shop-product",
            shopId: "shop-two",
            status: "approved",
        });
        fixture.sqlite.exec(
            `UPDATE shops
             SET shop_status = 'paused'
             WHERE id = 'shop-two'`,
        );

        const products = await listPublicProducts(fixture.d1);
        assert.equal(products.length, 1);
        assert.equal(products[0].id, "approved-product");
        assert.equal(products[0].shop_name, "Shop one");
        assert.equal(products[0].category_name, "Nhà cửa và đời sống");
        assert.equal("shop_id" in products[0], false);
    } finally {
        fixture.close();
    }
});

test("public catalog returns an empty list when no product is approved", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");
        insertProduct(fixture.sqlite, {
            id: "draft-product",
            shopId: "shop-one",
            status: "draft",
        });

        assert.deepEqual(await listPublicProducts(fixture.d1), []);
    } finally {
        fixture.close();
    }
});
