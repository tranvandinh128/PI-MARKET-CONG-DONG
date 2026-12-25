import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    createSellerProductChangeRequest,
    listSellerProductChangeRequests,
    ProductChangeRequestError,
    type ProductChangeProposal,
    type ProductChangeRequestType,
} from "@/lib/seller/product-change-requests";
import type { ProductPiPricingMode } from "@/lib/seller/products";

function json(data: Record<string, unknown>, status = 200) {
    return Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
async function principal(request: Request): Promise<{ userId: string } | Response> {
    try {
        const value = await getAuthenticatedPrincipal(env.YEUPI_DB, request);
        if (!value) return json({ success: false, message: "Vui lòng đăng nhập lại.", code: "UNAUTHENTICATED" }, 401);
        return { userId: value.userId };
    } catch (error) {
        console.error("Seller change request auth failed", error);
        return json({ success: false, message: "Không thể xác minh phiên đăng nhập.", code: "AUTH_UNAVAILABLE" }, 500);
    }
}
function errorResponse(error: unknown): Response {
    if (error instanceof ProductChangeRequestError) {
        const status = error.code === "invalid_input" ? 400 : error.code === "forbidden" ? 403 : error.code === "product_unavailable" || error.code === "pending_exists" ? 409 : 404;
        return json({ success: false, message: error.message, code: error.code.toUpperCase() }, status);
    }
    console.error("Seller product change request failed", error);
    return json({ success: false, message: "Không thể xử lý yêu cầu sản phẩm.", code: "REQUEST_FAILED" }, 500);
}

export async function GET(request: Request): Promise<Response> {
    const auth = await principal(request);
    if (auth instanceof Response) return auth;
    try {
        const requests = await listSellerProductChangeRequests(env.YEUPI_DB, auth.userId);
        return json({ success: true, requests });
    } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request): Promise<Response> {
    const auth = await principal(request);
    if (auth instanceof Response) return auth;
    let body: unknown;
    try {
        const length = Number(request.headers.get("Content-Length") ?? "0");
        if (length > 12000) return json({ success: false, message: "Nội dung yêu cầu quá lớn.", code: "BODY_TOO_LARGE" }, 413);
        body = await request.json();
    } catch { return json({ success: false, message: "Dữ liệu JSON không hợp lệ.", code: "INVALID_INPUT" }, 400); }
    if (!record(body) || typeof body.productId !== "string" || (body.requestType !== "edit" && body.requestType !== "delete") || typeof body.reason !== "string") {
        return json({ success: false, message: "Thiếu thông tin yêu cầu.", code: "INVALID_INPUT" }, 400);
    }
    let proposal: ProductChangeProposal | undefined;
    if (body.requestType === "edit") {
        const p = body.proposal;
        if (!record(p) || typeof p.productName !== "string" || typeof p.priceVnd !== "number" ||
            !(p.description === null || typeof p.description === "string") ||
            !(p.categoryId === null || p.categoryId === undefined || typeof p.categoryId === "string") ||
            !(p.piPricingMode === undefined || ["market_reference", "seller_fixed", "both"].includes(String(p.piPricingMode))) ||
            !(p.sellerFixedPricePi === undefined || p.sellerFixedPricePi === null || typeof p.sellerFixedPricePi === "string")) {
            return json({ success: false, message: "Nội dung đề xuất chỉnh sửa không hợp lệ.", code: "INVALID_PROPOSAL" }, 400);
        }
        proposal = {
            productName: p.productName,
            description: p.description,
            categoryId: p.categoryId as string | null | undefined,
            priceVnd: p.priceVnd,
            piPricingMode: p.piPricingMode as ProductPiPricingMode | undefined,
            sellerFixedPricePi: p.sellerFixedPricePi as string | null | undefined,
        };
    }
    try {
        const result = await createSellerProductChangeRequest(
            env.YEUPI_DB, auth.userId, body.productId,
            body.requestType as ProductChangeRequestType, body.reason, proposal,
        );
        return json({ success: true, request: result, message: "Đã gửi yêu cầu đến Super Admin." }, 201);
    } catch (error) { return errorResponse(error); }
}
