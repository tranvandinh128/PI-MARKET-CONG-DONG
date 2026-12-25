-- PI MARKET CONG DONG
-- MIGRATION 0023: SELLER EDIT/DELETE REQUESTS AND SUPER ADMIN PRODUCT REMOVAL
-- Replace the old 0023 source only if migration 0023 has NOT been applied
-- to the production D1 database. Back up D1 and obtain explicit approval
-- before applying any production migration.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS product_change_requests (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    -- Product owner. For admin_remove this remains the seller who owns the product.
    seller_user_id TEXT NOT NULL,
    -- User who opened the request: seller for edit/delete; Super Admin for admin_remove.
    requested_by TEXT NOT NULL,
    request_type TEXT NOT NULL CHECK (request_type IN ('edit', 'delete', 'admin_remove')),
    reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 10 AND 2000),
    proposed_product_name TEXT,
    proposed_description TEXT,
    proposed_category_id TEXT,
    proposed_price_vnd INTEGER CHECK (proposed_price_vnd IS NULL OR proposed_price_vnd >= 0),
    proposed_pi_pricing_mode TEXT CHECK (proposed_pi_pricing_mode IS NULL OR proposed_pi_pricing_mode IN ('market_reference', 'seller_fixed', 'both')),
    proposed_seller_fixed_price_pi TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    review_note TEXT,
    reviewed_by TEXT,
    reviewed_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
    FOREIGN KEY (seller_user_id) REFERENCES users(id) ON DELETE RESTRICT,
    FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE RESTRICT,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE RESTRICT,
    CHECK (
        (request_type = 'edit'
            AND proposed_product_name IS NOT NULL
            AND proposed_price_vnd IS NOT NULL
            AND proposed_pi_pricing_mode IS NOT NULL)
        OR
        (request_type IN ('delete', 'admin_remove')
            AND proposed_product_name IS NULL
            AND proposed_description IS NULL
            AND proposed_category_id IS NULL
            AND proposed_price_vnd IS NULL
            AND proposed_pi_pricing_mode IS NULL
            AND proposed_seller_fixed_price_pi IS NULL)
    ),
    CHECK (
        (status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
        OR (status IN ('approved', 'rejected') AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_product_change_request_pending
ON product_change_requests(product_id) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_product_change_request_queue
ON product_change_requests(status, created_at);
CREATE INDEX IF NOT EXISTS idx_product_change_request_seller
ON product_change_requests(seller_user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_product_change_request_requester
ON product_change_requests(requested_by, created_at);

-- Remove the old trigger definitions so this replacement has the intended rules.
DROP TRIGGER IF EXISTS trg_product_change_request_validate;
DROP TRIGGER IF EXISTS trg_product_change_request_immutable;
DROP TRIGGER IF EXISTS trg_product_change_request_decision_validate;
DROP TRIGGER IF EXISTS trg_product_change_request_apply;
DROP TRIGGER IF EXISTS trg_product_change_request_rejection_audit;
DROP TRIGGER IF EXISTS trg_product_change_request_no_delete;
DROP TRIGGER IF EXISTS trg_public_product_change_requires_super_admin;

-- Seller edit/delete requests must come from the verified owner of an active shop.
-- Admin removal requests must come from an active, verified Super Admin.
CREATE TRIGGER trg_product_change_request_validate
BEFORE INSERT ON product_change_requests
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM products p
        JOIN shops s ON s.id = p.shop_id
        JOIN users owner ON owner.id = s.owner_user_id
        WHERE p.id = NEW.product_id
          AND s.owner_user_id = NEW.seller_user_id
          AND p.product_status = 'approved'
    ) THEN RAISE(ABORT, 'product_change_request_product_not_owned_or_unavailable') END;

    SELECT CASE WHEN NEW.request_type IN ('edit', 'delete') AND NOT EXISTS (
        SELECT 1
        FROM users u
        JOIN user_roles ur ON ur.user_id = u.id
        WHERE u.id = NEW.requested_by
          AND u.id = NEW.seller_user_id
          AND u.status = 'active'
          AND u.email_verified = 1
          AND ur.role_id = 'role_seller'
          AND ur.status = 'active'
          AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
          AND EXISTS (
              SELECT 1 FROM shops s
              WHERE s.owner_user_id = u.id AND s.shop_status = 'active'
          )
    ) THEN RAISE(ABORT, 'product_change_request_seller_authority_required') END;

    SELECT CASE WHEN NEW.request_type = 'admin_remove' AND NOT EXISTS (
        SELECT 1
        FROM users u
        JOIN user_roles ur ON ur.user_id = u.id
        JOIN roles r ON r.id = ur.role_id
        WHERE u.id = NEW.requested_by
          AND u.status = 'active'
          AND u.email_verified = 1
          AND r.role_code = 'super_admin'
          AND ur.status = 'active'
          AND ur.expires_at IS NULL
    ) THEN RAISE(ABORT, 'product_change_request_super_admin_required') END;

    SELECT CASE WHEN NEW.request_type = 'edit' AND (
        NEW.proposed_product_name IS NULL
        OR length(trim(NEW.proposed_product_name)) NOT BETWEEN 2 AND 150
        OR (NEW.proposed_description IS NOT NULL AND length(NEW.proposed_description) > 2000)
        OR NEW.proposed_price_vnd IS NULL
        OR NEW.proposed_pi_pricing_mode IS NULL
        OR (NEW.proposed_pi_pricing_mode = 'market_reference' AND NEW.proposed_seller_fixed_price_pi IS NOT NULL)
        OR (NEW.proposed_pi_pricing_mode IN ('seller_fixed', 'both')
            AND (NEW.proposed_seller_fixed_price_pi IS NULL
                 OR CAST(NEW.proposed_seller_fixed_price_pi AS REAL) <= 0))
    ) THEN RAISE(ABORT, 'product_change_request_invalid_proposal') END;

    SELECT CASE WHEN NEW.request_type = 'edit'
        AND NEW.proposed_category_id IS NOT NULL
        AND NOT EXISTS (
            SELECT 1 FROM product_categories c
            WHERE c.id = NEW.proposed_category_id AND c.is_active = 1
        )
    THEN RAISE(ABORT, 'product_change_request_category_unavailable') END;
END;

CREATE TRIGGER trg_product_change_request_immutable
BEFORE UPDATE ON product_change_requests
WHEN OLD.status <> 'pending'
 OR NEW.product_id IS NOT OLD.product_id
 OR NEW.seller_user_id IS NOT OLD.seller_user_id
 OR NEW.requested_by IS NOT OLD.requested_by
 OR NEW.request_type IS NOT OLD.request_type
 OR NEW.reason IS NOT OLD.reason
 OR NEW.proposed_product_name IS NOT OLD.proposed_product_name
 OR NEW.proposed_description IS NOT OLD.proposed_description
 OR NEW.proposed_category_id IS NOT OLD.proposed_category_id
 OR NEW.proposed_price_vnd IS NOT OLD.proposed_price_vnd
 OR NEW.proposed_pi_pricing_mode IS NOT OLD.proposed_pi_pricing_mode
 OR NEW.proposed_seller_fixed_price_pi IS NOT OLD.proposed_seller_fixed_price_pi
 OR NEW.created_at IS NOT OLD.created_at
BEGIN
    SELECT RAISE(ABORT, 'product_change_request_immutable');
END;

CREATE TRIGGER trg_product_change_request_decision_validate
BEFORE UPDATE OF status ON product_change_requests
WHEN OLD.status = 'pending'
BEGIN
    SELECT CASE WHEN NEW.status NOT IN ('approved', 'rejected')
        THEN RAISE(ABORT, 'invalid_product_change_request_decision') END;

    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM users u
        JOIN user_roles ur ON ur.user_id = u.id
        JOIN roles r ON r.id = ur.role_id
        WHERE u.id = NEW.reviewed_by
          AND u.status = 'active'
          AND u.email_verified = 1
          AND r.role_code = 'super_admin'
          AND ur.status = 'active'
          AND ur.expires_at IS NULL
    ) THEN RAISE(ABORT, 'product_change_request_authority_required') END;

    SELECT CASE WHEN NEW.reviewed_by = NEW.seller_user_id
        THEN RAISE(ABORT, 'product_change_request_self_review_forbidden') END;

    SELECT CASE WHEN NOT EXISTS (
        SELECT 1 FROM products p
        WHERE p.id = NEW.product_id AND p.product_status = 'approved'
    ) THEN RAISE(ABORT, 'product_change_request_product_unavailable') END;
END;

CREATE TRIGGER trg_product_change_request_apply
AFTER UPDATE OF status ON product_change_requests
WHEN OLD.status = 'pending' AND NEW.status = 'approved'
BEGIN
    INSERT INTO product_price_history
        (id, product_id, old_price_vnd, new_price_vnd, changed_by, change_reason)
    SELECT 'change-request-price:' || lower(hex(randomblob(16))),
           p.id, p.price_vnd, NEW.proposed_price_vnd, NEW.reviewed_by,
           'Giá được cập nhật sau khi Super Admin duyệt yêu cầu chỉnh sửa.'
    FROM products p
    WHERE NEW.request_type = 'edit'
      AND p.id = NEW.product_id
      AND p.price_vnd <> NEW.proposed_price_vnd;

    UPDATE products
    SET product_name = CASE WHEN NEW.request_type = 'edit' THEN NEW.proposed_product_name ELSE product_name END,
        product_slug = CASE WHEN NEW.request_type = 'edit' THEN
            lower(trim(replace(replace(replace(NEW.proposed_product_name, ' ', '-'), '/', '-'), char(92), '-'))) || '-' || substr(id, 1, 8)
            ELSE product_slug END,
        short_description = CASE WHEN NEW.request_type = 'edit' THEN NEW.proposed_description ELSE short_description END,
        category_id = CASE WHEN NEW.request_type = 'edit' THEN NEW.proposed_category_id ELSE category_id END,
        price_vnd = CASE WHEN NEW.request_type = 'edit' THEN NEW.proposed_price_vnd ELSE price_vnd END,
        pi_pricing_mode = CASE WHEN NEW.request_type = 'edit' THEN NEW.proposed_pi_pricing_mode ELSE pi_pricing_mode END,
        seller_fixed_price_pi = CASE WHEN NEW.request_type = 'edit' THEN NEW.proposed_seller_fixed_price_pi ELSE seller_fixed_price_pi END,
        product_status = CASE WHEN NEW.request_type IN ('delete', 'admin_remove') THEN 'archived' ELSE 'approved' END,
        moderation_note = NEW.review_note,
        moderated_by = NEW.reviewed_by,
        moderated_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.product_id AND product_status = 'approved';

    INSERT INTO product_moderation_logs
        (id, product_id, moderator_user_id, previous_status, new_status, moderation_note)
    SELECT 'change-request:' || lower(hex(randomblob(16))),
           NEW.product_id, NEW.reviewed_by, 'approved',
           CASE WHEN NEW.request_type IN ('delete', 'admin_remove') THEN 'archived' ELSE 'approved' END,
           NEW.review_note;

    INSERT INTO privileged_operation_audit_logs
        (operation_id, actor_user_id, target_user_id, action_code,
         before_state, after_state, reason, source, outcome)
    SELECT 'change-request:' || lower(hex(randomblob(16))),
           NEW.reviewed_by, NEW.seller_user_id,
           CASE NEW.request_type
               WHEN 'delete' THEN 'catalog.product.seller_delete_approved'
               WHEN 'admin_remove' THEN 'catalog.product.admin_remove_approved'
               ELSE 'catalog.product.seller_edit_approved'
           END,
           json_object('productId', NEW.product_id, 'status', 'approved'),
           json_object('productId', NEW.product_id,
               'status', CASE WHEN NEW.request_type IN ('delete', 'admin_remove') THEN 'archived' ELSE 'approved' END),
           NEW.review_note, 'database_trigger', 'success';
END;

CREATE TRIGGER trg_product_change_request_rejection_audit
AFTER UPDATE OF status ON product_change_requests
WHEN OLD.status = 'pending' AND NEW.status = 'rejected'
BEGIN
    INSERT INTO privileged_operation_audit_logs
        (operation_id, actor_user_id, target_user_id, action_code,
         before_state, after_state, reason, source, outcome)
    VALUES (
        'change-request:' || lower(hex(randomblob(16))),
        NEW.reviewed_by, NEW.seller_user_id,
        CASE WHEN NEW.request_type = 'admin_remove'
             THEN 'catalog.product.admin_remove_rejected'
             ELSE 'catalog.product.change_request_rejected' END,
        json_object('productId', NEW.product_id, 'requestId', NEW.id, 'status', 'pending'),
        json_object('productId', NEW.product_id, 'requestId', NEW.id, 'status', 'rejected'),
        NEW.review_note, 'database_trigger', 'success'
    );
END;

CREATE TRIGGER trg_product_change_request_no_delete
BEFORE DELETE ON product_change_requests
BEGIN
    SELECT RAISE(ABORT, 'product_change_request_history_immutable');
END;

-- Protect approved public products against direct seller-side modification.
-- The actor must have an active, verified Super Admin role; no account UUID is hard-coded.
CREATE TRIGGER trg_public_product_change_requires_super_admin
BEFORE UPDATE ON products
WHEN OLD.product_status = 'approved'
 AND (
    NEW.product_status <> OLD.product_status
    OR NEW.product_name IS NOT OLD.product_name
    OR NEW.product_slug IS NOT OLD.product_slug
    OR NEW.short_description IS NOT OLD.short_description
    OR NEW.category_id IS NOT OLD.category_id
    OR NEW.price_vnd IS NOT OLD.price_vnd
    OR NEW.pi_pricing_mode IS NOT OLD.pi_pricing_mode
    OR NEW.seller_fixed_price_pi IS NOT OLD.seller_fixed_price_pi
 )
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM users u
        JOIN user_roles ur ON ur.user_id = u.id
        JOIN roles r ON r.id = ur.role_id
        WHERE u.id = NEW.moderated_by
          AND u.status = 'active'
          AND u.email_verified = 1
          AND r.role_code = 'super_admin'
          AND ur.status = 'active'
          AND ur.expires_at IS NULL
    ) THEN RAISE(ABORT, 'public_product_super_admin_required') END;
END;
