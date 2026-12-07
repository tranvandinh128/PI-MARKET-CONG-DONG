import {
    getAuthenticatedPrincipal,
} from "@/lib/auth/authorization";

export function cmsJsonResponse(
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

export function isCmsRecord(
    value: unknown,
): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function readCmsJsonRecord(
    request: Request,
): Promise<Record<string, unknown> | null> {
    const rawContentLength = request.headers.get("Content-Length");
    const contentLength =
        rawContentLength === null ? null : Number(rawContentLength);
    if (
        contentLength !== null &&
        Number.isFinite(contentLength) &&
        contentLength > 100000
    ) {
        return null;
    }

    try {
        const rawBody = await request.text();
        if (new TextEncoder().encode(rawBody).byteLength > 100000) {
            return null;
        }
        const value: unknown = JSON.parse(rawBody);
        return isCmsRecord(value) ? value : null;
    } catch {
        return null;
    }
}

export async function authorizeCmsSuperAdmin(
    db: D1Database,
    request: Request,
): Promise<{ userId: string } | { response: Response }> {
    try {
        const principal = await getAuthenticatedPrincipal(db, request);
        if (!principal) {
            return {
                response: cmsJsonResponse(
                    {
                        success: false,
                        message: "Vui lòng đăng nhập bằng tài khoản đang hoạt động và đã xác minh email.",
                        code: "UNAUTHENTICATED",
                    },
                    401,
                ),
            };
        }
        if (!principal.isSuperAdmin) {
            return {
                response: cmsJsonResponse(
                    {
                        success: false,
                        message: "Chỉ Super Admin được quản lý nội dung CMS.",
                        code: "FORBIDDEN",
                    },
                    403,
                ),
            };
        }
        return { userId: principal.userId };
    } catch (error) {
        console.error("CMS authorization failed:", error);
        return {
            response: cmsJsonResponse(
                {
                    success: false,
                    message: "Không thể xác minh quyền quản trị CMS.",
                    code: "AUTHORIZATION_UNAVAILABLE",
                },
                500,
            ),
        };
    }
}
