import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    archiveSellerProduct,
    createDraftProduct,
    listSellerProducts,
    SellerProductError,
    updateDraftProduct,
    type ProductPiPricingMode,
} from "@/lib/seller/products";

interface JsonBody {
    productId?: unknown;
    productName?: unknown;
    description?: unknown;
    categoryId?: unknown;
    priceVnd?: unknown;
    piPricingMode?: unknown;
    sellerFixedPricePi?: unknown;
}

const MAX_BODY_BYTES = 8192;
const PI_PRICING_MODES = new Set<ProductPiPricingMode>([
    "market_reference",
    "seller_fixed",
    "both",
]);

function jsonResponse(
    data: Record<string, unknown>,
    status = 200,
): Response {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    });
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOptionalText(value: unknown): boolean {
    return value === undefined || value === null || typeof value === "string";
}

function isOptionalCategoryId(value: unknown): boolean {
    return value === undefined || value === null || typeof value === "string";
}

function isOptionalPiPricingMode(value: unknown): boolean {
    return value === undefined || (
        typeof value === "string" &&
        PI_PRICING_MODES.has(value as ProductPiPricingMode)
    );
}

function isOptionalFixedPiPrice(value: unknown): boolean {
    return value === undefined || value === null || typeof value === "string";
}

async function readJsonBody(request: Request): Promise<JsonBody | null> {
    const rawContentLength = request.headers.get("Content-Length");
    if (rawContentLength !== null) {
        const contentLength = Number(rawContentLength);
        if (!Number.isFinite(contentLength) || contentLength < 0 || contentLength > MAX_BODY_BYTES) {
            return null;
        }
    }

    const reader = request.body?.getReader();
    if (!reader) return null;

    try {
        const chunks: Uint8Array[] = [];
        let totalLength = 0;

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            totalLength += value.byteLength;
            if (totalLength > MAX_BODY_BYTES) {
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
        return isRecord(parsed) ? parsed : null;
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
                response: jsonResponse(
                    {
                        success: false,
                        message: "Vui lòng đăng nhập bằng tài khoản đang hoạt động và đã xác minh email.",
                        code: "UNAUTHENTICATED",
                    },
                    401,
                ),
            };
        }
        return { userId: principal.userId };
    } catch (error) {
        console.error("Seller product session check failed:", error);
        return {
            response: jsonResponse(
                {
                    success: false,
                    message: "Không thể xác minh phiên đăng nhập.",
                    code: "AUTHENTICATION_UNAVAILABLE",
                },
                500,
            ),
        };
    }
}

function mapSellerProductError(error: unknown): Response {
    if (error instanceof SellerProductError) {
        let status = 400;
        if (error.code === "no_active_shop") status = 403;
        if (error.code === "product_unavailable" || error.code === "product_not_deletable") status = 409;
        if (error.code === "category_unavailable") status = 422;

        return jsonResponse(
            {
                success: false,
                message: error.message,
                code: error.code.toUpperCase(),
            },
            status,
        );
    }

    console.error("Seller product operation failed:", error);
    return jsonResponse(
        {
            success: false,
            message: "Không thể xử lý sản phẩm.",
            code: "SELLER_PRODUCT_ERROR",
        },
        500,
    );
}

function isValidCreateOrUpdateBody(body: JsonBody): boolean {
    return (
        typeof body.productName === "string" &&
        isOptionalText(body.description) &&
        isOptionalCategoryId(body.categoryId) &&
        typeof body.priceVnd === "number" &&
        Number.isSafeInteger(body.priceVnd) &&
        body.priceVnd >= 0 &&
        isOptionalPiPricingMode(body.piPricingMode) &&
        isOptionalFixedPiPrice(body.sellerFixedPricePi)
    );
}

export async function GET(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    try {
        const products = await listSellerProducts(env.YEUPI_DB, authenticated.userId);
        return jsonResponse({ success: true, products });
    } catch (error) {
        return mapSellerProductError(error);
    }
}

export async function POST(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    if (!body || !isValidCreateOrUpdateBody(body) || !isOptionalCategoryId(body.categoryId)) {
        return jsonResponse(
            {
                success: false,
                message: "Thông tin sản phẩm không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const product = await createDraftProduct(env.YEUPI_DB, authenticated.userId, {
            productName: body.productName as string,
            description: typeof body.description === "string" ? body.description : null,
            categoryId: typeof body.categoryId === "string" ? body.categoryId : null,
            priceVnd: body.priceVnd as number,
            ...(body.piPricingMode !== undefined
                ? { piPricingMode: body.piPricingMode as ProductPiPricingMode }
                : {}),
            ...(body.sellerFixedPricePi !== undefined
                ? { sellerFixedPricePi: typeof body.sellerFixedPricePi === "string" ? body.sellerFixedPricePi : null }
                : {}),
        });

        return jsonResponse({ success: true, product }, 201);
    } catch (error) {
        return mapSellerProductError(error);
    }
}

export async function PATCH(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    if (
        !body ||
        typeof body.productId !== "string" ||
        body.productId.trim().length === 0 ||
        body.productId.length > 128 ||
        !isValidCreateOrUpdateBody(body)
    ) {
        return jsonResponse(
            {
                success: false,
                message: "Thông tin sản phẩm không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await updateDraftProduct(env.YEUPI_DB, authenticated.userId, body.productId, {
            productName: body.productName as string,
            description: typeof body.description === "string" ? body.description : null,
            priceVnd: body.priceVnd as number,
            ...(body.categoryId !== undefined
                ? { categoryId: typeof body.categoryId === "string" ? body.categoryId : null }
                : {}),
            ...(body.piPricingMode !== undefined
                ? { piPricingMode: body.piPricingMode as ProductPiPricingMode }
                : {}),
            ...(body.sellerFixedPricePi !== undefined
                ? { sellerFixedPricePi: typeof body.sellerFixedPricePi === "string" ? body.sellerFixedPricePi : null }
                : {}),
        });

        return jsonResponse({ success: true, message: "Đã cập nhật sản phẩm nháp." });
    } catch (error) {
        return mapSellerProductError(error);
    }
}

/**
 * Seller DELETE is deliberately a soft-delete operation implemented as archive.
 * The library permits only the owner's draft/rejected products to be archived;
 * pending or public products cannot bypass the Super Admin moderation workflow.
 */
export async function DELETE(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    if (!body || typeof body.productId !== "string" || body.productId.trim().length === 0 || body.productId.length > 128) {
        return jsonResponse(
            {
                success: false,
                message: "Thiếu hoặc sai mã sản phẩm cần lưu trữ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await archiveSellerProduct(env.YEUPI_DB, authenticated.userId, body.productId);
        return jsonResponse({ success: true, message: "Đã chuyển sản phẩm vào mục lưu trữ." });
    } catch (error) {
        return mapSellerProductError(error);
    }
}
