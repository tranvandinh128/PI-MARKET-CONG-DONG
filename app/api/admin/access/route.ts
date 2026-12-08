
import { env } from "cloudflare:workers";
import {
    getAuthenticatedPrincipal,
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
            "Admin access authentication failed:",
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
                message: "Chỉ Super Admin được truy cập khu vực này.",
                code: "FORBIDDEN",
            },
            403,
        );
    }

    return jsonResponse({
        success: true,
        isSuperAdmin: true,
        message: "Xác minh quyền Super Admin thành công.",
    });
}
