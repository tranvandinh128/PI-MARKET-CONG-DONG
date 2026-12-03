
import { env } from "cloudflare:workers";
import { hashToken } from "@/lib/auth/security";

interface ResendBody {
    email?: unknown;
}

interface EmailEnvironment {
    MAILJET_API_KEY?: string;
    MAILJET_SECRET_KEY?: string;
}

const MAILJET_SENDER_EMAIL = "no-reply@pipi.com.vn";
const MAILJET_SENDER_NAME = "Pi Market Cộng Đồng";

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

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

async function sendEmail(
    apiKey: string,
    secretKey: string,
    email: string,
    displayName: string,
    code: string,
): Promise<boolean> {
    try {
        const safeName = escapeHtml(displayName);
        const authorization = btoa(`${apiKey}:${secretKey}`);

        const response = await fetch(
            "https://api.mailjet.com/v3.1/send",
            {
                method: "POST",
                headers: {
                    Authorization: `Basic ${authorization}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    Messages: [
                        {
                            From: {
                                Email: MAILJET_SENDER_EMAIL,
                                Name: MAILJET_SENDER_NAME,
                            },
                            To: [
                                {
                                    Email: email,
                                    Name: displayName,
                                },
                            ],
                            Subject: "Mã xác minh Pi Market Cộng Đồng",
                            TextPart:
                                `Xin chào ${displayName}. ` +
                                `Mã xác minh email của bạn là ${code}. ` +
                                "Mã có hiệu lực trong 10 phút. " +
                                "Không chia sẻ mã này với bất kỳ ai.",
                            HTMLPart: `
                                <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#302052">
                                    <h2>PI MARKET CỘNG ĐỒNG</h2>
                                    <p>Xin chào ${safeName},</p>
                                    <p>Bạn đã yêu cầu gửi lại mã xác minh tài khoản.</p>
                                    <p>Mã xác minh email của bạn là:</p>
                                    <div style="font-size:32px;font-weight:bold;letter-spacing:8px;padding:20px;background:#FFF0CC;text-align:center;border-radius:12px">
                                        ${code}
                                    </div>
                                    <p>Mã có hiệu lực trong <strong>10 phút</strong>.</p>
                                    <p>Không chia sẻ mã này với bất kỳ ai.</p>
                                    <p>Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email.</p>
                                    <hr />
                                    <p>Pi Market Cộng Đồng</p>
                                </div>
                            `,
                        },
                    ],
                }),
            },
        );

        if (!response.ok) {
            const errorText = await response.text();
            console.error(
                "Mailjet resend verification error:",
                response.status,
                errorText,
            );
            return false;
        }

        return true;
    } catch (error) {
        console.error("Mailjet resend verification request failed:", error);
        return false;
    }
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

        const emailEnvironment = env as unknown as EmailEnvironment;
        const mailjetApiKey = emailEnvironment.MAILJET_API_KEY;
        const mailjetSecretKey = emailEnvironment.MAILJET_SECRET_KEY;

        if (!mailjetApiKey || !mailjetSecretKey) {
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

        const emailSent = await sendEmail(
            mailjetApiKey,
            mailjetSecretKey,
            email,
            account.display_name,
            otp,
        );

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
