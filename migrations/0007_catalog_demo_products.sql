-- ============================================================
-- PI MARKET CONG DONG
-- MIGRATION 0007: ADMIN-MANAGED ILLUSTRATIVE CATALOG CARDS
-- Cloudflare D1 / SQLite
-- ============================================================

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS catalog_demo_products (
    id TEXT PRIMARY KEY
        CHECK (length(trim(id)) BETWEEN 1 AND 100),
    product_name TEXT NOT NULL
        CHECK (length(trim(product_name)) BETWEEN 2 AND 120),
    category_name TEXT NOT NULL
        CHECK (length(trim(category_name)) BETWEEN 1 AND 80),
    description TEXT NOT NULL
        CHECK (length(trim(description)) BETWEEN 1 AND 500),
    icon TEXT NOT NULL
        CHECK (length(trim(icon)) BETWEEN 1 AND 16),
    is_active INTEGER NOT NULL DEFAULT 1
        CHECK (is_active IN (0, 1)),
    display_order INTEGER NOT NULL DEFAULT 0
        CHECK (display_order >= 0),
    updated_by_user_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_catalog_demo_products_active_order
ON catalog_demo_products(is_active, display_order, id);

INSERT OR IGNORE INTO catalog_demo_products (
    id, product_name, category_name, description, icon, display_order
) VALUES
(
    'demo-reusable-tote',
    'Túi vải tái sử dụng',
    'Thời trang',
    'Ví dụ minh họa cho một sản phẩm thân thiện với sinh hoạt hằng ngày.',
    '👜',
    1
),
(
    'demo-water-bottle',
    'Bình nước cá nhân',
    'Nhà cửa và đời sống',
    'Ví dụ minh họa; chưa có giá, tồn kho hay người bán thực tế.',
    '🥤',
    2
),
(
    'demo-notebook',
    'Sổ tay ghi chép',
    'Sản phẩm khác',
    'Thẻ giới thiệu mẫu, không phải hàng hóa đang được chào bán.',
    '📒',
    3
),
(
    'demo-home-planter',
    'Chậu cây trang trí',
    'Nhà cửa và đời sống',
    'Nội dung minh họa sẽ được thay bằng sản phẩm đã được duyệt.',
    '🪴',
    4
);

CREATE TRIGGER IF NOT EXISTS trg_catalog_demo_audit_insert
AFTER INSERT ON catalog_demo_products
WHEN NEW.updated_by_user_id IS NOT NULL
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'catalog-demo-create:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'catalog.demo.create',
        NULL,
        json_object(
            'id', NEW.id,
            'productName', NEW.product_name,
            'categoryName', NEW.category_name,
            'isActive', NEW.is_active
        ),
        'Super Admin tạo thẻ sản phẩm minh họa.',
        'database_trigger',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_catalog_demo_audit_update
AFTER UPDATE ON catalog_demo_products
WHEN NEW.updated_by_user_id IS NOT NULL
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'catalog-demo-update:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'catalog.demo.update',
        json_object(
            'id', OLD.id,
            'productName', OLD.product_name,
            'categoryName', OLD.category_name,
            'isActive', OLD.is_active
        ),
        json_object(
            'id', NEW.id,
            'productName', NEW.product_name,
            'categoryName', NEW.category_name,
            'isActive', NEW.is_active
        ),
        'Super Admin cập nhật thẻ sản phẩm minh họa.',
        'database_trigger',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_catalog_demo_audit_delete
AFTER DELETE ON catalog_demo_products
WHEN OLD.updated_by_user_id IS NOT NULL
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'catalog-demo-delete:' || lower(hex(randomblob(16))),
        OLD.updated_by_user_id,
        OLD.updated_by_user_id,
        'catalog.demo.delete',
        json_object(
            'id', OLD.id,
            'productName', OLD.product_name,
            'categoryName', OLD.category_name,
            'isActive', OLD.is_active
        ),
        NULL,
        'Super Admin xóa thẻ sản phẩm minh họa.',
        'database_trigger',
        'success'
    );
END;

-- A write must carry an authenticated actor so mutation and audit cannot
-- silently diverge from the application authorization boundary.
CREATE TRIGGER IF NOT EXISTS trg_catalog_demo_require_actor_insert
BEFORE INSERT ON catalog_demo_products
WHEN NEW.updated_by_user_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'catalog_demo_actor_required');
END;

CREATE TRIGGER IF NOT EXISTS trg_catalog_demo_require_actor_update
BEFORE UPDATE ON catalog_demo_products
WHEN NEW.updated_by_user_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'catalog_demo_actor_required');
END;

CREATE TRIGGER IF NOT EXISTS trg_catalog_demo_require_actor_delete
BEFORE DELETE ON catalog_demo_products
WHEN OLD.updated_by_user_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'catalog_demo_actor_required');
END;

-- ============================================================
-- END MIGRATION 0007
-- ============================================================
