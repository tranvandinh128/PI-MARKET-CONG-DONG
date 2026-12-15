
import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";

type ShopImageType = "logo" | "banner";
type ImageMimeType = "image/jpeg" | "image/png" | "image/webp";

interface ShopImageRecord {
    id: string;
    shop_logo_url: string | null;
    shop_banner_url: string | null;
}

const IMAGE_CONFIG: Record<
    ShopImageType,
    { column: "shop_logo_url" | "shop_banner_url"; maxBytes: number }
> = {
    logo: {
        column: "shop_logo_url",
        maxBytes: 2 * 1024 * 1024,
    },
    banner: {
        column: "shop_banner_url",
        maxBytes: 5 * 1024 * 1024,
    },
};

function json(
    data: Record<string, unknown>,
    status = 200,
): Response {
    return Response.json(data, {
        status,
        headers: { "Cache-Control": "no-store" },
    });
}

function isImageType(value: unknown): value is ShopImageType {
    return value === "logo" || value === "banner";
}

function getExtension(mimeType: ImageMimeType): string {
    switch (mimeType) {
        case "image/jpeg":
            return "jpg";
        case "image/png":
            return "png";
        case "image/webp":
            return "webp";
    }
}

function detectImageType(bytes: Uint8Array): ImageMimeType | null {
    // JPEG
    if (
        bytes.length >= 3 &&
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[2] === 0xff
    ) {
        return "image/jpeg";
    }

    // PNG
    if (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
    ) {
        return "image/png";
    }

    // WebP: RIFF....WEBP
    if (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
    ) {
        return "image/webp";
    }

    return null;
}

function getObjectKey(value: string | null): string | null {
    if (!value?.startsWith("r2://")) return null;

    const key = value.slice(5);

    return key.startsWith("shops/") ? key : null;
}

async function getAuthenticatedShop(
    request: Request,
): Promise<
    | { shop: ShopImageRecord; userId: string }
    | { response: Response }
> {
    const principal = await getAuthenticatedPrincipal(
        env.YEUPI_DB,
        request,
    ).catch(() => null);

    if (!principal) {
        return {
            response: json(
                {
                    success: false,
                    message: "Vui lòng đăng nhập.",
                    code: "UNAUTHENTICATED",
                },
                401,
            ),
        };
    }

    const shop = await env.YEUPI_DB.prepare(
        `SELECT
            s.id,
            s.shop_logo_url,
            s.shop_banner_url
         FROM shops s
         INNER JOIN users u
            ON u.id = s.owner_user_id
           AND u.status = 'active'
           AND u.email_verified = 1
         INNER JOIN user_roles ur
            ON ur.user_id = u.id
           AND ur.role_id = 'role_seller'
           AND ur.status = 'active'
           AND (
                ur.expires_at IS NULL
                OR julianday(ur.expires_at) > julianday('now')
           )
         WHERE s.owner_user_id = ?
           AND s.shop_status = 'active'
         LIMIT 1`,
    )
        .bind(principal.userId)
        .first<ShopImageRecord>();

    if (!shop) {
        return {
            response: json(
                {
                    success: false,
                    message: "Không tìm thấy gian hàng đang hoạt động.",
                    code: "SHOP_NOT_FOUND",
                },
                404,
            ),
        };
    }

    return { shop, userId: principal.userId };
}

export async function POST(request: Request): Promise<Response> {
    let uploadedObjectKey: string | null = null;

    try {
        const auth = await getAuthenticatedShop(request);

        if ("response" in auth) {
            return auth.response;
        }

        const formData = await request.formData().catch(() => null);

        if (!formData) {
            return json(
                {
                    success: false,
                    message: "Dữ liệu tải ảnh không hợp lệ.",
                    code: "INVALID_FORM_DATA",
                },
                400,
            );
        }

        const imageType = formData.get("type");
        const file = formData.get("file");

        if (!isImageType(imageType) || !(file instanceof File)) {
            return json(
                {
                    success: false,
                    message: "Vui lòng chọn logo hoặc ảnh bìa và tệp ảnh hợp lệ.",
                    code: "INVALID_INPUT",
                },
                400,
            );
        }

        const config = IMAGE_CONFIG[imageType];

        if (file.size <= 0 || file.size > config.maxBytes) {
            return json(
                {
                    success: false,
                    message:
                        imageType === "logo"
                            ? "Logo phải có dung lượng không quá 2 MB."
                            : "Ảnh bìa phải có dung lượng không quá 5 MB.",
                    code: "IMAGE_SIZE_INVALID",
                },
                400,
            );
        }

        const bytes = new Uint8Array(await file.arrayBuffer());
        const detectedType = detectImageType(bytes);

        if (!detectedType || file.type !== detectedType) {
            return json(
                {
                    success: false,
                    message: "Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP hợp lệ.",
                    code: "INVALID_IMAGE_TYPE",
                },
                400,
            );
        }

        const imageId = crypto.randomUUID();
        const objectKey =
            `shops/${auth.shop.id}/${imageType}/${imageId}.${getExtension(detectedType)}`;

        uploadedObjectKey = objectKey;

        await env.PRODUCT_IMAGES.put(objectKey, bytes, {
            httpMetadata: {
                contentType: detectedType,
                cacheControl: "public, max-age=3600",
            },
            customMetadata: {
                shopId: auth.shop.id,
                imageType,
                uploadedBy: auth.userId,
            },
        });

        const previousValue = auth.shop[config.column];

        const result = await env.YEUPI_DB.prepare(
            `UPDATE shops
             SET ${config.column} = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?
               AND owner_user_id = ?
               AND shop_status = 'active'
               AND EXISTS (
                    SELECT 1
                    FROM users u
                    INNER JOIN user_roles ur
                        ON ur.user_id = u.id
                       AND ur.role_id = 'role_seller'
                       AND ur.status = 'active'
                       AND (
                            ur.expires_at IS NULL
                            OR julianday(ur.expires_at) > julianday('now')
                       )
                    WHERE u.id = shops.owner_user_id
                      AND u.status = 'active'
                      AND u.email_verified = 1
               )`,
        )
            .bind(`r2://${objectKey}`, auth.shop.id, auth.userId)
            .run();

        if (result.meta.changes !== 1) {
            throw new Error("SHOP_IMAGE_UPDATE_FAILED");
        }

        // Chỉ xóa ảnh cũ sau khi D1 đã lưu ảnh mới thành công.
        const previousObjectKey = getObjectKey(previousValue);

        if (previousObjectKey && previousObjectKey !== objectKey) {
            try {
                await env.PRODUCT_IMAGES.delete(previousObjectKey);
            } catch (error) {
                console.error(
                    "Old shop image cleanup failed:",
                    error,
                );
            }
        }

        uploadedObjectKey = null;

        return json({
            success: true,
            type: imageType,
            message:
                imageType === "logo"
                    ? "Đã cập nhật logo gian hàng."
                    : "Đã cập nhật ảnh bìa gian hàng.",
        });
    } catch (error) {
        if (uploadedObjectKey) {
            await env.PRODUCT_IMAGES.delete(uploadedObjectKey)
                .catch(() => undefined);
        }

        console.error("Seller shop image upload failed:", error);

        return json(
            {
                success: false,
                message: "Không thể tải ảnh lên. Vui lòng thử lại.",
                code: "SHOP_IMAGE_UPLOAD_FAILED",
            },
            500,
        );
    }
}

export async function DELETE(request: Request): Promise<Response> {
    try {
        const auth = await getAuthenticatedShop(request);

        if ("response" in auth) {
            return auth.response;
        }

        const body: unknown = await request.json().catch(() => null);

        if (
            typeof body !== "object" ||
            body === null ||
            !("type" in body) ||
            !isImageType(body.type)
        ) {
            return json(
                {
                    success: false,
                    message: "Loại ảnh cần xóa không hợp lệ.",
                    code: "INVALID_INPUT",
                },
                400,
            );
        }

        const imageType = body.type;
        const config = IMAGE_CONFIG[imageType];
        const previousValue = auth.shop[config.column];

        if (!previousValue) {
            return json(
                {
                    success: false,
                    message: "Gian hàng chưa có ảnh này.",
                    code: "IMAGE_NOT_FOUND",
                },
                404,
            );
        }

        const result = await env.YEUPI_DB.prepare(
            `UPDATE shops
             SET ${config.column} = NULL,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?
               AND owner_user_id = ?
               AND shop_status = 'active'
               AND ${config.column} = ?
               AND EXISTS (
                    SELECT 1
                    FROM users u
                    INNER JOIN user_roles ur
                        ON ur.user_id = u.id
                       AND ur.role_id = 'role_seller'
                       AND ur.status = 'active'
                       AND (
                            ur.expires_at IS NULL
                            OR julianday(ur.expires_at) > julianday('now')
                       )
                    WHERE u.id = shops.owner_user_id
                      AND u.status = 'active'
                      AND u.email_verified = 1
               )`,
        )
            .bind(auth.shop.id, auth.userId, previousValue)
            .run();

        if (result.meta.changes !== 1) {
            return json(
                {
                    success: false,
                    message: "Không thể cập nhật ảnh của gian hàng.",
                    code: "SHOP_IMAGE_UPDATE_FAILED",
                },
                409,
            );
        }

        const objectKey = getObjectKey(previousValue);

        if (objectKey) {
            try {
                await env.PRODUCT_IMAGES.delete(objectKey);
            } catch (error) {
                // D1 đã bỏ liên kết; ghi log để có thể dọn R2 sau.
                console.error("Shop image deletion from R2 failed:", error);
            }
        }

        return json({
            success: true,
            type: imageType,
            message:
                imageType === "logo"
                    ? "Đã xóa logo gian hàng."
                    : "Đã xóa ảnh bìa gian hàng.",
        });
    } catch (error) {
        console.error("Seller shop image deletion failed:", error);

        return json(
            {
                success: false,
                message: "Không thể xóa ảnh gian hàng.",
                code: "SHOP_IMAGE_DELETE_FAILED",
            },
            500,
        );
    }
}

export async function GET(request: Request): Promise<Response> {
    try {
        const url = new URL(request.url);
        const shopId = url.searchParams.get("shopId")?.trim();
        const imageType = url.searchParams.get("type");

        if (
            !shopId ||
            shopId.length > 128 ||
            !isImageType(imageType)
        ) {
            return json(
                {
                    success: false,
                    message: "Thông tin gian hàng hoặc loại ảnh không hợp lệ.",
                    code: "INVALID_INPUT",
                },
                400,
            );
        }

        // Chỉ lấy ảnh từ gian hàng đang hoạt động.
        // Không nhận trực tiếp khóa R2 do người dùng truyền lên.
        const shop = await env.YEUPI_DB.prepare(
            `SELECT id, shop_logo_url, shop_banner_url
             FROM shops
             WHERE id = ?
               AND shop_status = 'active'
             LIMIT 1`,
        )
            .bind(shopId)
            .first<ShopImageRecord>();

        if (!shop) {
            return json(
                {
                    success: false,
                    message: "Không tìm thấy gian hàng đang hoạt động.",
                    code: "SHOP_NOT_FOUND",
                },
                404,
            );
        }

        const imageValue =
            imageType === "logo"
                ? shop.shop_logo_url
                : shop.shop_banner_url;

        const objectKey = getObjectKey(imageValue);

        // Khóa R2 phải thuộc đúng gian hàng và đúng loại ảnh.
        const expectedPrefix =
            `shops/${shop.id}/${imageType}/`;

        if (!objectKey || !objectKey.startsWith(expectedPrefix)) {
            return json(
                {
                    success: false,
                    message: "Gian hàng chưa có ảnh này.",
                    code: "IMAGE_NOT_FOUND",
                },
                404,
            );
        }

        const object = await env.PRODUCT_IMAGES.get(objectKey);

        if (!object) {
            return json(
                {
                    success: false,
                    message: "Không tìm thấy tệp ảnh trong kho lưu trữ.",
                    code: "IMAGE_NOT_FOUND",
                },
                404,
            );
        }

        const storedContentType = object.httpMetadata?.contentType;

        const contentType =
            storedContentType === "image/jpeg" ||
                storedContentType === "image/png" ||
                storedContentType === "image/webp"
                ? storedContentType
                : "application/octet-stream";

        const headers = new Headers({
            "Content-Type": contentType,
            "Cache-Control": "public, max-age=3600",
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": "inline",
        });

        if (object.httpEtag) {
            headers.set("ETag", object.httpEtag);
        }

        return new Response(object.body, {
            status: 200,
            headers,
        });
    } catch (error) {
        console.error("Shop image retrieval failed:", error);

        return json(
            {
                success: false,
                message: "Không thể tải ảnh gian hàng.",
                code: "SHOP_IMAGE_READ_FAILED",
            },
            500,
        );
    }
}
