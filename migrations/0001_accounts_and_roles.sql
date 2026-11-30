
-- =========================================================
-- PI MARKET CONG DONG
-- MIGRATION 0001: ACCOUNTS AND ROLES
-- Cloudflare D1 / SQLite
-- =========================================================

PRAGMA foreign_keys = ON;

-- 1. TAI KHOAN NGUOI DUNG
CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    avatar_url TEXT,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN (
            'pending_verification',
            'active',
            'suspended',
            'locked',
            'deleted'
        )),
    email_verified INTEGER NOT NULL DEFAULT 0
        CHECK (email_verified IN (0, 1)),
    phone_verified INTEGER NOT NULL DEFAULT 0
        CHECK (phone_verified IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_login_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_users_status
ON users(status);

CREATE INDEX IF NOT EXISTS idx_users_created_at
ON users(created_at);

-- 2. PHUONG THUC DANG NHAP
CREATE TABLE IF NOT EXISTS user_auth_methods (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    provider TEXT NOT NULL
        CHECK (provider IN (
            'pi',
            'google',
            'email',
            'phone'
        )),
    provider_user_id TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    password_hash TEXT,
    is_primary INTEGER NOT NULL DEFAULT 0
        CHECK (is_primary IN (0, 1)),
    verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    UNIQUE(provider, provider_user_id)
);

CREATE INDEX IF NOT EXISTS idx_auth_methods_user
ON user_auth_methods(user_id);

CREATE INDEX IF NOT EXISTS idx_auth_methods_email
ON user_auth_methods(email);

CREATE INDEX IF NOT EXISTS idx_auth_methods_phone
ON user_auth_methods(phone);

-- 3. VAI TRO TAI KHOAN
CREATE TABLE IF NOT EXISTS roles (
    id TEXT PRIMARY KEY,
    role_code TEXT NOT NULL UNIQUE,
    role_name TEXT NOT NULL,
    description TEXT,
    is_system_role INTEGER NOT NULL DEFAULT 1
        CHECK (is_system_role IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 4. GAN VAI TRO CHO NGUOI DUNG
CREATE TABLE IF NOT EXISTS user_roles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    role_id TEXT NOT NULL,
    granted_by TEXT,
    granted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TEXT,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'revoked', 'expired')),

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (role_id)
        REFERENCES roles(id),

    FOREIGN KEY (granted_by)
        REFERENCES users(id),

    UNIQUE(user_id, role_id)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user
ON user_roles(user_id, status);

CREATE INDEX IF NOT EXISTS idx_user_roles_role
ON user_roles(role_id, status);

-- 5. YEU CAU KHOI PHUC MAT KHAU
CREATE TABLE IF NOT EXISTS password_reset_requests (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    auth_method_id TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    request_ip TEXT,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (auth_method_id)
        REFERENCES user_auth_methods(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_password_reset_user
ON password_reset_requests(user_id);

CREATE INDEX IF NOT EXISTS idx_password_reset_expiry
ON password_reset_requests(expires_at);

-- 6. MA XAC MINH OTP
CREATE TABLE IF NOT EXISTS verification_codes (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    destination TEXT NOT NULL,
    verification_type TEXT NOT NULL
        CHECK (verification_type IN (
            'email',
            'phone',
            'password_reset',
            'account_verification'
        )),
    code_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    verified_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_verification_destination
ON verification_codes(destination, verification_type);

-- 7. PHIEN DANG NHAP
CREATE TABLE IF NOT EXISTS user_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    session_token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_seen_at TEXT,
    ip_address TEXT,
    user_agent TEXT,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user
ON user_sessions(user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_expiry
ON user_sessions(expires_at);

-- 8. NHAT KY BAO MAT
CREATE TABLE IF NOT EXISTS security_audit_logs (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    event_type TEXT NOT NULL,
    description TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_security_logs_user
ON security_audit_logs(user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_security_logs_event
ON security_audit_logs(event_type, created_at);

-- 9. CAC VAI TRO HE THONG BAN DAU
INSERT OR IGNORE INTO roles
(id, role_code, role_name, description)
VALUES
('role_customer', 'customer', 'Khách hàng',
 'Được mua hàng và quản lý đơn hàng cá nhân'),

('role_seller_pending', 'seller_pending', 'Người bán chờ duyệt',
 'Đã gửi yêu cầu trở thành người bán'),

('role_seller', 'seller', 'Người bán',
 'Quản lý gian hàng, sản phẩm và đơn hàng của mình'),

('role_admin', 'admin', 'Quản trị viên',
 'Quản lý các chức năng được Super Admin phân quyền'),

('role_super_admin', 'super_admin', 'Super Admin',
 'Quản trị toàn bộ hệ thống Pi Market Cộng Đồng');

-- =========================================================
-- END MIGRATION 0001
-- =========================================================
