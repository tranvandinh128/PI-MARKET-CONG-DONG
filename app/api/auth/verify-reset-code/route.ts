import { env } from "cloudflare:workers";
import { hashToken } from "@/lib/auth/security";

interface VerifyResetBody {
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

        const body = rawBody as VerifyResetBody;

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

        const db = env.YEUPI_DB;

        const account = await db
            .prepare(
                `SELECT u.id
                 FROM users u
                 INNER JOIN user_auth_methods a
                    ON a.user_id = u.id
                 WHERE a.provider = 'email'
                   AND a.provider_user_id = ?
                   AND u.email_verified = 1
                   AND u.status = 'active'
                 LIMIT 1`,
            )
            .bind(email)
            .first<{ id: string }>();

        if (!account) {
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
                   AND verification_type = 'password_reset'
                   AND verified_at IS NULL
                 ORDER BY created_at DESC
                 LIMIT 1`,
            )
            .bind(account.id, email)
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
                    message: "Không tìm thấy mã khôi phục hợp lệ. Vui lòng yêu cầu mã mới.",
                },
                400,
            );
        }

        if (verification.attempts >= 5) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mã khôi phục đã vượt quá số lần thử. Vui lòng yêu cầu mã mới.",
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
                    message: "Mã khôi phục đã hết hạn. Vui lòng yêu cầu mã mới.",
                },
                400,
            );
        }

        const attemptResult = await db
            .prepare(
                `UPDATE verification_codes
                 SET attempts = attempts + 1
                 WHERE id = ?
                   AND verified_at IS NULL
                   AND attempts < 5
                   AND expires_at > ?`,
            )
            .bind(verification.id, new Date().toISOString())
            .run();

        if ((attemptResult.meta?.changes ?? 0) !== 1) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mã khôi phục không còn hiệu lực hoặc đã vượt quá số lần thử. Vui lòng yêu cầu mã mới.",
                },
                429,
            );
        }

        const submittedHash = await hashToken(code);

        if (submittedHash !== verification.code_hash) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mã khôi phục không chính xác.",
                },
                400,
            );
        }

        // Đánh dấu OTP đã xác minh để API đặt mật khẩu mới
        // có thể kiểm tra trạng thái xác minh này.
        const result = await db
            .prepare(
                `UPDATE verification_codes
                 SET verified_at = CURRENT_TIMESTAMP
                 WHERE id = ?
                   AND user_id = ?
                   AND verified_at IS NULL`,
            )
            .bind(verification.id, account.id)
            .run();

        if ((result.meta?.changes ?? 0) !== 1) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mã xác minh đã được sử dụng hoặc không còn hợp lệ.",
                },
                400,
            );
        }

        return jsonResponse({
            success: true,
            message: "Xác minh mã khôi phục thành công. Bạn có thể đặt mật khẩu mới.",
        });
    } catch (error) {
        console.error("Verify reset code error:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể xác minh mã khôi phục. Vui lòng thử lại.",
            },
            500,
        );
    }
}