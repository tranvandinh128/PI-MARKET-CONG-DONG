export interface SupportRuntimeGate {
    id: number;
    case_intake_enabled: number;
    case_retention_days: number | null;
    case_retention_approved: number;
    updated_by_user_id: string | null;
    updated_at: string;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

export class SupportRuntimeGateError extends Error {
    readonly code: "retention_policy_required";

    constructor(message: string) {
        super(message);
        this.name = "SupportRuntimeGateError";
        this.code = "retention_policy_required";
    }
}

export async function getSupportRuntimeGate(
    db: D1Database,
): Promise<SupportRuntimeGate | null> {
    return db
        .prepare(
            `SELECT runtime.id, runtime.case_intake_enabled,
                    policy.case_retention_days,
                    policy.case_retention_approved,
                    runtime.updated_by_user_id, runtime.updated_at
             FROM support_runtime_gate runtime
             JOIN support_policy_gate policy ON policy.id = 1
             WHERE runtime.id = 1`,
        )
        .first<SupportRuntimeGate>();
}

export async function setSupportCaseIntake(
    db: D1Database,
    actorUserId: string,
    enabled: boolean,
): Promise<SupportRuntimeGate> {
    const policy = await getSupportRuntimeGate(db);
    if (!policy) {
        throw new Error("Support runtime gate is not initialized.");
    }
    if (
        enabled &&
        (policy.case_retention_approved !== 1 ||
            policy.case_retention_days === null ||
            policy.case_retention_days < 1)
    ) {
        throw new SupportRuntimeGateError(
            "Cần ghi nhận chính sách retention đã duyệt và số ngày lưu hợp lệ trước khi bật tiếp nhận case.",
        );
    }

    const result = await db
        .prepare(
            `UPDATE support_runtime_gate
             SET case_intake_enabled = ?,
                 updated_by_user_id = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = 1`,
        )
        .bind(Number(enabled), actorUserId)
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new Error("Support runtime gate was not updated.");
    }
    const updated = await getSupportRuntimeGate(db);
    if (!updated) {
        throw new Error("Support runtime gate disappeared after update.");
    }
    return updated;
}
