export interface CreateDraftProductInput {
    productName: string;
    description: string | null;
    categoryId: string | null;
    priceVnd: number;
    piPricingMode?: ProductPiPricingMode;
    sellerFixedPricePi?: string | null;
}

export interface UpdateDraftProductInput {
    productName: string;
    description: string | null;
    priceVnd: number;
    /** Omit to keep the current category; pass null to clear it. */
    categoryId?: string | null;
    piPricingMode?: ProductPiPricingMode;
    sellerFixedPricePi?: string | null;
}

export type ProductPiPricingMode =
    | "market_reference"
    | "seller_fixed"
    | "both";

export interface SellerProductSummary {
    id: string;
    product_name: string;
    category_id: string | null;
    category_name: string | null;
    short_description: string | null;
    price_vnd: number;
    pi_pricing_mode: ProductPiPricingMode;
    seller_fixed_price_pi: string | null;
    product_status: string;
    created_at: string;
    updated_at: string;
}

interface ShopRecord {
    id: string;
}

interface CategoryRecord {
    id: string;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

export class SellerProductError extends Error {
    readonly code:
        | "invalid_input"
        | "category_unavailable"
        | "no_active_shop"
        | "product_unavailable"
        | "product_not_deletable";

    constructor(
        message: string,
        code:
            | "invalid_input"
            | "category_unavailable"
            | "no_active_shop"
            | "product_unavailable"
            | "product_not_deletable",
    ) {
        super(message);
        this.name = "SellerProductError";
        this.code = code;
    }
}

interface NormalizedProductInput {
    productName: string;
    description: string | null;
    categoryId: string | null;
    priceVnd: number;
    piPricingMode: ProductPiPricingMode;
    sellerFixedPricePi: string | null;
}

function normalizeProductInput(
    input: CreateDraftProductInput | UpdateDraftProductInput,
    categoryId: string | null,
): NormalizedProductInput {
    const productName = input.productName.trim();
    const description = input.description?.trim() || null;

    if (productName.length < 2 || productName.length > 150) {
        throw new SellerProductError(
            "Tên sản phẩm phải từ 2 đến 150 ký tự.",
            "invalid_input",
        );
    }

    if (description && description.length > 2000) {
        throw new SellerProductError(
            "Mô tả không được vượt quá 2000 ký tự.",
            "invalid_input",
        );
    }

    if (!Number.isSafeInteger(input.priceVnd) || input.priceVnd < 0) {
        throw new SellerProductError(
            "Giá VND phải là số nguyên không âm.",
            "invalid_input",
        );
    }

    if (
        categoryId !== null &&
        (categoryId.length === 0 || categoryId.length > 128 || categoryId !== categoryId.trim())
    ) {
        throw new SellerProductError("Danh mục không hợp lệ.", "invalid_input");
    }

    const piPricingMode = input.piPricingMode ?? "market_reference";
    if (
        piPricingMode !== "market_reference" &&
        piPricingMode !== "seller_fixed" &&
        piPricingMode !== "both"
    ) {
        throw new SellerProductError(
            "Phương thức định giá Pi không hợp lệ.",
            "invalid_input",
        );
    }

    let sellerFixedPricePi: string | null = null;
    if (piPricingMode === "seller_fixed" || piPricingMode === "both") {
        const rawFixedPrice = input.sellerFixedPricePi;
        const fixedPrice = typeof rawFixedPrice === "string" ? rawFixedPrice.trim() : "";
        if (
            fixedPrice.length === 0 ||
            fixedPrice.length > 30 ||
            !/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(fixedPrice) ||
            !Number.isFinite(Number(fixedPrice)) ||
            Number(fixedPrice) <= 0
        ) {
            throw new SellerProductError(
                "Giá Pi cố định phải là số thập phân lớn hơn 0.",
                "invalid_input",
            );
        }
        sellerFixedPricePi = fixedPrice;
    }

    return {
        productName,
        description,
        categoryId,
        priceVnd: input.priceVnd,
        piPricingMode,
        sellerFixedPricePi,
    };
}

function validateProductId(productId: string): void {
    if (
        typeof productId !== "string" ||
        productId.length === 0 ||
        productId.length > 128 ||
        productId !== productId.trim()
    ) {
        throw new SellerProductError("Mã sản phẩm không hợp lệ.", "invalid_input");
    }
}

async function assertCategoryAvailable(
    db: D1Database,
    categoryId: string | null,
): Promise<void> {
    if (categoryId === null) return;

    const category = await db
        .prepare(
            `SELECT id FROM product_categories
             WHERE id = ? AND is_active = 1 LIMIT 1`,
        )
        .bind(categoryId)
        .first<CategoryRecord>();

    if (!category) {
        throw new SellerProductError(
            "Danh mục không tồn tại hoặc đang ngừng hoạt động.",
            "category_unavailable",
        );
    }
}

export async function getActiveSellerShopId(
    db: D1Database,
    userId: string,
): Promise<string> {
    const shop = await db
        .prepare(
            `SELECT s.id
             FROM shops s
             INNER JOIN users u ON u.id = s.owner_user_id
             INNER JOIN user_roles ur
                ON ur.user_id = u.id
               AND ur.role_id = 'role_seller'
               AND ur.status = 'active'
               AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
             WHERE s.owner_user_id = ?
               AND s.shop_status = 'active'
               AND u.status = 'active'
               AND u.email_verified = 1
             LIMIT 1`,
        )
        .bind(userId)
        .first<ShopRecord>();

    if (!shop) {
        throw new SellerProductError(
            "Tài khoản chưa có gian hàng đang hoạt động.",
            "no_active_shop",
        );
    }

    return shop.id;
}

function makeSlug(productName: string, productId: string): string {
    const base = productName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/gi, "d")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 80);

    return `${base || "san-pham"}-${productId.slice(0, 8)}`;
}

export async function listSellerProducts(
    db: D1Database,
    userId: string,
): Promise<SellerProductSummary[]> {
    const shopId = await getActiveSellerShopId(db, userId);
    const result = await db
        .prepare(
            `SELECT p.id, p.product_name, p.category_id,
                    c.category_name, p.short_description,
                    p.price_vnd, p.pi_pricing_mode,
                    p.seller_fixed_price_pi, p.product_status,
                    p.created_at, p.updated_at
             FROM products p
             INNER JOIN shops s
                ON s.id = p.shop_id
               AND s.owner_user_id = ?
               AND s.shop_status = 'active'
             INNER JOIN users u
                ON u.id = s.owner_user_id
               AND u.status = 'active'
               AND u.email_verified = 1
             INNER JOIN user_roles ur
                ON ur.user_id = u.id
               AND ur.role_id = 'role_seller'
               AND ur.status = 'active'
               AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
             LEFT JOIN product_categories c ON c.id = p.category_id
             WHERE p.shop_id = ?
             ORDER BY p.updated_at DESC, p.id
             LIMIT 100`,
        )
        .bind(userId, shopId)
        .all<SellerProductSummary>();

    return result.results;
}

export async function createDraftProduct(
    db: D1Database,
    userId: string,
    input: CreateDraftProductInput,
): Promise<{ id: string; status: "draft" }> {
    const normalized = normalizeProductInput(input, input.categoryId);
    const shopId = await getActiveSellerShopId(db, userId);
    await assertCategoryAvailable(db, normalized.categoryId);

    const productId = crypto.randomUUID();
    const inventoryId = crypto.randomUUID();
    const priceHistoryId = crypto.randomUUID();
    const slug = makeSlug(normalized.productName, productId);

    const results = await db.batch([
        db.prepare(
            `INSERT INTO products (
                id, shop_id, category_id, product_name, product_slug,
                short_description, price_vnd, currency, product_status,
                pi_pricing_mode, seller_fixed_price_pi
            )
            SELECT ?, s.id, ?, ?, ?, ?, ?, 'VND', 'draft', ?, ?
            FROM shops s
            INNER JOIN users u ON u.id = s.owner_user_id
               AND u.status = 'active' AND u.email_verified = 1
            INNER JOIN user_roles ur ON ur.user_id = u.id
               AND ur.role_id = 'role_seller' AND ur.status = 'active'
               AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
            WHERE s.id = ? AND s.owner_user_id = ? AND s.shop_status = 'active'
              AND (? IS NULL OR EXISTS (
                  SELECT 1 FROM product_categories c
                  WHERE c.id = ? AND c.is_active = 1
              ))`,
        ).bind(
            productId, normalized.categoryId, normalized.productName, slug,
            normalized.description, normalized.priceVnd, normalized.piPricingMode,
            normalized.sellerFixedPricePi, shopId, userId,
            normalized.categoryId, normalized.categoryId,
        ),
        db.prepare(
            `INSERT INTO product_inventory (id, product_id)
             SELECT ?, id FROM products
             WHERE id = ? AND shop_id = ? AND product_status = 'draft'`,
        ).bind(inventoryId, productId, shopId),
        db.prepare(
            `INSERT INTO product_price_history (
                id, product_id, old_price_vnd, new_price_vnd, changed_by, change_reason
             )
             SELECT ?, p.id, NULL, ?, ?, 'Giá khởi tạo sản phẩm nháp.'
             FROM products p
             WHERE p.id = ? AND p.shop_id = ? AND p.product_status = 'draft'`,
        ).bind(priceHistoryId, normalized.priceVnd, userId, productId, shopId),
    ]);

    if (results[0]?.meta.changes === 0) {
        throw new SellerProductError(
            "Tài khoản hoặc gian hàng không còn đủ điều kiện hoạt động.",
            "no_active_shop",
        );
    }
    if (results.length !== 3 || results.some((result: MutationResult) => result.meta.changes !== 1)) {
        throw new Error("Draft product batch did not insert all expected records.");
    }

    return { id: productId, status: "draft" };
}

export async function updateDraftProduct(
    db: D1Database,
    userId: string,
    productId: string,
    input: UpdateDraftProductInput,
): Promise<void> {
    validateProductId(productId);

    // If categoryId is omitted, preserve the existing category.
    const shopId = await getActiveSellerShopId(db, userId);
    let categoryId: string | null;
    if (input.categoryId === undefined) {
        const existing = await db
            .prepare(
                `SELECT category_id FROM products
                 WHERE id = ? AND shop_id = ?
                   AND product_status IN ('draft', 'rejected')
                 LIMIT 1`,
            )
            .bind(productId, shopId)
            .first<{ category_id: string | null }>();
        if (!existing) {
            throw new SellerProductError(
                "Không tìm thấy sản phẩm nháp thuộc gian hàng đang hoạt động.",
                "product_unavailable",
            );
        }
        categoryId = existing.category_id;
    } else {
        categoryId = input.categoryId;
    }

    const normalized = normalizeProductInput(input, categoryId);
    if (input.categoryId !== undefined) {
        await assertCategoryAvailable(db, normalized.categoryId);
    }

    const priceHistoryId = crypto.randomUUID();
    const slug = makeSlug(normalized.productName, productId);

    const results = await db.batch([
        db.prepare(
            `INSERT INTO product_price_history (
                id, product_id, old_price_vnd, new_price_vnd,
                changed_by, change_reason
             )
             SELECT ?, p.id, p.price_vnd, ?, ?, 'Cập nhật giá sản phẩm nháp.'
             FROM products p
             WHERE p.id = ? AND p.shop_id = ?
               AND p.product_status IN ('draft', 'rejected')
               AND p.price_vnd <> ?
               AND EXISTS (
                   SELECT 1 FROM shops s
                   INNER JOIN users u ON u.id = s.owner_user_id
                     AND u.status = 'active' AND u.email_verified = 1
                   INNER JOIN user_roles ur ON ur.user_id = u.id
                     AND ur.role_id = 'role_seller' AND ur.status = 'active'
                     AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
                   WHERE s.id = p.shop_id AND s.owner_user_id = ? AND s.shop_status = 'active'
               )`,
        ).bind(
            priceHistoryId, normalized.priceVnd, userId, productId,
            shopId, normalized.priceVnd, userId,
        ),
        db.prepare(
            `UPDATE products
             SET product_name = ?, product_slug = ?, category_id = ?,
                 short_description = ?, price_vnd = ?, pi_pricing_mode = ?,
                 seller_fixed_price_pi = ?, product_status = 'draft',
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND shop_id = ?
               AND product_status IN ('draft', 'rejected')
               AND EXISTS (
                   SELECT 1 FROM shops s
                   INNER JOIN users u ON u.id = s.owner_user_id
                     AND u.status = 'active' AND u.email_verified = 1
                   INNER JOIN user_roles ur ON ur.user_id = u.id
                     AND ur.role_id = 'role_seller' AND ur.status = 'active'
                     AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
                   WHERE s.id = products.shop_id AND s.owner_user_id = ? AND s.shop_status = 'active'
               )`,
        ).bind(
            normalized.productName, slug, normalized.categoryId,
            normalized.description, normalized.priceVnd, normalized.piPricingMode,
            normalized.sellerFixedPricePi, productId, shopId, userId,
        ),
    ]);

    if (results[1]?.meta.changes !== 1) {
        throw new SellerProductError(
            "Không tìm thấy sản phẩm nháp thuộc gian hàng đang hoạt động.",
            "product_unavailable",
        );
    }
}

/**
 * Seller-side delete is a soft delete (archived), not a physical DELETE.
 * Only the owner's draft/rejected products may be archived. Products awaiting
 * moderation or already approved remain untouched so moderation/public data
 * cannot be bypassed by the seller.
 */
export async function archiveSellerProduct(
    db: D1Database,
    userId: string,
    productId: string,
): Promise<void> {
    validateProductId(productId);
    const shopId = await getActiveSellerShopId(db, userId);

    const result = await db
        .prepare(
            `UPDATE products
             SET product_status = 'archived',
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?
               AND shop_id = ?
               AND product_status IN ('draft', 'rejected')
               AND EXISTS (
                   SELECT 1
                   FROM shops s
                   INNER JOIN users u ON u.id = s.owner_user_id
                     AND u.status = 'active' AND u.email_verified = 1
                   INNER JOIN user_roles ur ON ur.user_id = u.id
                     AND ur.role_id = 'role_seller' AND ur.status = 'active'
                     AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
                   WHERE s.id = products.shop_id
                     AND s.owner_user_id = ?
                     AND s.shop_status = 'active'
               )`,
        )
        .bind(productId, shopId, userId)
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        const current = await db
            .prepare(`SELECT product_status FROM products WHERE id = ? AND shop_id = ? LIMIT 1`)
            .bind(productId, shopId)
            .first<{ product_status: string }>();

        if (!current) {
            throw new SellerProductError(
                "Không tìm thấy sản phẩm thuộc gian hàng của anh.",
                "product_unavailable",
            );
        }
        throw new SellerProductError(
            "Chỉ được lưu trữ sản phẩm ở trạng thái bản nháp hoặc bị từ chối. Sản phẩm đang chờ duyệt hoặc đã công khai không thể bị người bán xóa.",
            "product_not_deletable",
        );
    }
}

export async function submitProductForReview(
    db: D1Database,
    userId: string,
    productId: string,
): Promise<{ submissionId: string }> {
    validateProductId(productId);

    const shopId = await getActiveSellerShopId(db, userId);
    const submissionId = crypto.randomUUID();
    const result = await db
        .prepare(
            `INSERT INTO product_review_submissions (
                id, product_id, seller_user_id, product_name,
                short_description, price_vnd, pi_pricing_mode,
                seller_fixed_price_pi
             )
             SELECT ?, p.id, ?, p.product_name, p.short_description,
                    p.price_vnd, p.pi_pricing_mode, p.seller_fixed_price_pi
             FROM products p
             INNER JOIN shops s ON s.id = p.shop_id
               AND s.owner_user_id = ? AND s.shop_status = 'active'
             INNER JOIN users u ON u.id = s.owner_user_id
               AND u.status = 'active' AND u.email_verified = 1
             INNER JOIN user_roles ur ON ur.user_id = u.id
               AND ur.role_id = 'role_seller' AND ur.status = 'active'
               AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
             WHERE p.id = ? AND p.shop_id = ?
               AND p.product_status IN ('draft', 'rejected')`,
        )
        .bind(submissionId, userId, userId, productId, shopId)
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new SellerProductError(
            "Không thể gửi sản phẩm này để xét duyệt.",
            "product_unavailable",
        );
    }

    return { submissionId };
}
