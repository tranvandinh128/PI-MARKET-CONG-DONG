
-- ============================================================
-- PI MARKET CONG DONG
-- MIGRATION 0003: CATALOG, PRODUCTS AND INVENTORY
-- Cloudflare D1 / SQLite
-- ============================================================

PRAGMA foreign_keys = ON;

-- ------------------------------------------------------------
-- 1. DANH MUC SAN PHAM
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_categories (
    id TEXT PRIMARY KEY,
    parent_id TEXT,
    category_name TEXT NOT NULL,
    category_slug TEXT NOT NULL UNIQUE,
    description TEXT,
    image_url TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (parent_id)
        REFERENCES product_categories(id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_product_categories_parent
ON product_categories(parent_id);

CREATE INDEX IF NOT EXISTS idx_product_categories_active
ON product_categories(is_active, display_order);


-- ------------------------------------------------------------
-- 2. SAN PHAM
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL,
    category_id TEXT,

    product_name TEXT NOT NULL,
    product_slug TEXT NOT NULL,
    sku TEXT,
    short_description TEXT,
    description TEXT,

    brand TEXT,
    origin_country TEXT,

    price_vnd INTEGER NOT NULL
        CHECK (price_vnd >= 0),

    compare_at_price_vnd INTEGER
        CHECK (
            compare_at_price_vnd IS NULL
            OR compare_at_price_vnd >= 0
        ),

    currency TEXT NOT NULL DEFAULT 'VND'
        CHECK (currency = 'VND'),

    weight_gram INTEGER
        CHECK (weight_gram IS NULL OR weight_gram >= 0),

    length_mm INTEGER
        CHECK (length_mm IS NULL OR length_mm >= 0),

    width_mm INTEGER
        CHECK (width_mm IS NULL OR width_mm >= 0),

    height_mm INTEGER
        CHECK (height_mm IS NULL OR height_mm >= 0),

    product_status TEXT NOT NULL DEFAULT 'draft'
        CHECK (
            product_status IN (
                'draft',
                'pending_review',
                'approved',
                'rejected',
                'inactive',
                'out_of_stock',
                'archived'
            )
        ),

    moderation_note TEXT,
    moderated_by TEXT,
    moderated_at TEXT,

    is_featured INTEGER NOT NULL DEFAULT 0
        CHECK (is_featured IN (0, 1)),

    allow_preorder INTEGER NOT NULL DEFAULT 0
        CHECK (allow_preorder IN (0, 1)),

    seo_title TEXT,
    seo_description TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_at TEXT,

    FOREIGN KEY (shop_id)
        REFERENCES shops(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (category_id)
        REFERENCES product_categories(id)
        ON DELETE SET NULL,

    FOREIGN KEY (moderated_by)
        REFERENCES users(id)
        ON DELETE SET NULL,

    UNIQUE (shop_id, product_slug)
);

CREATE INDEX IF NOT EXISTS idx_products_shop
ON products(shop_id);

CREATE INDEX IF NOT EXISTS idx_products_category
ON products(category_id);

CREATE INDEX IF NOT EXISTS idx_products_status
ON products(product_status);

CREATE INDEX IF NOT EXISTS idx_products_price
ON products(price_vnd);

CREATE INDEX IF NOT EXISTS idx_products_created
ON products(created_at);

CREATE INDEX IF NOT EXISTS idx_products_featured
ON products(is_featured, product_status);


-- ------------------------------------------------------------
-- 3. HINH ANH SAN PHAM
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_images (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,

    image_url TEXT NOT NULL,
    thumbnail_url TEXT,
    alt_text TEXT,

    display_order INTEGER NOT NULL DEFAULT 0,
    is_primary INTEGER NOT NULL DEFAULT 0
        CHECK (is_primary IN (0, 1)),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_product_images_product
ON product_images(product_id, display_order);

CREATE UNIQUE INDEX IF NOT EXISTS idx_product_images_primary
ON product_images(product_id)
WHERE is_primary = 1;


-- ------------------------------------------------------------
-- 4. BIEN THE SAN PHAM
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_variants (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,

    variant_name TEXT NOT NULL,
    sku TEXT,

    option_values TEXT,

    price_vnd INTEGER
        CHECK (price_vnd IS NULL OR price_vnd >= 0),

    compare_at_price_vnd INTEGER
        CHECK (
            compare_at_price_vnd IS NULL
            OR compare_at_price_vnd >= 0
        ),

    weight_gram INTEGER
        CHECK (weight_gram IS NULL OR weight_gram >= 0),

    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product
ON product_variants(product_id);

CREATE INDEX IF NOT EXISTS idx_product_variants_sku
ON product_variants(sku);


-- ------------------------------------------------------------
-- 5. TON KHO
-- Moi san pham co the co mot ban ghi ton kho mac dinh.
-- San pham co bien the co the quan ly ton kho theo bien the.
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_inventory (
    id TEXT PRIMARY KEY,

    product_id TEXT NOT NULL,
    variant_id TEXT,

    quantity_available INTEGER NOT NULL DEFAULT 0
        CHECK (quantity_available >= 0),

    quantity_reserved INTEGER NOT NULL DEFAULT 0
        CHECK (quantity_reserved >= 0),

    quantity_sold INTEGER NOT NULL DEFAULT 0
        CHECK (quantity_sold >= 0),

    low_stock_threshold INTEGER NOT NULL DEFAULT 5
        CHECK (low_stock_threshold >= 0),

    warehouse_name TEXT,
    warehouse_location TEXT,

    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE,

    FOREIGN KEY (variant_id)
        REFERENCES product_variants(id)
        ON DELETE CASCADE,

    CHECK (quantity_reserved <= quantity_available)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_product_default
ON product_inventory(product_id)
WHERE variant_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_product_variant
ON product_inventory(product_id, variant_id)
WHERE variant_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_inventory_low_stock
ON product_inventory(quantity_available, low_stock_threshold);


-- ------------------------------------------------------------
-- 6. LICH SU BIEN DONG KHO
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS inventory_movements (
    id TEXT PRIMARY KEY,

    inventory_id TEXT NOT NULL,
    product_id TEXT NOT NULL,
    variant_id TEXT,

    movement_type TEXT NOT NULL
        CHECK (
            movement_type IN (
                'stock_in',
                'stock_out',
                'sale',
                'return',
                'reservation',
                'release_reservation',
                'adjustment',
                'damage',
                'transfer'
            )
        ),

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    quantity_before INTEGER NOT NULL
        CHECK (quantity_before >= 0),

    quantity_after INTEGER NOT NULL
        CHECK (quantity_after >= 0),

    reference_type TEXT,
    reference_id TEXT,

    note TEXT,

    created_by TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (inventory_id)
        REFERENCES product_inventory(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (variant_id)
        REFERENCES product_variants(id)
        ON DELETE SET NULL,

    FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_inventory
ON inventory_movements(inventory_id, created_at);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_product
ON inventory_movements(product_id, created_at);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_reference
ON inventory_movements(reference_type, reference_id);


-- ------------------------------------------------------------
-- 7. LICH SU THAY DOI GIA SAN PHAM
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_price_history (
    id TEXT PRIMARY KEY,

    product_id TEXT NOT NULL,

    old_price_vnd INTEGER,
    new_price_vnd INTEGER NOT NULL
        CHECK (new_price_vnd >= 0),

    changed_by TEXT,
    change_reason TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT,

    FOREIGN KEY (changed_by)
        REFERENCES users(id)
        ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_product_price_history_product
ON product_price_history(product_id, created_at);


-- ------------------------------------------------------------
-- 8. DU LIEU HO TRO AI GOI Y SAN PHAM
-- Chi luu ket qua goi y; AI se duoc xu ly o tang ung dung.
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_ai_assistance (
    id TEXT PRIMARY KEY,

    product_id TEXT NOT NULL,
    requested_by TEXT,

    input_image_url TEXT,
    suggested_name TEXT,
    suggested_description TEXT,
    suggested_category_id TEXT,
    suggested_brand TEXT,
    suggested_origin TEXT,

    ai_provider TEXT,
    ai_model TEXT,

    result_status TEXT NOT NULL DEFAULT 'suggested'
        CHECK (
            result_status IN (
                'suggested',
                'accepted',
                'rejected',
                'failed'
            )
        ),

    seller_confirmed INTEGER NOT NULL DEFAULT 0
        CHECK (seller_confirmed IN (0, 1)),

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE,

    FOREIGN KEY (requested_by)
        REFERENCES users(id)
        ON DELETE SET NULL,

    FOREIGN KEY (suggested_category_id)
        REFERENCES product_categories(id)
        ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_product_ai_product
ON product_ai_assistance(product_id);


-- ------------------------------------------------------------
-- 9. NHAT KY KIEM DUYET SAN PHAM
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS product_moderation_logs (
    id TEXT PRIMARY KEY,

    product_id TEXT NOT NULL,
    moderator_user_id TEXT,

    previous_status TEXT,
    new_status TEXT NOT NULL,

    moderation_note TEXT,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE CASCADE,

    FOREIGN KEY (moderator_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_product_moderation_product
ON product_moderation_logs(product_id, created_at);


-- ------------------------------------------------------------
-- 10. DANH MUC MAC DINH
-- ------------------------------------------------------------

INSERT OR IGNORE INTO product_categories (
    id,
    parent_id,
    category_name,
    category_slug,
    description,
    display_order
) VALUES
(
    'cat-electronics',
    NULL,
    'Điện tử và công nghệ',
    'dien-tu-cong-nghe',
    'Điện thoại, máy tính và thiết bị công nghệ',
    1
),
(
    'cat-fashion',
    NULL,
    'Thời trang',
    'thoi-trang',
    'Quần áo, giày dép và phụ kiện',
    2
),
(
    'cat-home',
    NULL,
    'Nhà cửa và đời sống',
    'nha-cua-doi-song',
    'Đồ dùng gia đình và trang trí',
    3
),
(
    'cat-food',
    NULL,
    'Thực phẩm và đặc sản',
    'thuc-pham-dac-san',
    'Thực phẩm và đặc sản vùng miền hợp pháp',
    4
),
(
    'cat-health',
    NULL,
    'Sức khỏe và chăm sóc cá nhân',
    'suc-khoe-cham-soc-ca-nhan',
    'Sản phẩm chăm sóc cá nhân phù hợp quy định',
    5
),
(
    'cat-beauty',
    NULL,
    'Làm đẹp',
    'lam-dep',
    'Mỹ phẩm và sản phẩm làm đẹp hợp pháp',
    6
),
(
    'cat-sports',
    NULL,
    'Thể thao và du lịch',
    'the-thao-du-lich',
    'Dụng cụ thể thao và đồ du lịch',
    7
),
(
    'cat-other',
    NULL,
    'Sản phẩm khác',
    'san-pham-khac',
    'Các sản phẩm hợp pháp thuộc nhóm khác',
    8
);


-- ============================================================
-- END MIGRATION 0003
-- ============================================================
