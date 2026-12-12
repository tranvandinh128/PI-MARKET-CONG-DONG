-- PI MARKET CONG DONG
-- MIGRATION 0020: SINGLE PRODUCT REVIEW AUTHORITY
-- Only the designated owner account can approve/reject products.
-- The designated account may review its own products.
-- Product approval is not blocked by an unavailable optional Pi conversion rate;
-- VND remains the authoritative product price and the public catalog may show
-- the Pi quote as unavailable until global pricing is configured.

DROP TRIGGER IF EXISTS trg_product_review_decision_validate;

CREATE TRIGGER trg_product_review_decision_validate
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
          AND reviewer.id = '4527caaa-054b-4ff5-ae4b-f491e2c7d0ad'
          AND reviewer.status = 'active'
          AND reviewer.email_verified = 1
          AND r.role_code = 'super_admin'
          AND ur.status = 'active'
          AND ur.expires_at IS NULL
    ) THEN RAISE(ABORT, 'product_review_authority_required') END;

    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM products p
        WHERE p.id = NEW.product_id
          AND p.product_status = 'pending_review'
    ) THEN RAISE(ABORT, 'product_no_longer_pending_review') END;
END;
