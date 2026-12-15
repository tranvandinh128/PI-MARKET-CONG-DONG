
import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";

interface ImageLookup {
    image_url: string;
    product_status: string;
    owner_user_id: string;
}

export async function GET(
    request: Request,
    context: { params: Promise<{ imageId: string }> },
): Promise<Response> {
    try {
        const { imageId } = await context.params;

        if (!imageId) {
            return new Response("Not found", { status: 404 });
        }

        const image = await env.YEUPI_DB.prepare(
            `SELECT
                pi.image_url,
                p.product_status,
                s.owner_user_id
             FROM product_images pi
             INNER JOIN products p ON p.id = pi.product_id
             INNER JOIN shops s ON s.id = p.shop_id
             WHERE pi.id = ?
             LIMIT 1`,
        )
            .bind(imageId)
            .first<ImageLookup>();

        if (!image || !image.image_url.startsWith("r2://")) {
            return new Response("Not found", { status: 404 });
        }

        // Ảnh chưa được duyệt chỉ chủ gian hàng mới có quyền xem.
        if (image.product_status !== "approved") {
            const principal = await getAuthenticatedPrincipal(
                env.YEUPI_DB,
                request,
            ).catch(() => null);

            if (
                !principal ||
                principal.userId !== image.owner_user_id
            ) {
                return new Response("Not found", { status: 404 });
            }
        }

        // Lấy đường dẫn đối tượng từ địa chỉ r2:// trong D1.
        const objectKey = image.image_url.slice(5);

        if (!objectKey) {
            return new Response("Not found", { status: 404 });
        }

        // Đọc ảnh thực tế từ Cloudflare R2.
        const object = await env.PRODUCT_IMAGES.get(objectKey);

        if (!object) {
            return new Response("Not found", { status: 404 });
        }

        const headers = new Headers();

        object.writeHttpMetadata(headers);
        headers.set("ETag", object.httpEtag);
        headers.set("X-Content-Type-Options", "nosniff");

        headers.set(
            "Cache-Control",
            image.product_status === "approved"
                ? "public, max-age=3600"
                : "private, no-store",
        );

        return new Response(object.body, {
            status: 200,
            headers,
        });
    } catch (error) {
        console.error("Product image delivery failed:", error);

        return new Response("Image unavailable", {
            status: 503,
        });
    }
}
