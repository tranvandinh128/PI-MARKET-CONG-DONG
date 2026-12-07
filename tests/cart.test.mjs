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
    addCartProduct,
    CartError,
    listCart,
    removeCartItem,
    setCartItemQuantity,
} = await import("../lib/commerce/cart.ts");

const migrationPaths = [
    "../migrations/0001_accounts_and_roles.sql",
    "../migrations/0002_sellers_and_shops.sql",
    "../migrations/0003_catalog_products_inventory.sql",
    "../migrations/0004_admin_governance.sql",
    "../migrations/0005_seller_application_pending_unique.sql",
    "../migrations/0006_shopping_cart_items.sql",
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

function insertSellerShop(sqlite) {
    insertUser(sqlite, "seller-one");
    sqlite.prepare(
        `INSERT INTO user_roles (id, user_id, role_id, status)
         VALUES ('seller-role', 'seller-one', 'role_seller', 'active')`,
    ).run();
    sqlite.prepare(
        `INSERT INTO seller_applications (
            id, user_id, applicant_name, phone, business_type,
            application_status
         ) VALUES (
            'seller-application', 'seller-one', 'Seller',
            '+84912345678', 'individual', 'approved'
         )`,
    ).run();
    sqlite.prepare(
        `INSERT INTO shops (
            id, owner_user_id, application_id, shop_name, shop_slug,
            contact_name, contact_phone, province, street_address
         ) VALUES (
            'seller-shop', 'seller-one', 'seller-application',
            'Seller Shop', 'seller-shop', 'Seller',
            '+84912345678', 'Hà Nội', 'Test address'
         )`,
    ).run();
}

function insertApprovedProduct(sqlite, productId = "product-one") {
    sqlite.prepare(
        `INSERT INTO products (
            id, shop_id, category_id, product_name, product_slug,
            short_description, price_vnd, product_status
         ) VALUES (?, 'seller-shop', 'cat-home', 'Test product',
                   ?, 'Public product', 125000, 'approved')`,
    ).run(productId, `slug-${productId}`);
}

test("cart add is idempotent and quantities are set only by the owner", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertUser(fixture.sqlite, "buyer-one");
        insertUser(fixture.sqlite, "buyer-two");
        insertSellerShop(fixture.sqlite);
        insertApprovedProduct(fixture.sqlite);

        const added = await addCartProduct(
            fixture.d1,
            "buyer-one",
            "product-one",
        );
        assert.equal(added.added, true);

        const repeated = await addCartProduct(
            fixture.d1,
            "buyer-one",
            "product-one",
        );
        assert.equal(repeated.added, false);
        assert.equal(repeated.itemId, added.itemId);

        let items = await listCart(fixture.d1, "buyer-one");
        assert.equal(items.length, 1);
        assert.equal(items[0].quantity, 1);
        assert.equal(items[0].price_vnd, 125000);
        assert.equal(items[0].is_available, true);
        assert.deepEqual(await listCart(fixture.d1, "buyer-two"), []);

        await setCartItemQuantity(
            fixture.d1,
            "buyer-one",
            added.itemId,
            3,
        );
        await setCartItemQuantity(
            fixture.d1,
            "buyer-one",
            added.itemId,
            3,
        );
        items = await listCart(fixture.d1, "buyer-one");
        assert.equal(items[0].quantity, 3);

        await assert.rejects(
            setCartItemQuantity(
                fixture.d1,
                "buyer-two",
                added.itemId,
                2,
            ),
            (error) =>
                error instanceof CartError &&
                error.code === "item_unavailable",
        );
        await assert.rejects(
            setCartItemQuantity(
                fixture.d1,
                "buyer-one",
                added.itemId,
                0,
            ),
            (error) =>
                error instanceof CartError &&
                error.code === "invalid_input",
        );
    } finally {
        fixture.close();
    }
});

test("cart hides unavailable products from purchase and allows their removal", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertUser(fixture.sqlite, "buyer-one");
        insertSellerShop(fixture.sqlite);
        insertApprovedProduct(fixture.sqlite);

        const added = await addCartProduct(
            fixture.d1,
            "buyer-one",
            "product-one",
        );
        fixture.sqlite.prepare(
            `UPDATE products
             SET product_status = 'inactive'
             WHERE id = 'product-one'`,
        ).run();

        const items = await listCart(fixture.d1, "buyer-one");
        assert.equal(items.length, 1);
        assert.equal(items[0].is_available, false);

        await assert.rejects(
            setCartItemQuantity(
                fixture.d1,
                "buyer-one",
                added.itemId,
                2,
            ),
            (error) =>
                error instanceof CartError &&
                error.code === "item_unavailable",
        );

        await removeCartItem(fixture.d1, "buyer-one", added.itemId);
        await removeCartItem(fixture.d1, "buyer-one", added.itemId);
        assert.deepEqual(await listCart(fixture.d1, "buyer-one"), []);
    } finally {
        fixture.close();
    }
});

test("cart rejects products that are not public and approved", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertUser(fixture.sqlite, "buyer-one");
        insertSellerShop(fixture.sqlite);
        insertApprovedProduct(fixture.sqlite, "draft-product");
        fixture.sqlite.prepare(
            `UPDATE products
             SET product_status = 'draft'
             WHERE id = 'draft-product'`,
        ).run();

        await assert.rejects(
            addCartProduct(fixture.d1, "buyer-one", "draft-product"),
            (error) =>
                error instanceof CartError &&
                error.code === "product_unavailable",
        );
    } finally {
        fixture.close();
    }
});
