import { generateToken, hashToken } from "@/lib/auth/security";

export const REGISTRATION_CONSENT_VERSION = "registration-notice-v1";

export interface RegistrationCampaign {
    id: string;
    title: string;
    status: "draft" | "open" | "closed";
    opens_at: string | null;
    closes_at: string | null;
    closed_at: string | null;
    retention_days: number;
}

export interface DemandRegistrationInput {
    fullName: string;
    phone: string;
    email: string;
    province: string;
    quantity: number;
    preferredDeliveryTime: string;
    consent: boolean;
}

export interface DemandRegistrationRecord {
    id: string;
    full_name: string;
    phone: string;
    email: string;
    province: string;
    quantity: number;
    preferred_delivery_time: string;
    consent_version: string;
    consent_at: string;
    created_at: string;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

interface CountResult {
    total: number;
}

export class RegistrationError extends Error {
    readonly code:
        | "invalid_input"
        | "campaign_unavailable"
        | "not_found";

    constructor(
        code: RegistrationError["code"],
        message: string,
    ) {
        super(message);
        this.name = "RegistrationError";
        this.code = code;
    }
}

const REGISTRATION_CAMPAIGN_ID = "fireworks-tet-2027";

function normalizeText(
    value: string,
    minimum: number,
    maximum: number,
): string {
    const normalized = value.trim();
    if (
        normalized.length < minimum ||
        normalized.length > maximum ||
        normalized.includes("\0")
    ) {
        throw new RegistrationError(
            "invalid_input",
            "Một hoặc nhiều thông tin đăng ký không hợp lệ.",
        );
    }
    return normalized;
}

function normalizeInput(
    input: DemandRegistrationInput,
): Omit<DemandRegistrationInput, "consent"> {
    const fullName = normalizeText(input.fullName, 2, 120);
    const phone = normalizeText(input.phone, 9, 20);
    const email = normalizeText(input.email, 3, 254).toLowerCase();
    const province = normalizeText(input.province, 2, 100);
    const preferredDeliveryTime = normalizeText(
        input.preferredDeliveryTime,
        2,
        100,
    );
    const phoneDigits = phone.replace(/\D/g, "");

    if (
        !/^\+?[0-9\s().-]+$/.test(phone) ||
        phoneDigits.length < 9 ||
        phoneDigits.length > 15 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !Number.isSafeInteger(input.quantity) ||
        input.quantity < 1 ||
        input.quantity > 100000 ||
        input.consent !== true
    ) {
        throw new RegistrationError(
            "invalid_input",
            "Vui lòng kiểm tra thông tin và xác nhận thông báo quyền riêng tư.",
        );
    }

    return {
        fullName,
        phone,
        email,
        province,
        quantity: input.quantity,
        preferredDeliveryTime,
    };
}

function validateCampaignId(campaignId: string): void {
    if (campaignId !== REGISTRATION_CAMPAIGN_ID) {
        throw new RegistrationError(
            "campaign_unavailable",
            "Chiến dịch đăng ký không khả dụng.",
        );
    }
}

function validateRegistrationId(registrationId: string): void {
    if (
        typeof registrationId !== "string" ||
        registrationId.length < 1 ||
        registrationId.length > 128 ||
        registrationId !== registrationId.trim()
    ) {
        throw new RegistrationError(
            "invalid_input",
            "Mã đăng ký không hợp lệ.",
        );
    }
}

export async function getOpenRegistrationCampaign(
    db: D1Database,
    campaignId: string,
): Promise<RegistrationCampaign | null> {
    validateCampaignId(campaignId);
    return db
        .prepare(
            `SELECT id, title, status, opens_at, closes_at, closed_at,
                    retention_days
             FROM registration_campaigns
             WHERE id = ?
               AND status = 'open'
               AND opens_at IS NOT NULL
               AND closes_at IS NOT NULL
               AND julianday('now') >= julianday(opens_at)
               AND julianday('now') < julianday(closes_at)
             LIMIT 1`,
        )
        .bind(campaignId)
        .first<RegistrationCampaign>();
}

export async function getRegistrationCampaign(
    db: D1Database,
): Promise<RegistrationCampaign | null> {
    return db
        .prepare(
            `SELECT id, title, status, opens_at, closes_at, closed_at,
                    retention_days
             FROM registration_campaigns
             WHERE id = ?
             LIMIT 1`,
        )
        .bind(REGISTRATION_CAMPAIGN_ID)
        .first<RegistrationCampaign>();
}

export async function createDemandRegistration(
    db: D1Database,
    campaignId: string,
    input: DemandRegistrationInput,
): Promise<{ id: string; deleteToken: string }> {
    validateCampaignId(campaignId);
    const normalized = normalizeInput(input);
    const id = crypto.randomUUID();
    const deleteToken = generateToken();
    const deleteTokenHash = await hashToken(deleteToken);

    try {
        const result = await db
            .prepare(
                `INSERT INTO demand_registrations (
                    id, campaign_id, full_name, phone, email, province,
                    quantity, preferred_delivery_time, consent_version,
                    delete_token_hash
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            )
            .bind(
                id,
                campaignId,
                normalized.fullName,
                normalized.phone,
                normalized.email,
                normalized.province,
                normalized.quantity,
                normalized.preferredDeliveryTime,
                REGISTRATION_CONSENT_VERSION,
                deleteTokenHash,
            )
            .run<MutationResult>();

        if (result.meta.changes !== 1) {
            throw new Error("Demand registration was not inserted.");
        }
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes(
                "registration_campaign_not_open_or_consent_missing",
            )
        ) {
            throw new RegistrationError(
                "campaign_unavailable",
                "Chiến dịch đăng ký hiện không mở.",
            );
        }
        throw error;
    }

    return { id, deleteToken };
}

export async function deleteDemandRegistration(
    db: D1Database,
    registrationId: string,
    deleteToken: string,
): Promise<boolean> {
    validateRegistrationId(registrationId);
    if (
        typeof deleteToken !== "string" ||
        deleteToken.length !== 64 ||
        !/^[a-f0-9]{64}$/i.test(deleteToken)
    ) {
        return false;
    }

    const result = await db
        .prepare(
            `DELETE FROM demand_registrations
             WHERE id = ? AND delete_token_hash = ?`,
        )
        .bind(registrationId, await hashToken(deleteToken))
        .run<MutationResult>();

    return result.meta.changes === 1;
}

export async function updateRegistrationCampaign(
    db: D1Database,
    actorUserId: string,
    input: {
        status: "draft" | "open" | "closed";
        opensAt: string | null;
        closesAt: string | null;
        retentionDays: number;
    },
): Promise<RegistrationCampaign> {
    if (
        !["draft", "open", "closed"].includes(input.status) ||
        !Number.isSafeInteger(input.retentionDays) ||
        input.retentionDays < 1
    ) {
        throw new RegistrationError(
            "invalid_input",
            "Trạng thái chiến dịch hoặc thời hạn lưu không hợp lệ.",
        );
    }

    let opensAt: string | null = null;
    let closesAt: string | null = null;
    if (input.opensAt !== null || input.closesAt !== null) {
        const opensTimestamp =
            typeof input.opensAt === "string" ? Date.parse(input.opensAt) : NaN;
        const closesTimestamp =
            typeof input.closesAt === "string"
                ? Date.parse(input.closesAt)
                : NaN;
        if (
            !Number.isFinite(opensTimestamp) ||
            !Number.isFinite(closesTimestamp) ||
            closesTimestamp <= opensTimestamp
        ) {
            throw new RegistrationError(
                "invalid_input",
                "Thời điểm mở và đóng chiến dịch không hợp lệ.",
            );
        }
        opensAt = new Date(opensTimestamp).toISOString();
        closesAt = new Date(closesTimestamp).toISOString();
    }

    if (input.status === "open" && (!opensAt || !closesAt)) {
        throw new RegistrationError(
            "invalid_input",
            "Cần đặt thời điểm mở và đóng trước khi mở chiến dịch.",
        );
    }
    if (
        input.status === "open" &&
        closesAt !== null &&
        Date.parse(closesAt) <= Date.now()
    ) {
        throw new RegistrationError(
            "invalid_input",
            "Thời điểm đóng phải nằm trong tương lai khi mở chiến dịch.",
        );
    }

    const result = await db
        .prepare(
            `UPDATE registration_campaigns
             SET status = ?,
                 opens_at = ?,
                 closes_at = ?,
                 closed_at = CASE
                     WHEN ? <> 'closed' THEN NULL
                     WHEN status <> 'closed' THEN CURRENT_TIMESTAMP
                     ELSE COALESCE(closed_at, CURRENT_TIMESTAMP)
                 END,
                 retention_days = ?,
                 updated_by_user_id = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
        )
        .bind(
            input.status,
            opensAt,
            closesAt,
            input.status,
            input.retentionDays,
            actorUserId,
            REGISTRATION_CAMPAIGN_ID,
        )
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new RegistrationError(
            "campaign_unavailable",
            "Không tìm thấy chiến dịch đăng ký.",
        );
    }

    const campaign = await getRegistrationCampaign(db);
    if (!campaign) {
        throw new Error("Registration campaign disappeared after update.");
    }
    return campaign;
}

export async function listRegistrationRecords(
    db: D1Database,
    actorUserId: string,
    options: {
        offset: number;
        limit: number;
        eventCode: "admin.viewed" | "admin.exported";
    },
): Promise<{ records: DemandRegistrationRecord[]; total: number }> {
    const offset = Number.isSafeInteger(options.offset)
        ? Math.max(0, Math.min(options.offset, 100000))
        : 0;
    const limit = Number.isSafeInteger(options.limit)
        ? Math.max(1, Math.min(options.limit, 500))
        : 100;
    const count = await db
        .prepare(
            `SELECT COUNT(*) AS total
             FROM demand_registrations
             WHERE campaign_id = ?`,
        )
        .bind(REGISTRATION_CAMPAIGN_ID)
        .first<CountResult>();
    const total = count?.total ?? 0;
    const recordCount = Math.max(0, Math.min(limit, total - offset));

    const auditResult = await db
        .prepare(
            `INSERT INTO registration_audit_events (
                id, actor_user_id, campaign_id, event_code, record_count
             ) VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(
            crypto.randomUUID(),
            actorUserId,
            REGISTRATION_CAMPAIGN_ID,
            options.eventCode,
            recordCount,
        )
        .run<MutationResult>();
    if (auditResult.meta.changes !== 1) {
        throw new Error("Registration data access audit was not written.");
    }

    const result = await db
        .prepare(
            `SELECT id, full_name, phone, email, province, quantity,
                    preferred_delivery_time, consent_version, consent_at,
                    created_at
             FROM demand_registrations
             WHERE campaign_id = ?
             ORDER BY created_at DESC, id DESC
             LIMIT ? OFFSET ?`,
        )
        .bind(REGISTRATION_CAMPAIGN_ID, limit, offset)
        .all<DemandRegistrationRecord>();

    return { records: result.results, total };
}
