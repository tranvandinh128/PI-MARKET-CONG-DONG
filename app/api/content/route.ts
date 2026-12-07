import { env } from "cloudflare:workers";
import { cmsJsonResponse } from "@/lib/content/cms-http";
import { listPublishedCmsArticles } from "@/lib/content/cms";

export async function GET(): Promise<Response> {
    try {
        const articles = await listPublishedCmsArticles(env.YEUPI_DB);
        return cmsJsonResponse({ success: true, articles });
    } catch (error) {
        console.error("Published CMS list query failed:", error);
        return cmsJsonResponse(
            {
                success: false,
                message: "Không thể tải nội dung đã xuất bản.",
                code: "CMS_CONTENT_UNAVAILABLE",
            },
            503,
        );
    }
}
