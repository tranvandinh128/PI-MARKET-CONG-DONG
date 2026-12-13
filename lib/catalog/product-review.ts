export const PRODUCT_REVIEW_AUTHORITY_USER_ID =
    "4527caaa-054b-4ff5-ae4b-f491e2c7d0ad";

export type ProductReviewDecision = "approved" | "rejected";
export type ProductPiPricingMode =
    | "market_reference"
    | "seller_fixed"
    | "both";

export interface PendingProductReview {
    submission_id: string;
    product_id: string;
    seller_user_id: string;
    seller_name: string;
    shop_name: string;
    product_name: string;
    short_description: string | null;
    price_vnd: number;
    pi_pricing_mode: ProductPiPricingMode;
    seller_fixed_price_pi: string | null;
    created_at: string;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

export class ProductReviewError extends Error {
    readonly code: "invalid_input" | "not_pending" | "forbidden";

    constructor(
        code: "invalid_input" | "not_pending" | "forbidden",
        message: string,
    ) {
        super(message);
        this.name = "ProductReviewError";
        this.code = code;
    }
}

export async function listPendingProductReviews(
    db: D1Database,
): Promise<PendingProductReview[]> {
    const result = await db
        .prepare(
            `SELECT r.id AS submission_id, r.product_id,
                    r.seller_user_id, seller.display_name AS seller_name,
                    s.shop_name, r.product_name, r.short_description,
                    r.price_vnd, r.pi_pricing_mode,
                    r.seller_fixed_price_pi, r.created_at
             FROM product_review_submissions r
             INNER JOIN users seller ON seller.id = r.seller_user_id
             INNER JOIN products p ON p.id = r.product_id
             INNER JOIN shops s ON s.id = p.shop_id
             WHERE r.status = 'pending'
               AND p.product_status = 'pending_review'
             ORDER BY r.created_at, r.id
             LIMIT 100`,
        )
        .all<PendingProductReview>();

    return result.results;
}

function mapReviewDatabaseError(error: unknown): ProductReviewError | null {
    const message =
        error instanceof Error ? error.message : String(error);

    if (
        message.includes("product_review_self_approval_forbidden") ||
        message.includes("product_review_authority_required")
    ) {
        return new ProductReviewError(
            "forbidden",
            "Tài khoản không được phép tự duyệt sản phẩm của chính gian hàng mình hoặc không có thẩm quyền kiểm duyệt.",
        );
    }

    if (
        message.includes("product_no_longer_pending_review") ||
        message.includes("product_review_submission_is_immutable") ||
        message.includes("product_review_proposal_is_immutable")
    ) {
        return new ProductReviewError(
            "not_pending",
            "Hồ sơ không còn đủ điều kiện xét duyệt hoặc đã được xử lý.",
        );
    }

    if (message.includes("invalid_product_review_decision")) {
        return new ProductReviewError(
            "invalid_input",
            "Quyết định kiểm duyệt không hợp lệ.",
        );
    }

    return null;
}

export async function decideProductReview(
    db: D1Database,
    reviewerUserId: string,
    submissionId: string,
    decision: ProductReviewDecision,
    reviewNote: string,
): Promise<void> {
    // Enforce the single authorized reviewer at the business-logic layer too.
    if (reviewerUserId !== PRODUCT_REVIEW_AUTHORITY_USER_ID) {
        throw new ProductReviewError(
            "forbidden",
            "Tài khoản không được ủy quyền kiểm duyệt sản phẩm.",
        );
    }

    if (typeof submissionId !== "string" || typeof reviewNote !== "string") {
        throw new ProductReviewError(
            "invalid_input",
            "Quyết định hoặc lý do kiểm duyệt không hợp lệ.",
        );
    }

    const note = reviewNote.trim();
    if (
        submissionId.length === 0 ||
        submissionId.length > 128 ||
        submissionId !== submissionId.trim() ||
        (decision !== "approved" && decision !== "rejected") ||
        note.length < 10 ||
        note.length > 2000
    ) {
        throw new ProductReviewError(
            "invalid_input",
            "Quyết định hoặc lý do kiểm duyệt không hợp lệ.",
        );
    }

    let result: MutationResult;
    try {
        result = await db
            .prepare(
                `UPDATE product_review_submissions
                 SET status = ?,
                     review_note = ?,
                     reviewed_by = ?,
                     reviewed_at = CURRENT_TIMESTAMP
                 WHERE id = ?
                   AND status = 'pending'`,
            )
            .bind(decision, note, reviewerUserId, submissionId)
            .run<MutationResult>();
    } catch (error) {
        const mapped = mapReviewDatabaseError(error);
        if (mapped) throw mapped;
        throw error;
    }

    if (result.meta.changes !== 1) {
        throw new ProductReviewError(
            "not_pending",
            "Hồ sơ không còn chờ xét duyệt hoặc không tồn tại.",
        );
    }
}
