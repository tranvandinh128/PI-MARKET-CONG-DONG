
export type SellerBusinessType =
    | "individual"
    | "household_business"
    | "company"
    | "cooperative";

export type SellerApplicationDecision = "approved" | "rejected";

export interface CreateSellerApplicationInput {
    applicantName: string;
    phone: string;
    businessType: SellerBusinessType;
    businessName: string | null;
}

export interface SellerApplicationSummary {
    id: string;
    applicant_name: string;
    business_type: SellerBusinessType;
    business_name: string | null;
    application_status: string;
    submitted_at: string;
}

export interface PendingSellerApplication {
    id: string;
    user_id: string;
    applicant_name: string;
    phone: string;
    email: string | null;
    business_type: SellerBusinessType;
    business_name: string | null;
    application_status: "pending" | "under_review";
    submitted_at: string;
    applicant_display_name: string;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

interface OpenApplicationRecord {
    id: string;
}

export class SellerApplicationError extends Error {
    readonly code:
        | "invalid_input"
        | "application_already_open"
        | "not_pending";

    constructor(
        message: string,
        code:
            | "invalid_input"
            | "application_already_open"
            | "not_pending",
    ) {
        super(message);
        this.name = "SellerApplicationError";
        this.code = code;
    }
}

const BUSINESS_TYPES: readonly SellerBusinessType[] = [
    "individual",
    "household_business",
    "company",
    "cooperative",
];

function validateInput(
    input: CreateSellerApplicationInput,
): CreateSellerApplicationInput {
    const applicantName = input.applicantName.trim();
    const phone = input.phone.trim();
    const businessName = input.businessName?.trim() || null;
    const phoneDigits = phone.replace(/\D/g, "").length;

    if (applicantName.length < 2 || applicantName.length > 100) {
        throw new SellerApplicationError(
            "Họ tên phải từ 2 đến 100 ký tự.",
            "invalid_input",
        );
    }

    if (
        phone.length < 7 ||
        phone.length > 25 ||
        !/^[+0-9][0-9\s().-]*$/.test(phone) ||
        phoneDigits < 7 ||
        phoneDigits > 15
    ) {
        throw new SellerApplicationError(
            "Số điện thoại không hợp lệ.",
            "invalid_input",
        );
    }

    if (!BUSINESS_TYPES.includes(input.businessType)) {
        throw new SellerApplicationError(
            "Loại hình kinh doanh không hợp lệ.",
            "invalid_input",
        );
    }

    if (businessName && businessName.length > 150) {
        throw new SellerApplicationError(
            "Tên cơ sở kinh doanh không được vượt quá 150 ký tự.",
            "invalid_input",
        );
    }

    return {
        applicantName,
        phone,
        businessType: input.businessType,
        businessName,
    };
}

export async function createSellerApplication(
    db: D1Database,
    userId: string,
    verifiedEmail: string,
    input: CreateSellerApplicationInput,
): Promise<{ id: string; status: "pending" }> {
    const normalized = validateInput(input);
    const applicationId = crypto.randomUUID();
    const reviewId = crypto.randomUUID();

    try {
        const results = await db.batch([
            db
                .prepare(
                    `INSERT INTO seller_applications (
                        id, user_id, applicant_name, phone, email,
                        business_type, business_name, application_status
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
                )
                .bind(
                    applicationId,
                    userId,
                    normalized.applicantName,
                    normalized.phone,
                    verifiedEmail,
                    normalized.businessType,
                    normalized.businessName,
                ),
            db
                .prepare(
                    `INSERT INTO seller_application_reviews (
                        id, application_id, reviewer_user_id, action
                    ) VALUES (?, ?, ?, 'submitted')`,
                )
                .bind(reviewId, applicationId, userId),
        ]);

        if (
            results.length !== 2 ||
            results.some((result) => result.meta.changes !== 1)
        ) {
            throw new Error(
                "Seller application batch did not insert all expected records.",
            );
        }
    } catch (error) {
        const openApplication = await db
            .prepare(
                `SELECT id
                 FROM seller_applications
                 WHERE user_id = ?
                   AND application_status IN ('pending', 'under_review')
                 LIMIT 1`,
            )
            .bind(userId)
            .first<OpenApplicationRecord>();

        if (openApplication) {
            throw new SellerApplicationError(
                "Bạn đã có hồ sơ đang chờ xử lý.",
                "application_already_open",
            );
        }

        throw error;
    }

    return { id: applicationId, status: "pending" };
}

export async function getOwnSellerApplications(
    db: D1Database,
    userId: string,
): Promise<SellerApplicationSummary[]> {
    const result = await db
        .prepare(
            `SELECT id, applicant_name, business_type, business_name,
                    application_status, submitted_at
             FROM seller_applications
             WHERE user_id = ?
             ORDER BY submitted_at DESC, id
             LIMIT 50`,
        )
        .bind(userId)
        .all<SellerApplicationSummary>();

    return result.results;
}

export async function listPendingSellerApplications(
    db: D1Database,
): Promise<PendingSellerApplication[]> {
    const result = await db
        .prepare(
            `SELECT
                a.id,
                a.user_id,
                a.applicant_name,
                a.phone,
                a.email,
                a.business_type,
                a.business_name,
                a.application_status,
                a.submitted_at,
                u.display_name AS applicant_display_name
             FROM seller_applications a
             INNER JOIN users u ON u.id = a.user_id
             WHERE a.application_status IN ('pending', 'under_review')
             ORDER BY a.submitted_at ASC, a.id ASC
             LIMIT 100`,
        )
        .all<PendingSellerApplication>();

    return result.results;
}

export async function decideSellerApplication(
    db: D1Database,
    reviewerUserId: string,
    applicationId: string,
    decision: SellerApplicationDecision,
    reviewNote: string,
): Promise<void> {
    const note = reviewNote.trim();

    if (
        typeof applicationId !== "string" ||
        applicationId.length === 0 ||
        applicationId.length > 128 ||
        applicationId !== applicationId.trim() ||
        (decision !== "approved" && decision !== "rejected") ||
        note.length < 10 ||
        note.length > 2000
    ) {
        throw new SellerApplicationError(
            "Quyết định hoặc lý do xét duyệt không hợp lệ.",
            "invalid_input",
        );
    }

    const reviewedAt = new Date().toISOString();
    const reviewId = crypto.randomUUID();
    const userRoleId = crypto.randomUUID();
    const reviewAction = decision;

    const statements = [
        db
            .prepare(
                `UPDATE seller_applications
                 SET application_status = ?,
                     reviewed_by = ?,
                     reviewed_at = ?,
                     rejection_reason = ?,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = ?
                   AND application_status IN ('pending', 'under_review')`,
            )
            .bind(
                decision,
                reviewerUserId,
                reviewedAt,
                decision === "rejected" ? note : null,
                applicationId,
            ),

        db
            .prepare(
                `INSERT INTO seller_application_reviews (
                    id,
                    application_id,
                    reviewer_user_id,
                    action,
                    review_note
                )
                SELECT ?, id, ?, ?, ?
                FROM seller_applications
                WHERE id = ?
                  AND application_status = ?
                  AND reviewed_by = ?
                  AND reviewed_at = ?`,
            )
            .bind(
                reviewId,
                reviewerUserId,
                reviewAction,
                note,
                applicationId,
                decision,
                reviewerUserId,
                reviewedAt,
            ),

        ...(decision === "approved"
            ? [
                  db
                      .prepare(
                          `INSERT INTO user_roles (
                              id,
                              user_id,
                              role_id,
                              granted_by,
                              granted_at,
                              expires_at,
                              status
                          )
                          SELECT
                              ?,
                              a.user_id,
                              'role_seller',
                              ?,
                              CURRENT_TIMESTAMP,
                              NULL,
                              'active'
                          FROM seller_applications a
                          WHERE a.id = ?
                            AND a.application_status = 'approved'
                            AND a.reviewed_by = ?
                            AND a.reviewed_at = ?
                          ON CONFLICT(user_id, role_id)
                          DO UPDATE SET
                              granted_by = excluded.granted_by,
                              granted_at = CURRENT_TIMESTAMP,
                              expires_at = NULL,
                              status = 'active'`,
                      )
                      .bind(
                          userRoleId,
                          reviewerUserId,
                          applicationId,
                          reviewerUserId,
                          reviewedAt,
                      ),
              ]
            : []),

        db
            .prepare(
                `UPDATE user_roles
                 SET status = 'revoked'
                 WHERE user_id = (
                     SELECT user_id
                     FROM seller_applications
                     WHERE id = ?
                       AND application_status = ?
                       AND reviewed_by = ?
                       AND reviewed_at = ?
                 )
                   AND role_id = 'role_seller_pending'
                   AND status = 'active'`,
            )
            .bind(
                applicationId,
                decision,
                reviewerUserId,
                reviewedAt,
            ),
    ];

    const results = await db.batch(statements);

    if (
        results.length !== statements.length ||
        results[0].meta.changes !== 1 ||
        results[1].meta.changes !== 1 ||
        (decision === "approved" && results[2].meta.changes !== 1)
    ) {
        throw new SellerApplicationError(
            "Hồ sơ không còn chờ xét duyệt hoặc không tồn tại. Vui lòng tải lại danh sách.",
            "not_pending",
        );
    }
}
