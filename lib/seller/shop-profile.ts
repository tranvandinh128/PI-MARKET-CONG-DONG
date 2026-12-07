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
