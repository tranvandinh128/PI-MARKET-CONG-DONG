-- ============================================================
-- PI MARKET CONG DONG
-- MIGRATION 0006: USER-OWNED SHOPPING CART ITEMS
-- Cloudflare D1 / SQLite
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS shopping_cart_items (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    quantity INTEGER NOT NULL
        CHECK (quantity > 0),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT,

    UNIQUE (user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_shopping_cart_items_user
ON shopping_cart_items(user_id, updated_at);

-- ============================================================
-- END MIGRATION 0006
-- ============================================================
