import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

const migration = await readFile(
    new URL("../migrations/0021_product_review_vnd_first_no_self_review.sql", import.meta.url),
    "utf8",
);

const AUTHORITY = "4527caaa-054b-4ff5-ae4b-f491e2c7d0ad";
const OTHER_SELLER = "seller-other";

function fixture() {
    const db = new DatabaseSync(":memory:");
    db.exec("PRAGMA foreign_keys = ON");
    db.exec(`
        CREATE TABLE users (
            id TEXT PRIMARY KEY,
            status TEXT NOT NULL,
            email_verified INTEGER NOT NULL
        );
        CREATE TABLE roles (
            id TEXT PRIMARY KEY,
            role_code TEXT NOT NULL
        );
        CREATE TABLE user_roles (
            user_id TEXT NOT NULL,
            role_id TEXT NOT NULL,
            status TEXT NOT NULL,
            expires_at TEXT
        );
        CREATE TABLE products (
            id TEXT PRIMARY KEY,
            product_status TEXT NOT NULL
        );
        CREATE TABLE product_review_submissions (
            id TEXT PRIMARY KEY,
            product_id TEXT NOT NULL,
            seller_user_id TEXT NOT NULL,
            status TEXT NOT NULL,
            reviewed_by TEXT,
            reviewed_at TEXT
        );
        INSERT INTO roles VALUES ('role_super_admin', 'super_admin');
        INSERT INTO users VALUES ('${AUTHORITY}', 'active', 1);
        INSERT INTO users VALUES ('${OTHER_SELLER}', 'active', 1);
        INSERT INTO user_roles VALUES ('${AUTHORITY}', 'role_super_admin', 'active', NULL);
        INSERT INTO products VALUES ('product-other', 'pending_review');
        INSERT INTO products VALUES ('product-own', 'pending_review');
        INSERT INTO product_review_submissions
            VALUES ('submission-other', 'product-other', '${OTHER_SELLER}', 'pending', NULL, NULL);
        INSERT INTO product_review_submissions
            VALUES ('submission-own', 'product-own', '${AUTHORITY}', 'pending', NULL, NULL);
    `);
    db.exec(migration);
    return db;
}

test("designated Super Admin can approve another seller's VND product without Pi/OKX pricing", () => {
    const db = fixture();
    try {
        db.prepare(`
            UPDATE product_review_submissions
            SET status = 'approved', reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
            WHERE id = 'submission-other'
        `).run(AUTHORITY);

        assert.equal(
            db.prepare("SELECT status FROM product_review_submissions WHERE id='submission-other'").get().status,
            "approved",
        );
    } finally {
        db.close();
    }
});

test("designated Super Admin cannot approve own shop product", () => {
    const db = fixture();
    try {
        assert.throws(
            () => db.prepare(`
                UPDATE product_review_submissions
                SET status = 'approved', reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
                WHERE id = 'submission-own'
            `).run(AUTHORITY),
            /product_review_self_approval_forbidden/,
        );
        assert.equal(
            db.prepare("SELECT status FROM product_review_submissions WHERE id='submission-own'").get().status,
            "pending",
        );
    } finally {
        db.close();
    }
});

test("a different account cannot use the database trigger to review products", () => {
    const db = fixture();
    try {
        assert.throws(
            () => db.prepare(`
                UPDATE product_review_submissions
                SET status = 'approved', reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
                WHERE id = 'submission-other'
            `).run(OTHER_SELLER),
            /product_review_authority_required/,
        );
    } finally {
        db.close();
    }
});

test("rejected review remains possible for another seller without Pi pricing", () => {
    const db = fixture();
    try {
        db.prepare(`
            UPDATE product_review_submissions
            SET status = 'rejected', reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
            WHERE id = 'submission-other'
        `).run(AUTHORITY);

        assert.equal(
            db.prepare("SELECT status FROM product_review_submissions WHERE id='submission-other'").get().status,
            "rejected",
        );
    } finally {
        db.close();
    }
});
