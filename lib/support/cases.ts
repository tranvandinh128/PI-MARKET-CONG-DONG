import { getSupportRuntimeGate } from "@/lib/support/runtime-gate";

export type SupportCaseStatus =
    | "open"
    | "in_progress"
    | "waiting_on_user"
    | "resolved"
    | "closed";

export interface SupportCaseSummary {
    id: string;
    requester_user_id: string | null;
    category: string;
    subject: string;
    status: SupportCaseStatus;
    created_at: string;
    updated_at: string;
    closed_at: string | null;
}

export interface SupportCaseMessage {
    id: string;
    sender_display_name: string;
    is_staff: number;
    body: string;
    created_at: string;
}

export interface SupportCaseDetail extends SupportCaseSummary {
    messages: SupportCaseMessage[];
}

export type SupportCaseStatusCounts = Record<SupportCaseStatus, number>;

interface MutationResult {
    meta: {
        changes: number;
    };
}

interface CaseAccessRecord {
    requester_user_id: string | null;
    status: SupportCaseStatus;
}

export class SupportCaseError extends Error {
    readonly code:
        | "invalid_input"
        | "intake_disabled"
        | "not_found"
        | "closed";

    constructor(
        code: SupportCaseError["code"],
        message: string,
    ) {
        super(message);
        this.name = "SupportCaseError";
        this.code = code;
    }
}

function normalizeText(
    value: string,
    minimum: number,
    maximum: number,
): string {
    const normalized = value.trim();
    if (
        normalized.length < minimum ||
        normalized.length > maximum ||
        normalized.includes("\0") ||
        new TextEncoder().encode(normalized).byteLength > maximum * 4
    ) {
        throw new SupportCaseError(
            "invalid_input",
            "Thông tin case không hợp lệ hoặc vượt quá giới hạn.",
        );
    }
    return normalized;
}

function validateCaseId(caseId: string): void {
    if (
        typeof caseId !== "string" ||
        caseId.length < 1 ||
        caseId.length > 128 ||
        caseId !== caseId.trim()
    ) {
        throw new SupportCaseError("invalid_input", "Mã case không hợp lệ.");
    }
}

function validateStatus(status: string): asserts status is SupportCaseStatus {
    if (
        ![
            "open",
            "in_progress",
            "waiting_on_user",
            "resolved",
            "closed",
        ].includes(status)
    ) {
        throw new SupportCaseError(
            "invalid_input",
            "Trạng thái case không hợp lệ.",
        );
    }
}

export async function createSupportCase(
    db: D1Database,
    requesterUserId: string,
    input: {
        category: string;
        subject: string;
        message: string;
    },
): Promise<string> {
    const category = normalizeText(input.category, 2, 64);
    const subject = normalizeText(input.subject, 5, 160);
    const message = normalizeText(input.message, 1, 4000);
    const gate = await getSupportRuntimeGate(db);
    if (
        !gate ||
        gate.case_intake_enabled !== 1 ||
        gate.case_retention_approved !== 1
    ) {
        throw new SupportCaseError(
            "intake_disabled",
            "Tiếp nhận yêu cầu hỗ trợ hiện chưa được bật.",
        );
    }

    const caseId = crypto.randomUUID();
    try {
        const results = await db.batch([
            db
                .prepare(
                    `INSERT INTO support_cases (
                        id, requester_user_id, category, subject
                    ) VALUES (?, ?, ?, ?)`,
                )
                .bind(caseId, requesterUserId, category, subject),
            db
                .prepare(
                    `INSERT INTO support_case_messages (
                        id, case_id, sender_user_id, body
                    ) VALUES (?, ?, ?, ?)`,
                )
                .bind(crypto.randomUUID(), caseId, requesterUserId, message),
        ]);
        if (
            results.length !== 2 ||
            results.some((result) => result.meta.changes !== 1)
        ) {
            throw new Error("Support case and first message were not saved.");
        }
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes(
                "support_case_intake_disabled_or_requester_inactive",
            )
        ) {
            throw new SupportCaseError(
                "intake_disabled",
                "Tiếp nhận yêu cầu hỗ trợ hiện chưa được bật.",
            );
        }
        throw error;
    }
    return caseId;
}

export async function listMySupportCases(
    db: D1Database,
    requesterUserId: string,
): Promise<SupportCaseSummary[]> {
    const result = await db
        .prepare(
            `SELECT id, requester_user_id, category, subject, status,
                    created_at, updated_at, closed_at
             FROM support_cases
             WHERE requester_user_id = ?
             ORDER BY updated_at DESC, id
             LIMIT 50`,
        )
        .bind(requesterUserId)
        .all<SupportCaseSummary>();
    return result.results;
}

export async function listSuperAdminSupportCases(
    db: D1Database,
    actorUserId: string,
    status: SupportCaseStatus | null,
    offset: number,
    limit: number,
): Promise<{
    cases: SupportCaseSummary[];
    total: number;
    statusCounts: SupportCaseStatusCounts;
}> {
    const [count, statusRows] = await Promise.all([
        db
        .prepare(
            `SELECT COUNT(*) AS total
             FROM support_cases
             WHERE (? IS NULL OR status = ?)`,
        )
        .bind(status, status)
        .first<{ total: number }>(),
        db
            .prepare(
                `SELECT status, COUNT(*) AS total
                 FROM support_cases
                 GROUP BY status`,
            )
            .all<{ status: SupportCaseStatus; total: number }>(),
    ]);
    const total = count?.total ?? 0;
    const statusCounts: SupportCaseStatusCounts = {
        open: 0,
        in_progress: 0,
        waiting_on_user: 0,
        resolved: 0,
        closed: 0,
    };
    for (const row of statusRows.results) {
        statusCounts[row.status] = row.total;
    }
    const safeOffset = Math.max(0, Math.min(offset, 100000));
    const safeLimit = Math.max(1, Math.min(limit, 100));
    const result = await db
        .prepare(
            `SELECT id, requester_user_id, category, subject, status,
                    created_at, updated_at, closed_at
             FROM support_cases
             WHERE (? IS NULL OR status = ?)
             ORDER BY
                CASE WHEN status IN ('open', 'in_progress', 'waiting_on_user')
                     THEN 0 ELSE 1 END,
                updated_at DESC, id
             LIMIT ? OFFSET ?`,
        )
        .bind(status, status, safeLimit, safeOffset)
        .all<SupportCaseSummary>();

    await auditSuperAdminCaseViews(
        db,
        actorUserId,
        result.results.map((supportCase) => supportCase.id),
    );
    return { cases: result.results, total, statusCounts };
}

async function auditSuperAdminCaseViews(
    db: D1Database,
    actorUserId: string,
    caseIds: string[],
): Promise<void> {
    if (caseIds.length === 0) return;
    await db.batch(
        caseIds.map((caseId) =>
            db
                .prepare(
                    `INSERT INTO support_case_events (
                        id, case_id, actor_user_id, event_code
                    ) VALUES (?, ?, ?, 'case.admin_viewed')`,
                )
                .bind(crypto.randomUUID(), caseId, actorUserId),
        ),
    );
}

export async function getMySupportCase(
    db: D1Database,
    caseId: string,
    requesterUserId: string,
): Promise<SupportCaseDetail | null> {
    validateCaseId(caseId);
    const supportCase = await db
        .prepare(
            `SELECT id, requester_user_id, category, subject, status,
                    created_at, updated_at, closed_at
             FROM support_cases
             WHERE id = ? AND requester_user_id = ?
             LIMIT 1`,
        )
        .bind(caseId, requesterUserId)
        .first<SupportCaseSummary>();
    if (!supportCase) return null;
    return {
        ...supportCase,
        messages: await listSupportCaseMessages(db, caseId),
    };
}

export async function getSuperAdminSupportCase(
    db: D1Database,
    caseId: string,
    actorUserId: string,
): Promise<SupportCaseDetail | null> {
    validateCaseId(caseId);
    const supportCase = await db
        .prepare(
            `SELECT id, requester_user_id, category, subject, status,
                    created_at, updated_at, closed_at
             FROM support_cases
             WHERE id = ?
             LIMIT 1`,
        )
        .bind(caseId)
        .first<SupportCaseSummary>();
    if (!supportCase) return null;
    await auditSuperAdminCaseViews(db, actorUserId, [caseId]);
    return {
        ...supportCase,
        messages: await listSupportCaseMessages(db, caseId),
    };
}

async function listSupportCaseMessages(
    db: D1Database,
    caseId: string,
): Promise<SupportCaseMessage[]> {
    const result = await db
        .prepare(
            `SELECT message.id,
                    COALESCE(sender.display_name, 'Tài khoản đã xóa')
                        AS sender_display_name,
                    CASE WHEN EXISTS (
                        SELECT 1
                        FROM user_roles role_assignment
                        JOIN roles role_definition
                          ON role_definition.id = role_assignment.role_id
                         AND role_definition.role_code = 'super_admin'
                        WHERE role_assignment.user_id = message.sender_user_id
                          AND role_assignment.status = 'active'
                          AND role_assignment.expires_at IS NULL
                    ) THEN 1 ELSE 0 END AS is_staff,
                    message.body, message.created_at
             FROM support_case_messages message
             LEFT JOIN users sender ON sender.id = message.sender_user_id
             WHERE message.case_id = ?
             ORDER BY message.created_at, message.id`,
        )
        .bind(caseId)
        .all<SupportCaseMessage>();
    return result.results;
}

export async function addSupportCaseMessage(
    db: D1Database,
    caseId: string,
    senderUserId: string,
    body: string,
    isSuperAdmin: boolean,
): Promise<void> {
    validateCaseId(caseId);
    const message = normalizeText(body, 1, 4000);
    const supportCase = await db
        .prepare(
            `SELECT requester_user_id, status
             FROM support_cases
             WHERE id = ?
             LIMIT 1`,
        )
        .bind(caseId)
        .first<CaseAccessRecord>();
    if (
        !supportCase ||
        (!isSuperAdmin && supportCase.requester_user_id !== senderUserId)
    ) {
        throw new SupportCaseError(
            "not_found",
            "Không tìm thấy case hỗ trợ.",
        );
    }
    if (supportCase.status === "closed") {
        throw new SupportCaseError(
            "closed",
            "Case đã đóng và không nhận thêm phản hồi.",
        );
    }

    try {
        const result = await db
            .prepare(
                `INSERT INTO support_case_messages (
                    id, case_id, sender_user_id, body
                ) VALUES (?, ?, ?, ?)`,
            )
            .bind(crypto.randomUUID(), caseId, senderUserId, message)
            .run<MutationResult>();
        if (result.meta.changes !== 1) {
            throw new Error("Support case message was not saved.");
        }
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes("support_case_message_forbidden")
        ) {
            throw new SupportCaseError(
                "not_found",
                "Không tìm thấy case hỗ trợ.",
            );
        }
        throw error;
    }
}

export async function setSupportCaseStatus(
    db: D1Database,
    caseId: string,
    actorUserId: string,
    status: string,
): Promise<void> {
    validateCaseId(caseId);
    validateStatus(status);
    const result = await db
        .prepare(
            `UPDATE support_cases
             SET status = ?,
                 closed_at = CASE
                     WHEN ? = 'closed'
                     THEN strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
                     ELSE NULL
                 END,
                 updated_by_user_id = ?,
                 updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
             WHERE id = ?`,
        )
        .bind(status, status, actorUserId, caseId)
        .run<MutationResult>();
    if (result.meta.changes !== 1) {
        throw new SupportCaseError(
            "not_found",
            "Không tìm thấy case hỗ trợ.",
        );
    }
}

export function isSupportCaseStatus(
    value: unknown,
): value is SupportCaseStatus {
    return (
        value === "open" ||
        value === "in_progress" ||
        value === "waiting_on_user" ||
        value === "resolved" ||
        value === "closed"
    );
}
