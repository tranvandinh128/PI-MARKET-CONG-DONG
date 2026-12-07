import { env } from "cloudflare:workers";
import { cmsJsonResponse } from "@/lib/content/cms-http";
import { getPublishedCmsArticle } from "@/lib/content/cms";

interface RouteContext {
    params: Promise<{ slug: string }>;
}

export async function GET(
    _request: Request,
    context: RouteContext,
): Promise<Response> {
    try {
        const { slug } = await context.params;
        const article = await getPublishedCmsArticle(env.YEUPI_DB, slug);
        if (!article) {
            return cmsJsonResponse(
                {
                    success: false,
                    message: "Không tìm thấy nội dung đã xuất bản.",
                    code: "NOT_FOUND",
                },
                404,
            );
        }
        return cmsJsonResponse({ success: true, article });
    } catch (error) {
        console.error("Published CMS article query failed:", error);
        return cmsJsonResponse(
            {
                success: false,
                message: "Không thể tải nội dung.",
                code: "CMS_CONTENT_UNAVAILABLE",
            },
            503,
        );
    }
}
