-- PI MARKET CONG DONG
-- MIGRATION 0009: SELLER PRICE PROPOSALS AND SUPER ADMIN REVIEW
-- Requires products and product_moderation_logs from migration 0003,
-- governance audit tables from migration 0004, and pricing settings 0008.

PRAGMA foreign_keys = ON;

ALTER TABLE products
ADD COLUMN pi_pricing_mode TEXT NOT NULL DEFAULT 'market_reference'
    CHECK (
        pi_pricing_mode IN (
            'market_reference',
            'seller_fixed',
            'both'
        )
    );

ALTER TABLE products
ADD COLUMN seller_fixed_price_pi TEXT
    CHECK (
        seller_fixed_price_pi IS NULL
        OR length(trim(seller_fixed_price_pi)) BETWEEN 1 AND 40
    );

CREATE TABLE IF NOT EXISTS product_review_submissions (
    id TEXT PRIMARY KEY,
    product_id TEXT NOT NULL,
    seller_user_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    short_description TEXT,
    price_vnd INTEGER NOT NULL CHECK (price_vnd >= 0),
    pi_pricing_mode TEXT NOT NULL
        CHECK (
            pi_pricing_mode IN (
                'market_reference',
                'seller_fixed',
                'both'
            )
        ),
    seller_fixed_price_pi TEXT
        CHECK (
            seller_fixed_price_pi IS NULL
            OR length(trim(seller_fixed_price_pi)) BETWEEN 1 AND 40
        ),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    review_note TEXT,
    reviewed_by TEXT,
    reviewed_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (seller_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (reviewed_by)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        (
            pi_pricing_mode = 'market_reference'
            AND seller_fixed_price_pi IS NULL
        )
        OR (
            pi_pricing_mode IN ('seller_fixed', 'both')
            AND seller_fixed_price_pi IS NOT NULL
        )
    ),
    CHECK (
        (status = 'pending' AND reviewed_by IS NULL AND reviewed_at IS NULL)
        OR
        (status <> 'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_product_review_pending
ON product_review_submissions(product_id)
WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_product_review_queue
ON product_review_submissions(status, created_at, id);

CREATE TRIGGER IF NOT EXISTS trg_product_review_submission_validate
BEFORE INSERT ON product_review_submissions
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM products p
        INNER JOIN shops s ON s.id = p.shop_id
        INNER JOIN users seller ON seller.id = s.owner_user_id
        INNER JOIN user_roles ur
            ON ur.user_id = seller.id
           AND ur.role_id = 'role_seller'
           AND ur.status = 'active'
           AND (
                ur.expires_at IS NULL
                OR julianday(ur.expires_at) > julianday('now')
           )
        WHERE p.id = NEW.product_id
          AND s.owner_user_id = NEW.seller_user_id
          AND s.shop_status = 'active'
          AND seller.status = 'active'
          AND seller.email_verified = 1
          AND p.product_status IN ('draft', 'rejected')
          AND p.product_name = NEW.product_name
          AND p.short_description IS NEW.short_description
          AND p.price_vnd = NEW.price_vnd
          AND p.pi_pricing_mode = NEW.pi_pricing_mode
          AND p.seller_fixed_price_pi IS NEW.seller_fixed_price_pi
    ) THEN RAISE(ABORT, 'product_review_submission_not_eligible') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_product_review_submission_mark_pending
AFTER INSERT ON product_review_submissions
BEGIN
    UPDATE products
    SET product_status = 'pending_review',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.product_id
      AND product_status IN ('draft', 'rejected');
END;

CREATE TRIGGER IF NOT EXISTS trg_product_review_decision_validate
BEFORE UPDATE OF status ON product_review_submissions
WHEN OLD.status = 'pending'
BEGIN
    SELECT CASE WHEN NEW.status NOT IN ('approved', 'rejected')
        THEN RAISE(ABORT, 'invalid_product_review_decision') END;

    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM users reviewer
        INNER JOIN user_roles ur ON ur.user_id = reviewer.id
        INNER JOIN roles r ON r.id = ur.role_id
        WHERE reviewer.id = NEW.reviewed_by
          AND reviewer.status = 'active'
          AND reviewer.email_verified = 1
          AND r.role_code = 'super_admin'
          AND ur.status = 'active'
          AND ur.expires_at IS NULL
          AND NEW.reviewed_by <> NEW.seller_user_id
    ) THEN RAISE(ABORT, 'product_review_super_admin_required') END;

    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM products p
        WHERE p.id = NEW.product_id
          AND p.product_status = 'pending_review'
    ) THEN RAISE(ABORT, 'product_no_longer_pending_review') END;

    SELECT CASE WHEN NEW.status = 'approved'
      AND NEW.pi_pricing_mode IN ('market_reference', 'both')
      AND EXISTS (
          SELECT 1
          FROM global_pricing_settings
          WHERE id = 1
            AND display_mode IN ('PI', 'BOTH')
      )
      AND NOT EXISTS (
          SELECT 1
          FROM global_pricing_settings cfg
          WHERE cfg.id = 1
            AND cfg.is_enabled = 1
            AND cfg.rounding_mode IS NOT NULL
            AND cfg.pi_decimals IS NOT NULL
            AND (
                (
                    cfg.pricing_mode = 'FIXED'
                    AND cfg.fixed_vnd_per_pi IS NOT NULL
                )
                OR (
                    cfg.pricing_mode = 'OKX_REFERENCE'
                    AND cfg.usdt_vnd_rate IS NOT NULL
                    AND cfg.market_max_age_seconds IS NOT NULL
                    AND EXISTS (
                        SELECT 1
                        FROM pricing_rate_snapshots rate
                        WHERE julianday(rate.observed_at) <= julianday('now')
                          AND julianday(rate.observed_at) >
                              julianday(
                                  'now',
                                  '-' || cfg.market_max_age_seconds || ' seconds'
                              )
                    )
                )
            )
      )
      THEN RAISE(ABORT, 'product_market_price_unavailable') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_product_review_submission_snapshot_immutable
BEFORE UPDATE ON product_review_submissions
WHEN OLD.status = 'pending'
 AND (
    NEW.product_id IS NOT OLD.product_id
    OR NEW.seller_user_id IS NOT OLD.seller_user_id
    OR NEW.product_name IS NOT OLD.product_name
    OR NEW.short_description IS NOT OLD.short_description
    OR NEW.price_vnd IS NOT OLD.price_vnd
    OR NEW.pi_pricing_mode IS NOT OLD.pi_pricing_mode
    OR NEW.seller_fixed_price_pi IS NOT OLD.seller_fixed_price_pi
    OR NEW.created_at IS NOT OLD.created_at
 )
BEGIN
    SELECT RAISE(ABORT, 'product_review_proposal_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_product_review_submission_update_guard
BEFORE UPDATE ON product_review_submissions
WHEN OLD.status <> 'pending'
  OR NEW.status NOT IN ('approved', 'rejected')
BEGIN
    SELECT RAISE(ABORT, 'product_review_submission_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_product_review_submission_no_delete
BEFORE DELETE ON product_review_submissions
BEGIN
    SELECT RAISE(ABORT, 'product_review_history_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_product_review_apply_decision
AFTER UPDATE OF status ON product_review_submissions
WHEN OLD.status = 'pending'
 AND NEW.status IN ('approved', 'rejected')
BEGIN
    UPDATE products
    SET product_name = NEW.product_name,
        short_description = NEW.short_description,
        price_vnd = NEW.price_vnd,
        pi_pricing_mode = NEW.pi_pricing_mode,
        seller_fixed_price_pi = NEW.seller_fixed_price_pi,
        product_status = NEW.status,
        moderation_note = NEW.review_note,
        moderated_by = NEW.reviewed_by,
        moderated_at = NEW.reviewed_at,
        published_at = CASE
            WHEN NEW.status = 'approved' THEN CURRENT_TIMESTAMP
            ELSE NULL
        END,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = NEW.product_id
      AND product_status = 'pending_review';

    INSERT INTO product_moderation_logs (
        id, product_id, moderator_user_id,
        previous_status, new_status, moderation_note
    ) VALUES (
        'product-review:' || lower(hex(randomblob(16))),
        NEW.product_id,
        NEW.reviewed_by,
        'pending_review',
        NEW.status,
        NEW.review_note
    );

    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'product-review:' || lower(hex(randomblob(16))),
        NEW.reviewed_by,
        NEW.seller_user_id,
        CASE
            WHEN NEW.status = 'approved'
                THEN 'catalog.product.approve'
            ELSE 'catalog.product.reject'
        END,
        json_object(
            'productId', NEW.product_id,
            'status', OLD.status
        ),
        json_object(
            'productId', NEW.product_id,
            'status', NEW.status,
            'productName', NEW.product_name,
            'priceVnd', NEW.price_vnd,
            'piPricingMode', NEW.pi_pricing_mode,
            'sellerFixedPricePi', NEW.seller_fixed_price_pi
        ),
        NEW.review_note,
        'database_trigger',
        'success'
    );
END;

-- ============================================================
-- END MIGRATION 0009
-- ============================================================
