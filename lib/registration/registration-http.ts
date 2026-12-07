import {
    getAuthenticatedPrincipal,
    type AuthenticatedPrincipal,
} from "@/lib/auth/authorization";

export function registrationJsonResponse(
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

export function isJsonRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

export async function readJsonRecord(
    request: Request,
    maximumBytes = 16000,
): Promise<Record<string, unknown> | null> {
    const declaredLength = request.headers.get("Content-Length");
    const contentLength =
        declaredLength === null ? null : Number(declaredLength);
    if (
        contentLength !== null &&
        Number.isFinite(contentLength) &&
        contentLength > maximumBytes
    ) {
        return null;
    }

    const reader = request.body?.getReader();
    if (!reader) return null;
    const chunks: Uint8Array[] = [];
    let totalLength = 0;

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            totalLength += value.byteLength;
            if (totalLength > maximumBytes) {
                await reader.cancel();
                return null;
            }
            chunks.push(value);
        }

        const bytes = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of chunks) {
            bytes.set(chunk, offset);
            offset += chunk.byteLength;
        }
        const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
        return isJsonRecord(parsed) ? parsed : null;
    } catch {
        return null;
    }
}

export async function authorizeRegistrationSuperAdmin(
    db: D1Database,
    request: Request,
): Promise<
    | { principal: AuthenticatedPrincipal }
    | { response: Response }
> {
    try {
        const principal = await getAuthenticatedPrincipal(db, request);
        if (!principal) {
            return {
                response: registrationJsonResponse(
                    {
                        success: false,
                        message:
                            "Vui lòng đăng nhập bằng tài khoản đang hoạt động và đã xác minh email.",
                        code: "UNAUTHENTICATED",
                    },
                    401,
                ),
            };
        }
        if (!principal.isSuperAdmin) {
            return {
                response: registrationJsonResponse(
                    {
                        success: false,
                        message:
                            "Chỉ Super Admin được quản lý dữ liệu đăng ký.",
                        code: "FORBIDDEN",
                    },
                    403,
                ),
            };
        }
        return { principal };
    } catch (error) {
        console.error("Registration admin authorization failed:", error);
        return {
            response: registrationJsonResponse(
                {
                    success: false,
                    message: "Không thể xác minh quyền quản trị.",
                    code: "AUTHORIZATION_UNAVAILABLE",
                },
                500,
            ),
        };
    }
}
