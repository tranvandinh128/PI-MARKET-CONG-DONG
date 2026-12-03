
import { env } from "cloudflare:workers";
import {
    verifyPassword,
    hashPassword,
    needsPasswordRehash,
    generateToken,
    hashToken,
    createSessionCookie,
    getSessionMaxAge,
} from "@/lib/auth/security";

interface LoginRequestBody {
    email?: unknown;
    password?: unknown;
}

interface AccountRecord {
    user_id: string;
    display_name: string;
    avatar_url: string | null;
    user_status: string;
    email_verified: number;
    password_hash: string | null;
}

function jsonResponse(
    data: Record<string, unknown>,
    status = 200,
    headers?: HeadersInit,
): Response {
    const responseHeaders = new Headers(headers);
    responseHeaders.set("Cache-Control", "no-store");

    return Response.json(data, {
        status,
        headers: responseHeaders,
    });
}

async function recordFailedLogin(
    db: D1Database,
    userId: string | null,
    ipAddress: string | null,
    userAgent: string | null,
): Promise<void> {
    await db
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
                'account_login_failed',
                'Đăng nhập thất bại',
                ?,
                ?,
                CURRENT_TIMESTAMP
            )`,
        )
        .bind(
            crypto.randomUUID(),
            userId,
            ipAddress,
            userAgent,
        )
        .run();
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

        const body = rawBody as LoginRequestBody;

        const email =
            typeof body.email === "string"
                ? body.email.trim().toLowerCase()
                : "";

        const password =
            typeof body.password === "string"
                ? body.password
                : "";

        if (
            !email ||
            email.length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            return jsonResponse(
                { success: false, message: "Email không hợp lệ." },
                400,
            );
        }

        if (!password || password.length > 128) {
            return jsonResponse(
                { success: false, message: "Mật khẩu không hợp lệ." },
                400,
            );
        }

        const db = env.YEUPI_DB;

        const ipAddress = request.headers.get("CF-Connecting-IP");
        const userAgent = request.headers.get("User-Agent");

        // Giới hạn tối đa 30 lần đăng nhập sai từ một IP trong 15 phút.
        if (ipAddress) {
            const ipAttempts = await db
                .prepare(
                    `SELECT COUNT(*) AS total
                     FROM security_audit_logs
                     WHERE event_type = 'account_login_failed'
                       AND ip_address = ?
                       AND created_at >= datetime('now', '-15 minutes')`,
                )
                .bind(ipAddress)
                .first<{ total: number }>();

            if ((ipAttempts?.total ?? 0) >= 30) {
                return jsonResponse(
                    {
                        success: false,
                        message: "Bạn đã đăng nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.",
                        code: "LOGIN_RATE_LIMITED",
                    },
                    429,
                );
            }
        }

        const account = await db
            .prepare(
                `SELECT
                    u.id AS user_id,
                    u.display_name,
                    u.avatar_url,
                    u.status AS user_status,
                    u.email_verified,
                    a.password_hash
                 FROM user_auth_methods a
                 INNER JOIN users u ON u.id = a.user_id
                 WHERE a.provider = 'email'
                   AND a.provider_user_id = ?
                 LIMIT 1`,
            )
            .bind(email)
            .first<AccountRecord>();

        if (!account || !account.password_hash) {
            await recordFailedLogin(
                db,
                account?.user_id ?? null,
                ipAddress,
                userAgent,
            );

            return jsonResponse(
                { success: false, message: "Email hoặc mật khẩu không đúng." },
                401,
            );
        }

        // Giới hạn tối đa 8 lần đăng nhập sai trên một tài khoản trong 15 phút.
        const accountAttempts = await db
            .prepare(
                `SELECT COUNT(*) AS total
                 FROM security_audit_logs
                 WHERE user_id = ?
                   AND event_type = 'account_login_failed'
                   AND created_at >= datetime('now', '-15 minutes')`,
            )
            .bind(account.user_id)
            .first<{ total: number }>();

        if ((accountAttempts?.total ?? 0) >= 8) {
            return jsonResponse(
                {
                    success: false,
                    message: "Tài khoản đã có quá nhiều lần đăng nhập sai. Vui lòng thử lại sau 15 phút.",
                    code: "ACCOUNT_LOGIN_RATE_LIMITED",
                },
                429,
            );
        }

        const passwordValid = await verifyPassword(
            password,
            account.password_hash,
        );

        if (!passwordValid) {
            await recordFailedLogin(
                db,
                account.user_id,
                ipAddress,
                userAgent,
            );

            return jsonResponse(
                { success: false, message: "Email hoặc mật khẩu không đúng." },
                401,
            );
        }

        if (account.email_verified !== 1) {
            return jsonResponse(
                {
                    success: false,
                    message: "Tài khoản chưa được xác minh email. Vui lòng xác minh email trước khi đăng nhập.",
                    code: "EMAIL_NOT_VERIFIED",
                },
                403,
            );
        }

        if (account.user_status !== "active") {
            return jsonResponse(
                {
                    success: false,
                    message: "Tài khoản chưa được kích hoạt hoặc đang bị hạn chế.",
                    code: "ACCOUNT_NOT_ACTIVE",
                },
                403,
            );
        }

        // Tự nâng cấp mã băm cũ lên 600.000 vòng sau khi xác thực thành công.
        if (needsPasswordRehash(account.password_hash)) {
            try {
                const upgradedHash = await hashPassword(password);

                await db
                    .prepare(
                        `UPDATE user_auth_methods
                         SET password_hash = ?
                         WHERE user_id = ?
                           AND provider = 'email'
                           AND password_hash = ?`,
                    )
                    .bind(
                        upgradedHash,
                        account.user_id,
                        account.password_hash,
                    )
                    .run();

                console.log(
                    "Password hash upgraded to current security settings.",
                );
            } catch (rehashError) {
                // Không khóa người dùng khỏi tài khoản nếu thao tác nâng cấp gặp lỗi.
                console.error("Password rehash upgrade error:", rehashError);
            }
        }

        const sessionToken = generateToken();
        const sessionTokenHash = await hashToken(sessionToken);

        const sessionId = crypto.randomUUID();
        const auditId = crypto.randomUUID();

        const expiresAt = new Date(
            Date.now() + getSessionMaxAge() * 1000,
        ).toISOString();

        await db.batch([
            db
                .prepare(
                    `INSERT INTO user_sessions (
                        id,
                        user_id,
                        session_token_hash,
                        expires_at,
                        created_at,
                        last_seen_at,
                        ip_address,
                        user_agent
                    )
                    VALUES (
                        ?,
                        ?,
                        ?,
                        ?,
                        CURRENT_TIMESTAMP,
                        CURRENT_TIMESTAMP,
                        ?,
                        ?
                    )`,
                )
                .bind(
                    sessionId,
                    account.user_id,
                    sessionTokenHash,
                    expiresAt,
                    ipAddress,
                    userAgent,
                ),

            db
                .prepare(
                    `UPDATE users
                     SET last_login_at = CURRENT_TIMESTAMP,
                         updated_at = CURRENT_TIMESTAMP
                     WHERE id = ?
                       AND status = 'active'
                       AND email_verified = 1`,
                )
                .bind(account.user_id),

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
                        'account_login',
                        'Đăng nhập bằng email thành công',
                        ?,
                        ?,
                        CURRENT_TIMESTAMP
                    )`,
                )
                .bind(
                    auditId,
                    account.user_id,
                    ipAddress,
                    userAgent,
                ),
        ]);

        return jsonResponse(
            {
                success: true,
                message: "Đăng nhập thành công.",
                user: {
                    id: account.user_id,
                    displayName: account.display_name,
                    avatarUrl: account.avatar_url,
                },
            },
            200,
            {
                "Set-Cookie": createSessionCookie(sessionToken),
            },
        );
    } catch (error) {
        console.error("Login error:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể xử lý đăng nhập. Vui lòng thử lại.",
            },
            500,
        );
    }
}
