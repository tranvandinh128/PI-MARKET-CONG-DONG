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
    createDraftProduct,
    getActiveSellerShopId,
    listSellerProducts,
    SellerProductError,
    submitProductForReview,
    updateDraftProduct,
} = await import("../lib/seller/products.ts");
const {
    getOwnSellerShopProfile,
    SellerShopProfileError,
    updateOwnSellerShopProfile,
} = await import("../lib/seller/shop-profile.ts");
const {
    decideProductReview,
} = await import("../lib/catalog/product-review.ts");
const {
    saveGlobalPricingSettings,
} = await import("../lib/pricing/settings.ts");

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

                // D1PreparedStatement supports first/all/run both before and
                // after bind(). Keep the SQLite test double compatible with
                // that API so production code can use prepare(...).first().
                const createPreparedStatement = (values = []) => ({
                    bind(...boundValues) {
                        return createPreparedStatement(boundValues);
                    },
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
                });

                return createPreparedStatement();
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

const validProduct = {
    productName: "Bộ cốc sứ Pi",
    description: "Sản phẩm kiểm thử",
    categoryId: "cat-home",
    priceVnd: 120000,
    piPricingMode: "market_reference",
    sellerFixedPricePi: null,
};

function insertSuperAdmin(sqlite) {
    const reviewerId = "4527caaa-054b-4ff5-ae4b-f491e2c7d0ad";

    sqlite.prepare(
        `INSERT INTO users (id, display_name, status, email_verified)
         VALUES (?, '4527caaa-054b-4ff5-ae4b-f491e2c7d0ad', 'active', 1)`,
    ).run(reviewerId);

    sqlite.prepare(
        `INSERT INTO user_roles (
            id, user_id, role_id, granted_by, status, expires_at
         ) VALUES (?, ?, 'role_super_admin', ?, 'active', NULL)`,
    ).run(
        "reviewer-role",
        reviewerId,
        reviewerId,
    );
}

test("seller AI shop lookup is limited to the active authenticated owner's shop", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");
        insertSellerShop(fixture.sqlite, "seller-two", "two");
        fixture.sqlite
            .prepare(
                `INSERT INTO users (id, display_name, status, email_verified)
                 VALUES ('buyer-one', 'Buyer', 'active', 1)`,
            )
            .run();

        assert.equal(
            await getActiveSellerShopId(fixture.d1, "seller-one"),
            "shop-one",
        );
        assert.equal(
            await getActiveSellerShopId(fixture.d1, "seller-two"),
            "shop-two",
        );
        await assert.rejects(
            getActiveSellerShopId(fixture.d1, "buyer-one"),
            (error) =>
                error instanceof SellerProductError &&
                error.code === "no_active_shop",
        );
    } finally {
        fixture.close();
    }
});

test("sellers can create and list draft products only in their own active shop", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");
        insertSellerShop(fixture.sqlite, "seller-two", "two");

        const created = await createDraftProduct(
            fixture.d1,
            "seller-one",
            validProduct,
        );
        assert.equal(created.status, "draft");

        const product = fixture.sqlite
            .prepare(
                `SELECT p.shop_id, p.product_status, p.price_vnd,
                        i.quantity_available
                 FROM products p
                 INNER JOIN product_inventory i ON i.product_id = p.id
                 WHERE p.id = ?`,
            )
            .get(created.id);
        assert.equal(product.shop_id, "shop-one");
        assert.equal(product.product_status, "draft");
        assert.equal(product.price_vnd, 120000);
        assert.equal(product.quantity_available, 0);

        const history = fixture.sqlite
            .prepare(
                `SELECT old_price_vnd, new_price_vnd, changed_by
                 FROM product_price_history
                 WHERE product_id = ?`,
            )
            .get(created.id);
        assert.equal(history.old_price_vnd, null);
        assert.equal(history.new_price_vnd, 120000);
        assert.equal(history.changed_by, "seller-one");

        const ownProducts = await listSellerProducts(
            fixture.d1,
            "seller-one",
        );
        const otherProducts = await listSellerProducts(
            fixture.d1,
            "seller-two",
        );
        assert.equal(ownProducts.length, 1);
        assert.equal(ownProducts[0].id, created.id);
        assert.deepEqual(otherProducts, []);
    } finally {
        fixture.close();
    }
});

test("inactive sellers, shops, and categories cannot create draft products", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");

        await assert.rejects(
            createDraftProduct(fixture.d1, "seller-one", {
                ...validProduct,
                categoryId: "missing-category",
            }),
            (error) =>
                error instanceof SellerProductError &&
                error.code === "category_unavailable",
        );
        await assert.rejects(
            createDraftProduct(fixture.d1, "unknown-user", validProduct),
            (error) =>
                error instanceof SellerProductError &&
                error.code === "no_active_shop",
        );

        fixture.sqlite.exec(
            `UPDATE users SET status = 'suspended' WHERE id = 'seller-one'`,
        );
        await assert.rejects(
            listSellerProducts(fixture.d1, "seller-one"),
            (error) =>
                error instanceof SellerProductError &&
                error.code === "no_active_shop",
        );
    } finally {
        fixture.close();
    }
});

test("seller eligibility is rechecked in the write transaction", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");

        const batch = fixture.d1.batch.bind(fixture.d1);
        fixture.d1.batch = async (statements) => {
            fixture.sqlite.exec(
                `UPDATE user_roles
                 SET status = 'revoked'
                 WHERE user_id = 'seller-one'`,
            );
            return batch(statements);
        };

        await assert.rejects(
            createDraftProduct(fixture.d1, "seller-one", validProduct),
            (error) =>
                error instanceof SellerProductError &&
                error.code === "no_active_shop",
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS count FROM products")
                .get().count,
            0,
        );
    } finally {
        fixture.close();
    }
});

test("only the owning seller can edit drafts and price changes retain history", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");
        insertSellerShop(fixture.sqlite, "seller-two", "two");

        const created = await createDraftProduct(
            fixture.d1,
            "seller-one",
            validProduct,
        );

        await assert.rejects(
            updateDraftProduct(fixture.d1, "seller-two", created.id, {
                productName: "Sản phẩm bị truy cập chéo",
                description: null,
                priceVnd: 1,
                piPricingMode: "market_reference",
                sellerFixedPricePi: null,
            }),
            (error) =>
                error instanceof SellerProductError &&
                error.code === "product_unavailable",
        );

        await updateDraftProduct(fixture.d1, "seller-one", created.id, {
            productName: "Bộ cốc sứ mới",
            description: "Mô tả đã cập nhật",
            priceVnd: 150000,
            piPricingMode: "market_reference",
            sellerFixedPricePi: null,
        });

        const updated = fixture.sqlite
            .prepare(
                `SELECT product_name, short_description, price_vnd,
                        product_status
                 FROM products
                 WHERE id = ?`,
            )
            .get(created.id);
        assert.equal(updated.product_name, "Bộ cốc sứ mới");
        assert.equal(updated.short_description, "Mô tả đã cập nhật");
        assert.equal(updated.price_vnd, 150000);
        assert.equal(updated.product_status, "draft");

        const history = fixture.sqlite
            .prepare(
                `SELECT old_price_vnd, new_price_vnd, changed_by
                 FROM product_price_history
                 WHERE product_id = ?
                   AND old_price_vnd IS NOT NULL`,
            )
            .all(created.id);
        assert.equal(history.length, 1);
        assert.equal(history[0].old_price_vnd, 120000);
        assert.equal(history[0].new_price_vnd, 150000);
        assert.equal(history[0].changed_by, "seller-one");

        fixture.sqlite.prepare(
            `UPDATE products
             SET product_status = 'approved'
             WHERE id = ?`,
        ).run(created.id);
        await assert.rejects(
            updateDraftProduct(fixture.d1, "seller-one", created.id, {
                productName: "Không sửa sản phẩm đã duyệt",
                description: null,
                priceVnd: 150000,
                piPricingMode: "market_reference",
                sellerFixedPricePi: null,
            }),
            (error) =>
                error instanceof SellerProductError &&
                error.code === "product_unavailable",
        );
    } finally {
        fixture.close();
    }
});

test("failed draft update rolls back the price history write", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");
        const created = await createDraftProduct(
            fixture.d1,
            "seller-one",
            validProduct,
        );
        fixture.sqlite.exec(
            `CREATE TRIGGER test_fail_product_update
             BEFORE UPDATE ON products
             BEGIN
                SELECT RAISE(ABORT, 'product_update_failed');
             END`,
        );

        await assert.rejects(
            updateDraftProduct(fixture.d1, "seller-one", created.id, {
                productName: "Không được lưu",
                description: null,
                priceVnd: 160000,
                piPricingMode: "market_reference",
                sellerFixedPricePi: null,
            }),
            /product_update_failed/,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT price_vnd
                     FROM products
                     WHERE id = ?`,
                )
                .get(created.id).price_vnd,
            120000,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM product_price_history
                     WHERE product_id = ?`,
                )
                .get(created.id).count,
            1,
        );
    } finally {
        fixture.close();
    }
});

test("sellers can update only public profile fields of their own active shop", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");

        const profile = await getOwnSellerShopProfile(
            fixture.d1,
            "seller-one",
        );
        assert.equal(profile.id, "shop-one");
        assert.equal(profile.shop_name, "Shop one");
        assert.equal("contact_phone" in profile, false);
        assert.equal("street_address" in profile, false);

        await updateOwnSellerShopProfile(fixture.d1, "seller-one", {
            shopName: "  Gian hàng mới  ",
            shopDescription: "  Mô tả công khai  ",
        });

        const stored = fixture.sqlite
            .prepare(
                `SELECT shop_name, shop_description, shop_slug,
                        contact_phone, street_address
                 FROM shops
                 WHERE id = 'shop-one'`,
            )
            .get();
        assert.equal(stored.shop_name, "Gian hàng mới");
        assert.equal(stored.shop_description, "Mô tả công khai");
        assert.equal(stored.shop_slug, "shop-one");
        assert.equal(stored.contact_phone, "+84912345678");
        assert.equal(stored.street_address, "Địa chỉ kiểm thử");

        await assert.rejects(
            getOwnSellerShopProfile(fixture.d1, "unknown-user"),
            (error) =>
                error instanceof SellerShopProfileError &&
                error.code === "no_active_shop",
        );
        await assert.rejects(
            updateOwnSellerShopProfile(fixture.d1, "seller-one", {
                shopName: "x",
                shopDescription: null,
            }),
            (error) =>
                error instanceof SellerShopProfileError &&
                error.code === "invalid_input",
        );

        fixture.sqlite.exec(
            `UPDATE shops
             SET shop_status = 'paused'
             WHERE id = 'shop-one'`,
        );
        await assert.rejects(
            updateOwnSellerShopProfile(fixture.d1, "seller-one", {
                shopName: "Không được sửa",
                shopDescription: null,
            }),
            (error) =>
                error instanceof SellerShopProfileError &&
                error.code === "no_active_shop",
        );
    } finally {
        fixture.close();
    }
});

test("draft product validation and batch writes fail without partial records", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");

        await assert.rejects(
            createDraftProduct(fixture.d1, "seller-one", {
                ...validProduct,
                priceVnd: 12.5,
            }),
            (error) =>
                error instanceof SellerProductError &&
                error.code === "invalid_input",
        );

        fixture.sqlite.exec(
            `CREATE TRIGGER test_fail_product_inventory
             BEFORE INSERT ON product_inventory
             BEGIN
                SELECT RAISE(ABORT, 'inventory_write_failed');
             END`,
        );

        await assert.rejects(
            createDraftProduct(fixture.d1, "seller-one", validProduct),
            /inventory_write_failed/,
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS count FROM products")
                .get().count,
            0,
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS count FROM product_price_history")
                .get().count,
            0,
        );
    } finally {
        fixture.close();
    }
});

test("product submissions are immutable proposals and only Super Admin approval publishes them", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");
        insertSuperAdmin(fixture.sqlite);
        await saveGlobalPricingSettings(fixture.d1, "4527caaa-054b-4ff5-ae4b-f491e2c7d0ad", {
            pricingMode: "FIXED",
            displayMode: "BOTH",
            enabled: true,
            fixedVndPerPi: "25000",
            usdtVndRate: null,
            roundingMode: "half_up",
            piDecimals: 2,
            marketMaxAgeSeconds: null,
            version: 0,
        });

        const created = await createDraftProduct(
            fixture.d1,
            "seller-one",
            {
                ...validProduct,
                piPricingMode: "both",
                sellerFixedPricePi: "1.25",
            },
        );
        const submission = await submitProductForReview(
            fixture.d1,
            "seller-one",
            created.id,
        );

        assert.equal(
            fixture.sqlite
                .prepare("SELECT product_status FROM products WHERE id = ?")
                .get(created.id).product_status,
            "pending_review",
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS count FROM product_review_submissions WHERE status = 'pending'")
                .get().count,
            1,
        );

        await assert.rejects(
            decideProductReview(
                fixture.d1,
                "seller-one",
                submission.submissionId,
                "approved",
                "Người bán không được tự duyệt.",
            ),
            (error) =>
                error instanceof Error &&
                error.name === "ProductReviewError" &&
                error.code === "forbidden",
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT status FROM product_review_submissions WHERE id = ?")
                .get(submission.submissionId).status,
            "pending",
        );

        await decideProductReview(
            fixture.d1,
            "4527caaa-054b-4ff5-ae4b-f491e2c7d0ad",
            submission.submissionId,
            "approved",
            "Thông tin sản phẩm đã được kiểm tra.",
        );
        const published = fixture.sqlite
            .prepare(
                `SELECT product_status, pi_pricing_mode,
                        seller_fixed_price_pi
                 FROM products
                 WHERE id = ?`,
            )
            .get(created.id);
        assert.equal(published.product_status, "approved");
        assert.equal(published.pi_pricing_mode, "both");
        assert.equal(published.seller_fixed_price_pi, "1.25");
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM privileged_operation_audit_logs
                     WHERE action_code = 'catalog.product.approve'
                       AND actor_user_id = '4527caaa-054b-4ff5-ae4b-f491e2c7d0ad'`,
                )
                .get().count,
            1,
        );
        assert.throws(
            () =>
                fixture.sqlite
                    .prepare(
                        `DELETE FROM product_review_submissions
                         WHERE id = ?`,
                    )
                    .run(submission.submissionId),
            /product_review_history_is_immutable/,
        );
    } finally {
        fixture.close();
    }
});

test("seller fixed Pi proposals require a positive decimal amount", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");

        await assert.rejects(
            createDraftProduct(fixture.d1, "seller-one", {
                ...validProduct,
                piPricingMode: "seller_fixed",
                sellerFixedPricePi: "0",
            }),
            (error) =>
                error instanceof SellerProductError &&
                error.code === "invalid_input",
        );
    } finally {
        fixture.close();
    }
});

test("product approval and moderation audit roll back atomically", async () => {
    const fixture = createDatabase();
    try {
        await applyMigrations(fixture.sqlite);
        insertSellerShop(fixture.sqlite, "seller-one", "one");
        insertSuperAdmin(fixture.sqlite);
        await saveGlobalPricingSettings(fixture.d1, "4527caaa-054b-4ff5-ae4b-f491e2c7d0ad", {
            pricingMode: "FIXED",
            displayMode: "BOTH",
            enabled: true,
            fixedVndPerPi: "25000",
            usdtVndRate: null,
            roundingMode: "half_up",
            piDecimals: 2,
            marketMaxAgeSeconds: null,
            version: 0,
        });

        const product = await createDraftProduct(
            fixture.d1,
            "seller-one",
            validProduct,
        );
        const submission = await submitProductForReview(
            fixture.d1,
            "seller-one",
            product.id,
        );
        fixture.sqlite.exec(
            `CREATE TRIGGER test_fail_product_review_audit
             BEFORE INSERT ON privileged_operation_audit_logs
             WHEN NEW.action_code = 'catalog.product.approve'
             BEGIN
                SELECT RAISE(ABORT, 'product_approval_audit_failure');
             END`,
        );

        await assert.rejects(
            decideProductReview(
                fixture.d1,
                "4527caaa-054b-4ff5-ae4b-f491e2c7d0ad",
                submission.submissionId,
                "approved",
                "Đã kiểm tra thông tin sản phẩm.",
            ),
            /product_approval_audit_failure/,
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT product_status FROM products WHERE id = ?")
                .get(product.id).product_status,
            "pending_review",
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT status
                     FROM product_review_submissions
                     WHERE id = ?`,
                )
                .get(submission.submissionId).status,
            "pending",
        );
        assert.equal(
            fixture.sqlite
                .prepare("SELECT COUNT(*) AS count FROM product_moderation_logs")
                .get().count,
            0,
        );
    } finally {
        fixture.close();
    }
});
