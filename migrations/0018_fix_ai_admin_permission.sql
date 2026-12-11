-- PI MARKET CONG DONG
-- MIGRATION 0018: ALIGN AI ADMIN PERMISSION WITH SERVER REGISTRY
-- Apply only after confirming migrations 0004 and 0016 are present in the
-- target D1 database and reviewing the resulting permission row.

UPDATE permission_catalog
SET
    description = 'Sử dụng AI Admin quản trị hệ thống',
    module_code = 'ai',
    risk_level = 'high',
    requires_step_up = 1,
    audience = 'super_admin',
    availability = 'enabled',
    updated_at = CURRENT_TIMESTAMP
WHERE permission_code = 'ai.admin.use';

INSERT OR IGNORE INTO permission_scope_types (
    permission_code,
    scope_type
)
SELECT 'ai.admin.use', 'global'
WHERE EXISTS (
    SELECT 1
    FROM permission_catalog
    WHERE permission_code = 'ai.admin.use'
);

-- Fail closed if the original permission row does not exist.
-- The migration ledger must not be advanced against an unexpected schema.
