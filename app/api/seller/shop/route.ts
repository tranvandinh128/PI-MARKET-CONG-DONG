import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    getOwnSellerShopProfile,
    SellerShopProfileError,
    updateOwnSellerShopProfile,
} from "@/lib/seller/shop-profile";

interface JsonBody {
    shopName?: unknown;
    shopDescription?: unknown;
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
        console.error("Seller shop session check failed:", error);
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

function mapShopProfileError(error: unknown): Response {
    if (error instanceof SellerShopProfileError) {
        return jsonResponse(
            {
                success: false,
                message: error.message,
                code: error.code.toUpperCase(),
            },
            error.code === "no_active_shop" ? 403 : 400,
        );
    }

    console.error("Seller shop profile operation failed:", error);
    return jsonResponse(
        {
            success: false,
            message: "Không thể xử lý hồ sơ gian hàng.",
            code: "SELLER_SHOP_PROFILE_ERROR",
        },
        500,
    );
}

export async function GET(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    try {
        const shop = await getOwnSellerShopProfile(
            env.YEUPI_DB,
            authenticated.userId,
        );
        return jsonResponse({
            success: true,
            shop,
        });
    } catch (error) {
        return mapShopProfileError(error);
    }
}

export async function PATCH(request: Request): Promise<Response> {
    const authenticated = await getPrincipal(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    if (
        !body ||
        typeof body.shopName !== "string" ||
        !(
            body.shopDescription === undefined ||
            body.shopDescription === null ||
            typeof body.shopDescription === "string"
        )
    ) {
        return jsonResponse(
            {
                success: false,
                message: "Thông tin gian hàng không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await updateOwnSellerShopProfile(
            env.YEUPI_DB,
            authenticated.userId,
            {
                shopName: body.shopName,
                shopDescription:
                    typeof body.shopDescription === "string"
                        ? body.shopDescription
                        : null,
            },
        );
        return jsonResponse({ success: true });
    } catch (error) {
        return mapShopProfileError(error);
    }
}
