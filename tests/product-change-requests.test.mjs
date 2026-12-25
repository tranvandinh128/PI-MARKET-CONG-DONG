import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

const migration = await readFile(new URL("../migrations/0023_product_change_requests.sql", import.meta.url), "utf8");
const AUTHORITY = "4527caaa-054b-4ff5-ae4b-f491e2c7d0ad";
const SELLER = "seller-1";
const OTHER = "seller-2";

function fixture() {
    const db = new DatabaseSync(":memory:");
    db.exec("PRAGMA foreign_keys = ON");
    db.exec(`
        CREATE TABLE users (id TEXT PRIMARY KEY, status TEXT NOT NULL, email_verified INTEGER NOT NULL, display_name TEXT);
        CREATE TABLE roles (id TEXT PRIMARY KEY, role_code TEXT NOT NULL);
        CREATE TABLE user_roles (user_id TEXT NOT NULL, role_id TEXT NOT NULL, status TEXT NOT NULL, expires_at TEXT);
        CREATE TABLE shops (id TEXT PRIMARY KEY, owner_user_id TEXT NOT NULL, shop_name TEXT, shop_status TEXT);
        CREATE TABLE product_categories (id TEXT PRIMARY KEY, is_active INTEGER NOT NULL);
        CREATE TABLE products (
            id TEXT PRIMARY KEY, shop_id TEXT NOT NULL, product_name TEXT NOT NULL, product_slug TEXT NOT NULL,
            category_id TEXT, short_description TEXT, price_vnd INTEGER NOT NULL,
            pi_pricing_mode TEXT NOT NULL, seller_fixed_price_pi TEXT,
            product_status TEXT NOT NULL, moderation_note TEXT, moderated_by TEXT, moderated_at TEXT, updated_at TEXT
        );
        CREATE TABLE product_price_history (id TEXT PRIMARY KEY, product_id TEXT, old_price_vnd INTEGER, new_price_vnd INTEGER, changed_by TEXT, change_reason TEXT);
        CREATE TABLE product_moderation_logs (id TEXT PRIMARY KEY, product_id TEXT, moderator_user_id TEXT, previous_status TEXT, new_status TEXT, moderation_note TEXT);
        CREATE TABLE privileged_operation_audit_logs (operation_id TEXT PRIMARY KEY, actor_user_id TEXT, target_user_id TEXT NOT NULL, action_code TEXT, before_state TEXT, after_state TEXT, reason TEXT, source TEXT, outcome TEXT);
        INSERT INTO roles VALUES ('role_super_admin', 'super_admin'), ('role_seller', 'seller');
        INSERT INTO users VALUES ('${AUTHORITY}', 'active', 1, 'Admin'), ('${SELLER}', 'active', 1, 'Seller One'), ('${OTHER}', 'active', 1, 'Seller Two');
        INSERT INTO user_roles VALUES ('${AUTHORITY}', 'role_super_admin', 'active', NULL), ('${SELLER}', 'role_seller', 'active', NULL), ('${OTHER}', 'role_seller', 'active', NULL);
        INSERT INTO shops VALUES ('shop-1', '${SELLER}', 'Shop One', 'active'), ('shop-2', '${OTHER}', 'Shop Two', 'active');
        INSERT INTO product_categories VALUES ('cat-1', 1);
        INSERT INTO products VALUES ('product-1', 'shop-1', 'Original Name', 'original-name-product1', 'cat-1', 'Old description', 10000, 'market_reference', NULL, 'approved', NULL, NULL, NULL, CURRENT_TIMESTAMP);
        INSERT INTO products VALUES ('product-2', 'shop-2', 'Other Product', 'other-product2', 'cat-1', NULL, 20000, 'market_reference', NULL, 'approved', NULL, NULL, NULL, CURRENT_TIMESTAMP);
    `);
    db.exec(migration);
    return db;
}

function insertEdit(db, id = "req-edit", seller = SELLER, product = "product-1") {
    db.prepare(`INSERT INTO product_change_requests (
        id, product_id, seller_user_id, request_type, reason, proposed_product_name,
        proposed_description, proposed_category_id, proposed_price_vnd,
        proposed_pi_pricing_mode, proposed_seller_fixed_price_pi
    ) VALUES (?, ?, ?, 'edit', 'Cập nhật thông tin sản phẩm cho chính xác hơn', 'Updated Name', 'New description', 'cat-1', 15000, 'market_reference', NULL)`)
      .run(id, product, seller);
}

test("seller can create a change request only for own public product", () => {
    const db = fixture();
    try {
        insertEdit(db);
        assert.equal(db.prepare("SELECT status FROM product_change_requests WHERE id='req-edit'").get().status, "pending");
        assert.throws(() => insertEdit(db, "req-other", OTHER, "product-1"), /product_change_request_not_eligible/);
    } finally { db.close(); }
});

test("only one pending change request per product is allowed", () => {
    const db = fixture();
    try {
        insertEdit(db);
        assert.throws(() => insertEdit(db, "req-second"), /UNIQUE constraint failed/);
    } finally { db.close(); }
});

test("Super Admin approval applies edit and records price history", () => {
    const db = fixture();
    try {
        insertEdit(db);
        db.prepare(`UPDATE product_change_requests SET status='approved', review_note='Đã đối chiếu và chấp thuận nội dung mới', reviewed_by=?, reviewed_at=CURRENT_TIMESTAMP WHERE id='req-edit'`).run(AUTHORITY);
        const product = db.prepare("SELECT product_name, price_vnd, product_status FROM products WHERE id='product-1'").get();
        assert.equal(product.product_name, "Updated Name");
        assert.equal(product.price_vnd, 15000);
        assert.equal(product.product_status, "approved");
        assert.equal(db.prepare("SELECT count(*) AS n FROM product_price_history WHERE product_id='product-1'").get().n, 1);
    } finally { db.close(); }
});

test("Super Admin approval of delete request archives product, not physical delete", () => {
    const db = fixture();
    try {
        db.prepare(`INSERT INTO product_change_requests (id, product_id, seller_user_id, request_type, reason)
            VALUES ('req-delete', 'product-1', ?, 'delete', 'Ngừng kinh doanh sản phẩm này theo đề nghị của cửa hàng')`).run(SELLER);
        db.prepare(`UPDATE product_change_requests SET status='approved', review_note='Chấp thuận yêu cầu ngừng kinh doanh sản phẩm', reviewed_by=?, reviewed_at=CURRENT_TIMESTAMP WHERE id='req-delete'`).run(AUTHORITY);
        assert.equal(db.prepare("SELECT product_status FROM products WHERE id='product-1'").get().product_status, "archived");
        assert.equal(db.prepare("SELECT count(*) AS n FROM products WHERE id='product-1'").get().n, 1);
    } finally { db.close(); }
});

test("non-authorized account cannot approve or reject a request", () => {
    const db = fixture();
    try {
        insertEdit(db);
        assert.throws(() => db.prepare(`UPDATE product_change_requests SET status='approved', review_note='Tôi tự duyệt yêu cầu này', reviewed_by=?, reviewed_at=CURRENT_TIMESTAMP WHERE id='req-edit'`).run(OTHER), /product_change_request_authority_required/);
    } finally { db.close(); }
});

test("direct public product edits require designated Super Admin", () => {
    const db = fixture();
    try {
        assert.throws(() => db.prepare("UPDATE products SET product_name='Unsafe edit' WHERE id='product-1'").run(), /public_product_super_admin_required/);
    } finally { db.close(); }
});
