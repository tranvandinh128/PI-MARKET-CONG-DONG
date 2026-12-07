import { env } from "cloudflare:workers";
import {
    createCmsArticle,
    listCmsArticles,
    type CmsArticleInput,
} from "@/lib/content/cms";
import {
    authorizeCmsSuperAdmin,
    cmsJsonResponse,
    readCmsJsonRecord,
} from "@/lib/content/cms-http";
import { cmsErrorResponse } from "@/lib/content/cms-http-errors";

function isArticleInput(
    value: Record<string, unknown>,
): value is Record<string, unknown> & CmsArticleInput {
    return (
        typeof value.slug === "string" &&
        typeof value.title === "string" &&
        typeof value.excerpt === "string" &&
        typeof value.body === "string"
    );
}

export async function GET(request: Request): Promise<Response> {
    const authorization = await authorizeCmsSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    try {
        const articles = await listCmsArticles(env.YEUPI_DB);
        return cmsJsonResponse({ success: true, articles });
    } catch (error) {
        return cmsErrorResponse(error);
    }
}

export async function POST(request: Request): Promise<Response> {
    const authorization = await authorizeCmsSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    const body = await readCmsJsonRecord(request);
    if (!body || !isArticleInput(body)) {
        return cmsJsonResponse(
            {
                success: false,
                message: "Thông tin bản nháp CMS không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const articleId = await createCmsArticle(
            env.YEUPI_DB,
            authorization.userId,
            body,
        );
        return cmsJsonResponse({ success: true, articleId }, 201);
    } catch (error) {
        return cmsErrorResponse(error);
    }
}
