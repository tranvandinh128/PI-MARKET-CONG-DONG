export interface SellerShopProfile {
    id: string;
    shop_name: string;
    shop_slug: string;
    shop_description: string | null;
    shop_status: string;
    updated_at: string;
}

export interface UpdateSellerShopProfileInput {
    shopName: string;
    shopDescription: string | null;
}

interface ShopRecord extends SellerShopProfile {}

interface MutationResult {
    meta: {
        changes: number;
    };
}

export class SellerShopProfileError extends Error {
    readonly code: "invalid_input" | "no_active_shop";

    constructor(
        message: string,
        code: "invalid_input" | "no_active_shop",
    ) {
        super(message);
        this.name = "SellerShopProfileError";
        this.code = code;
    }
}

function normalizeProfile(
    input: UpdateSellerShopProfileInput,
): UpdateSellerShopProfileInput {
    const shopName = input.shopName.trim();
    const shopDescription = input.shopDescription?.trim() || null;

    if (shopName.length < 2 || shopName.length > 120) {
        throw new SellerShopProfileError(
            "Tên gian hàng phải từ 2 đến 120 ký tự.",
            "invalid_input",
        );
    }

    if (shopDescription && shopDescription.length > 1500) {
        throw new SellerShopProfileError(
            "Mô tả gian hàng không được vượt quá 1500 ký tự.",
            "invalid_input",
        );
    }

    return { shopName, shopDescription };
}

export async function getOwnSellerShopProfile(
    db: D1Database,
    userId: string,
): Promise<SellerShopProfile> {
    const shop = await db
        .prepare(
            `SELECT s.id, s.shop_name, s.shop_slug,
                    s.shop_description, s.shop_status, s.updated_at
             FROM shops s
             INNER JOIN users u
                ON u.id = s.owner_user_id
               AND u.status = 'active'
               AND u.email_verified = 1
             INNER JOIN user_roles ur
                ON ur.user_id = u.id
               AND ur.role_id = 'role_seller'
               AND ur.status = 'active'
               AND (
                    ur.expires_at IS NULL
                    OR julianday(ur.expires_at) > julianday('now')
               )
             WHERE s.owner_user_id = ?
               AND s.shop_status = 'active'
             LIMIT 1`,
        )
        .bind(userId)
        .first<ShopRecord>();

    if (!shop) {
        throw new SellerShopProfileError(
            "Tài khoản chưa có gian hàng đang hoạt động.",
            "no_active_shop",
        );
    }

    return shop;
}

export async function updateOwnSellerShopProfile(
    db: D1Database,
    userId: string,
    input: UpdateSellerShopProfileInput,
): Promise<void> {
    const normalized = normalizeProfile(input);
    const currentShop = await getOwnSellerShopProfile(db, userId);

    const result = await db
        .prepare(
            `UPDATE shops
             SET shop_name = ?,
                 shop_description = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?
               AND owner_user_id = ?
               AND shop_status = 'active'
               AND EXISTS (
                    SELECT 1
                    FROM users u
                    INNER JOIN user_roles ur
                        ON ur.user_id = u.id
                       AND ur.role_id = 'role_seller'
                       AND ur.status = 'active'
                       AND (
                            ur.expires_at IS NULL
                            OR julianday(ur.expires_at) > julianday('now')
                       )
                    WHERE u.id = shops.owner_user_id
                      AND u.status = 'active'
                      AND u.email_verified = 1
               )`,
        )
        .bind(
            normalized.shopName,
            normalized.shopDescription,
            currentShop.id,
            userId,
        )
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new SellerShopProfileError(
            "Tài khoản hoặc gian hàng không còn đủ điều kiện hoạt động.",
            "no_active_shop",
        );
    }
}


export interface SellerShopSetupContext {
    application_id: string;
    applicant_name: string;
    phone: string;
    email: string | null;
    business_type: string;
    business_name: string | null;
}

export interface CreateSellerShopInput {
    shopName: string;
    province: string;
    district: string | null;
    ward: string | null;
    streetAddress: string;
    shopDescription: string | null;
}

function normalizeShopSetup(input: CreateSellerShopInput): CreateSellerShopInput {
    const shopName = input.shopName.trim();
    const province = input.province.trim();
    const district = input.district?.trim() || null;
    const ward = input.ward?.trim() || null;
    const streetAddress = input.streetAddress.trim();
    const shopDescription = input.shopDescription?.trim() || null;
    if (shopName.length < 2 || shopName.length > 120) {
        throw new SellerShopProfileError("Tên gian hàng phải từ 2 đến 120 ký tự.", "invalid_input");
    }
    if (province.length < 2 || province.length > 120) {
        throw new SellerShopProfileError("Vui lòng nhập tỉnh/thành phố hợp lệ.", "invalid_input");
    }
    if (streetAddress.length < 5 || streetAddress.length > 250) {
        throw new SellerShopProfileError("Địa chỉ cụ thể phải từ 5 đến 250 ký tự.", "invalid_input");
    }
    if ((district?.length ?? 0) > 120 || (ward?.length ?? 0) > 120 || (shopDescription?.length ?? 0) > 1500) {
        throw new SellerShopProfileError("Thông tin địa chỉ hoặc mô tả vượt quá giới hạn cho phép.", "invalid_input");
    }
    return { shopName, province, district, ward, streetAddress, shopDescription };
}

export async function getOwnSellerShopSetupContext(
    db: D1Database,
    userId: string,
): Promise<SellerShopSetupContext | null> {
    return db.prepare(
        `SELECT a.id AS application_id, a.applicant_name, a.phone, a.email,
                a.business_type, a.business_name
         FROM seller_applications a
         INNER JOIN users u ON u.id = a.user_id
           AND u.status = 'active' AND u.email_verified = 1
         INNER JOIN user_roles ur ON ur.user_id = u.id
           AND ur.role_id = 'role_seller' AND ur.status = 'active'
           AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
         WHERE a.user_id = ? AND a.application_status = 'approved'
           AND NOT EXISTS (SELECT 1 FROM shops s WHERE s.owner_user_id = a.user_id)
         ORDER BY a.reviewed_at DESC, a.submitted_at DESC
         LIMIT 1`,
    ).bind(userId).first<SellerShopSetupContext>();
}

export async function createOwnSellerShop(
    db: D1Database,
    userId: string,
    input: CreateSellerShopInput,
): Promise<void> {
    const normalized = normalizeShopSetup(input);
    const setup = await getOwnSellerShopSetupContext(db, userId);
    if (!setup) {
        throw new SellerShopProfileError(
            "Không tìm thấy hồ sơ đã được duyệt đủ điều kiện tạo gian hàng. Vui lòng tải lại trang hoặc liên hệ quản trị viên.",
            "no_active_shop",
        );
    }

    const shopId = crypto.randomUUID();
    const historyId = crypto.randomUUID();
    const addressId = crypto.randomUUID();
    const slugBase = normalized.shopName
        .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase().replace(/đ/g, "d")
        .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
        .slice(0, 70) || "gian-hang";
    const shopSlug = `${slugBase}-${crypto.randomUUID().slice(0, 8)}`;

    const results = await db.batch([
        db.prepare(
            `INSERT INTO shops (
                id, owner_user_id, application_id, shop_name, shop_slug,
                shop_description, business_type, contact_name, contact_phone,
                contact_email, country, province, district, ward, street_address,
                shop_status, approved_at
             )
             SELECT ?, a.user_id, a.id, ?, ?, ?, a.business_type,
                    a.applicant_name, a.phone, a.email, 'Vietnam', ?, ?, ?, ?,
                    'active', COALESCE(a.reviewed_at, CURRENT_TIMESTAMP)
             FROM seller_applications a
             INNER JOIN users u ON u.id = a.user_id
               AND u.status = 'active' AND u.email_verified = 1
             INNER JOIN user_roles ur ON ur.user_id = u.id
               AND ur.role_id = 'role_seller' AND ur.status = 'active'
               AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
             WHERE a.id = ? AND a.user_id = ? AND a.application_status = 'approved'
               AND NOT EXISTS (SELECT 1 FROM shops s WHERE s.owner_user_id = a.user_id)`
        ).bind(shopId, normalized.shopName, shopSlug, normalized.shopDescription,
            normalized.province, normalized.district, normalized.ward,
            normalized.streetAddress, setup.application_id, userId),
        db.prepare(
            `INSERT INTO shop_status_history (id, shop_id, old_status, new_status, changed_by, reason)
             SELECT ?, id, NULL, 'active', ?, 'Người bán hoàn tất thông tin gian hàng sau khi hồ sơ được duyệt'
             FROM shops WHERE id = ? AND owner_user_id = ?`
        ).bind(historyId, userId, shopId, userId),
        db.prepare(
            `INSERT INTO shop_addresses (
                id, shop_id, address_type, recipient_name, recipient_phone,
                province, district, ward, street_address, is_default, status
             )
             SELECT ?, id, 'business', ?, ?, ?, ?, ?, ?, 1, 'active'
             FROM shops WHERE id = ? AND owner_user_id = ?`
        ).bind(addressId, setup.applicant_name, setup.phone, normalized.province,
            normalized.district, normalized.ward, normalized.streetAddress, shopId, userId),
    ]);

    if (results.length !== 3 || results.some((result) => result.meta.changes !== 1)) {
        throw new SellerShopProfileError(
            "Không thể tạo gian hàng. Có thể tài khoản đã có gian hàng hoặc hồ sơ không còn đủ điều kiện. Vui lòng tải lại trang.",
            "no_active_shop",
        );
    }
}
