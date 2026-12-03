
import { env } from "cloudflare:workers";
import { hashToken } from "@/lib/auth/security";

interface ForgotPasswordBody {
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

async function sendResetEmail(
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
                            Subject: "Mã khôi phục mật khẩu Pi Market Cộng Đồng",
                            TextPart:
                                `Xin chào ${displayName}. ` +
                                `Mã khôi phục mật khẩu của bạn là ${code}. ` +
                                "Mã có hiệu lực trong 10 phút. " +
                                "Không chia sẻ mã này với bất kỳ ai.",
                            HTMLPart: `
                                <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#302052">
                                    <h2>PI MARKET CỘNG ĐỒNG</h2>
                                    <p>Xin chào ${safeName},</p>
                                    <p>Bạn đã yêu cầu khôi phục mật khẩu tài khoản.</p>
                                    <p>Mã xác minh để khôi phục mật khẩu của bạn là:</p>
                                    <div style="font-size:32px;font-weight:bold;letter-spacing:8px;padding:20px;background:#FFF0CC;text-align:center;border-radius:12px">
                                        ${code}
                                    </div>
                                    <p>Mã có hiệu lực trong <strong>10 phút</strong>.</p>
                                    <p>Không chia sẻ mã này với bất kỳ ai.</p>
                                    <p>Nếu bạn không thực hiện yêu cầu này, hãy bỏ qua email này.</p>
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
                "Mailjet password reset email error:",
                response.status,
                errorText,
            );
            return false;
        }

        return true;
    } catch (error) {
        console.error("Mailjet password reset request failed:", error);
        return false;
    }
}

export async function POST(request: Request): Promise<Response> {
    try {
        const emailEnvironment = env as unknown as EmailEnvironment;

        const mailjetApiKey = emailEnvironment.MAILJET_API_KEY;
        const mailjetSecretKey = emailEnvironment.MAILJET_SECRET_KEY;

        if (!mailjetApiKey || !mailjetSecretKey) {
            return jsonResponse(
                {
                    success: false,
                    message: "Hệ thống gửi email chưa được cấu hình.",
                },
                503,
            );
        }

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

        const body = rawBody as ForgotPasswordBody;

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

        const otp = generateOTP();
        const otpHash = await hashToken(otp);

        const verificationId = crypto.randomUUID();

        const expiresAt = new Date(
            Date.now() + 10 * 60 * 1000,
        ).toISOString();

        // Vô hiệu hóa mã khôi phục cũ và tạo mã mới.
        await db.batch([
            db
                .prepare(
                    `UPDATE verification_codes
                     SET verified_at = CURRENT_TIMESTAMP
                     WHERE user_id = ?
                       AND destination = ?
                       AND verification_type = 'password_reset'
                       AND verified_at IS NULL`,
                )
                .bind(account.id, email),

            db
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
                ),
        ]);

        const emailSent = await sendResetEmail(
            mailjetApiKey,
            mailjetSecretKey,
            email,
            account.display_name,
            otp,
        );

        if (!emailSent) {
            return jsonResponse(
                {
                    success: false,
                    message:
                        "Không gửi được email khôi phục. Vui lòng thử lại sau.",
                },
                502,
            );
        }

        return genericResponse();
    } catch (error) {
        console.error("Forgot password error:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể xử lý yêu cầu. Vui lòng thử lại.",
            },
            500,
        );
    }
}
