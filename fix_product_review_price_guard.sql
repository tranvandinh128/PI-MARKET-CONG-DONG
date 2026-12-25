DROP TRIGGER IF EXISTS trg_product_review_decision_validate;

CREATE TRIGGER trg_product_review_decision_validate
BEFORE UPDATE OF status ON product_review_submissions
WHEN OLD.status = 'pending'
BEGIN
    SELECT CASE
        WHEN NEW.status NOT IN ('approved', 'rejected')
        THEN RAISE(ABORT, 'invalid_product_review_decision')
    END;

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
    )
    THEN RAISE(ABORT, 'product_review_super_admin_required')
    END;

    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM products p
        WHERE p.id = NEW.product_id
          AND p.product_status = 'pending_review'
    )
    THEN RAISE(ABORT, 'product_no_longer_pending_review')
    END;
END;
