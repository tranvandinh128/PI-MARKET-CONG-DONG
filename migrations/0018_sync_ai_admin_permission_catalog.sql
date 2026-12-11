-- Keep the D1 permission catalog aligned with PERMISSION_REGISTRY.
-- 0004 is already an applied migration in existing environments, so this
-- forward-only migration corrects both fresh and existing databases.

UPDATE permission_catalog
SET
    description = 'Sử dụng AI Admin quản trị hệ thống',
    audience = 'super_admin',
    availability = 'enabled'
WHERE permission_code = 'ai.admin.use';

INSERT OR IGNORE INTO permission_scope_types (permission_code, scope_type)
VALUES ('ai.admin.use', 'global');
