-- PI MARKET CONG DONG
-- MIGRATION 0004: ADMIN GOVERNANCE AND AUTHORIZATION CORE
-- Cloudflare D1 / SQLite. Apply only after reviewing the target D1 migration ledger.

PRAGMA foreign_keys = ON;

-- A single active Super Admin role row is a database invariant. Bootstrap and
-- recovery still require the separate, approved Cloudflare CLI/job workflow.
CREATE UNIQUE INDEX IF NOT EXISTS uq_user_roles_single_active_super_admin
ON user_roles(role_id)
WHERE role_id = 'role_super_admin'
  AND status = 'active';

CREATE TRIGGER IF NOT EXISTS trg_user_roles_super_admin_no_expiry_insert
BEFORE INSERT ON user_roles
WHEN NEW.role_id = 'role_super_admin'
 AND NEW.status = 'active'
 AND NEW.expires_at IS NOT NULL
BEGIN
    SELECT RAISE(ABORT, 'super_admin_must_not_expire');
END;

CREATE TRIGGER IF NOT EXISTS trg_user_roles_super_admin_no_expiry_update
BEFORE UPDATE OF role_id, status, expires_at ON user_roles
WHEN NEW.role_id = 'role_super_admin'
 AND NEW.status = 'active'
 AND NEW.expires_at IS NOT NULL
BEGIN
    SELECT RAISE(ABORT, 'super_admin_must_not_expire');
END;

CREATE TABLE IF NOT EXISTS permission_catalog (
    permission_code TEXT PRIMARY KEY
        CHECK (
            length(permission_code) > 0
            AND permission_code NOT LIKE 'admin:%'
            AND permission_code NOT LIKE '%*%'
        ),
    module_code TEXT NOT NULL,
    description TEXT NOT NULL,
    risk_level TEXT NOT NULL
        CHECK (risk_level IN ('low', 'medium', 'high', 'critical')),
    requires_step_up INTEGER NOT NULL
        CHECK (requires_step_up IN (0, 1)),
    audience TEXT NOT NULL
        CHECK (audience IN ('admin', 'super_admin')),
    availability TEXT NOT NULL DEFAULT 'locked'
        CHECK (availability IN ('enabled', 'locked')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_permission_catalog_module
ON permission_catalog(module_code, availability);

CREATE TABLE IF NOT EXISTS permission_scope_types (
    permission_code TEXT NOT NULL,
    scope_type TEXT NOT NULL
        CHECK (
            scope_type IN (
                'global',
                'user',
                'seller_application',
                'shop',
                'product',
                'category'
            )
        ),
    PRIMARY KEY (permission_code, scope_type),
    FOREIGN KEY (permission_code)
        REFERENCES permission_catalog(permission_code)
        ON DELETE RESTRICT
);

-- TypeScript permission registry is authoritative. These rows are an immutable-
-- by-application mirror for referential integrity; every seeded permission is
-- locked until an implemented, protected API is explicitly enabled in code and
-- a reviewed migration.
INSERT INTO permission_catalog (
    permission_code, module_code, description, risk_level,
    requires_step_up, audience, availability
) VALUES
    ('members.read', 'members', 'Đọc hồ sơ thành viên', 'medium', 0, 'admin', 'locked'),
    ('members.status.manage', 'members', 'Thay đổi trạng thái thành viên', 'high', 1, 'admin', 'locked'),
    ('seller_applications.read', 'seller_applications', 'Đọc hồ sơ đăng ký người bán', 'high', 0, 'admin', 'locked'),
    ('seller_applications.review', 'seller_applications', 'Xét duyệt hồ sơ người bán', 'high', 1, 'admin', 'locked'),
    ('shops.read', 'shops', 'Đọc gian hàng', 'medium', 0, 'admin', 'locked'),
    ('shops.status.manage', 'shops', 'Thay đổi trạng thái gian hàng', 'high', 1, 'admin', 'locked'),
    ('products.read', 'products', 'Đọc sản phẩm', 'low', 0, 'admin', 'locked'),
    ('products.moderate', 'products', 'Kiểm duyệt sản phẩm', 'high', 1, 'admin', 'locked'),
    ('categories.manage', 'categories', 'Quản lý danh mục sản phẩm', 'high', 1, 'admin', 'locked'),
    ('inventory.read', 'inventory', 'Đọc tồn kho', 'medium', 0, 'admin', 'locked'),
    ('inventory.adjust', 'inventory', 'Điều chỉnh tồn kho', 'high', 1, 'admin', 'locked'),
    ('orders.read', 'orders', 'Đọc đơn hàng; scope chưa xác định trong source', 'high', 0, 'admin', 'locked'),
    ('orders.manage', 'orders', 'Quản lý đơn hàng; scope chưa xác định trong source', 'critical', 1, 'admin', 'locked'),
    ('orders.tracking.manage', 'orders', 'Quản lý vận chuyển; scope chưa xác định trong source', 'high', 1, 'admin', 'locked'),
    ('payments.read', 'payments', 'Đọc thanh toán; scope chưa xác định trong source', 'critical', 1, 'admin', 'locked'),
    ('payments.verify', 'payments', 'Xác minh thanh toán; scope chưa xác định trong source', 'critical', 1, 'admin', 'locked'),
    ('reconciliation.manage', 'finance', 'Quản lý đối soát; scope chưa xác định trong source', 'critical', 1, 'admin', 'locked'),
    ('pricing.read', 'pricing', 'Đọc cấu hình tỷ giá', 'medium', 0, 'admin', 'locked'),
    ('pricing.config.manage', 'pricing', 'Thay đổi cấu hình tỷ giá', 'critical', 1, 'super_admin', 'locked'),
    ('fees.config.manage', 'fees', 'Quản lý phí; chưa có schema/API', 'critical', 1, 'super_admin', 'locked'),
    ('payment_destinations.manage', 'payments', 'Thay đổi đích nhận tiền; chưa có schema/API', 'critical', 1, 'super_admin', 'locked'),
    ('content.read', 'content', 'Đọc nội dung CMS; chưa có schema/API', 'medium', 0, 'admin', 'locked'),
    ('content.publish', 'content', 'Xuất bản nội dung; chưa có schema/API', 'high', 1, 'admin', 'locked'),
    ('content.manage', 'content', 'Quản lý nội dung CMS; chưa có schema/API', 'high', 1, 'admin', 'locked'),
    ('support.read', 'support', 'Đọc yêu cầu hỗ trợ; chưa có schema/API', 'high', 0, 'admin', 'locked'),
    ('support.assign', 'support', 'Phân công yêu cầu hỗ trợ; chưa có schema/API', 'medium', 0, 'admin', 'locked'),
    ('support.resolve', 'support', 'Giải quyết yêu cầu hỗ trợ; chưa có schema/API', 'high', 1, 'admin', 'locked'),
    ('reports.read', 'reports', 'Đọc báo cáo; chưa có reporting API', 'medium', 0, 'admin', 'locked'),
    ('admin.grants.read', 'admin_governance', 'Đọc quyền Admin', 'critical', 1, 'super_admin', 'locked'),
    ('admin.grants.manage', 'admin_governance', 'Quản lý quyền Admin', 'critical', 1, 'super_admin', 'locked'),
    ('security.audit.read', 'security', 'Đọc nhật ký đặc quyền', 'critical', 1, 'super_admin', 'locked'),
    ('security.config.manage', 'security', 'Thay đổi cấu hình bảo mật', 'critical', 1, 'super_admin', 'locked'),
    ('ai.admin.use', 'ai', 'Dùng AI Admin; chưa có API dựng quyền từ D1', 'high', 1, 'admin', 'locked');

INSERT INTO permission_scope_types (permission_code, scope_type) VALUES
    ('members.read', 'global'),
    ('members.read', 'user'),
    ('members.status.manage', 'user'),
    ('seller_applications.read', 'global'),
    ('seller_applications.read', 'seller_application'),
    ('seller_applications.review', 'global'),
    ('seller_applications.review', 'seller_application'),
    ('shops.read', 'global'),
    ('shops.read', 'shop'),
    ('shops.status.manage', 'global'),
    ('shops.status.manage', 'shop'),
    ('products.read', 'global'),
    ('products.read', 'product'),
    ('products.read', 'shop'),
    ('products.moderate', 'product'),
    ('products.moderate', 'shop'),
    ('categories.manage', 'global'),
    ('inventory.read', 'product'),
    ('inventory.read', 'shop'),
    ('inventory.adjust', 'product'),
    ('inventory.adjust', 'shop'),
    ('pricing.read', 'global'),
    ('pricing.config.manage', 'global'),
    ('fees.config.manage', 'global'),
    ('payment_destinations.manage', 'global'),
    ('admin.grants.read', 'global'),
    ('admin.grants.manage', 'global'),
    ('security.audit.read', 'global'),
    ('security.config.manage', 'global');

ALTER TABLE users
ADD COLUMN admin_grants_epoch INTEGER NOT NULL DEFAULT 0
    CHECK (admin_grants_epoch >= 0);

CREATE TRIGGER IF NOT EXISTS trg_users_invalidate_admin_grants
AFTER UPDATE OF status, email_verified ON users
WHEN (OLD.status = 'active' AND NEW.status <> 'active')
  OR (OLD.email_verified = 1 AND NEW.email_verified = 0)
BEGIN
    UPDATE users
    SET admin_grants_epoch = admin_grants_epoch + 1
    WHERE id = NEW.id;

    UPDATE user_roles
    SET status = 'revoked'
    WHERE user_id = NEW.id
      AND role_id IN ('role_admin', 'role_super_admin')
      AND status = 'active';

    INSERT INTO privileged_operation_audit_logs (
        operation_id,
        target_user_id,
        action_code,
        before_state,
        after_state,
        reason,
        approval_reference,
        source,
        outcome
    )
    VALUES (
        'account-admin-access-invalidated:' || NEW.id || ':' ||
            (OLD.admin_grants_epoch + 1),
        NEW.id,
        'admin.account_access.invalidated',
        json_object(
            'status', OLD.status,
            'emailVerified', OLD.email_verified,
            'adminGrantEpoch', OLD.admin_grants_epoch
        ),
        json_object(
            'status', NEW.status,
            'emailVerified', NEW.email_verified,
            'adminGrantEpoch', OLD.admin_grants_epoch + 1
        ),
        'Tài khoản không còn active hoặc email chưa xác minh.',
        'admin-grants-epoch:' || (OLD.admin_grants_epoch + 1),
        'database_trigger',
        'success'
    );
END;

CREATE TABLE IF NOT EXISTS admin_grant_requests (
    id TEXT PRIMARY KEY,
    target_user_id TEXT NOT NULL,
    requested_by_user_id TEXT NOT NULL,
    permission_code TEXT NOT NULL,
    scope_type TEXT NOT NULL,
    scope_id TEXT,
    scope_key TEXT NOT NULL,
    requested_expires_at TEXT NOT NULL,
    reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 10 AND 2000),
    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),
    operation_id TEXT NOT NULL UNIQUE,
    environment_alias TEXT NOT NULL
        CHECK (environment_alias IN ('local', 'staging', 'production')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    decided_by_user_id TEXT,
    decided_at TEXT,
    decision_operation_id TEXT UNIQUE,
    decision_reason TEXT,
    FOREIGN KEY (target_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (requested_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (permission_code, scope_type)
        REFERENCES permission_scope_types(permission_code, scope_type)
        ON DELETE RESTRICT,
    FOREIGN KEY (decided_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        (scope_type = 'global' AND scope_id IS NULL AND scope_key = '*')
        OR
        (
            scope_type <> 'global'
            AND scope_id IS NOT NULL
            AND length(trim(scope_id)) > 0
            AND scope_id = trim(scope_id)
            AND scope_key = scope_id
        )
    ),
    CHECK (
        (status = 'pending'
            AND decided_by_user_id IS NULL
            AND decided_at IS NULL
            AND decision_operation_id IS NULL
            AND decision_reason IS NULL)
        OR
        (status IN ('approved', 'rejected')
            AND decided_by_user_id IS NOT NULL
            AND decided_at IS NOT NULL
            AND decision_operation_id IS NOT NULL
            AND decision_reason IS NOT NULL)
    ),
    CHECK (julianday(requested_expires_at) IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_admin_grant_requests_status
ON admin_grant_requests(status, created_at);

CREATE INDEX IF NOT EXISTS idx_admin_grant_requests_requester
ON admin_grant_requests(requested_by_user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_admin_grant_requests_target
ON admin_grant_requests(target_user_id, status);

CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_grant_request_pending_scope
ON admin_grant_requests(
    target_user_id,
    permission_code,
    scope_type,
    scope_key
)
WHERE status = 'pending';

CREATE TABLE IF NOT EXISTS admin_permission_grants (
    id TEXT PRIMARY KEY,
    target_user_id TEXT NOT NULL,
    permission_code TEXT NOT NULL,
    scope_type TEXT NOT NULL,
    scope_id TEXT,
    scope_key TEXT NOT NULL,
    account_grant_epoch INTEGER NOT NULL CHECK (account_grant_epoch >= 0),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'revoked', 'expired', 'suspended')),
    granted_by_user_id TEXT NOT NULL,
    granted_at TEXT NOT NULL,
    starts_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 10 AND 2000),
    approval_reason TEXT NOT NULL
        CHECK (length(trim(approval_reason)) BETWEEN 10 AND 2000),
    source_request_id TEXT NOT NULL UNIQUE,
    operation_id TEXT NOT NULL UNIQUE,
    environment_alias TEXT NOT NULL
        CHECK (environment_alias IN ('local', 'staging', 'production')),
    status_changed_by_user_id TEXT,
    status_changed_at TEXT,
    status_reason TEXT,
    status_operation_id TEXT NOT NULL UNIQUE,
    status_environment_alias TEXT
        CHECK (
            status_environment_alias IS NULL
            OR status_environment_alias IN ('local', 'staging', 'production')
        ),
    FOREIGN KEY (target_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (permission_code, scope_type)
        REFERENCES permission_scope_types(permission_code, scope_type)
        ON DELETE RESTRICT,
    FOREIGN KEY (granted_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (source_request_id)
        REFERENCES admin_grant_requests(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (status_changed_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        (scope_type = 'global' AND scope_id IS NULL AND scope_key = '*')
        OR
        (
            scope_type <> 'global'
            AND scope_id IS NOT NULL
            AND length(trim(scope_id)) > 0
            AND scope_id = trim(scope_id)
            AND scope_key = scope_id
        )
    ),
    CHECK (
        julianday(starts_at) IS NOT NULL
        AND julianday(expires_at) IS NOT NULL
        AND julianday(expires_at) > julianday(starts_at)
    ),
    CHECK (
        (status = 'active'
            AND status_changed_at IS NULL
            AND status_changed_by_user_id IS NULL
            AND status_reason IS NULL
            AND status_environment_alias IS NULL)
        OR
        (status <> 'active'
            AND status_changed_at IS NOT NULL
            AND status_reason IS NOT NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_admin_permission_grants_target
ON admin_permission_grants(target_user_id, status, expires_at);

CREATE INDEX IF NOT EXISTS idx_admin_permission_grants_permission
ON admin_permission_grants(permission_code, status, expires_at);

CREATE INDEX IF NOT EXISTS idx_admin_permission_grants_scope
ON admin_permission_grants(scope_type, scope_id, status);

CREATE INDEX IF NOT EXISTS idx_admin_permission_grants_expiry
ON admin_permission_grants(expires_at, status);

CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_permission_grant_active_scope
ON admin_permission_grants(
    target_user_id,
    permission_code,
    scope_type,
    scope_key
)
WHERE status = 'active';

CREATE TABLE IF NOT EXISTS admin_approval_records (
    id TEXT PRIMARY KEY,
    request_id TEXT NOT NULL UNIQUE,
    approver_user_id TEXT NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('approved', 'rejected')),
    reason TEXT NOT NULL CHECK (length(trim(reason)) BETWEEN 10 AND 2000),
    operation_id TEXT NOT NULL UNIQUE,
    new_grant_id TEXT UNIQUE,
    approval_reference TEXT NOT NULL,
    environment_alias TEXT NOT NULL
        CHECK (environment_alias IN ('local', 'staging', 'production')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id)
        REFERENCES admin_grant_requests(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (approver_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (new_grant_id)
        REFERENCES admin_permission_grants(id)
        ON DELETE RESTRICT,
    CHECK (
        (decision = 'approved' AND new_grant_id IS NOT NULL)
        OR
        (decision = 'rejected' AND new_grant_id IS NULL)
    )
);

CREATE INDEX IF NOT EXISTS idx_admin_approval_records_approver
ON admin_approval_records(approver_user_id, created_at);

CREATE TABLE IF NOT EXISTS privileged_operation_audit_logs (
    operation_id TEXT PRIMARY KEY,
    actor_user_id TEXT,
    target_user_id TEXT NOT NULL,
    approver_user_id TEXT,
    action_code TEXT NOT NULL,
    permission_code TEXT,
    scope_type TEXT,
    scope_id TEXT,
    scope_key TEXT,
    before_state TEXT,
    after_state TEXT,
    reason TEXT NOT NULL,
    approval_reference TEXT,
    environment_alias TEXT
        CHECK (
            environment_alias IS NULL
            OR environment_alias IN ('local', 'staging', 'production')
        ),
    source TEXT NOT NULL CHECK (source IN ('application', 'database_trigger')),
    outcome TEXT NOT NULL CHECK (outcome IN ('success', 'denied')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (actor_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (target_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (approver_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (permission_code)
        REFERENCES permission_catalog(permission_code)
        ON DELETE RESTRICT,
    CHECK (
        (scope_type IS NULL AND scope_id IS NULL AND scope_key IS NULL)
        OR
        (
            scope_type = 'global'
            AND scope_id IS NULL
            AND scope_key = '*'
        )
        OR
        (
            scope_type IS NOT NULL
            AND scope_type <> 'global'
            AND scope_id IS NOT NULL
            AND length(trim(scope_id)) > 0
            AND scope_id = trim(scope_id)
            AND scope_key = scope_id
        )
    )
);

CREATE INDEX IF NOT EXISTS idx_privileged_audit_actor
ON privileged_operation_audit_logs(actor_user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_privileged_audit_target
ON privileged_operation_audit_logs(target_user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_privileged_audit_action
ON privileged_operation_audit_logs(action_code, created_at);

CREATE TRIGGER IF NOT EXISTS trg_admin_grant_request_validate
BEFORE INSERT ON admin_grant_requests
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM users requester
        JOIN users target ON target.id = NEW.target_user_id
        WHERE requester.id = NEW.requested_by_user_id
          AND requester.status = 'active'
          AND requester.email_verified = 1
          AND target.status = 'active'
          AND target.email_verified = 1
          AND NOT EXISTS (
              SELECT 1
              FROM user_roles super_role
              JOIN roles super_role_def ON super_role_def.id = super_role.role_id
              WHERE super_role.user_id = target.id
                AND super_role_def.role_code = 'super_admin'
                AND super_role.status = 'active'
          )
    ) THEN RAISE(ABORT, 'grant_request_target_or_requester_inactive') END;

    SELECT CASE WHEN NEW.requested_by_user_id <> NEW.target_user_id
      AND NOT (
        EXISTS (
            SELECT 1
            FROM user_roles super_role
            JOIN roles super_role_def
              ON super_role_def.id = super_role.role_id
            WHERE super_role.user_id = NEW.requested_by_user_id
              AND super_role_def.role_code = 'super_admin'
              AND super_role.status = 'active'
              AND super_role.expires_at IS NULL
        )
        OR EXISTS (
            SELECT 1
            FROM user_roles admin_role
            JOIN roles admin_role_def
              ON admin_role_def.id = admin_role.role_id
            WHERE admin_role.user_id = NEW.requested_by_user_id
              AND admin_role_def.role_code = 'admin'
              AND admin_role.status = 'active'
              AND (
                  admin_role.expires_at IS NULL
                  OR julianday(admin_role.expires_at) > julianday('now')
              )
              AND EXISTS (
                  SELECT 1
                  FROM admin_permission_grants active_grant
                  JOIN permission_catalog active_permission
                    ON active_permission.permission_code =
                       active_grant.permission_code
                  JOIN users grant_user
                    ON grant_user.id = active_grant.target_user_id
                  WHERE active_grant.target_user_id = admin_role.user_id
                    AND active_grant.status = 'active'
                    AND active_permission.availability = 'enabled'
                    AND active_grant.account_grant_epoch =
                        grant_user.admin_grants_epoch
                    AND julianday(active_grant.starts_at) <= julianday('now')
                    AND julianday(active_grant.expires_at) > julianday('now')
              )
        )
      ) THEN RAISE(ABORT, 'grant_request_nomination_requires_active_admin') END;

    SELECT CASE WHEN julianday(NEW.requested_expires_at) <= julianday('now')
      THEN RAISE(ABORT, 'grant_request_expiry_must_be_future') END;

    SELECT CASE WHEN NEW.scope_type = 'user'
      AND NOT EXISTS (SELECT 1 FROM users WHERE id = NEW.scope_id)
      THEN RAISE(ABORT, 'grant_request_user_scope_not_found') END;

    SELECT CASE WHEN NEW.scope_type = 'seller_application'
      AND NOT EXISTS (SELECT 1 FROM seller_applications WHERE id = NEW.scope_id)
      THEN RAISE(ABORT, 'grant_request_application_scope_not_found') END;

    SELECT CASE WHEN NEW.scope_type = 'shop'
      AND NOT EXISTS (SELECT 1 FROM shops WHERE id = NEW.scope_id)
      THEN RAISE(ABORT, 'grant_request_shop_scope_not_found') END;

    SELECT CASE WHEN NEW.scope_type = 'product'
      AND NOT EXISTS (SELECT 1 FROM products WHERE id = NEW.scope_id)
      THEN RAISE(ABORT, 'grant_request_product_scope_not_found') END;

    SELECT CASE WHEN NEW.scope_type = 'category'
      AND NOT EXISTS (SELECT 1 FROM product_categories WHERE id = NEW.scope_id)
      THEN RAISE(ABORT, 'grant_request_category_scope_not_found') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_grant_request_audit
AFTER INSERT ON admin_grant_requests
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id,
        actor_user_id,
        target_user_id,
        action_code,
        permission_code,
        scope_type,
        scope_id,
        scope_key,
        before_state,
        after_state,
        reason,
        approval_reference,
        environment_alias,
        source,
        outcome
    )
    VALUES (
        NEW.operation_id,
        NEW.requested_by_user_id,
        NEW.target_user_id,
        'admin.grant_request.created',
        NEW.permission_code,
        NEW.scope_type,
        NEW.scope_id,
        NEW.scope_key,
        NULL,
        json_object('status', 'pending', 'expiresAt', NEW.requested_expires_at),
        NEW.reason,
        NEW.id,
        NEW.environment_alias,
        'application',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_approval_validate
BEFORE INSERT ON admin_approval_records
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM admin_grant_requests request
        JOIN users approver ON approver.id = NEW.approver_user_id
        JOIN users target ON target.id = request.target_user_id
        WHERE request.id = NEW.request_id
          AND request.status = 'pending'
          AND approver.status = 'active'
          AND approver.email_verified = 1
          AND target.status = 'active'
          AND target.email_verified = 1
          AND request.target_user_id <> NEW.approver_user_id
          AND EXISTS (
              SELECT 1
              FROM user_roles super_role
              JOIN roles super_role_def ON super_role_def.id = super_role.role_id
              WHERE super_role.user_id = approver.id
                AND super_role_def.role_code = 'super_admin'
                AND super_role.status = 'active'
                AND super_role.expires_at IS NULL
          )
    ) THEN RAISE(ABORT, 'grant_approval_actor_or_request_invalid') END;

    SELECT CASE WHEN NEW.decision = 'approved'
      AND NOT EXISTS (
        SELECT 1
        FROM admin_grant_requests request
        JOIN users target ON target.id = request.target_user_id
        JOIN permission_catalog permission
          ON permission.permission_code = request.permission_code
        WHERE request.id = NEW.request_id
          AND permission.audience = 'admin'
          AND permission.availability = 'enabled'
          AND permission.risk_level IN ('low', 'medium')
          AND permission.requires_step_up = 0
          AND target.admin_grants_epoch >= 0
          AND julianday(request.requested_expires_at) > julianday('now')
          AND NOT EXISTS (
              SELECT 1
              FROM user_roles super_role
              JOIN roles super_role_def ON super_role_def.id = super_role.role_id
              WHERE super_role.user_id = target.id
                AND super_role_def.role_code = 'super_admin'
                AND super_role.status = 'active'
          )
      ) THEN RAISE(ABORT, 'grant_permission_locked_or_sensitive') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_approval_apply
AFTER INSERT ON admin_approval_records
BEGIN
    UPDATE admin_grant_requests
    SET status = NEW.decision,
        decided_by_user_id = NEW.approver_user_id,
        decided_at = NEW.created_at,
        decision_operation_id = NEW.operation_id,
        decision_reason = NEW.reason
    WHERE id = NEW.request_id
      AND status = 'pending';

    UPDATE admin_permission_grants
    SET status = CASE
            WHEN account_grant_epoch <> (
                SELECT admin_grants_epoch FROM users
                WHERE id = target_user_id
            )
              OR julianday(expires_at) <= julianday('now')
                THEN 'expired'
            ELSE 'revoked'
        END,
        status_changed_by_user_id = NEW.approver_user_id,
        status_changed_at = NEW.created_at,
        status_reason = CASE
            WHEN account_grant_epoch <> (
                SELECT admin_grants_epoch FROM users
                WHERE id = target_user_id
            ) THEN 'Tài khoản đã bị khóa hoặc đình chỉ trước khi cấp lại quyền.'
            WHEN julianday(expires_at) <= julianday('now')
                THEN 'Quyền cũ đã hết hạn trước khi cấp lại.'
            ELSE 'Quyền cũ được thay thế bằng grant đã phê duyệt.'
        END,
        status_operation_id = NEW.operation_id || ':replaced:' || id,
        status_environment_alias = NEW.environment_alias
    WHERE status = 'active'
      AND NEW.decision = 'approved'
      AND target_user_id = (
          SELECT target_user_id
          FROM admin_grant_requests
          WHERE id = NEW.request_id
      )
      AND (
          account_grant_epoch <> (
              SELECT admin_grants_epoch FROM users
              WHERE id = target_user_id
          )
          OR julianday(expires_at) <= julianday('now')
          OR (
              permission_code = (
                  SELECT permission_code
                  FROM admin_grant_requests
                  WHERE id = NEW.request_id
              )
              AND scope_type = (
                  SELECT scope_type
                  FROM admin_grant_requests
                  WHERE id = NEW.request_id
              )
              AND scope_key = (
                  SELECT scope_key
                  FROM admin_grant_requests
                  WHERE id = NEW.request_id
              )
          )
      );

    INSERT INTO admin_permission_grants (
        id,
        target_user_id,
        permission_code,
        scope_type,
        scope_id,
        scope_key,
        account_grant_epoch,
        status,
        granted_by_user_id,
        granted_at,
        starts_at,
        expires_at,
        reason,
        approval_reason,
        source_request_id,
        operation_id,
        environment_alias,
        status_operation_id
    )
    SELECT
        NEW.new_grant_id,
        request.target_user_id,
        request.permission_code,
        request.scope_type,
        request.scope_id,
        request.scope_key,
        target.admin_grants_epoch,
        'active',
        NEW.approver_user_id,
        NEW.created_at,
        NEW.created_at,
        request.requested_expires_at,
        request.reason,
        NEW.reason,
        request.id,
        NEW.operation_id,
        NEW.environment_alias,
        NEW.operation_id
    FROM admin_grant_requests request
    JOIN users target ON target.id = request.target_user_id
    WHERE request.id = NEW.request_id
      AND request.status = 'approved'
      AND request.decision_operation_id = NEW.operation_id
      AND NEW.decision = 'approved';
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_approval_audit
AFTER INSERT ON admin_approval_records
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id,
        actor_user_id,
        target_user_id,
        approver_user_id,
        action_code,
        permission_code,
        scope_type,
        scope_id,
        scope_key,
        before_state,
        after_state,
        reason,
        approval_reference,
        environment_alias,
        source,
        outcome
    )
    SELECT
        NEW.operation_id || ':decision',
        NEW.approver_user_id,
        request.target_user_id,
        NEW.approver_user_id,
        'admin.grant_request.' || NEW.decision,
        request.permission_code,
        request.scope_type,
        request.scope_id,
        request.scope_key,
        json_object('status', 'pending'),
        json_object('status', NEW.decision),
        NEW.reason,
        NEW.approval_reference,
        NEW.environment_alias,
        'application',
        'success'
    FROM admin_grant_requests request
    WHERE request.id = NEW.request_id;
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_grant_request_update_validate
BEFORE UPDATE ON admin_grant_requests
BEGIN
    SELECT CASE WHEN
        OLD.status <> 'pending'
        OR NEW.id IS NOT OLD.id
        OR NEW.target_user_id IS NOT OLD.target_user_id
        OR NEW.requested_by_user_id IS NOT OLD.requested_by_user_id
        OR NEW.permission_code IS NOT OLD.permission_code
        OR NEW.scope_type IS NOT OLD.scope_type
        OR NEW.scope_id IS NOT OLD.scope_id
        OR NEW.scope_key IS NOT OLD.scope_key
        OR NEW.requested_expires_at IS NOT OLD.requested_expires_at
        OR NEW.reason IS NOT OLD.reason
        OR NEW.operation_id IS NOT OLD.operation_id
        OR NEW.environment_alias IS NOT OLD.environment_alias
        OR NOT EXISTS (
            SELECT 1
            FROM admin_approval_records approval
            WHERE approval.request_id = OLD.id
              AND approval.approver_user_id = NEW.decided_by_user_id
              AND approval.decision = NEW.status
              AND approval.operation_id = NEW.decision_operation_id
              AND approval.reason = NEW.decision_reason
              AND approval.created_at = NEW.decided_at
        )
      THEN RAISE(ABORT, 'grant_request_decision_requires_approval_record') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_grant_validate
BEFORE INSERT ON admin_permission_grants
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM users target
        JOIN users approver ON approver.id = NEW.granted_by_user_id
        JOIN permission_catalog permission
          ON permission.permission_code = NEW.permission_code
        JOIN admin_grant_requests request
          ON request.id = NEW.source_request_id
        JOIN admin_approval_records approval
          ON approval.request_id = request.id
        WHERE target.id = NEW.target_user_id
          AND target.status = 'active'
          AND target.email_verified = 1
          AND target.admin_grants_epoch = NEW.account_grant_epoch
          AND approver.status = 'active'
          AND approver.email_verified = 1
          AND permission.audience = 'admin'
          AND permission.availability = 'enabled'
          AND permission.risk_level IN ('low', 'medium')
          AND permission.requires_step_up = 0
          AND request.status = 'approved'
          AND request.permission_code = NEW.permission_code
          AND request.scope_type = NEW.scope_type
          AND request.scope_key = NEW.scope_key
          AND approval.decision = 'approved'
          AND approval.approver_user_id = NEW.granted_by_user_id
          AND approval.operation_id = NEW.operation_id
    ) THEN RAISE(ABORT, 'grant_requires_valid_approval') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_grant_apply
AFTER INSERT ON admin_permission_grants
BEGIN
    INSERT INTO user_roles (
        id,
        user_id,
        role_id,
        granted_by,
        granted_at,
        expires_at,
        status
    )
    VALUES (
        'admin-role-' || NEW.target_user_id,
        NEW.target_user_id,
        'role_admin',
        NEW.granted_by_user_id,
        NEW.granted_at,
        NULL,
        'active'
    )
    ON CONFLICT(user_id, role_id) DO UPDATE SET
        granted_by = excluded.granted_by,
        granted_at = excluded.granted_at,
        expires_at = NULL,
        status = 'active';

    INSERT INTO privileged_operation_audit_logs (
        operation_id,
        actor_user_id,
        target_user_id,
        approver_user_id,
        action_code,
        permission_code,
        scope_type,
        scope_id,
        scope_key,
        before_state,
        after_state,
        reason,
        approval_reference,
        environment_alias,
        source,
        outcome
    )
    VALUES (
        NEW.operation_id,
        NEW.granted_by_user_id,
        NEW.target_user_id,
        NEW.granted_by_user_id,
        'admin.permission_grant.approved',
        NEW.permission_code,
        NEW.scope_type,
        NEW.scope_id,
        NEW.scope_key,
        json_object('status', 'absent'),
        json_object(
            'status', NEW.status,
            'accountGrantEpoch', NEW.account_grant_epoch,
            'expiresAt', NEW.expires_at
        ),
        NEW.approval_reason || ' | Request: ' || NEW.reason,
        NEW.source_request_id,
        NEW.environment_alias,
        'application',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_grant_update_validate
BEFORE UPDATE ON admin_permission_grants
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
        OR NEW.target_user_id IS NOT OLD.target_user_id
        OR NEW.permission_code IS NOT OLD.permission_code
        OR NEW.scope_type IS NOT OLD.scope_type
        OR NEW.scope_id IS NOT OLD.scope_id
        OR NEW.scope_key IS NOT OLD.scope_key
        OR NEW.account_grant_epoch IS NOT OLD.account_grant_epoch
        OR NEW.granted_by_user_id IS NOT OLD.granted_by_user_id
        OR NEW.granted_at IS NOT OLD.granted_at
        OR NEW.starts_at IS NOT OLD.starts_at
        OR NEW.expires_at IS NOT OLD.expires_at
        OR NEW.reason IS NOT OLD.reason
        OR NEW.source_request_id IS NOT OLD.source_request_id
        OR NEW.operation_id IS NOT OLD.operation_id
        OR NEW.environment_alias IS NOT OLD.environment_alias
        OR OLD.status <> 'active'
        OR NEW.status NOT IN ('revoked', 'expired', 'suspended')
        OR NEW.status = OLD.status
        OR NEW.status_operation_id IS OLD.status_operation_id
        OR length(trim(COALESCE(NEW.status_reason, ''))) < 10
      THEN RAISE(ABORT, 'grant_history_is_immutable') END;

    SELECT CASE WHEN NEW.status_changed_by_user_id IS NOT NULL
      AND NOT EXISTS (
        SELECT 1
        FROM users actor
        JOIN user_roles super_role ON super_role.user_id = actor.id
        JOIN roles role_def ON role_def.id = super_role.role_id
        WHERE actor.id = NEW.status_changed_by_user_id
          AND actor.status = 'active'
          AND actor.email_verified = 1
          AND role_def.role_code = 'super_admin'
          AND super_role.status = 'active'
          AND super_role.expires_at IS NULL
      ) THEN RAISE(ABORT, 'grant_status_change_requires_super_admin') END;

    SELECT CASE WHEN NEW.status_changed_by_user_id IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM users target
        WHERE target.id = NEW.target_user_id
          AND (
              target.status <> 'active'
              OR target.email_verified = 0
          )
      ) THEN RAISE(ABORT, 'system_grant_suspension_requires_inactive_account') END;

    SELECT CASE WHEN NEW.status_changed_by_user_id IS NOT NULL
      AND (
          NEW.status_environment_alias IS NULL
          OR NEW.status_environment_alias NOT IN ('local', 'staging', 'production')
      ) THEN RAISE(ABORT, 'grant_status_environment_required') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_grant_status_audit
AFTER UPDATE OF status ON admin_permission_grants
WHEN OLD.status = 'active'
 AND NEW.status IN ('revoked', 'expired', 'suspended')
BEGIN
    UPDATE user_roles
    SET status = 'revoked'
    WHERE user_id = NEW.target_user_id
      AND role_id = 'role_admin'
      AND status = 'active'
      AND NOT EXISTS (
          SELECT 1
          FROM admin_permission_grants remaining
          JOIN permission_catalog permission
            ON permission.permission_code = remaining.permission_code
          JOIN users target ON target.id = remaining.target_user_id
          WHERE remaining.target_user_id = NEW.target_user_id
            AND remaining.status = 'active'
            AND permission.availability = 'enabled'
            AND remaining.account_grant_epoch = target.admin_grants_epoch
            AND julianday(remaining.starts_at) <= julianday('now')
            AND julianday(remaining.expires_at) > julianday('now')
      );

    INSERT INTO privileged_operation_audit_logs (
        operation_id,
        actor_user_id,
        target_user_id,
        action_code,
        permission_code,
        scope_type,
        scope_id,
        scope_key,
        before_state,
        after_state,
        reason,
        approval_reference,
        environment_alias,
        source,
        outcome
    )
    VALUES (
        NEW.status_operation_id,
        NEW.status_changed_by_user_id,
        NEW.target_user_id,
        CASE NEW.status
            WHEN 'revoked' THEN 'admin.permission_grant.revoked'
            WHEN 'expired' THEN 'admin.permission_grant.expired'
            ELSE 'admin.permission_grant.suspended'
        END,
        NEW.permission_code,
        NEW.scope_type,
        NEW.scope_id,
        NEW.scope_key,
        json_object('status', OLD.status),
        json_object('status', NEW.status),
        NEW.status_reason,
        NEW.source_request_id,
        NEW.status_environment_alias,
        CASE
            WHEN NEW.status_changed_by_user_id IS NULL
                THEN 'database_trigger'
            ELSE 'application'
        END,
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_grants_no_delete
BEFORE DELETE ON admin_permission_grants
BEGIN
    SELECT RAISE(ABORT, 'admin_grant_history_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_grant_requests_no_delete
BEFORE DELETE ON admin_grant_requests
BEGIN
    SELECT RAISE(ABORT, 'admin_grant_request_history_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_approval_records_no_update
BEFORE UPDATE ON admin_approval_records
BEGIN
    SELECT RAISE(ABORT, 'admin_approval_history_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_admin_approval_records_no_delete
BEFORE DELETE ON admin_approval_records
BEGIN
    SELECT RAISE(ABORT, 'admin_approval_history_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_privileged_audit_no_update
BEFORE UPDATE ON privileged_operation_audit_logs
BEGIN
    SELECT RAISE(ABORT, 'privileged_audit_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_privileged_audit_no_delete
BEFORE DELETE ON privileged_operation_audit_logs
BEGIN
    SELECT RAISE(ABORT, 'privileged_audit_is_append_only');
END;

-- END MIGRATION 0004
