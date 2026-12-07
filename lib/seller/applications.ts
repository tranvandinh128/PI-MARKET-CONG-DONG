export type SellerBusinessType =
    | "individual"
    | "household_business"
    | "company"
    | "cooperative";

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

interface MutationResult {
    meta: {
        changes: number;
    };
}

interface OpenApplicationRecord {
    id: string;
}

export class SellerApplicationError extends Error {
    readonly code: "invalid_input" | "application_already_open";

    constructor(
        message: string,
        code: "invalid_input" | "application_already_open",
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
