
import type { AuthorizationDatabase } from "@/lib/auth/governance-runtime";
import {
    getSessionTokenFromCookie,
    hashToken,
    verifyPassword,
} from "@/lib/auth/security";

const STEP_UP_VALIDITY_MINUTES = 10;
const MAX_FAILED_ATTEMPTS = 30;
const FAILED_ATTEMPT_WINDOW_MINUTES = 15;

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

interface SessionRecord {
    session_id: string;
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

async function getCurrentSuperAdminSession(
    db: AuthorizationDatabase,
    userId: string,
    request: Request,
): Promise<string | null> {
    const sessionToken = getSessionTokenFromCookie(
        request.headers.get("Cookie"),
    );

    if (!sessionToken) {
        return null;
    }

    const tokenHash = await hashToken(sessionToken);

    const session = await db
        .prepare(
            `SELECT s.id AS session_id
             FROM user_sessions s
             INNER JOIN users u ON u.id = s.user_id
             INNER JOIN user_roles ur ON ur.user_id = u.id
             INNER JOIN roles r ON r.id = ur.role_id
             WHERE s.session_token_hash = ?
               AND s.user_id = ?
               AND s.revoked_at IS NULL
               AND julianday(s.expires_at) > julianday('now')
               AND u.status = 'active'
               AND u.email_verified = 1
               AND r.role_code = 'super_admin'
               AND ur.status = 'active'
               AND ur.expires_at IS NULL
             LIMIT 1`,
        )
        .bind(tokenHash, userId)
        .first<SessionRecord>();

    return session?.session_id ?? null;
}

async function revokeCurrentStepUp(
    db: AuthorizationDatabase,
    userId: string,
    sessionId: string,
): Promise<void> {
    await db
        .prepare(
            `UPDATE admin_step_up_sessions
             SET revoked_at = CURRENT_TIMESTAMP
             WHERE user_id = ?
               AND session_id = ?
               AND revoked_at IS NULL`,
        )
        .bind(userId, sessionId)
        .run();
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
               AND created_at >= datetime(
                   'now',
                   '-${FAILED_ATTEMPT_WINDOW_MINUTES} minutes'
               )`,
        )
        .bind(userId)
        .first<FailedAttemptCount>();

    if ((failedAttempts?.total ?? 0) >= MAX_FAILED_ATTEMPTS) {
        throw new StepUpAuthenticationError("step_up_rate_limited");
    }

    // Xác minh phiên đăng nhập và vai trò Super Admin.
    const sessionId = await getCurrentSuperAdminSession(
        db,
        userId,
        request,
    );

    if (!sessionId) {
        await writeStepUpAudit(
            db,
            userId,
            "admin_step_up_failed",
            request,
        );

        throw new StepUpAuthenticationError("step_up_failed");
    }

    // Lấy mật khẩu đã mã hóa của tài khoản.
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
        password.length > 0 &&
        password.length <= 128 &&
        account?.password_hash !== null &&
        account?.password_hash !== undefined &&
        await verifyPassword(password, account.password_hash);

    if (!valid) {
        await writeStepUpAudit(
            db,
            userId,
            "admin_step_up_failed",
            request,
        );

        throw new StepUpAuthenticationError("step_up_failed");
    }

    // Thu hồi bằng chứng Step-up cũ của cùng phiên.
    await revokeCurrentStepUp(db, userId, sessionId);

    // Tạo mã định danh cho bằng chứng Step-up mới.
    const reservationId = crypto.randomUUID();

    // Chỉ tạo bằng chứng nếu phiên và vai trò vẫn hợp lệ.
    const inserted = await db
        .prepare(
            `INSERT INTO admin_step_up_sessions (
                id,
                user_id,
                session_id,
                expires_at
            )
            SELECT ?, ?, ?, datetime(
                'now',
                '+${STEP_UP_VALIDITY_MINUTES} minutes'
            )
            WHERE EXISTS (
                SELECT 1
                FROM user_sessions s
                INNER JOIN users u ON u.id = s.user_id
                INNER JOIN user_roles ur ON ur.user_id = u.id
                INNER JOIN roles r ON r.id = ur.role_id
                WHERE s.id = ?
                  AND s.user_id = ?
                  AND s.revoked_at IS NULL
                  AND julianday(s.expires_at) > julianday('now')
                  AND u.status = 'active'
                  AND u.email_verified = 1
                  AND r.role_code = 'super_admin'
                  AND ur.status = 'active'
                  AND ur.expires_at IS NULL
            )`,
        )
        .bind(
            reservationId,
            userId,
            sessionId,
            sessionId,
            userId,
        )
        .run<MutationResult>();

    if (inserted.meta.changes !== 1) {
        throw new StepUpAuthenticationError("step_up_failed");
    }

    // Ghi nhật ký thành công.
    try {
        await writeStepUpAudit(
            db,
            userId,
            "admin_step_up_succeeded",
            request,
        );
    } catch (error) {
        // Không giữ bằng chứng nếu nhật ký không được ghi.
        await db
            .prepare(
                `UPDATE admin_step_up_sessions
                 SET revoked_at = CURRENT_TIMESTAMP
                 WHERE id = ?
                   AND user_id = ?`,
            )
            .bind(reservationId, userId)
            .run();

        throw error;
    }
}

// Kiểm tra bằng chứng Step-up theo đúng tài khoản và phiên đăng nhập.
export async function hasValidStepUpSession(
    db: AuthorizationDatabase,
    userId: string,
    sessionId: string,
): Promise<boolean> {
    try {
        if (
            typeof userId !== "string" ||
            !userId.trim() ||
            typeof sessionId !== "string" ||
            !sessionId.trim()
        ) {
            return false;
        }

        const record = await db
            .prepare(
                `SELECT 1
                 FROM admin_step_up_sessions a
                 INNER JOIN user_sessions s
                    ON s.id = a.session_id
                 INNER JOIN users u
                    ON u.id = a.user_id
                 INNER JOIN user_roles ur
                    ON ur.user_id = u.id
                 INNER JOIN roles r
                    ON r.id = ur.role_id
                 WHERE a.user_id = ?
                   AND a.session_id = ?
                   AND a.revoked_at IS NULL
                   AND julianday(a.expires_at) > julianday('now')
                   AND s.user_id = a.user_id
                   AND s.revoked_at IS NULL
                   AND julianday(s.expires_at) > julianday('now')
                   AND u.status = 'active'
                   AND u.email_verified = 1
                   AND r.role_code = 'super_admin'
                   AND ur.status = 'active'
                   AND ur.expires_at IS NULL
                 LIMIT 1`,
            )
            .bind(userId, sessionId)
            .first();

        return record !== null;
    } catch (error) {
        console.error("Step-up session verification failed.", error);
        return false;
    }
}
