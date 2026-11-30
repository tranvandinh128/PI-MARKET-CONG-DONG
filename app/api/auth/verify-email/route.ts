import { env } from "cloudflare:workers";
import { hashToken } from "@/lib/auth/security";

interface VerifyEmailBody {
    email?: unknown;
    code?: unknown;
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

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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
            .first<{ user_id: string }>();

        if (!authMethod) {
            return jsonResponse(
                {
                    success: false,
                    message: "Email hoặc mã xác minh không chính xác.",
                },
                400,
            );
        }

        const verification = await db
            .prepare(
                `SELECT
                    id,
                    user_id,
                    code_hash,
                    expires_at,
                    attempts,
                    verified_at
                 FROM verification_codes
                 WHERE user_id = ?
                   AND destination = ?
                   AND verification_type = 'account_verification'
                   AND verified_at IS NULL
                 ORDER BY created_at DESC
                 LIMIT 1`,
            )
            .bind(authMethod.user_id, email)
            .first<{
                id: string;
                user_id: string;
                code_hash: string;
                expires_at: string;
                attempts: number;
                verified_at: string | null;
            }>();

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

        if (
            !verification.expires_at ||
            new Date(verification.expires_at).getTime() <= Date.now()
        ) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới.",
                },
                400,
            );
        }

        await db
            .prepare(
                `UPDATE verification_codes
                 SET attempts = attempts + 1
                 WHERE id = ?
                   AND verified_at IS NULL`,
            )
            .bind(verification.id)
            .run();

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

        const result = await db.batch([
            db
                .prepare(
                    `UPDATE verification_codes
                     SET verified_at = CURRENT_TIMESTAMP
                     WHERE id = ?
                       AND verified_at IS NULL`,
                )
                .bind(verification.id),

            db
                .prepare(
                    `UPDATE users
                     SET email_verified = 1,
                         status = 'active',
                         updated_at = CURRENT_TIMESTAMP
                     WHERE id = ?
                       AND status = 'pending_verification'`,
                )
                .bind(verification.user_id),
        ]);

        return jsonResponse({
            success: true,
            message: "Xác minh email thành công. Tài khoản của bạn đã được kích hoạt.",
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