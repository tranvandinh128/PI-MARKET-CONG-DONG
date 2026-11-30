
import { env } from "cloudflare:workers";
import {
    getSessionTokenFromCookie,
    hashToken,
    clearSessionCookie,
} from "@/lib/auth/security";

function jsonResponse(
    data: Record<string, unknown>,
    status = 200,
): Response {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store",
            "Set-Cookie": clearSessionCookie(),
        },
    });
}

export async function POST(request: Request): Promise<Response> {
    try {
        const sessionToken = getSessionTokenFromCookie(
            request.headers.get("Cookie"),
        );

        if (!sessionToken) {
            return jsonResponse({
                success: true,
                message: "Đã đăng xuất.",
            });
        }

        const sessionTokenHash = await hashToken(sessionToken);
        const db = env.PI_MARKET_DB;

        const session = await db
            .prepare(
                `SELECT user_id
         FROM user_sessions
         WHERE session_token_hash = ?
           AND revoked_at IS NULL
         LIMIT 1`,
            )
            .bind(sessionTokenHash)
            .first<{ user_id: string }>();

        if (session) {
            const auditId = crypto.randomUUID();

            await db.batch([
                db
                    .prepare(
                        `UPDATE user_sessions
             SET revoked_at = CURRENT_TIMESTAMP
             WHERE session_token_hash = ?
               AND revoked_at IS NULL`,
                    )
                    .bind(sessionTokenHash),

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
              'account_logout',
              'Đăng xuất tài khoản',
              ?,
              ?,
              CURRENT_TIMESTAMP
            )`,
                    )
                    .bind(
                        auditId,
                        session.user_id,
                        request.headers.get("CF-Connecting-IP"),
                        request.headers.get("User-Agent"),
                    ),
            ]);
        }

        return jsonResponse({
            success: true,
            message: "Đã đăng xuất.",
        });
    } catch {
        return jsonResponse(
            {
                success: false,
                message: "Không thể xử lý đăng xuất.",
            },
            500,
        );
    }
}
