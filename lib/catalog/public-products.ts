
import {
    quoteProductPriceInPi,
    type PublicPricingSettings,
} from "@/lib/pricing/settings";

export interface PublicProduct {
    id: string;
    product_name: string;
    short_description: string | null;
    price_vnd: number;
    pi_pricing_mode: "market_reference" | "seller_fixed" | "both";
    seller_fixed_price_pi: string | null;
    price_pi_market: string | null;
    product_slug: string;
    category_name: string | null;
    shop_name: string;
    primary_image_id: string | null;
}

export async function listPublicProducts(
    db: D1Database,
    pricing: PublicPricingSettings = {
        displayMode: "BOTH",
        enabled: false,
        pricingMode: "FIXED",
        piDecimals: null,
        roundingMode: null,
        rate: null,
        unavailableReason: "Giá Pi chưa được Super Admin kích hoạt.",
    },
): Promise<PublicProduct[]> {
    const result = await db
        .prepare(
            `SELECT
                p.id,
                p.product_name,
                p.short_description,
                p.price_vnd,
                p.pi_pricing_mode,
                p.seller_fixed_price_pi,
                p.product_slug,
                c.category_name,
                s.shop_name,
                (
                    SELECT pi.id
                    FROM product_images pi
                    WHERE pi.product_id = p.id
                      AND pi.image_url LIKE 'r2://%'
                    ORDER BY
                        pi.is_primary DESC,
                        pi.display_order ASC,
                        pi.created_at ASC
                    LIMIT 1
                ) AS primary_image_id
             FROM products p
             INNER JOIN shops s
                ON s.id = p.shop_id
               AND s.shop_status = 'active'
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
             LEFT JOIN product_categories c
                ON c.id = p.category_id
             WHERE p.product_status = 'approved'
               AND (
                    p.category_id IS NULL
                    OR c.is_active = 1
               )
             ORDER BY
                COALESCE(p.published_at, p.updated_at) DESC,
                p.id
             LIMIT 8`,
        )
        .all<PublicProduct>();

    return result.results.map((product) => ({
        ...product,
        price_pi_market:
            product.pi_pricing_mode === "seller_fixed"
                ? null
                : quoteProductPriceInPi(product.price_vnd, pricing),
    }));
}