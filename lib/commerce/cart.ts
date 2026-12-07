export interface CartItem {
    id: string;
    product_id: string;
    product_name: string;
    product_slug: string;
    price_vnd: number;
    quantity: number;
    shop_name: string;
    is_available: boolean;
}

interface CartItemRecord extends Omit<CartItem, "is_available"> {
    is_available: number;
}

interface IdRecord {
    id: string;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

export class CartError extends Error {
    readonly code:
        | "invalid_input"
        | "product_unavailable"
        | "item_unavailable";

    constructor(
        message: string,
        code:
            | "invalid_input"
            | "product_unavailable"
            | "item_unavailable",
    ) {
        super(message);
        this.name = "CartError";
        this.code = code;
    }
}

const AVAILABLE_PRODUCT_SQL = `
    SELECT 1
    FROM products p
    INNER JOIN shops s
        ON s.id = p.shop_id
       AND s.shop_status = 'active'
    INNER JOIN users seller
        ON seller.id = s.owner_user_id
       AND seller.status = 'active'
       AND seller.email_verified = 1
    INNER JOIN user_roles ur
        ON ur.user_id = seller.id
       AND ur.role_id = 'role_seller'
       AND ur.status = 'active'
       AND (
            ur.expires_at IS NULL
            OR julianday(ur.expires_at) > julianday('now')
       )
    LEFT JOIN product_categories c
        ON c.id = p.category_id
    WHERE p.id = (
        SELECT product_id
        FROM shopping_cart_items
        WHERE id = ?
          AND user_id = ?
    )
      AND p.product_status = 'approved'
      AND (
            p.category_id IS NULL
            OR c.is_active = 1
      )
`;

export async function listCart(
    db: D1Database,
    userId: string,
): Promise<CartItem[]> {
    const result = await db
        .prepare(
            `SELECT ci.id, p.id AS product_id, p.product_name,
                    p.product_slug, p.price_vnd, ci.quantity,
                    s.shop_name,
                    CASE
                        WHEN p.product_status = 'approved'
                         AND s.shop_status = 'active'
                         AND seller.status = 'active'
                         AND seller.email_verified = 1
                         AND ur.status = 'active'
                         AND (
                              ur.expires_at IS NULL
                              OR julianday(ur.expires_at) > julianday('now')
                         )
                         AND (
                              p.category_id IS NULL
                              OR c.is_active = 1
                         )
                        THEN 1
                        ELSE 0
                    END AS is_available
             FROM shopping_cart_items ci
             INNER JOIN products p ON p.id = ci.product_id
             LEFT JOIN shops s ON s.id = p.shop_id
             LEFT JOIN users seller ON seller.id = s.owner_user_id
             LEFT JOIN user_roles ur
                ON ur.user_id = seller.id
               AND ur.role_id = 'role_seller'
             LEFT JOIN product_categories c ON c.id = p.category_id
             WHERE ci.user_id = ?
             ORDER BY ci.updated_at DESC, ci.id`,
        )
        .bind(userId)
        .all<CartItemRecord>();

    return result.results.map((item) => ({
        ...item,
        is_available: item.is_available === 1,
    }));
}

export async function addCartProduct(
    db: D1Database,
    userId: string,
    productId: string,
): Promise<{ itemId: string; added: boolean }> {
    if (
        productId.length === 0 ||
        productId.length > 128 ||
        productId !== productId.trim()
    ) {
        throw new CartError("Mã sản phẩm không hợp lệ.", "invalid_input");
    }

    const itemId = crypto.randomUUID();
    const result = await db
        .prepare(
            `INSERT INTO shopping_cart_items (
                id, user_id, product_id, quantity
             )
             SELECT ?, requester.id, p.id, 1
             FROM users requester
             INNER JOIN products p ON p.id = ?
             INNER JOIN shops s
                ON s.id = p.shop_id
               AND s.shop_status = 'active'
             INNER JOIN users seller
                ON seller.id = s.owner_user_id
               AND seller.status = 'active'
               AND seller.email_verified = 1
             INNER JOIN user_roles ur
                ON ur.user_id = seller.id
               AND ur.role_id = 'role_seller'
               AND ur.status = 'active'
               AND (
                    ur.expires_at IS NULL
                    OR julianday(ur.expires_at) > julianday('now')
               )
             LEFT JOIN product_categories c
                ON c.id = p.category_id
             WHERE requester.id = ?
               AND requester.status = 'active'
               AND requester.email_verified = 1
               AND p.product_status = 'approved'
               AND (
                    p.category_id IS NULL
                    OR c.is_active = 1
               )
             ON CONFLICT(user_id, product_id) DO NOTHING`,
        )
        .bind(itemId, productId, userId)
        .run<MutationResult>();

    if (result.meta.changes === 1) {
        return { itemId, added: true };
    }

    const existing = await db
        .prepare(
            `SELECT id
             FROM shopping_cart_items
             WHERE user_id = ?
               AND product_id = ?
             LIMIT 1`,
        )
        .bind(userId, productId)
        .first<IdRecord>();

    if (existing) {
        return { itemId: existing.id, added: false };
    }

    throw new CartError(
        "Sản phẩm không còn đủ điều kiện để thêm vào giỏ hàng.",
        "product_unavailable",
    );
}

export async function setCartItemQuantity(
    db: D1Database,
    userId: string,
    itemId: string,
    quantity: number,
): Promise<void> {
    if (
        itemId.length === 0 ||
        itemId.length > 128 ||
        itemId !== itemId.trim() ||
        !Number.isSafeInteger(quantity) ||
        quantity < 1
    ) {
        throw new CartError(
            "Mã sản phẩm hoặc số lượng không hợp lệ.",
            "invalid_input",
        );
    }

    const result = await db
        .prepare(
            `UPDATE shopping_cart_items
             SET quantity = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?
               AND user_id = ?
               AND EXISTS (${AVAILABLE_PRODUCT_SQL})`,
        )
        .bind(quantity, itemId, userId, itemId, userId)
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new CartError(
            "Mặt hàng không còn khả dụng trong giỏ hàng.",
            "item_unavailable",
        );
    }
}

export async function removeCartItem(
    db: D1Database,
    userId: string,
    itemId: string,
): Promise<void> {
    if (itemId.length === 0 || itemId.length > 128) {
        throw new CartError("Mã mặt hàng không hợp lệ.", "invalid_input");
    }

    await db
        .prepare(
            `DELETE FROM shopping_cart_items
             WHERE id = ?
               AND user_id = ?`,
        )
        .bind(itemId, userId)
        .run();
}
