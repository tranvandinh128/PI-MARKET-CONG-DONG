import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    createDemoProduct,
    deleteDemoProduct,
    DemoProductError,
    listDemoProducts,
    setDemoProductActive,
    updateDemoProduct,
} from "@/lib/catalog/demo-products";

interface JsonBody {
    id?: unknown;
    productName?: unknown;
    categoryName?: unknown;
    description?: unknown;
    icon?: unknown;
    displayOrder?: unknown;
    isActive?: unknown;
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

async function getSuperAdmin(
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

        if (!principal.isSuperAdmin) {
            return {
                response: jsonResponse(
                    {
                        success: false,
                        message: "Chỉ Super Admin được quản lý sản phẩm minh họa.",
                        code: "FORBIDDEN",
                    },
                    403,
                ),
            };
        }

        return { userId: principal.userId };
    } catch (error) {
        console.error("Demo catalog authorization failed:", error);
        return {
            response: jsonResponse(
                {
                    success: false,
                    message: "Không thể xác minh quyền quản trị.",
                    code: "AUTHORIZATION_UNAVAILABLE",
                },
                500,
            ),
        };
    }
}

function mapDemoProductError(error: unknown): Response {
    if (error instanceof DemoProductError) {
        const status =
            error.code === "invalid_input"
                ? 400
                : error.code === "not_found"
                  ? 404
                  : 409;
        return jsonResponse(
            {
                success: false,
                message: error.message,
                code: error.code.toUpperCase(),
            },
            status,
        );
    }

    console.error("Demo catalog management failed:", error);
    return jsonResponse(
        {
            success: false,
            message: "Không thể quản lý sản phẩm minh họa.",
            code: "DEMO_CATALOG_ERROR",
        },
        500,
    );
}

function parseDemoProduct(body: JsonBody, includeId: boolean) {
    if (
        (includeId && typeof body.id !== "string") ||
        typeof body.productName !== "string" ||
        typeof body.categoryName !== "string" ||
        typeof body.description !== "string" ||
        typeof body.icon !== "string" ||
        typeof body.displayOrder !== "number"
    ) {
        return null;
    }

    const id = typeof body.id === "string" ? body.id : undefined;

    return {
        ...(includeId && id ? { id } : {}),
        productName: body.productName,
        categoryName: body.categoryName,
        description: body.description,
        icon: body.icon,
        displayOrder: body.displayOrder,
    };
}

export async function GET(request: Request): Promise<Response> {
    const authenticated = await getSuperAdmin(request);
    if ("response" in authenticated) return authenticated.response;

    try {
        const products = await listDemoProducts(env.YEUPI_DB, true);
        return jsonResponse({
            success: true,
            products,
        });
    } catch (error) {
        return mapDemoProductError(error);
    }
}

export async function POST(request: Request): Promise<Response> {
    const authenticated = await getSuperAdmin(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    const product = body ? parseDemoProduct(body, true) : null;
    if (!product) {
        return jsonResponse(
            {
                success: false,
                message: "Thông tin sản phẩm minh họa không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await createDemoProduct(
            env.YEUPI_DB,
            authenticated.userId,
            product,
        );
        return jsonResponse({ success: true }, 201);
    } catch (error) {
        return mapDemoProductError(error);
    }
}

export async function PATCH(request: Request): Promise<Response> {
    const authenticated = await getSuperAdmin(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    if (!body || typeof body.id !== "string") {
        return jsonResponse(
            {
                success: false,
                message: "Mã sản phẩm minh họa không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    if (typeof body.isActive === "boolean") {
        try {
            await setDemoProductActive(
                env.YEUPI_DB,
                authenticated.userId,
                body.id,
                body.isActive,
            );
            return jsonResponse({ success: true });
        } catch (error) {
            return mapDemoProductError(error);
        }
    }

    const product = parseDemoProduct(body, false);
    if (!product) {
        return jsonResponse(
            {
                success: false,
                message: "Thông tin sản phẩm minh họa không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await updateDemoProduct(
            env.YEUPI_DB,
            authenticated.userId,
            body.id,
            product,
        );
        return jsonResponse({ success: true });
    } catch (error) {
        return mapDemoProductError(error);
    }
}

export async function DELETE(request: Request): Promise<Response> {
    const authenticated = await getSuperAdmin(request);
    if ("response" in authenticated) return authenticated.response;

    const body = await readJsonBody(request);
    if (!body || typeof body.id !== "string") {
        return jsonResponse(
            {
                success: false,
                message: "Mã sản phẩm minh họa không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await deleteDemoProduct(
            env.YEUPI_DB,
            authenticated.userId,
            body.id,
        );
        return jsonResponse({ success: true });
    } catch (error) {
        return mapDemoProductError(error);
    }
}
