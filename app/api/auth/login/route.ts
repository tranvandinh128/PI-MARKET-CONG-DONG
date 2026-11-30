
import { env } from "cloudflare:workers";
import {
    verifyPassword,
    generateToken,
    hashToken,
    createSessionCookie,
    getSessionMaxAge,
} from "@/lib/auth/security";

interface LoginRequestBody {
    email?: unknown;
    password?: unknown;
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

        const db = env.PI_MARKET_DB;

        const account = await db
            .prepare(
                `SELECT
           u.id AS user_id,
           u.display_name,
           u.avatar_url,
           u.status AS user_status,
           u.email_verified,
           a.password_hash,
           a.id AS auth_method_id
         FROM user_auth_methods a
         INNER JOIN users u ON u.id = a.user_id
         WHERE a.provider = 'email'
           AND a.provider_user_id = ?
         LIMIT 1`,
            )
            .bind(email)
            .first<{
                user_id: string;
                display_name: string;
                avatar_url: string | null;
                user_status: string;
                email_verified: number;
                password_hash: string | null;
                auth_method_id: string;
            }>();

        if (!account || !account.password_hash) {
            return jsonResponse(
                { success: false, message: "Email hoặc mật khẩu không đúng." },
                401,
            );
        }

        const passwordValid = await verifyPassword(
            password,
            account.password_hash,
        );

        if (!passwordValid) {
            return jsonResponse(
                { success: false, message: "Email hoặc mật khẩu không đúng." },
                401,
            );
        }

        if (account.email_verified !== 1) {
            return jsonResponse(
                {
                    success: false,
                    message: "Tài khoản chưa được xác minh email.",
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

        const sessionToken = generateToken();
        const sessionTokenHash = await hashToken(sessionToken);

        const sessionId = crypto.randomUUID();
        const auditId = crypto.randomUUID();

        const expiresAt = new Date(
            Date.now() + getSessionMaxAge() * 1000,
        ).toISOString();

        const ipAddress = request.headers.get("CF-Connecting-IP");
        const userAgent = request.headers.get("User-Agent");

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
            'Đăng nhập bằng email',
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
    } catch {
        return jsonResponse(
            {
                success: false,
                message: "Không thể xử lý đăng nhập.",
            },
            500,
        );
    }
}
