
import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    createOwnSellerShop,
    getOwnSellerShopContactAddress,
    getOwnSellerShopProfile,
    getOwnSellerShopSetupContext,
    SellerShopProfileError,
    updateOwnSellerShopContactAddress,
    updateOwnSellerShopProfile,
} from "@/lib/seller/shop-profile";

interface JsonBody {
    shopName?: unknown;
    shopDescription?: unknown;
    province?: unknown;
    district?: unknown;
    ward?: unknown;
    streetAddress?: unknown;
    contactName?: unknown;
    contactPhone?: unknown;
    contactEmail?: unknown;
}

function jsonResponse(data: Record<string, unknown>, status = 200): Response {
    return Response.json(data, {
        status,
        headers: { "Cache-Control": "no-store" },
    });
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
            if (total > 8192) {
                await reader.cancel();
                return null;
            }

            chunks.push(value);
        }

        const bytes = new Uint8Array(total);
        let offset = 0;

        for (const chunk of chunks) {
            bytes.set(chunk, offset);
            offset += chunk.byteLength;
        }

        const body: unknown = JSON.parse(new TextDecoder().decode(bytes));
        return isRecord(body) ? body as JsonBody : null;
    } catch {
        return null;
    }
}

async function getPrincipal(
    request: Request,
): Promise<{ userId: string } | { response: Response }> {
    try {
        const principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request);

        if (!principal) {
            return {
                response: jsonResponse({
                    success: false,
                    message: "Vui lòng đăng nhập bằng tài khoản đang hoạt động và đã xác minh email.",
                    code: "UNAUTHENTICATED",
                }, 401),
            };
        }

        return { userId: principal.userId };
    } catch (error) {
        console.error("Seller shop session check failed:", error);

        return {
            response: jsonResponse({
                success: false,
                message: "Không thể xác minh phiên đăng nhập.",
                code: "AUTHENTICATION_UNAVAILABLE",
            }, 500),
        };
    }
}

function mapShopProfileError(error: unknown): Response {
    if (error instanceof SellerShopProfileError) {
        return jsonResponse({
            success: false,
            message: error.message,
            code: error.code.toUpperCase(),
        }, error.code === "no_active_shop" ? 403 : 400);
    }

    console.error("Seller shop profile operation failed:", error);

    return jsonResponse({
        success: false,
        message: "Không thể xử lý hồ sơ gian hàng.",
        code: "SELLER_SHOP_PROFILE_ERROR",
    }, 500);
}

function hasContactAddressFields(body: JsonBody): boolean {
    return [
        "contactName",
        "contactPhone",
        "contactEmail",
        "province",
        "district",
        "ward",
        "streetAddress",
    ].some((key) => Object.prototype.hasOwnProperty.call(body, key));
}

function isOptionalString(value: unknown): boolean {
    return value === undefined || value === null || typeof value === "string";
}

export async function GET(request: Request): Promise<Response> {
    const auth = await getPrincipal(request);
    if ("response" in auth) return auth.response;

    try {
        const shop = await getOwnSellerShopProfile(env.YEUPI_DB, auth.userId);
        const contactAddress = await getOwnSellerShopContactAddress(env.YEUPI_DB, auth.userId);

        return jsonResponse({
            success: true,
            shop,
            contactAddress,
            setupRequired: false,
        });
    } catch (error) {
        if (!(error instanceof SellerShopProfileError) || error.code !== "no_active_shop") {
            return mapShopProfileError(error);
        }

        try {
            const setup = await getOwnSellerShopSetupContext(env.YEUPI_DB, auth.userId);

            if (setup) {
                return jsonResponse({
                    success: true,
                    shop: null,
                    contactAddress: null,
                    setupRequired: true,
                    application: setup,
                });
            }
        } catch (setupError) {
            return mapShopProfileError(setupError);
        }

        return mapShopProfileError(error);
    }
}

export async function POST(request: Request): Promise<Response> {
    const auth = await getPrincipal(request);
    if ("response" in auth) return auth.response;

    const body = await readJsonBody(request);

    if (
        !body ||
        typeof body.shopName !== "string" ||
        typeof body.province !== "string" ||
        typeof body.streetAddress !== "string" ||
        !isOptionalString(body.shopDescription) ||
        !isOptionalString(body.district) ||
        !isOptionalString(body.ward)
    ) {
        return jsonResponse({
            success: false,
            message: "Thông tin tạo gian hàng không hợp lệ.",
            code: "INVALID_INPUT",
        }, 400);
    }

    try {
        await createOwnSellerShop(env.YEUPI_DB, auth.userId, {
            shopName: body.shopName,
            province: body.province,
            district: typeof body.district === "string" ? body.district : null,
            ward: typeof body.ward === "string" ? body.ward : null,
            streetAddress: body.streetAddress,
            shopDescription: typeof body.shopDescription === "string"
                ? body.shopDescription
                : null,
        });

        const shop = await getOwnSellerShopProfile(env.YEUPI_DB, auth.userId);
        const contactAddress = await getOwnSellerShopContactAddress(env.YEUPI_DB, auth.userId);

        return jsonResponse({
            success: true,
            shop,
            contactAddress,
            message: "Đã hoàn tất và kích hoạt gian hàng.",
        }, 201);
    } catch (error) {
        return mapShopProfileError(error);
    }
}

export async function PATCH(request: Request): Promise<Response> {
    const auth = await getPrincipal(request);
    if ("response" in auth) return auth.response;

    const body = await readJsonBody(request);

    if (
        !body ||
        typeof body.shopName !== "string" ||
        !isOptionalString(body.shopDescription)
    ) {
        return jsonResponse({
            success: false,
            message: "Thông tin gian hàng không hợp lệ.",
            code: "INVALID_INPUT",
        }, 400);
    }

    try {
        const includesContactAddress = hasContactAddressFields(body);

        if (
            includesContactAddress &&
            (
                typeof body.contactName !== "string" ||
                typeof body.contactPhone !== "string" ||
                typeof body.province !== "string" ||
                typeof body.streetAddress !== "string" ||
                !isOptionalString(body.contactEmail) ||
                !isOptionalString(body.district) ||
                !isOptionalString(body.ward)
            )
        ) {
            return jsonResponse({
                success: false,
                message: "Thông tin liên hệ hoặc địa chỉ gian hàng chưa đầy đủ.",
                code: "INVALID_CONTACT_ADDRESS",
            }, 400);
        }

        // Giữ tương thích với giao diện hiện tại: tên và mô tả vẫn được lưu như trước.
        await updateOwnSellerShopProfile(env.YEUPI_DB, auth.userId, {
            shopName: body.shopName,
            shopDescription: typeof body.shopDescription === "string"
                ? body.shopDescription
                : null,
        });

        // Client cũ không gửi các trường liên hệ/địa chỉ vẫn hoạt động bình thường.
        if (includesContactAddress) {
            // Lấy các giá trị ra biến cục bộ để TypeScript kiểm tra kiểu chính xác.
            const contactName = body.contactName;
            const contactPhone = body.contactPhone;
            const province = body.province;
            const streetAddress = body.streetAddress;

            if (
                typeof contactName !== "string" ||
                typeof contactPhone !== "string" ||
                typeof province !== "string" ||
                typeof streetAddress !== "string"
            ) {
                return jsonResponse({
                    success: false,
                    message: "Thông tin liên hệ hoặc địa chỉ gian hàng chưa đầy đủ.",
                    code: "INVALID_CONTACT_ADDRESS",
                }, 400);
            }

            await updateOwnSellerShopContactAddress(env.YEUPI_DB, auth.userId, {
                contactName,
                contactPhone,
                contactEmail: typeof body.contactEmail === "string"
                    ? body.contactEmail
                    : null,
                province,
                district: typeof body.district === "string" ? body.district : null,
                ward: typeof body.ward === "string" ? body.ward : null,
                streetAddress,
            });
        }

        const shop = await getOwnSellerShopProfile(env.YEUPI_DB, auth.userId);
        const contactAddress = await getOwnSellerShopContactAddress(env.YEUPI_DB, auth.userId);

        return jsonResponse({
            success: true,
            shop,
            contactAddress,
            message: "Đã cập nhật thông tin gian hàng.",
        });
    } catch (error) {
        return mapShopProfileError(error);
    }
}
