import { env } from "cloudflare:workers";
import { hashPassword, hashToken } from "@/lib/auth/security";

interface ResetPasswordBody {
    email?: unknown;
    newPassword?: unknown;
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

        const body = rawBody as ResetPasswordBody;

        const email =
            typeof body.email === "string"
                ? body.email.trim().toLowerCase()
                : "";

        const newPassword =
            typeof body.newPassword === "string"
                ? body.newPassword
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

        if (newPassword.length < 12 || newPassword.length > 128) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mật khẩu mới phải từ 12 đến 128 ký tự.",
                },
                400,
            );
        }

        const db = env.PI_MARKET_DB;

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
                    message: "Không thể thực hiện yêu cầu đặt lại mật khẩu.",
                },
                400,
            );
        }

        // Chỉ chấp nhận OTP khôi phục đã xác minh,
        // còn trong thời hạn và chưa bị xóa.
        const verification = await db
            .prepare(
                `SELECT id
                 FROM verification_codes
                 WHERE user_id = ?
                   AND destination = ?
                   AND verification_type = 'password_reset'
                   AND verified_at IS NOT NULL
                   AND expires_at > ?
                   AND attempts <= 5
                 ORDER BY created_at DESC
                 LIMIT 1`,
            )
            .bind(
                account.id,
                email,
                new Date().toISOString(),
            )
            .first<{ id: string }>();

        if (!verification) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mã khôi phục chưa được xác minh, đã hết hạn hoặc không còn hợp lệ.",
                },
                400,
            );
        }

        const newPasswordHash = await hashPassword(newPassword);

        // Điều kiện EXISTS giúp việc cập nhật mật khẩu
        // chỉ thực hiện khi mã xác minh vẫn hợp lệ.
        const updatePassword = db
            .prepare(
                `UPDATE user_auth_methods
                 SET password_hash = ?
                 WHERE user_id = ?
                   AND provider = 'email'
                   AND provider_user_id = ?
                   AND EXISTS (
                       SELECT 1
                       FROM verification_codes v
                       WHERE v.id = ?
                         AND v.user_id = ?
                         AND v.destination = ?
                         AND v.verification_type = 'password_reset'
                         AND v.verified_at IS NOT NULL
                         AND v.expires_at > ?
                   )`,
            )
            .bind(
                newPasswordHash,
                account.id,
                email,
                verification.id,
                account.id,
                email,
                new Date().toISOString(),
            );

        // Xóa mã khôi phục sau khi sử dụng.
        const deleteVerification = db
            .prepare(
                `DELETE FROM verification_codes
                 WHERE id = ?
                   AND user_id = ?
                   AND verification_type = 'password_reset'
                   AND verified_at IS NOT NULL
                   AND expires_at > ?`,
            )
            .bind(
                verification.id,
                account.id,
                new Date().toISOString(),
            );

        // Vô hiệu hóa các phiên đăng nhập cũ.
        const deleteSessions = db
            .prepare(
                `DELETE FROM user_sessions
                 WHERE user_id = ?`,
            )
            .bind(account.id);

        const results = await db.batch([
            updatePassword,
            deleteVerification,
            deleteSessions,
        ]);

        const passwordUpdated = results[0]?.meta?.changes ?? 0;

        if (passwordUpdated !== 1) {
            return jsonResponse(
                {
                    success: false,
                    message: "Không thể đặt lại mật khẩu. Mã khôi phục có thể đã hết hạn hoặc được sử dụng.",
                },
                400,
            );
        }

        return jsonResponse({
            success: true,
            message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.",
        });
    } catch (error) {
        console.error("Reset password error:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể đặt lại mật khẩu. Vui lòng thử lại.",
            },
            500,
        );
    }
}