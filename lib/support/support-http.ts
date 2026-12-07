import {
    getAuthenticatedPrincipal,
    type AuthenticatedPrincipal,
} from "@/lib/auth/authorization";
import { verifyStepUpPassword } from "@/lib/auth/step-up";

export function supportJsonResponse(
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

export function isSupportJsonRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

export async function readSupportJsonRecord(
    request: Request,
    maximumBytes = 20000,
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
        return isSupportJsonRecord(parsed) ? parsed : null;
    } catch {
        return null;
    }
}

export async function authorizeSupportUser(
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
                response: supportJsonResponse(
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
        return { principal };
    } catch (error) {
        console.error("Support user authorization failed:", error);
        return {
            response: supportJsonResponse(
                {
                    success: false,
                    message: "Không thể xác minh tài khoản.",
                    code: "AUTHORIZATION_UNAVAILABLE",
                },
                500,
            ),
        };
    }
}

export async function authorizeSupportSuperAdmin(
    db: D1Database,
    request: Request,
): Promise<
    | { principal: AuthenticatedPrincipal & { isSuperAdmin: true } }
    | { response: Response }
> {
    const authorization = await authorizeSupportUser(db, request);
    if ("response" in authorization) return authorization;
    if (!authorization.principal.isSuperAdmin) {
        return {
            response: supportJsonResponse(
                {
                    success: false,
                    message: "Chỉ Super Admin được quản lý case hỗ trợ.",
                    code: "FORBIDDEN",
                },
                403,
            ),
        };
    }
    return {
        principal: {
            ...authorization.principal,
            isSuperAdmin: true,
        },
    };
}

export async function verifySupportStepUp(
    db: D1Database,
    userId: string,
    password: string,
    request: Request,
): Promise<Response | null> {
    try {
        await verifyStepUpPassword(db, userId, password, request);
        return null;
    } catch (error) {
        const limited =
            error instanceof Error &&
            "code" in error &&
            error.code === "step_up_rate_limited";
        return supportJsonResponse(
            {
                success: false,
                message:
                    error instanceof Error
                        ? error.message
                        : "Xác thực lại không thành công.",
                code:
                    error instanceof Error && "code" in error
                        ? String(error.code).toUpperCase()
                        : "STEP_UP_FAILED",
            },
            limited ? 429 : 403,
        );
    }
}

export function supportCaseErrorResponse(error: unknown): Response {
    if (error instanceof Error && "code" in error) {
        const code = String(error.code);
        const status =
            code === "invalid_input"
                ? 400
                : code === "intake_disabled"
                  ? 503
                  : code === "closed"
                    ? 409
                    : 404;
        return supportJsonResponse(
            {
                success: false,
                message: error.message,
                code: code.toUpperCase(),
            },
            status,
        );
    }
    console.error("Support case operation failed:", error);
    return supportJsonResponse(
        {
            success: false,
            message: "Không thể xử lý yêu cầu hỗ trợ.",
            code: "SUPPORT_CASE_ERROR",
        },
        500,
    );
}
