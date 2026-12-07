import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    getActiveSellerShopId,
    SellerProductError,
} from "@/lib/seller/products";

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
        principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request);
    } catch (error) {
        console.error("Seller AI status authentication failed:", error);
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
                message: "Vui lòng đăng nhập để truy cập khu vực người bán.",
                code: "UNAUTHENTICATED",
            },
            401,
        );
    }

    try {
        await getActiveSellerShopId(env.YEUPI_DB, principal.userId);
    } catch (error) {
        if (error instanceof SellerProductError) {
            return jsonResponse(
                {
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                },
                error.code === "no_active_shop" ? 403 : 400,
            );
        }

        console.error("Seller AI shop authorization failed:", error);
        return jsonResponse(
            {
                success: false,
                message: "Không thể xác minh quyền truy cập gian hàng.",
                code: "SELLER_AUTHORIZATION_UNAVAILABLE",
            },
            500,
        );
    }

    return jsonResponse({
        success: true,
        enabled: false,
        code: "AI_SELLER_DISABLED",
        message: "Trợ lý AI người bán chưa được bật.",
    });
}
