export interface SupportPolicyGate {
    id: number;
    case_retention_days: number | null;
    case_retention_policy: string;
    case_retention_approved: number;
    severity_sla_policy: string;
    severity_sla_approved: number;
    assignment_policy: string;
    assignment_approved: number;
    attachment_policy: string;
    attachment_approved: number;
    email_policy: string;
    email_approved: number;
    ai_policy: string;
    ai_approved: number;
    updated_by_user_id: string | null;
    updated_at: string;
    operations_enabled: 0;
}

export interface SupportPolicyVersion {
    id: string;
    version_number: number;
    case_retention_days: number | null;
    case_retention_approved: number;
    severity_sla_approved: number;
    assignment_approved: number;
    attachment_approved: number;
    email_approved: number;
    ai_approved: number;
    changed_by_user_id: string;
    created_at: string;
}

export interface SupportPolicyUpdate {
    caseRetentionDays: number | null;
    caseRetentionPolicy: string;
    caseRetentionApproved: boolean;
    severitySlaPolicy: string;
    severitySlaApproved: boolean;
    assignmentPolicy: string;
    assignmentApproved: boolean;
    attachmentPolicy: string;
    attachmentApproved: boolean;
    emailPolicy: string;
    emailApproved: boolean;
    aiPolicy: string;
    aiApproved: boolean;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

export class SupportPolicyError extends Error {
    readonly code: "invalid_input";

    constructor(message: string) {
        super(message);
        this.name = "SupportPolicyError";
        this.code = "invalid_input";
    }
}

const POLICY_FIELDS = [
    ["caseRetentionPolicy", "caseRetentionApproved", "Retention"],
    ["severitySlaPolicy", "severitySlaApproved", "Severity/SLA"],
    ["assignmentPolicy", "assignmentApproved", "Phân công"],
    ["attachmentPolicy", "attachmentApproved", "Tệp đính kèm"],
    ["emailPolicy", "emailApproved", "Email/cảnh báo"],
    ["aiPolicy", "aiApproved", "AI"],
] as const;

function normalizePolicyText(value: string, label: string): string {
    if (
        typeof value !== "string" ||
        value.length > 5000 ||
        value.includes("\0")
    ) {
        throw new SupportPolicyError(
            `Nội dung chính sách ${label} không hợp lệ.`,
        );
    }
    return value.trim();
}

function normalizeUpdate(input: SupportPolicyUpdate): SupportPolicyUpdate {
    if (
        input.caseRetentionDays !== null &&
        (!Number.isSafeInteger(input.caseRetentionDays) ||
            input.caseRetentionDays < 1)
    ) {
        throw new SupportPolicyError(
            "Thời hạn lưu case phải là số ngày nguyên dương hoặc để trống.",
        );
    }

    const normalized = {
        ...input,
        caseRetentionPolicy: normalizePolicyText(
            input.caseRetentionPolicy,
            "Retention",
        ),
        severitySlaPolicy: normalizePolicyText(
            input.severitySlaPolicy,
            "Severity/SLA",
        ),
        assignmentPolicy: normalizePolicyText(
            input.assignmentPolicy,
            "phân công",
        ),
        attachmentPolicy: normalizePolicyText(
            input.attachmentPolicy,
            "tệp đính kèm",
        ),
        emailPolicy: normalizePolicyText(input.emailPolicy, "email/cảnh báo"),
        aiPolicy: normalizePolicyText(input.aiPolicy, "AI"),
    };

    for (const [textKey, approvedKey, label] of POLICY_FIELDS) {
        if (
            normalized[approvedKey] &&
            normalized[textKey].trim().length < 20
        ) {
            throw new SupportPolicyError(
                `Cần mô tả chính sách ${label} (ít nhất 20 ký tự) trước khi ghi nhận đã duyệt.`,
            );
        }
    }
    if (
        normalized.caseRetentionApproved &&
        normalized.caseRetentionDays === null
    ) {
        throw new SupportPolicyError(
            "Cần đặt thời hạn lưu trước khi ghi nhận chính sách Retention đã duyệt.",
        );
    }

    return normalized;
}

export async function getSupportPolicyGate(
    db: D1Database,
): Promise<SupportPolicyGate | null> {
    return db
        .prepare(
            `SELECT id, case_retention_days, case_retention_policy,
                    case_retention_approved, severity_sla_policy,
                    severity_sla_approved, assignment_policy,
                    assignment_approved, attachment_policy,
                    attachment_approved, email_policy, email_approved,
                    ai_policy, ai_approved, updated_by_user_id, updated_at,
                    0 AS operations_enabled
             FROM support_policy_gate
             WHERE id = 1`,
        )
        .first<SupportPolicyGate>();
}

export async function listSupportPolicyVersions(
    db: D1Database,
): Promise<SupportPolicyVersion[]> {
    const result = await db
        .prepare(
            `SELECT id, version_number, case_retention_days,
                    case_retention_approved, severity_sla_approved,
                    assignment_approved, attachment_approved,
                    email_approved, ai_approved, changed_by_user_id,
                    created_at
             FROM support_policy_versions
             ORDER BY version_number DESC
             LIMIT 50`,
        )
        .all<SupportPolicyVersion>();
    return result.results;
}

export async function updateSupportPolicyGate(
    db: D1Database,
    actorUserId: string,
    input: SupportPolicyUpdate,
): Promise<void> {
    const policy = normalizeUpdate(input);
    const result = await db
        .prepare(
            `UPDATE support_policy_gate
             SET case_retention_days = ?,
                 case_retention_policy = ?,
                 case_retention_approved = ?,
                 severity_sla_policy = ?,
                 severity_sla_approved = ?,
                 assignment_policy = ?,
                 assignment_approved = ?,
                 attachment_policy = ?,
                 attachment_approved = ?,
                 email_policy = ?,
                 email_approved = ?,
                 ai_policy = ?,
                 ai_approved = ?,
                 updated_by_user_id = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = 1`,
        )
        .bind(
            policy.caseRetentionDays,
            policy.caseRetentionPolicy,
            Number(policy.caseRetentionApproved),
            policy.severitySlaPolicy,
            Number(policy.severitySlaApproved),
            policy.assignmentPolicy,
            Number(policy.assignmentApproved),
            policy.attachmentPolicy,
            Number(policy.attachmentApproved),
            policy.emailPolicy,
            Number(policy.emailApproved),
            policy.aiPolicy,
            Number(policy.aiApproved),
            actorUserId,
        )
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new Error("Support policy gate was not updated.");
    }
}
