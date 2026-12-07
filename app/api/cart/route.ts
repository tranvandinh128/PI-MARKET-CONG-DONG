import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    addCartProduct,
    CartError,
    listCart,
    removeCartItem,
    setCartItemQuantity,
} from "@/lib/commerce/cart";

interface JsonBody {
    productId?: unknown;
    itemId?: unknown;
    quantity?: unknown;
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
        console.error("Shopping cart session check failed:", error);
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

function mapCartError(error: unknown): Response {
    if (error instanceof CartError) {
        return jsonResponse(
            {
                success: false,
                message: error.message,
                code: error.code.toUpperCase(),
            },
            error.code === "invalid_input" ? 400 : 409,
        );
    }

    console.error("Shopping cart operation failed:", error);
    return jsonResponse(
        {
            success: false,
            message: "Không thể xử lý giỏ hàng.",
            code: "CART_ERROR",
        },
        500,
    );
}

export async function GET(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    try {
        const items = await listCart(env.YEUPI_DB, authenticated.userId);
        return jsonResponse({
            success: true,
            items,
        });
    } catch (error) {
        return mapCartError(error);
    }
}

export async function POST(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    if (!body || typeof body.productId !== "string") {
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
        const result = await addCartProduct(
            env.YEUPI_DB,
            authenticated.userId,
            body.productId,
        );
        return jsonResponse(
            {
                success: true,
                ...result,
            },
            result.added ? 201 : 200,
        );
    } catch (error) {
        return mapCartError(error);
    }
}

export async function PATCH(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    if (
        !body ||
        typeof body.itemId !== "string" ||
        typeof body.quantity !== "number"
    ) {
        return jsonResponse(
            {
                success: false,
                message: "Mã mặt hàng hoặc số lượng không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await setCartItemQuantity(
            env.YEUPI_DB,
            authenticated.userId,
            body.itemId,
            body.quantity,
        );
        return jsonResponse({ success: true });
    } catch (error) {
        return mapCartError(error);
    }
}

export async function DELETE(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    if (!body || typeof body.itemId !== "string") {
        return jsonResponse(
            {
                success: false,
                message: "Mã mặt hàng không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await removeCartItem(
            env.YEUPI_DB,
            authenticated.userId,
            body.itemId,
        );
        return jsonResponse({ success: true });
    } catch (error) {
        return mapCartError(error);
    }
}
