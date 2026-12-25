import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    adminArchivePublicProduct,
    decideProductChangeRequest,
    listAdminProductChangeRequests,
    listAdminPublicProducts,
    ProductChangeRequestError,
} from "@/lib/seller/product-change-requests";

const AUTHORITY_USER_ID = "4527caaa-054b-4ff5-ae4b-f491e2c7d0ad";
function json(data: Record<string, unknown>, status = 200) {
    return Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}
function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
async function authorize(request: Request): Promise<{ userId: string } | Response> {
    try {
        const principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request);
        if (!principal) return json({ success: false, message: "Vui lòng đăng nhập.", code: "UNAUTHENTICATED" }, 401);
        if (!principal.isSuperAdmin || principal.userId !== AUTHORITY_USER_ID) {
            return json({ success: false, message: "Chỉ Super Admin được ủy quyền mới có quyền xử lý yêu cầu sản phẩm.", code: "FORBIDDEN" }, 403);
        }
        return { userId: principal.userId };
    } catch (error) {
        console.error("Admin product request authorization failed", error);
        return json({ success: false, message: "Không thể xác minh quyền Super Admin.", code: "AUTH_UNAVAILABLE" }, 500);
    }
}
function errorResponse(error: unknown): Response {
    if (error instanceof ProductChangeRequestError) {
        const status = error.code === "invalid_input" ? 400 : error.code === "forbidden" ? 403 : 409;
        return json({ success: false, message: error.message, code: error.code.toUpperCase() }, status);
    }
    console.error("Admin product request operation failed", error);
    return json({ success: false, message: "Không thể xử lý thao tác kiểm duyệt.", code: "ADMIN_PRODUCT_REQUEST_FAILED" }, 500);
}

export async function GET(request: Request): Promise<Response> {
    const auth = await authorize(request);
    if (auth instanceof Response) return auth;
    try {
        const search = new URL(request.url).searchParams.get("q") ?? "";
        const [requests, products] = await Promise.all([
            listAdminProductChangeRequests(env.YEUPI_DB),
            listAdminPublicProducts(env.YEUPI_DB, search),
        ]);
        return json({ success: true, requests, products });
    } catch (error) { return errorResponse(error); }
}

export async function POST(request: Request): Promise<Response> {
    const auth = await authorize(request);
    if (auth instanceof Response) return auth;
    let body: unknown;
    try { body = await request.json(); }
    catch { return json({ success: false, message: "Dữ liệu JSON không hợp lệ.", code: "INVALID_INPUT" }, 400); }
    if (!record(body) || typeof body.action !== "string") return json({ success: false, message: "Thiếu thao tác.", code: "INVALID_INPUT" }, 400);
    try {
        if (body.action === "decide" && typeof body.requestId === "string" &&
            (body.decision === "approved" || body.decision === "rejected") && typeof body.reviewNote === "string") {
            await decideProductChangeRequest(env.YEUPI_DB, auth.userId, body.requestId, body.decision, body.reviewNote);
            return json({ success: true, message: body.decision === "approved" ? "Đã chấp thuận yêu cầu." : "Đã từ chối yêu cầu." });
        }
        if (body.action === "archive_product" && typeof body.productId === "string" && typeof body.reason === "string") {
            await adminArchivePublicProduct(env.YEUPI_DB, auth.userId, body.productId, body.reason);
            return json({ success: true, message: "Đã gỡ sản phẩm vi phạm khỏi website và chuyển vào lưu trữ." });
        }
        return json({ success: false, message: "Thông tin thao tác không hợp lệ.", code: "INVALID_INPUT" }, 400);
    } catch (error) { return errorResponse(error); }
}
