import type { ProductPiPricingMode } from "@/lib/seller/products";

export type ProductChangeRequestType = "edit" | "delete";
export type ProductChangeRequestStatus = "pending" | "approved" | "rejected";

export interface ProductChangeProposal {
    productName?: string;
    description?: string | null;
    categoryId?: string | null;
    priceVnd?: number;
    piPricingMode?: ProductPiPricingMode;
    sellerFixedPricePi?: string | null;
}

interface MutationResult { meta: { changes: number } }

export class ProductChangeRequestError extends Error {
    readonly code: "invalid_input" | "product_unavailable" | "pending_exists" | "request_unavailable" | "forbidden";
    constructor(code: ProductChangeRequestError["code"], message: string) {
        super(message);
        this.name = "ProductChangeRequestError";
        this.code = code;
    }
}

function validateId(id: string): void {
    if (typeof id !== "string" || !id.trim() || id.length > 128 || id !== id.trim()) {
        throw new ProductChangeRequestError("invalid_input", "Mã sản phẩm không hợp lệ.");
    }
}

function normalizeProposal(proposal: ProductChangeProposal): Required<ProductChangeProposal> {
    const productName = proposal.productName?.trim() ?? "";
    const description = proposal.description?.trim() || null;
    const categoryId = proposal.categoryId ?? null;
    const priceVnd = proposal.priceVnd;
    const piPricingMode = proposal.piPricingMode ?? "market_reference";
    let sellerFixedPricePi: string | null = null;
    if (productName.length < 2 || productName.length > 150 || (description && description.length > 2000)) {
        throw new ProductChangeRequestError("invalid_input", "Tên sản phẩm hoặc mô tả không hợp lệ.");
    }
    if (!Number.isSafeInteger(priceVnd) || (priceVnd as number) < 0) {
        throw new ProductChangeRequestError("invalid_input", "Giá VND không hợp lệ.");
    }
    if (categoryId !== null && (typeof categoryId !== "string" || !categoryId.trim() || categoryId.length > 128)) {
        throw new ProductChangeRequestError("invalid_input", "Danh mục không hợp lệ.");
    }
    if (!["market_reference", "seller_fixed", "both"].includes(piPricingMode)) {
        throw new ProductChangeRequestError("invalid_input", "Phương thức định giá Pi không hợp lệ.");
    }
    if (piPricingMode === "seller_fixed" || piPricingMode === "both") {
        const value = typeof proposal.sellerFixedPricePi === "string" ? proposal.sellerFixedPricePi.trim() : "";
        if (!/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value)) || Number(value) <= 0 || value.length > 40) {
            throw new ProductChangeRequestError("invalid_input", "Giá Pi cố định phải lớn hơn 0.");
        }
        sellerFixedPricePi = value;
    }
    return { productName, description, categoryId, priceVnd: priceVnd as number, piPricingMode, sellerFixedPricePi };
}

export async function listSellerProductChangeRequests(db: D1Database, userId: string) {
    const result = await db.prepare(
        `SELECT r.id, r.product_id, r.request_type, r.reason, r.status,
                r.review_note, r.created_at, r.reviewed_at,
                r.proposed_product_name, r.proposed_description,
                r.proposed_category_id, r.proposed_price_vnd,
                r.proposed_pi_pricing_mode, r.proposed_seller_fixed_price_pi,
                p.product_name AS current_product_name
         FROM product_change_requests r
         INNER JOIN products p ON p.id = r.product_id
         INNER JOIN shops s ON s.id = p.shop_id
         WHERE s.owner_user_id = ?
         ORDER BY r.created_at DESC LIMIT 100`,
    ).bind(userId).all();
    return result.results;
}

export async function createSellerProductChangeRequest(
    db: D1Database,
    userId: string,
    productId: string,
    requestType: ProductChangeRequestType,
    reason: string,
    proposal?: ProductChangeProposal,
): Promise<{ requestId: string }> {
    validateId(productId);
    const normalizedReason = reason.trim();
    if ((requestType !== "edit" && requestType !== "delete") || normalizedReason.length < 10 || normalizedReason.length > 2000) {
        throw new ProductChangeRequestError("invalid_input", "Vui lòng chọn loại yêu cầu và nhập lý do từ 10 đến 2.000 ký tự.");
    }
    const current = await db.prepare(
        `SELECT p.id, p.product_status, p.category_id
         FROM products p JOIN shops s ON s.id = p.shop_id
         JOIN users u ON u.id = s.owner_user_id AND u.status = 'active' AND u.email_verified = 1
         JOIN user_roles ur ON ur.user_id = u.id AND ur.role_id = 'role_seller' AND ur.status = 'active'
           AND (ur.expires_at IS NULL OR julianday(ur.expires_at) > julianday('now'))
         WHERE p.id = ? AND s.owner_user_id = ? AND s.shop_status = 'active'
         LIMIT 1`,
    ).bind(productId, userId).first<{ id: string; product_status: string; category_id: string | null }>();
    if (!current || current.product_status !== "approved") {
        throw new ProductChangeRequestError("product_unavailable", "Chỉ sản phẩm đang công khai thuộc gian hàng của anh mới được gửi yêu cầu.");
    }
    let normalized: Required<ProductChangeProposal> | null = null;
    if (requestType === "edit") {
        if (!proposal) throw new ProductChangeRequestError("invalid_input", "Thiếu nội dung đề xuất chỉnh sửa.");
        normalized = normalizeProposal({ ...proposal, categoryId: proposal.categoryId === undefined ? current.category_id : proposal.categoryId });
        if (normalized.categoryId) {
            const category = await db.prepare("SELECT 1 FROM product_categories WHERE id = ? AND is_active = 1").bind(normalized.categoryId).first();
            if (!category) throw new ProductChangeRequestError("invalid_input", "Danh mục không tồn tại hoặc đã ngừng hoạt động.");
        }
    }
    const requestId = crypto.randomUUID();
    try {
        const result = await db.prepare(
            `INSERT INTO product_change_requests (
                id, product_id, seller_user_id, request_type, reason,
                proposed_product_name, proposed_description, proposed_category_id,
                proposed_price_vnd, proposed_pi_pricing_mode, proposed_seller_fixed_price_pi
             )
             SELECT ?, p.id, ?, ?, ?, ?, ?, ?, ?, ?, ?
             FROM products p JOIN shops s ON s.id = p.shop_id
             WHERE p.id = ? AND s.owner_user_id = ? AND p.product_status = 'approved'
               AND NOT EXISTS (SELECT 1 FROM product_change_requests x WHERE x.product_id = p.id AND x.status = 'pending')`,
        ).bind(
            requestId, userId, requestType, normalizedReason,
            normalized?.productName ?? null, normalized?.description ?? null,
            normalized?.categoryId ?? null, normalized?.priceVnd ?? null,
            normalized?.piPricingMode ?? null, normalized?.sellerFixedPricePi ?? null,
            productId, userId,
        ).run<MutationResult>();
        if (result.meta.changes !== 1) throw new ProductChangeRequestError("pending_exists", "Sản phẩm đã có yêu cầu đang chờ Admin xử lý.");
    } catch (error) {
        if (error instanceof ProductChangeRequestError) throw error;
        const message = error instanceof Error ? error.message : String(error);
        if (message.includes("product_change_request_pending_unique")) {
            throw new ProductChangeRequestError("pending_exists", "Sản phẩm đã có yêu cầu đang chờ Admin xử lý.");
        }
        throw error;
    }
    return { requestId };
}

export async function listAdminProductChangeRequests(db: D1Database) {
    const result = await db.prepare(
        `SELECT r.id, r.product_id, r.seller_user_id, seller.display_name AS seller_name,
                s.shop_name, r.request_type, r.reason, r.status, r.created_at,
                r.proposed_product_name, r.proposed_description, r.proposed_category_id,
                r.proposed_price_vnd, r.proposed_pi_pricing_mode, r.proposed_seller_fixed_price_pi,
                p.product_name AS current_product_name, p.short_description AS current_description,
                p.price_vnd AS current_price_vnd, p.product_status
         FROM product_change_requests r
         JOIN products p ON p.id = r.product_id
         JOIN shops s ON s.id = p.shop_id
         JOIN users seller ON seller.id = r.seller_user_id
         WHERE r.status = 'pending'
         ORDER BY r.created_at ASC LIMIT 200`,
    ).all();
    return result.results;
}

export async function decideProductChangeRequest(
    db: D1Database, adminUserId: string, requestId: string,
    decision: "approved" | "rejected", reviewNote: string,
): Promise<void> {
    if (!requestId.trim() || requestId.length > 128 || !["approved", "rejected"].includes(decision) || reviewNote.trim().length < 10 || reviewNote.trim().length > 2000) {
        throw new ProductChangeRequestError("invalid_input", "Quyết định hoặc ghi chú Admin không hợp lệ.");
    }
    const result = await db.prepare(
        `UPDATE product_change_requests
         SET status = ?, review_note = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
         WHERE id = ? AND status = 'pending'`,
    ).bind(decision, reviewNote.trim(), adminUserId, requestId).run<MutationResult>();
    if (result.meta.changes !== 1) throw new ProductChangeRequestError("request_unavailable", "Yêu cầu không còn chờ xử lý hoặc không tồn tại.");
}

export async function listAdminPublicProducts(db: D1Database, search = "") {
    const term = search.trim().slice(0, 120);
    const result = await db.prepare(
        `SELECT p.id, p.product_name, p.product_status, p.updated_at,
                s.shop_name, s.owner_user_id AS seller_user_id, u.display_name AS seller_name
         FROM products p JOIN shops s ON s.id = p.shop_id JOIN users u ON u.id = s.owner_user_id
         WHERE p.product_status = 'approved'
           AND (? = '' OR p.product_name LIKE '%' || ? || '%' OR s.shop_name LIKE '%' || ? || '%' OR u.display_name LIKE '%' || ? || '%')
         ORDER BY p.updated_at DESC LIMIT 200`,
    ).bind(term, term, term, term).all();
    return result.results;
}

export async function adminArchivePublicProduct(
    db: D1Database, adminUserId: string, productId: string, reason: string,
): Promise<void> {
    validateId(productId);
    const note = reason.trim();
    if (note.length < 10 || note.length > 2000) throw new ProductChangeRequestError("invalid_input", "Lý do gỡ sản phẩm phải từ 10 đến 2.000 ký tự.");
    const product = await db.prepare(
        `SELECT p.id, p.product_status, s.owner_user_id
         FROM products p JOIN shops s ON s.id = p.shop_id WHERE p.id = ? LIMIT 1`,
    ).bind(productId).first<{ id: string; product_status: string; owner_user_id: string }>();
    if (!product || product.product_status !== "approved") throw new ProductChangeRequestError("product_unavailable", "Sản phẩm không tồn tại hoặc không còn công khai.");
    const opId = crypto.randomUUID();
    const batch = await db.batch([
        db.prepare(
            `UPDATE product_change_requests
             SET status = 'rejected', review_note = ?, reviewed_by = ?, reviewed_at = CURRENT_TIMESTAMP
             WHERE product_id = ? AND status = 'pending'`,
        ).bind(`Admin chủ động gỡ sản phẩm: ${note}`, adminUserId, productId),
        db.prepare(
            `INSERT INTO product_moderation_logs (id, product_id, moderator_user_id, previous_status, new_status, moderation_note)
             SELECT ?, id, ?, product_status, 'archived', ? FROM products WHERE id = ? AND product_status = 'approved'`,
        ).bind(opId, adminUserId, note, productId),
        db.prepare(
            `UPDATE products SET product_status = 'archived', moderation_note = ?, moderated_by = ?, moderated_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
             WHERE id = ? AND product_status = 'approved'`,
        ).bind(note, adminUserId, productId),
        db.prepare(
            `INSERT INTO privileged_operation_audit_logs (operation_id, actor_user_id, target_user_id, action_code, before_state, after_state, reason, source, outcome)
             SELECT ?, ?, ?, 'catalog.product.admin_archive', ?, ?, ?, 'application', 'success'
             FROM products WHERE id = ? AND product_status = 'archived' AND moderated_by = ? AND moderation_note = ?`,
        ).bind(opId, adminUserId, product.owner_user_id,
            JSON.stringify({ productId, status: "approved" }), JSON.stringify({ productId, status: "archived" }), note,
            productId, adminUserId, note),
    ]);
    if (batch[2]?.meta.changes !== 1) throw new ProductChangeRequestError("product_unavailable", "Sản phẩm đã thay đổi trạng thái; hãy tải lại danh sách.");
}
