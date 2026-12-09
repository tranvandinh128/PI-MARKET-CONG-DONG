import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    createOwnSellerShop,
    getOwnSellerShopProfile,
    getOwnSellerShopSetupContext,
    SellerShopProfileError,
    updateOwnSellerShopProfile,
} from "@/lib/seller/shop-profile";

interface JsonBody {
    shopName?: unknown;
    shopDescription?: unknown;
    province?: unknown;
    district?: unknown;
    ward?: unknown;
    streetAddress?: unknown;
}

function jsonResponse(data: Record<string, unknown>, status = 200): Response {
    return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
async function readJsonBody(request: Request): Promise<JsonBody | null> {
    const rawLength = request.headers.get("Content-Length");
    const length = rawLength === null ? null : Number(rawLength);
    if (length !== null && Number.isFinite(length) && length > 8192) return null;
    const reader = request.body?.getReader();
    if (!reader) return null;
    try {
        const chunks: Uint8Array[] = [];
        let total = 0;
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            total += value.byteLength;
            if (total > 8192) { await reader.cancel(); return null; }
            chunks.push(value);
        }
        const bytes = new Uint8Array(total);
        let offset = 0;
        for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
        const body: unknown = JSON.parse(new TextDecoder().decode(bytes));
        return isRecord(body) ? body : null;
    } catch { return null; }
}
async function getPrincipal(request: Request): Promise<{ userId: string } | { response: Response }> {
    try {
        const principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request);
        if (!principal) return { response: jsonResponse({ success: false, message: "Vui lòng đăng nhập bằng tài khoản đang hoạt động và đã xác minh email.", code: "UNAUTHENTICATED" }, 401) };
        return { userId: principal.userId };
    } catch (error) {
        console.error("Seller shop session check failed:", error);
        return { response: jsonResponse({ success: false, message: "Không thể xác minh phiên đăng nhập.", code: "AUTHENTICATION_UNAVAILABLE" }, 500) };
    }
}
function mapShopProfileError(error: unknown): Response {
    if (error instanceof SellerShopProfileError) {
        return jsonResponse({ success: false, message: error.message, code: error.code.toUpperCase() }, error.code === "no_active_shop" ? 403 : 400);
    }
    console.error("Seller shop profile operation failed:", error);
    return jsonResponse({ success: false, message: "Không thể xử lý hồ sơ gian hàng.", code: "SELLER_SHOP_PROFILE_ERROR" }, 500);
}

export async function GET(request: Request): Promise<Response> {
    const auth = await getPrincipal(request);
    if ("response" in auth) return auth.response;
    try {
        const shop = await getOwnSellerShopProfile(env.YEUPI_DB, auth.userId);
        return jsonResponse({ success: true, shop, setupRequired: false });
    } catch (error) {
        if (!(error instanceof SellerShopProfileError) || error.code !== "no_active_shop") return mapShopProfileError(error);
        try {
            const setup = await getOwnSellerShopSetupContext(env.YEUPI_DB, auth.userId);
            if (setup) return jsonResponse({ success: true, shop: null, setupRequired: true, application: setup });
        } catch (setupError) { return mapShopProfileError(setupError); }
        return mapShopProfileError(error);
    }
}

export async function POST(request: Request): Promise<Response> {
    const auth = await getPrincipal(request);
    if ("response" in auth) return auth.response;
    const body = await readJsonBody(request);
    if (!body || typeof body.shopName !== "string" || typeof body.province !== "string" || typeof body.streetAddress !== "string" ||
        !(body.shopDescription === undefined || body.shopDescription === null || typeof body.shopDescription === "string") ||
        !(body.district === undefined || body.district === null || typeof body.district === "string") ||
        !(body.ward === undefined || body.ward === null || typeof body.ward === "string")) {
        return jsonResponse({ success: false, message: "Thông tin tạo gian hàng không hợp lệ.", code: "INVALID_INPUT" }, 400);
    }
    try {
        await createOwnSellerShop(env.YEUPI_DB, auth.userId, {
            shopName: body.shopName,
            province: body.province,
            district: typeof body.district === "string" ? body.district : null,
            ward: typeof body.ward === "string" ? body.ward : null,
            streetAddress: body.streetAddress,
            shopDescription: typeof body.shopDescription === "string" ? body.shopDescription : null,
        });
        const shop = await getOwnSellerShopProfile(env.YEUPI_DB, auth.userId);
        return jsonResponse({ success: true, shop, message: "Đã hoàn tất và kích hoạt gian hàng." }, 201);
    } catch (error) { return mapShopProfileError(error); }
}

export async function PATCH(request: Request): Promise<Response> {
    const auth = await getPrincipal(request);
    if ("response" in auth) return auth.response;
    const body = await readJsonBody(request);
    if (!body || typeof body.shopName !== "string" || !(body.shopDescription === undefined || body.shopDescription === null || typeof body.shopDescription === "string")) {
        return jsonResponse({ success: false, message: "Thông tin gian hàng không hợp lệ.", code: "INVALID_INPUT" }, 400);
    }
    try {
        await updateOwnSellerShopProfile(env.YEUPI_DB, auth.userId, {
            shopName: body.shopName,
            shopDescription: typeof body.shopDescription === "string" ? body.shopDescription : null,
        });
        return jsonResponse({ success: true });
    } catch (error) { return mapShopProfileError(error); }
}
