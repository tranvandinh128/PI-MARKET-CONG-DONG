
import { env } from "cloudflare:workers";
import {
    getAuthenticatedPrincipal,
    hasPermission,
} from "@/lib/auth/authorization";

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
    let principal;

    try {
        principal = await getAuthenticatedPrincipal(
            env.YEUPI_DB,
            request,
        );
    } catch (error) {
        console.error(
            "Admin AI status authentication failed:",
            error,
        );

        return jsonResponse(
            {
                success: false,
                message: "Không thể xác minh phiên đăng nhập.",
                code: "AUTHENTICATION_UNAVAILABLE",
            },
            500,
        );
    }

    if (!principal) {
        return jsonResponse(
            {
                success: false,
                message: "Vui lòng đăng nhập để truy cập khu vực quản trị.",
                code: "UNAUTHENTICATED",
            },
            401,
        );
    }

    if (!principal.isSuperAdmin) {
        return jsonResponse(
            {
                success: false,
                message: "Chỉ Super Admin được truy cập AI quản trị.",
                code: "FORBIDDEN",
            },
            403,
        );
    }

    let authorized = false;

    try {
        authorized = await hasPermission(
            env.YEUPI_DB,
            principal,
            "ai.admin.use",
            {
                type: "global",
                id: null,
            },
        );
    } catch (error) {
        console.error(
            "Admin AI permission check failed:",
            error,
        );

        return jsonResponse(
            {
                success: false,
                message: "Không thể xác minh quyền truy cập AI quản trị.",
                code: "AUTHORIZATION_UNAVAILABLE",
            },
            500,
        );
    }

    if (!authorized) {
        return jsonResponse(
            {
                success: false,
                message: "Bạn chưa có quyền AI quản trị hoặc phiên Step-up đã hết hạn.",
                code: "STEP_UP_REQUIRED_OR_FORBIDDEN",
            },
            403,
        );
    }

    return jsonResponse({
        success: true,
        enabled: false,
        code: "AI_ADMIN_DISABLED",
        message: "Trợ lý AI quản trị chưa được bật.",
    });
}
