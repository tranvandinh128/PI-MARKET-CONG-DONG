
import { env } from "cloudflare:workers";
import {
    getSessionTokenFromCookie,
    hashToken,
} from "@/lib/auth/security";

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

export async function GET(request: Request): Promise<Response> {
    try {
        const sessionToken = getSessionTokenFromCookie(
            request.headers.get("Cookie"),
        );

        if (!sessionToken) {
            return jsonResponse(
                {
                    success: true,
                    authenticated: false,
                    user: null,
                },
            );
        }

        const sessionTokenHash = await hashToken(sessionToken);
        const db = env.YEUPI_DB;

        const session = await db
            .prepare(
                `SELECT
           s.id AS session_id,
           s.user_id,
           s.expires_at,
           u.display_name,
           u.avatar_url,
           u.status AS user_status,
           u.email_verified
         FROM user_sessions s
         INNER JOIN users u ON u.id = s.user_id
         WHERE s.session_token_hash = ?
           AND s.revoked_at IS NULL
         LIMIT 1`,
            )
            .bind(sessionTokenHash)
            .first<{
                session_id: string;
                user_id: string;
                expires_at: string;
                display_name: string;
                avatar_url: string | null;
                user_status: string;
                email_verified: number;
            }>();

        if (!session) {
            return jsonResponse({
                success: true,
                authenticated: false,
                user: null,
            });
        }

        const expiresAt = new Date(session.expires_at).getTime();

        if (
            !Number.isFinite(expiresAt) ||
            expiresAt <= Date.now() ||
            session.user_status !== "active" ||
            session.email_verified !== 1
        ) {
            return jsonResponse({
                success: true,
                authenticated: false,
                user: null,
            });
        }

        await db
            .prepare(
                `UPDATE user_sessions
         SET last_seen_at = CURRENT_TIMESTAMP
         WHERE id = ?
           AND revoked_at IS NULL`,
            )
            .bind(session.session_id)
            .run();

        const emailMethod = await db
            .prepare(
                `SELECT email
                 FROM user_auth_methods
                 WHERE user_id = ?
                   AND provider = 'email'
                 ORDER BY is_primary DESC
                 LIMIT 1`,
            )
            .bind(session.user_id)
            .first<{ email: string | null }>();

        const roleResult = await db
            .prepare(
                `SELECT r.role_code
                 FROM user_roles ur
                 INNER JOIN roles r ON r.id = ur.role_id
                 WHERE ur.user_id = ?
                   AND ur.status = 'active'
                   AND (
                       ur.expires_at IS NULL
                       OR datetime(ur.expires_at) > CURRENT_TIMESTAMP
                   )`,
            )
            .bind(session.user_id)
            .all<{ role_code: string }>();

        return jsonResponse({
            success: true,
            authenticated: true,
            user: {
                id: session.user_id,
                displayName: session.display_name,
                avatarUrl: session.avatar_url,
                email: emailMethod?.email ?? null,
                emailVerified: session.email_verified === 1,
                accountStatus: session.user_status,
                roles: roleResult.results.map((role) => role.role_code),
            },
            session: {
                expiresAt: session.expires_at,
            },
        });
    } catch (error) {
        console.error("Session lookup error:", error);

        return jsonResponse(
            {
                success: false,
                authenticated: false,
                message: "Không thể kiểm tra trạng thái đăng nhập.",
            },
            500,
        );
    }
}
