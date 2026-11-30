
-- =========================================================
-- PI MARKET CONG DONG
-- MIGRATION 0002: SELLERS AND SHOPS
-- Cloudflare D1 / SQLite
-- =========================================================

PRAGMA foreign_keys = ON;

-- 1. HO SO DANG KY NGUOI BAN
CREATE TABLE IF NOT EXISTS seller_applications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    applicant_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    identity_number TEXT,
    business_type TEXT NOT NULL DEFAULT 'individual'
        CHECK (business_type IN (
            'individual',
            'household_business',
            'company',
            'cooperative'
        )),
    business_name TEXT,
    tax_code TEXT,
    description TEXT,
    application_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (application_status IN (
            'pending',
            'under_review',
            'approved',
            'rejected',
            'withdrawn'
        )),
    submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TEXT,
    reviewed_by TEXT,
    rejection_reason TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id),

    FOREIGN KEY (reviewed_by)
        REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_seller_applications_user
ON seller_applications(user_id);

CREATE INDEX IF NOT EXISTS idx_seller_applications_status
ON seller_applications(application_status, submitted_at);

-- 2. THONG TIN GIAN HANG
CREATE TABLE IF NOT EXISTS shops (
    id TEXT PRIMARY KEY,
    owner_user_id TEXT NOT NULL UNIQUE,
    application_id TEXT NOT NULL UNIQUE,
    shop_name TEXT NOT NULL,
    shop_slug TEXT NOT NULL UNIQUE,
    shop_logo_url TEXT,
    shop_banner_url TEXT,
    shop_description TEXT,
    business_type TEXT NOT NULL DEFAULT 'individual'
        CHECK (business_type IN (
            'individual',
            'household_business',
            'company',
            'cooperative'
        )),
    contact_name TEXT NOT NULL,
    contact_phone TEXT NOT NULL,
    contact_email TEXT,
    country TEXT NOT NULL DEFAULT 'Vietnam',
    province TEXT NOT NULL,
    district TEXT,
    ward TEXT,
    street_address TEXT NOT NULL,
    postal_code TEXT,
    shop_status TEXT NOT NULL DEFAULT 'active'
        CHECK (shop_status IN (
            'active',
            'paused',
            'suspended',
            'closed'
        )),
    approved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (owner_user_id)
        REFERENCES users(id),

    FOREIGN KEY (application_id)
        REFERENCES seller_applications(id)
);

CREATE INDEX IF NOT EXISTS idx_shops_owner
ON shops(owner_user_id);

CREATE INDEX IF NOT EXISTS idx_shops_status
ON shops(shop_status);

CREATE INDEX IF NOT EXISTS idx_shops_location
ON shops(province, district, ward);

-- 3. LICH SU XET DUYET HO SO NGUOI BAN
CREATE TABLE IF NOT EXISTS seller_application_reviews (
    id TEXT PRIMARY KEY,
    application_id TEXT NOT NULL,
    reviewer_user_id TEXT NOT NULL,
    action TEXT NOT NULL
        CHECK (action IN (
            'submitted',
            'under_review',
            'approved',
            'rejected',
            'withdrawn',
            'reopened'
        )),
    review_note TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (application_id)
        REFERENCES seller_applications(id),

    FOREIGN KEY (reviewer_user_id)
        REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_seller_reviews_application
ON seller_application_reviews(application_id, created_at);

-- 4. LICH SU TRANG THAI GIAN HANG
CREATE TABLE IF NOT EXISTS shop_status_history (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL,
    old_status TEXT,
    new_status TEXT NOT NULL,
    changed_by TEXT NOT NULL,
    reason TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (shop_id)
        REFERENCES shops(id),

    FOREIGN KEY (changed_by)
        REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_shop_status_history
ON shop_status_history(shop_id, created_at);

-- 5. DIA CHI KHO HANG VA DIA CHI LAY HANG
CREATE TABLE IF NOT EXISTS shop_addresses (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL,
    address_type TEXT NOT NULL
        CHECK (address_type IN (
            'warehouse',
            'pickup',
            'return',
            'business'
        )),
    recipient_name TEXT NOT NULL,
    recipient_phone TEXT NOT NULL,
    province TEXT NOT NULL,
    district TEXT,
    ward TEXT,
    street_address TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0
        CHECK (is_default IN (0, 1)),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive')),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (shop_id)
        REFERENCES shops(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_shop_addresses_shop
ON shop_addresses(shop_id, address_type);

-- 6. THONG TIN HO SO PHAP LY NGUOI BAN
CREATE TABLE IF NOT EXISTS seller_legal_documents (
    id TEXT PRIMARY KEY,
    application_id TEXT NOT NULL,
    document_type TEXT NOT NULL
        CHECK (document_type IN (
            'identity_document',
            'business_registration',
            'tax_document',
            'other'
        )),
    document_name TEXT NOT NULL,
    storage_key TEXT NOT NULL,
    verification_status TEXT NOT NULL DEFAULT 'pending'
        CHECK (verification_status IN (
            'pending',
            'verified',
            'rejected'
        )),
    verified_by TEXT,
    verified_at TEXT,
    rejection_reason TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (application_id)
        REFERENCES seller_applications(id),

    FOREIGN KEY (verified_by)
        REFERENCES users(id)
);

CREATE INDEX IF NOT EXISTS idx_seller_documents_application
ON seller_legal_documents(application_id);

-- 7. PHAN QUYEN NHAN VIEN GIAN HANG
CREATE TABLE IF NOT EXISTS shop_staff (
    id TEXT PRIMARY KEY,
    shop_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    staff_role TEXT NOT NULL DEFAULT 'staff'
        CHECK (staff_role IN (
            'manager',
            'staff',
            'order_manager',
            'product_manager'
        )),
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('pending', 'active', 'revoked')),
    invited_by TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (shop_id)
        REFERENCES shops(id)
        ON DELETE CASCADE,

    FOREIGN KEY (user_id)
        REFERENCES users(id),

    FOREIGN KEY (invited_by)
        REFERENCES users(id),

    UNIQUE(shop_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_shop_staff_shop
ON shop_staff(shop_id, status);

CREATE INDEX IF NOT EXISTS idx_shop_staff_user
ON shop_staff(user_id, status);

-- =========================================================
-- END MIGRATION 0002
-- =========================================================
