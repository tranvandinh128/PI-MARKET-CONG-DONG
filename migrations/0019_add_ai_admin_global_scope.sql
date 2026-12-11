-- Align the AI Admin permission scope with the authoritative TypeScript registry.
-- Keep this as a new migration; do not rewrite migrations already applied to D1.
INSERT OR IGNORE INTO permission_scope_types (permission_code, scope_type)
SELECT 'ai.admin.use', 'global'
WHERE EXISTS (
    SELECT 1
    FROM permission_catalog
    WHERE permission_code = 'ai.admin.use'
);
