
import { env } from "cloudflare:workers";
import { hashToken } from "@/lib/auth/security";
import {
    isResendConfigured,
    sendAuthEmail,
} from "@/lib/email/resend";

interface ResendBody {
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
    let verificationId: string | null = null;
    let userId: string | null = null;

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

        const body = rawBody as ResendBody;

        const email =
            typeof body.email === "string"
                ? body.email.trim().toLowerCase()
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

        if (!isResendConfigured()) {
            console.error("Resend API key is not configured.");

            return jsonResponse(
                {
                    success: false,
                    message:
                        "Hệ thống gửi email chưa được cấu hình. Vui lòng thử lại sau.",
                },
                503,
            );
        }

        const db = env.YEUPI_DB;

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

        // Không tiết lộ email có đăng ký tài khoản hay không.
        if (!account || account.email_verified === 1) {
            return jsonResponse({
                success: true,
                message:
                    "Nếu tài khoản phù hợp, mã xác minh sẽ được gửi đến email.",
            });
        }

        if (account.status !== "pending_verification") {
            return jsonResponse({
                success: true,
                message:
                    "Nếu tài khoản phù hợp, mã xác minh sẽ được gửi đến email.",
            });
        }

        userId = account.id;

        // Giới hạn tối đa 3 yêu cầu trong 15 phút.
        const recentRequests = await db
            .prepare(
                `SELECT COUNT(*) AS total
                 FROM verification_codes
                 WHERE user_id = ?
                   AND destination = ?
                   AND verification_type = 'account_verification'
                   AND created_at >= datetime('now', '-15 minutes')`,
            )
            .bind(account.id, email)
            .first<{ total: number }>();

        if ((recentRequests?.total ?? 0) >= 3) {
            return jsonResponse(
                {
                    success: false,
                    message:
                        "Bạn đã yêu cầu gửi mã quá nhiều lần. Vui lòng thử lại sau.",
                },
                429,
            );
        }

        const otp = generateOTP();
        const otpHash = await hashToken(otp);

        verificationId = crypto.randomUUID();

        const expiresAt = new Date(
            Date.now() + 10 * 60 * 1000,
        ).toISOString();

        // Tạo mã mới nhưng chưa vô hiệu hóa mã cũ.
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
                    'account_verification',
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

        const emailSent = await sendAuthEmail({
            to: email,
            displayName: account.display_name,
            code: otp,
            purpose: "resend-verification",
        });

        if (!emailSent) {
            // Gửi thất bại: vô hiệu hóa riêng mã mới.
            // Mã cũ vẫn được giữ nguyên nếu còn hiệu lực.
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
                    emailSent: false,
                    message:
                        "Không gửi được email xác minh. Mã trước đó vẫn được giữ nếu còn hiệu lực. Vui lòng thử lại sau.",
                },
                502,
            );
        }

        // Chỉ khi gửi thành công mới vô hiệu hóa các mã cũ.
        await db
            .prepare(
                `UPDATE verification_codes
                 SET verified_at = CURRENT_TIMESTAMP
                 WHERE user_id = ?
                   AND destination = ?
                   AND verification_type = 'account_verification'
                   AND verified_at IS NULL
                   AND id <> ?`,
            )
            .bind(
                account.id,
                email,
                verificationId,
            )
            .run();

        return jsonResponse({
            success: true,
            emailSent: true,
            message:
                "Mã xác minh mới đã được gửi đến email của bạn. Mã có hiệu lực trong 10 phút.",
        });
    } catch (error) {
        // Nếu có lỗi trước khi gửi thành công, vô hiệu hóa mã mới
        // để tránh mã chưa gửi trở thành mã xác minh mới nhất.
        if (verificationId && userId) {
            try {
                await env.YEUPI_DB
                    .prepare(
                        `UPDATE verification_codes
                         SET verified_at = CURRENT_TIMESTAMP
                         WHERE id = ?
                           AND user_id = ?
                           AND verified_at IS NULL`,
                    )
                    .bind(verificationId, userId)
                    .run();
            } catch {
                // Không che mất lỗi xử lý chính.
            }
        }

        console.error("Resend verification error:", error);

        return jsonResponse(
            {
                success: false,
                message:
                    "Không thể gửi lại mã xác minh. Vui lòng thử lại sau.",
            },
            500,
        );
    }
}
