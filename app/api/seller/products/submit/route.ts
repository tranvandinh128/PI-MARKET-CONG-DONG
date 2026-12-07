import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    SellerProductError,
    submitProductForReview,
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

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request): Promise<Response> {
    let principal;
    try {
        principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request);
    } catch (error) {
        console.error("Seller product submission authentication failed:", error);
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
                message: "Vui lòng đăng nhập để gửi sản phẩm xét duyệt.",
                code: "UNAUTHENTICATED",
            },
            401,
        );
    }

    let body: unknown;
    try {
        body = await request.json();
    } catch {
        return jsonResponse(
            {
                success: false,
                message: "Yêu cầu không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    if (!isRecord(body) || typeof body.productId !== "string") {
        return jsonResponse(
            {
                success: false,
                message: "Mã sản phẩm không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const submission = await submitProductForReview(
            env.YEUPI_DB,
            principal.userId,
            body.productId,
        );
        return jsonResponse({ success: true, submission }, 201);
    } catch (error) {
        if (error instanceof SellerProductError) {
            return jsonResponse(
                {
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                },
                error.code === "no_active_shop"
                    ? 403
                    : error.code === "invalid_input"
                      ? 400
                      : 409,
            );
        }
        console.error("Seller product submission failed:", error);
        return jsonResponse(
            {
                success: false,
                message: "Không thể gửi sản phẩm xét duyệt.",
                code: "PRODUCT_SUBMISSION_FAILED",
            },
            500,
        );
    }
}
