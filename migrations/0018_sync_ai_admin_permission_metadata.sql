-- Keep the D1 permission mirror aligned with the authoritative TypeScript registry.
UPDATE permission_catalog
SET description = 'Sử dụng AI Admin quản trị hệ thống',
    audience = 'super_admin',
    availability = 'enabled'
WHERE permission_code = 'ai.admin.use';
