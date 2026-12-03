
import { env } from "cloudflare:workers";
import { hashPassword, hashToken } from "@/lib/auth/security";

interface RegisterRequestBody {
    displayName?: unknown;
    email?: unknown;
    password?: unknown;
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

function getClientIP(request: Request): string | null {
    return request.headers.get("CF-Connecting-IP");
}

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function generateOTP(): string {
    const bytes = new Uint32Array(1);
    crypto.getRandomValues(bytes);

    return (bytes[0] % 1_000_000).toString().padStart(6, "0");
}

async function sendVerificationEmail(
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
                            Subject: "Xác minh tài khoản Pi Market Cộng Đồng",
                            TextPart: `Xin chào ${displayName}. Mã xác minh của bạn là ${code}. Mã có hiệu lực trong 10 phút.`,
                            HTMLPart: `
                                <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#302052">
                                    <h2>PI MARKET CỘNG ĐỒNG</h2>
                                    <p>Xin chào ${safeName},</p>
                                    <p>Cảm ơn bạn đã đăng ký tài khoản Pi Market Cộng Đồng.</p>
                                    <p>Mã xác minh email của bạn là:</p>
                                    <div style="font-size:32px;font-weight:bold;letter-spacing:8px;padding:20px;background:#FFF0CC;text-align:center;border-radius:12px">
                                        ${code}
                                    </div>
                                    <p>Mã xác minh có hiệu lực trong <strong>10 phút</strong>.</p>
                                    <p>Không chia sẻ mã này với bất kỳ ai.</p>
                                    <p>Nếu bạn không thực hiện đăng ký, hãy bỏ qua email này.</p>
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
                "Mailjet send error:",
                response.status,
                errorText,
            );

            return false;
        }

        return true;
    } catch (error) {
        console.error("Mailjet request failed:", error);
        return false;
    }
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
                {
                    success: false,
                    message: "Dữ liệu không hợp lệ.",
                },
                400,
            );
        }

        const body = rawBody as RegisterRequestBody;

        const displayName =
            typeof body.displayName === "string"
                ? body.displayName.trim()
                : "";

        const email =
            typeof body.email === "string"
                ? body.email.trim().toLowerCase()
                : "";

        const password =
            typeof body.password === "string"
                ? body.password
                : "";

        if (displayName.length < 2 || displayName.length > 100) {
            return jsonResponse(
                {
                    success: false,
                    message: "Tên hiển thị phải từ 2 đến 100 ký tự.",
                },
                400,
            );
        }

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

        if (password.length < 12 || password.length > 128) {
            return jsonResponse(
                {
                    success: false,
                    message: "Mật khẩu phải từ 12 đến 128 ký tự.",
                },
                400,
            );
        }

        const emailEnvironment = env as unknown as EmailEnvironment;

        const mailjetApiKey = emailEnvironment.MAILJET_API_KEY;
        const mailjetSecretKey = emailEnvironment.MAILJET_SECRET_KEY;

        if (!mailjetApiKey || !mailjetSecretKey) {
            console.error("Mailjet credentials are not configured.");

            return jsonResponse(
                {
                    success: false,
                    message: "Hệ thống gửi email chưa được cấu hình. Vui lòng thử lại sau.",
                },
                503,
            );
        }

        const db = env.YEUPI_DB;

        const existingAccount = await db
            .prepare(
                `SELECT id
                 FROM user_auth_methods
                 WHERE provider = 'email'
                   AND provider_user_id = ?
                 LIMIT 1`,
            )
            .bind(email)
            .first();

        if (existingAccount) {
            return jsonResponse(
                {
                    success: false,
                    message: "Email này đã được đăng ký. Nếu chưa xác minh, hãy đăng nhập lại sau khi xác minh hoặc yêu cầu gửi lại mã OTP.",
                    code: "EMAIL_ALREADY_REGISTERED",
                },
                409,
            );
        }

        const customerRole = await db
            .prepare(
                `SELECT id
                 FROM roles
                 WHERE role_code = 'customer'
                 LIMIT 1`,
            )
            .first<{ id: string }>();

        if (!customerRole) {
            return jsonResponse(
                {
                    success: false,
                    message: "Hệ thống chưa cấu hình vai trò khách hàng.",
                },
                500,
            );
        }

        const userId = crypto.randomUUID();
        const authMethodId = crypto.randomUUID();
        const userRoleId = crypto.randomUUID();
        const auditId = crypto.randomUUID();
        const verificationId = crypto.randomUUID();

        const passwordHash = await hashPassword(password);

        const otp = generateOTP();
        const otpHash = await hashToken(otp);

        const expiresAt = new Date(
            Date.now() + 10 * 60 * 1000,
        ).toISOString();

        const ipAddress = getClientIP(request);
        const userAgent = request.headers.get("User-Agent");

        const statements = [
            db
                .prepare(
                    `INSERT INTO users (
                        id,
                        display_name,
                        status,
                        email_verified,
                        phone_verified,
                        created_at,
                        updated_at
                    )
                    VALUES (
                        ?,
                        ?,
                        'pending_verification',
                        0,
                        0,
                        CURRENT_TIMESTAMP,
                        CURRENT_TIMESTAMP
                    )`,
                )
                .bind(userId, displayName),

            db
                .prepare(
                    `INSERT INTO user_auth_methods (
                        id,
                        user_id,
                        provider,
                        provider_user_id,
                        email,
                        password_hash,
                        is_primary,
                        created_at,
                        updated_at
                    )
                    VALUES (
                        ?,
                        ?,
                        'email',
                        ?,
                        ?,
                        ?,
                        1,
                        CURRENT_TIMESTAMP,
                        CURRENT_TIMESTAMP
                    )`,
                )
                .bind(
                    authMethodId,
                    userId,
                    email,
                    email,
                    passwordHash,
                ),

            db
                .prepare(
                    `INSERT INTO user_roles (
                        id,
                        user_id,
                        role_id,
                        status,
                        granted_at
                    )
                    VALUES (
                        ?,
                        ?,
                        ?,
                        'active',
                        CURRENT_TIMESTAMP
                    )`,
                )
                .bind(userRoleId, userId, customerRole.id),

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
                        'account_verification',
                        ?,
                        ?,
                        0,
                        CURRENT_TIMESTAMP
                    )`,
                )
                .bind(
                    verificationId,
                    userId,
                    email,
                    otpHash,
                    expiresAt,
                ),

            db
                .prepare(
                    `INSERT INTO security_audit_logs (
                        id,
                        user_id,
                        event_type,
                        description,
                        ip_address,
                        user_agent,
                        created_at
                    )
                    VALUES (
                        ?,
                        ?,
                        'account_registered',
                        'Đăng ký tài khoản bằng email và yêu cầu xác minh OTP',
                        ?,
                        ?,
                        CURRENT_TIMESTAMP
                    )`,
                )
                .bind(
                    auditId,
                    userId,
                    ipAddress,
                    userAgent,
                ),
        ];

        await db.batch(statements);

        const emailSent = await sendVerificationEmail(
            mailjetApiKey,
            mailjetSecretKey,
            email,
            displayName,
            otp,
        );

        if (!emailSent) {
            return jsonResponse(
                {
                    success: true,
                    verificationRequired: true,
                    emailSent: false,
                    message: "Tài khoản đã được tạo nhưng email xác minh chưa gửi được. Bạn có thể yêu cầu gửi lại mã OTP.",
                    user: {
                        id: userId,
                        displayName,
                        email,
                        status: "pending_verification",
                    },
                },
                202,
            );
        }

        return jsonResponse(
            {
                success: true,
                verificationRequired: true,
                emailSent: true,
                message: "Đăng ký thành công. Mã OTP xác minh đã được gửi đến email của bạn. Mã có hiệu lực trong 10 phút.",
                user: {
                    id: userId,
                    displayName,
                    email,
                    status: "pending_verification",
                },
            },
            201,
        );
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.toLowerCase().includes("unique")
        ) {
            return jsonResponse(
                {
                    success: false,
                    message: "Email này đã được đăng ký.",
                    code: "EMAIL_ALREADY_REGISTERED",
                },
                409,
            );
        }

        console.error("Register account error:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể xử lý đăng ký tài khoản. Vui lòng thử lại.",
            },
            500,
        );
    }
}
