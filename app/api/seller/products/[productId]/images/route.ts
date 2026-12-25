import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import { getActiveSellerShopId } from "@/lib/seller/products";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGES_PER_PRODUCT = 5;
const MAX_JSON_BYTES = 16 * 1024;
const ALLOWED_TYPES = new Map<string, { extension: string; contentType: string }>([
    ["image/jpeg", { extension: "jpg", contentType: "image/jpeg" }],
    ["image/png", { extension: "png", contentType: "image/png" }],
    ["image/webp", { extension: "webp", contentType: "image/webp" }],
]);

interface ProductOwnerRecord {
    id: string;
    shop_id: string;
    product_status: string;
}

interface ImageRecord {
    id: string;
    product_id: string;
    image_url: string;
    alt_text: string | null;
    display_order: number;
    is_primary: number;
}

function json(data: Record<string, unknown>, status = 200): Response {
    return Response.json(data, {
        status,
        headers: { "Cache-Control": "no-store" },
    });
}

function detectImageType(bytes: Uint8Array): string | null {
    if (
        bytes.length >= 3 &&
        bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
    ) return "image/jpeg";
    if (
        bytes.length >= 8 &&
        bytes[0] === 0x89 && bytes[1] === 0x50 &&
        bytes[2] === 0x4e && bytes[3] === 0x47 &&
        bytes[4] === 0x0d && bytes[5] === 0x0a &&
        bytes[6] === 0x1a && bytes[7] === 0x0a
    ) return "image/png";
    if (
        bytes.length >= 12 &&
        String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
        String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
    ) return "image/webp";
    return null;
}

async function readJson(request: Request): Promise<Record<string, unknown> | null> {
    const contentLength = Number(request.headers.get("Content-Length") ?? "0");
    if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BYTES) return null;
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > MAX_JSON_BYTES) return null;
    try {
        const value: unknown = JSON.parse(text);
        return value && typeof value === "object" && !Array.isArray(value)
            ? value as Record<string, unknown>
            : null;
    } catch {
        return null;
    }
}

async function getOwnerProduct(
    productId: string,
    userId: string,
): Promise<ProductOwnerRecord | null> {
    const shopId = await getActiveSellerShopId(env.YEUPI_DB, userId);
    return env.YEUPI_DB.prepare(
        `SELECT id, shop_id, product_status
         FROM products
         WHERE id = ? AND shop_id = ?
         LIMIT 1`,
    ).bind(productId, shopId).first<ProductOwnerRecord>();
}

function canManageImages(status: string): boolean {
    return status === "draft" || status === "rejected";
}

export async function GET(
    request: Request,
    context: { params: Promise<{ productId: string }> },
): Promise<Response> {
    const principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request).catch(() => null);
    if (!principal) return json({ success: false, message: "Vui lòng đăng nhập.", code: "UNAUTHENTICATED" }, 401);
    try {
        const { productId } = await context.params;
        const product = await getOwnerProduct(productId, principal.userId);
        if (!product) return json({ success: false, message: "Không tìm thấy sản phẩm thuộc gian hàng của bạn.", code: "PRODUCT_NOT_FOUND" }, 404);
        const result = await env.YEUPI_DB.prepare(
            `SELECT id, product_id, image_url, alt_text, display_order, is_primary
             FROM product_images WHERE product_id = ? ORDER BY display_order, created_at`,
        ).bind(productId).all<ImageRecord>();
        return json({ success: true, images: result.results.map((image) => ({
            id: image.id,
            url: `/api/products/images/${encodeURIComponent(image.id)}`,
            altText: image.alt_text,
            displayOrder: image.display_order,
            isPrimary: image.is_primary === 1,
        })) });
    } catch (error) {
        console.error("Seller product image listing failed:", error);
        return json({ success: false, message: "Không thể tải danh sách ảnh.", code: "IMAGE_LIST_FAILED" }, 500);
    }
}

export async function POST(
    request: Request,
    context: { params: Promise<{ productId: string }> },
): Promise<Response> {
    const principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request).catch(() => null);
    if (!principal) return json({ success: false, message: "Vui lòng đăng nhập.", code: "UNAUTHENTICATED" }, 401);

    let objectKey: string | null = null;
    try {
        const contentLength = Number(request.headers.get("Content-Length") ?? "0");
        if (Number.isFinite(contentLength) && contentLength > MAX_IMAGE_BYTES + 256 * 1024) {
            return json({ success: false, message: "Dung lượng yêu cầu tải lên vượt giới hạn.", code: "IMAGE_SIZE_INVALID" }, 413);
        }
        const { productId } = await context.params;
        const product = await getOwnerProduct(productId, principal.userId);
        if (!product) return json({ success: false, message: "Không tìm thấy sản phẩm thuộc gian hàng của bạn.", code: "PRODUCT_NOT_FOUND" }, 404);
        if (!canManageImages(product.product_status)) {
            return json({ success: false, message: "Chỉ được thêm ảnh khi sản phẩm ở trạng thái nháp hoặc cần chỉnh sửa.", code: "PRODUCT_NOT_EDITABLE" }, 409);
        }

        const form = await request.formData();
        const file = form.get("image");
        const altTextValue = form.get("altText");
        const altText = typeof altTextValue === "string" ? altTextValue.trim().slice(0, 250) : null;
        if (!(file instanceof File)) return json({ success: false, message: "Chưa chọn tệp ảnh.", code: "IMAGE_REQUIRED" }, 400);
        if (file.size < 1 || file.size > MAX_IMAGE_BYTES) return json({ success: false, message: "Ảnh phải có dung lượng tối đa 5 MB.", code: "IMAGE_SIZE_INVALID" }, 413);

        const current = await env.YEUPI_DB.prepare(
            "SELECT COUNT(*) AS total FROM product_images WHERE product_id = ?",
        ).bind(productId).first<{ total: number }>();
        const total = Number(current?.total ?? 0);
        if (total >= MAX_IMAGES_PER_PRODUCT) return json({ success: false, message: "Mỗi sản phẩm chỉ được tải tối đa 5 ảnh.", code: "IMAGE_LIMIT_REACHED" }, 409);

        const bytes = new Uint8Array(await file.arrayBuffer());
        const detectedType = detectImageType(bytes);
        if (!detectedType || detectedType !== file.type || !ALLOWED_TYPES.has(detectedType)) {
            return json({ success: false, message: "Tệp không phải ảnh JPG, PNG hoặc WebP hợp lệ.", code: "IMAGE_TYPE_INVALID" }, 415);
        }

        const typeInfo = ALLOWED_TYPES.get(detectedType)!;
        const imageId = crypto.randomUUID();
        objectKey = `products/${product.shop_id}/${productId}/${imageId}.${typeInfo.extension}`;
        await env.PRODUCT_IMAGES.put(objectKey, bytes, {
            httpMetadata: { contentType: typeInfo.contentType, cacheControl: "public, max-age=31536000, immutable" },
            customMetadata: { productId, shopId: product.shop_id, uploadedBy: principal.userId },
        });

        const isPrimary = total === 0 ? 1 : 0;
        await env.YEUPI_DB.prepare(
            `INSERT INTO product_images (id, product_id, image_url, thumbnail_url, alt_text, display_order, is_primary)
             VALUES (?, ?, ?, NULL, ?, ?, ?)`,
        ).bind(imageId, productId, `r2://${objectKey}`, altText, total, isPrimary).run();

        return json({
            success: true,
            image: {
                id: imageId,
                url: `/api/products/images/${encodeURIComponent(imageId)}`,
                altText,
                displayOrder: total,
                isPrimary: isPrimary === 1,
            },
        }, 201);
    } catch (error) {
        if (objectKey) await env.PRODUCT_IMAGES.delete(objectKey).catch(() => undefined);
        console.error("Seller product image upload failed:", error);
        return json({ success: false, message: "Không thể tải ảnh lên. Vui lòng thử lại.", code: "IMAGE_UPLOAD_FAILED" }, 500);
    }
}

/**
 * PATCH actions:
 * - { action: "set-primary", imageId }
 * - { action: "reorder", imageIds: [id, ...] } // must contain every image exactly once
 * - { action: "update-alt-text", imageId, altText }
 */
export async function PATCH(
    request: Request,
    context: { params: Promise<{ productId: string }> },
): Promise<Response> {
    const principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request).catch(() => null);
    if (!principal) return json({ success: false, message: "Vui lòng đăng nhập.", code: "UNAUTHENTICATED" }, 401);
    try {
        const { productId } = await context.params;
        const product = await getOwnerProduct(productId, principal.userId);
        if (!product) return json({ success: false, message: "Không tìm thấy sản phẩm thuộc gian hàng của bạn.", code: "PRODUCT_NOT_FOUND" }, 404);
        if (!canManageImages(product.product_status)) {
            return json({ success: false, message: "Chỉ được thay đổi ảnh khi sản phẩm ở trạng thái nháp hoặc cần chỉnh sửa.", code: "PRODUCT_NOT_EDITABLE" }, 409);
        }
        const body = await readJson(request);
        if (!body) return json({ success: false, message: "Dữ liệu JSON không hợp lệ hoặc vượt dung lượng cho phép.", code: "INVALID_JSON" }, 400);

        const imagesResult = await env.YEUPI_DB.prepare(
            "SELECT id FROM product_images WHERE product_id = ? ORDER BY display_order, created_at",
        ).bind(productId).all<{ id: string }>();
        const currentIds = imagesResult.results.map((image) => image.id);
        if (currentIds.length === 0) return json({ success: false, message: "Sản phẩm chưa có ảnh.", code: "NO_IMAGES" }, 409);

        if (body.action === "set-primary") {
            if (typeof body.imageId !== "string" || !currentIds.includes(body.imageId)) {
                return json({ success: false, message: "Không tìm thấy ảnh thuộc sản phẩm này.", code: "IMAGE_NOT_FOUND" }, 404);
            }
            await env.YEUPI_DB.batch([
                env.YEUPI_DB.prepare("UPDATE product_images SET is_primary = 0 WHERE product_id = ?").bind(productId),
                env.YEUPI_DB.prepare("UPDATE product_images SET is_primary = 1 WHERE id = ? AND product_id = ?").bind(body.imageId, productId),
            ]);
            return json({ success: true, primaryImageId: body.imageId });
        }

        if (body.action === "reorder") {
            if (!Array.isArray(body.imageIds) || body.imageIds.length !== currentIds.length ||
                body.imageIds.some((id) => typeof id !== "string") ||
                new Set(body.imageIds).size !== currentIds.length ||
                currentIds.some((id) => !(body.imageIds as string[]).includes(id))) {
                return json({ success: false, message: "Danh sách sắp xếp phải chứa đầy đủ mỗi ảnh đúng một lần.", code: "INVALID_IMAGE_ORDER" }, 400);
            }
            await env.YEUPI_DB.batch((body.imageIds as string[]).map((id, index) =>
                env.YEUPI_DB.prepare(
                    "UPDATE product_images SET display_order = ? WHERE id = ? AND product_id = ?",
                ).bind(index, id, productId),
            ));
            return json({ success: true, imageIds: body.imageIds });
        }

        if (body.action === "update-alt-text") {
            if (typeof body.imageId !== "string" || !currentIds.includes(body.imageId)) {
                return json({ success: false, message: "Không tìm thấy ảnh thuộc sản phẩm này.", code: "IMAGE_NOT_FOUND" }, 404);
            }
            if (typeof body.altText !== "string") {
                return json({ success: false, message: "Mô tả ảnh không hợp lệ.", code: "INVALID_ALT_TEXT" }, 400);
            }
            const altText = body.altText.trim().slice(0, 250);
            await env.YEUPI_DB.prepare(
                "UPDATE product_images SET alt_text = ? WHERE id = ? AND product_id = ?",
            ).bind(altText || null, body.imageId, productId).run();
            return json({ success: true, imageId: body.imageId, altText: altText || null });
        }

        return json({ success: false, message: "Thao tác ảnh không được hỗ trợ.", code: "UNSUPPORTED_IMAGE_ACTION" }, 400);
    } catch (error) {
        console.error("Seller product image update failed:", error);
        return json({ success: false, message: "Không thể cập nhật ảnh sản phẩm.", code: "IMAGE_UPDATE_FAILED" }, 500);
    }
}

export async function DELETE(
    request: Request,
    context: { params: Promise<{ productId: string }> },
): Promise<Response> {
    const principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request).catch(() => null);
    if (!principal) return json({ success: false, message: "Vui lòng đăng nhập.", code: "UNAUTHENTICATED" }, 401);
    try {
        const { productId } = await context.params;
        const product = await getOwnerProduct(productId, principal.userId);
        if (!product) return json({ success: false, message: "Không tìm thấy sản phẩm thuộc gian hàng của bạn.", code: "PRODUCT_NOT_FOUND" }, 404);
        if (!canManageImages(product.product_status)) {
            return json({ success: false, message: "Không thể xóa ảnh khi sản phẩm đang chờ duyệt hoặc đã được duyệt.", code: "PRODUCT_NOT_EDITABLE" }, 409);
        }
        const body = await readJson(request);
        if (!body || typeof body.imageId !== "string") return json({ success: false, message: "Mã ảnh không hợp lệ.", code: "INVALID_IMAGE_ID" }, 400);
        const image = await env.YEUPI_DB.prepare(
            `SELECT id, image_url FROM product_images WHERE id = ? AND product_id = ? LIMIT 1`,
        ).bind(body.imageId, productId).first<{ id: string; image_url: string }>();
        if (!image) return json({ success: false, message: "Không tìm thấy ảnh.", code: "IMAGE_NOT_FOUND" }, 404);
        const key = image.image_url.startsWith("r2://") ? image.image_url.slice(5) : null;
        await env.YEUPI_DB.prepare("DELETE FROM product_images WHERE id = ? AND product_id = ?").bind(body.imageId, productId).run();
        if (key) await env.PRODUCT_IMAGES.delete(key).catch((error) => {
            console.error("Seller product image object cleanup failed:", error);
        });
        const remaining = await env.YEUPI_DB.prepare(
            "SELECT id FROM product_images WHERE product_id = ? ORDER BY display_order, created_at LIMIT 1",
        ).bind(productId).first<{ id: string }>();
        if (remaining) {
            await env.YEUPI_DB.prepare("UPDATE product_images SET is_primary = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE product_id = ?").bind(remaining.id, productId).run();
        }
        return json({ success: true, nextPrimaryImageId: remaining?.id ?? null });
    } catch (error) {
        console.error("Seller product image deletion failed:", error);
        return json({ success: false, message: "Không thể xóa ảnh.", code: "IMAGE_DELETE_FAILED" }, 500);
    }
}
