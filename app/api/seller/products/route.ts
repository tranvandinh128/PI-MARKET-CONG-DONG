import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    createDraftProduct,
    listSellerProducts,
    SellerProductError,
    updateDraftProduct,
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
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

async function readJsonBody(request: Request): Promise<JsonBody | null> {
    const rawContentLength = request.headers.get("Content-Length");
    const contentLength =
        rawContentLength === null ? null : Number(rawContentLength);
    if (
        contentLength !== null &&
        Number.isFinite(contentLength) &&
        contentLength > 8192
    ) {
        return null;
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
            if (totalLength > 8192) {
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

        const body: unknown = JSON.parse(new TextDecoder().decode(bytes));
        return isRecord(body) ? body : null;
    } catch {
        return null;
    }
}

async function getPrincipal(
    request: Request,
): Promise<{ userId: string } | { response: Response }> {
    try {
        const principal = await getAuthenticatedPrincipal(
            env.YEUPI_DB,
            request,
        );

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
        const status =
            error.code === "no_active_shop"
                ? 403
                : error.code === "product_unavailable"
                  ? 409
                  : 400;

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

export async function GET(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    try {
        const products = await listSellerProducts(
            env.YEUPI_DB,
            authenticated.userId,
        );
        return jsonResponse({
            success: true,
            products,
        });
    } catch (error) {
        return mapSellerProductError(error);
    }
}

export async function POST(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    if (
        !body ||
        typeof body.productName !== "string" ||
        !(
            body.description === undefined ||
            body.description === null ||
            typeof body.description === "string"
        ) ||
        !(
            body.categoryId === undefined ||
            body.categoryId === null ||
            typeof body.categoryId === "string"
        ) ||
        typeof body.priceVnd !== "number" ||
        (body.piPricingMode !== "market_reference" &&
            body.piPricingMode !== "seller_fixed" &&
            body.piPricingMode !== "both") ||
        !(
            body.sellerFixedPricePi === null ||
            typeof body.sellerFixedPricePi === "string"
        )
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
        const product = await createDraftProduct(
            env.YEUPI_DB,
            authenticated.userId,
            {
                productName: body.productName,
                description:
                    typeof body.description === "string"
                        ? body.description
                        : null,
                categoryId:
                    typeof body.categoryId === "string"
                        ? body.categoryId
                        : null,
                priceVnd: body.priceVnd,
                piPricingMode: body.piPricingMode,
                sellerFixedPricePi: body.sellerFixedPricePi,
            },
        );

        return jsonResponse(
            {
                success: true,
                product,
            },
            201,
        );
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
        typeof body.productName !== "string" ||
        !(
            body.description === undefined ||
            body.description === null ||
            typeof body.description === "string"
        ) ||
        typeof body.priceVnd !== "number" ||
        (body.piPricingMode !== "market_reference" &&
            body.piPricingMode !== "seller_fixed" &&
            body.piPricingMode !== "both") ||
        !(
            body.sellerFixedPricePi === null ||
            typeof body.sellerFixedPricePi === "string"
        )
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
        await updateDraftProduct(
            env.YEUPI_DB,
            authenticated.userId,
            body.productId,
            {
                productName: body.productName,
                description:
                    typeof body.description === "string"
                        ? body.description
                        : null,
                priceVnd: body.priceVnd,
                piPricingMode: body.piPricingMode,
                sellerFixedPricePi: body.sellerFixedPricePi,
            },
        );

        return jsonResponse({
            success: true,
        });
    } catch (error) {
        return mapSellerProductError(error);
    }
}
