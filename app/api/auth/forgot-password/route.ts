
import { env } from "cloudflare:workers";
import { hashToken } from "@/lib/auth/security";
import {
    isResendConfigured,
    sendAuthEmail,
} from "@/lib/email/resend";

interface ForgotPasswordBody {
    email?: unknown;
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

function generateOTP(): string {
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);

    return (bytes[0] % 1_000_000).toString().padStart(6, "0");
}

export async function POST(request: Request): Promise<Response> {
    let db: D1Database | undefined;
    let verificationId: string | undefined;
    let accountId: string | undefined;
    let email: string | undefined;
    let emailSent = false;

    try {
        // Kiểm tra cấu hình Resend.
        if (!isResendConfigured()) {
            return jsonResponse(
                {
                    success: false,
                    message: "Hệ thống gửi email chưa được cấu hình.",
                },
                503,
            );
        }

        // Kiểm tra dữ liệu đầu vào.
        const rawBody: unknown = await request.json();

        if (
            typeof rawBody !== "object" ||
            rawBody === null ||
            Array.isArray(rawBody)
        ) {
            return jsonResponse(
                {
                    success: false,
                    message: "Dữ liệu không hợp lệ.",
                },
                400,
            );
        }

        const body = rawBody as ForgotPasswordBody;

        email =
            typeof body.email === "string"
                ? body.email.trim().toLowerCase()
                : "";

        if (
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            return jsonResponse(
                {
                    success: false,
                    message: "Email không hợp lệ.",
                },
                400,
            );
        }

        db = env.YEUPI_DB;

        // Tìm tài khoản sử dụng email.
        const account = await db
            .prepare(
                `SELECT
                    u.id,
                    u.display_name,
                    u.status,
                    u.email_verified
                 FROM users u
                 INNER JOIN user_auth_methods a
                    ON a.user_id = u.id
                 WHERE a.provider = 'email'
                   AND a.provider_user_id = ?
                 LIMIT 1`,
            )
            .bind(email)
            .first<{
                id: string;
                display_name: string;
                status: string;
                email_verified: number;
            }>();

        // Phản hồi chung nhằm tránh tiết lộ email có tài khoản hay không.
        const genericResponse = () =>
            jsonResponse({
                success: true,
                message:
                    "Nếu email thuộc tài khoản hợp lệ, mã khôi phục sẽ được gửi đến email đó.",
            });

        if (
            !account ||
            account.email_verified !== 1 ||
            account.status !== "active"
        ) {
            return genericResponse();
        }

        accountId = account.id;

        // Giới hạn tối đa 3 lần yêu cầu trong 15 phút.
        const recentRequests = await db
            .prepare(
                `SELECT COUNT(*) AS total
                 FROM verification_codes
                 WHERE user_id = ?
                   AND destination = ?
                   AND verification_type = 'password_reset'
                   AND created_at >= datetime('now', '-15 minutes')`,
            )
            .bind(account.id, email)
            .first<{ total: number }>();

        if ((recentRequests?.total ?? 0) >= 3) {
            return genericResponse();
        }

        // Tạo mã OTP mới.
        const otp = generateOTP();
        const otpHash = await hashToken(otp);

        verificationId = crypto.randomUUID();

        const expiresAt = new Date(
            Date.now() + 10 * 60 * 1000,
        ).toISOString();

        // Chỉ tạo mã mới, chưa vô hiệu hóa mã cũ.
        await db
            .prepare(
                `INSERT INTO verification_codes (
                    id,
                    user_id,
                    destination,
                    verification_type,
                    code_hash,
                    expires_at,
                    attempts,
                    created_at
                )
                VALUES (
                    ?,
                    ?,
                    ?,
                    'password_reset',
                    ?,
                    ?,
                    0,
                    CURRENT_TIMESTAMP
                )`,
            )
            .bind(
                verificationId,
                account.id,
                email,
                otpHash,
                expiresAt,
            )
            .run();

        // Gửi email khôi phục mật khẩu bằng Resend.
        emailSent = await sendAuthEmail({
            to: email,
            displayName: account.display_name,
            code: otp,
            purpose: "password-reset",
        });

        if (!emailSent) {
            // Gửi thất bại: chỉ vô hiệu hóa mã vừa tạo.
            // Các mã cũ vẫn được giữ nguyên.
            await db
                .prepare(
                    `UPDATE verification_codes
                     SET verified_at = CURRENT_TIMESTAMP
                     WHERE id = ?
                       AND verified_at IS NULL`,
                )
                .bind(verificationId)
                .run();

            return jsonResponse(
                {
                    success: false,
                    message:
                        "Không gửi được email khôi phục. Vui lòng thử lại sau.",
                },
                502,
            );
        }

        // Gửi thành công: vô hiệu hóa các mã khôi phục cũ.
        // Giữ lại mã mới vừa gửi.
        await db
            .prepare(
                `UPDATE verification_codes
                 SET verified_at = CURRENT_TIMESTAMP
                 WHERE user_id = ?
                   AND destination = ?
                   AND verification_type = 'password_reset'
                   AND verified_at IS NULL
                   AND id != ?`,
            )
            .bind(
                account.id,
                email,
                verificationId,
            )
            .run();

        return genericResponse();
    } catch (error) {
        console.error("Forgot password error:", error);

        // Nếu phát sinh lỗi trước khi gửi email thành công,
        // vô hiệu hóa mã mới nếu mã đó đã được tạo.
        if (
            db &&
            verificationId &&
            !emailSent
        ) {
            try {
                await db
                    .prepare(
                        `UPDATE verification_codes
                         SET verified_at = CURRENT_TIMESTAMP
                         WHERE id = ?
                           AND verified_at IS NULL`,
                    )
                    .bind(verificationId)
                    .run();
            } catch (cleanupError) {
                console.error(
                    "Forgot password OTP cleanup error:",
                    cleanupError,
                );
            }
        }

        return jsonResponse(
            {
                success: false,
                message: "Không thể xử lý yêu cầu. Vui lòng thử lại.",
            },
            500,
        );
    }
}
