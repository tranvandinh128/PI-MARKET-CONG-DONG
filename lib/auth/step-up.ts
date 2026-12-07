import type { AuthorizationDatabase } from "@/lib/auth/governance-runtime";
import { verifyPassword } from "@/lib/auth/security";

export class StepUpAuthenticationError extends Error {
    readonly code: "step_up_failed" | "step_up_rate_limited";

    constructor(code: "step_up_failed" | "step_up_rate_limited") {
        super(
            code === "step_up_rate_limited"
                ? "Bạn đã thử xác thực lại quá nhiều lần. Vui lòng thử lại sau."
                : "Xác thực lại không thành công.",
        );
        this.name = "StepUpAuthenticationError";
        this.code = code;
    }
}

interface FailedAttemptCount {
    total: number;
}

interface PasswordRecord {
    password_hash: string | null;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

async function writeStepUpAudit(
    db: AuthorizationDatabase,
    userId: string,
    eventType: "admin_step_up_failed" | "admin_step_up_succeeded",
    request: Request,
): Promise<void> {
    const result = await db
        .prepare(
            `INSERT INTO security_audit_logs (
                id,
                user_id,
                event_type,
                description,
                ip_address,
                user_agent
            ) VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .bind(
            crypto.randomUUID(),
            userId,
            eventType,
            eventType === "admin_step_up_failed"
                ? "Xác thực lại cho thao tác quản trị thất bại."
                : "Xác thực lại cho thao tác quản trị thành công.",
            request.headers.get("CF-Connecting-IP")?.slice(0, 64) ?? null,
            request.headers.get("User-Agent")?.slice(0, 200) ?? null,
        )
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new Error("Step-up audit record was not written.");
    }
}

export async function verifyStepUpPassword(
    db: AuthorizationDatabase,
    userId: string,
    password: string,
    request: Request,
): Promise<void> {
    const failedAttempts = await db
        .prepare(
            `SELECT COUNT(*) AS total
             FROM security_audit_logs
             WHERE user_id = ?
               AND event_type = 'admin_step_up_failed'
               AND created_at >= datetime('now', '-15 minutes')`,
        )
        .bind(userId)
        .first<FailedAttemptCount>();

    if ((failedAttempts?.total ?? 0) >= 30) {
        throw new StepUpAuthenticationError("step_up_rate_limited");
    }

    const account = await db
        .prepare(
            `SELECT password_hash
             FROM user_auth_methods
             WHERE user_id = ?
               AND provider = 'email'
               AND password_hash IS NOT NULL
             ORDER BY is_primary DESC
             LIMIT 1`,
        )
        .bind(userId)
        .first<PasswordRecord>();

    const valid =
        typeof password === "string" &&
        password.length <= 128 &&
        account?.password_hash !== null &&
        account?.password_hash !== undefined &&
        await verifyPassword(password, account.password_hash);

    await writeStepUpAudit(
        db,
        userId,
        valid ? "admin_step_up_succeeded" : "admin_step_up_failed",
        request,
    );

    if (!valid) {
        throw new StepUpAuthenticationError("step_up_failed");
    }
}
