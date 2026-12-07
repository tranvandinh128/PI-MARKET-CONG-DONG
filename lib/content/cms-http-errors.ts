import { CmsArticleError } from "@/lib/content/cms";
import { cmsJsonResponse } from "@/lib/content/cms-http";

export function cmsErrorResponse(error: unknown): Response {
    if (error instanceof CmsArticleError) {
        const status =
            error.code === "invalid_input"
                ? 400
                : error.code === "not_found"
                  ? 404
                  : 409;
        return cmsJsonResponse(
            {
                success: false,
                message: error.message,
                code: error.code.toUpperCase(),
            },
            status,
        );
    }

    console.error("CMS operation failed:", error);
    return cmsJsonResponse(
        {
            success: false,
            message: "Không thể hoàn tất thao tác nội dung CMS.",
            code: "CMS_OPERATION_FAILED",
        },
        500,
    );
}
