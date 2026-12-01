
import { env } from "cloudflare:workers";
import { hashToken } from "@/lib/auth/security";

interface VerifyEmailBody {
    email?: unknown;
    code?: unknown;
}

interface AuthMethodRecord {
    user_id: string;
}

interface VerificationRecord {
    id: string;
    user_id: string;
    code_hash: string;
    expires_at: string;
    attempts: number;
}

interface UserRecord {
    id: string;
    status: string;
    email_verified: number;
}

function jsonResponse(
    data: Record<string, unknown>,
    status = 200,
): Response {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store",
    },
    });
}

export async function POST(request: Request): Promise<Response> {
    try {
        const rawBody: unknown = await request.json();

        if (
            typeof rawBody !== "object" ||
            rawBody === null ||
            Array.isArray(rawBody)
        ) {
            return jsonResponse(
                { success: false, message: "Dữ liệu không hợp lệ." },
                400,
            );
        }

        const body = rawBody as VerifyEmailBody;

        const email =
            typeof body.email === "string"
                ? body.email.trim().toLowerCase()
                : "";

        const code =
            typeof body.code === "string"
                ? body.code.trim()
                : "";

        if (
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            return jsonResponse(
                { success: false, message: "Email không hợp lệ." },
                400,
            );
        }

        if (!/^\d{6}$/.test(code)) {
            return jsonResponse(
                { success: false, message: "Mã xác minh phải gồm 6 chữ số." },
                400,
            );
        }

        const db = env.PI_MARKET_DB;

        const authMethod = await db
            .prepare(
                `SELECT user_id
                 FROM user_auth_methods
                 WHERE provider = 'email'
                   AND provider_user_id = ?
                 LIMIT 1`,
            )
            .bind(email)
            .first<AuthMethodRecord>();

        if (!authMethod) {
            return jsonResponse(
                {
                    success: false,
                    message: "Email hoặc mã xác minh không chính xác.",
                },
                400,
            );
        }

        const user = await db
            .prepare(
                `SELECT id, status, email_verified
                 FROM users
                 WHERE id = ?
                 LIMIT 1`,
            )
            .bind(authMethod.user_id)
            .first<UserRecord>();

        if (!user) {
            return jsonResponse(
                {
                    success: false,
                    message: "Không tìm thấy tài khoản phù hợp.",
                },
                404,
            );
        }

        if (user.email_verified === 1 && user.status === "active") {
            return jsonResponse({
                success: true,
                alreadyVerified: true,
                message: "Email này đã được xác minh. Bạn có thể đăng nhập.",
            });
        }

        if (user.status !== "pending_verification") {
            return jsonResponse(
                {
                    success: false,
                    message: "Tài khoản hiện không thể xác minh email.",
                },
                403,
            );
        }

        const verification = await db
            .prepare(
                `SELECT
                    id,
                    user_id,
                    code_hash,
                    expires_at,
                    attempts
                 FROM verification_codes
                 WHERE user_id = ?
                   AND destination = ?
                   AND verification_type = 'account_verification'
                   AND verified_at IS NULL
                 ORDER BY created_at DESC
                 LIMIT 1`,
            )
            .bind(authMethod.user_id, email)
            .first<VerificationRecord>();

        if (!verification) {
            return jsonResponse(
                {
                    success: false,
                    message: "Không tìm thấy mã xác minh hợp lệ. Vui lòng yêu cầu gửi lại mã.",
                },
                400,
            );
        }

        if (verification.attempts >= 5) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mã xác minh đã vượt quá số lần thử. Vui lòng yêu cầu mã mới.",
                },
                429,
            );
        }

        const expirationTime = new Date(
            verification.expires_at,
        ).getTime();

        if (
            !Number.isFinite(expirationTime) ||
            expirationTime <= Date.now()
        ) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới.",
                },
                400,
            );
        }

        // Tăng số lần thử có điều kiện.
        const attemptResult = await db
            .prepare(
                `UPDATE verification_codes
                 SET attempts = attempts + 1
                 WHERE id = ?
                   AND verified_at IS NULL
                   AND attempts < 5
                   AND expires_at > ?`,
            )
            .bind(
                verification.id,
                new Date().toISOString(),
            )
            .run();

        if ((attemptResult.meta?.changes ?? 0) !== 1) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mã xác minh không còn hiệu lực hoặc đã vượt quá số lần thử.",
                },
                429,
            );
        }

        const submittedHash = await hashToken(code);

        if (submittedHash !== verification.code_hash) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mã xác minh không chính xác.",
                },
                400,
            );
        }

        const now = new Date().toISOString();

        // Cập nhật tài khoản, phương thức email và mã OTP
        // trong cùng một batch giao dịch D1.
        const results = await db.batch([
            db
                .prepare(
                    `UPDATE users
                     SET email_verified = 1,
                         status = 'active',
                         updated_at = CURRENT_TIMESTAMP
                     WHERE id = ?
                       AND status = 'pending_verification'
                       AND email_verified = 0
                       AND EXISTS (
                           SELECT 1
                           FROM verification_codes
                           WHERE id = ?
                             AND user_id = ?
                             AND code_hash = ?
                             AND verified_at IS NULL
                             AND expires_at > ?
                       )`,
                )
                .bind(
                    authMethod.user_id,
                    verification.id,
                    authMethod.user_id,
                    submittedHash,
                    now,
                ),

            db
                .prepare(
                    `UPDATE user_auth_methods
                     SET verified_at = CURRENT_TIMESTAMP,
                         updated_at = CURRENT_TIMESTAMP
                     WHERE user_id = ?
                       AND provider = 'email'
                       AND provider_user_id = ?
                       AND EXISTS (
                           SELECT 1
                           FROM users
                           WHERE id = ?
                             AND status = 'active'
                             AND email_verified = 1
                       )`,
                )
                .bind(
                    authMethod.user_id,
                    email,
                    authMethod.user_id,
                ),

            db
                .prepare(
                    `UPDATE verification_codes
                     SET verified_at = CURRENT_TIMESTAMP
                     WHERE id = ?
                       AND user_id = ?
                       AND verified_at IS NULL
                       AND EXISTS (
                           SELECT 1
                           FROM users
                           WHERE id = ?
                             AND status = 'active'
                             AND email_verified = 1
                       )`,
                )
                .bind(
                    verification.id,
                    authMethod.user_id,
                    authMethod.user_id,
                ),
        ]);

        const activationChanges =
            results[0]?.meta?.changes ?? 0;

        if (activationChanges !== 1) {
            const currentUser = await db
                .prepare(
                    `SELECT status, email_verified
                     FROM users
                     WHERE id = ?
                     LIMIT 1`,
                )
                .bind(authMethod.user_id)
                .first<{
                    status: string;
                    email_verified: number;
                }>();

            if (
                currentUser?.status === "active" &&
                currentUser.email_verified === 1
            ) {
                return jsonResponse({
                    success: true,
                    alreadyVerified: true,
                    message: "Email đã được xác minh. Bạn có thể đăng nhập.",
                });
            }

            return jsonResponse(
                {
                    success: false,
                    message: "Không thể kích hoạt tài khoản. Vui lòng yêu cầu mã xác minh mới.",
                },
                409,
            );
        }

        return jsonResponse({
            success: true,
            message: "Xác minh email thành công. Tài khoản của bạn đã được kích hoạt. Bạn có thể đăng nhập.",
        });
    } catch (error) {
        console.error("Verify email error:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể xác minh email. Vui lòng thử lại.",
            },
            500,
        );
    }
}
