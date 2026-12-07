import { env } from "cloudflare:workers";
import {
    getCmsArticle,
    listCmsArticleRevisions,
    updateCmsArticle,
} from "@/lib/content/cms";
import {
    authorizeCmsSuperAdmin,
    cmsJsonResponse,
    readCmsJsonRecord,
} from "@/lib/content/cms-http";
import { cmsErrorResponse } from "@/lib/content/cms-http-errors";

interface RouteContext {
    params: Promise<{ id: string }>;
}

interface RevisionInput {
    expectedRevision: number;
    slug: string;
    title: string;
    excerpt: string;
    body: string;
}

function isRevisionInput(
    value: Record<string, unknown>,
): value is Record<string, unknown> & RevisionInput {
    return (
        typeof value.expectedRevision === "number" &&
        Number.isSafeInteger(value.expectedRevision) &&
        typeof value.slug === "string" &&
        typeof value.title === "string" &&
        typeof value.excerpt === "string" &&
        typeof value.body === "string"
    );
}

export async function GET(
    request: Request,
    context: RouteContext,
): Promise<Response> {
    const authorization = await authorizeCmsSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    try {
        const { id } = await context.params;
        const article = await getCmsArticle(env.YEUPI_DB, id);
        if (!article) {
            return cmsJsonResponse(
                {
                    success: false,
                    message: "Không tìm thấy nội dung CMS.",
                    code: "NOT_FOUND",
                },
                404,
            );
        }
        const revisions = await listCmsArticleRevisions(env.YEUPI_DB, id);
        return cmsJsonResponse({ success: true, article, revisions });
    } catch (error) {
        return cmsErrorResponse(error);
    }
}

export async function PATCH(
    request: Request,
    context: RouteContext,
): Promise<Response> {
    const authorization = await authorizeCmsSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    const body = await readCmsJsonRecord(request);
    if (!body || !isRevisionInput(body)) {
        return cmsJsonResponse(
            {
                success: false,
                message: "Thông tin phiên bản CMS không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const { id } = await context.params;
        await updateCmsArticle(
            env.YEUPI_DB,
            authorization.userId,
            id,
            body.expectedRevision,
            {
                slug: body.slug,
                title: body.title,
                excerpt: body.excerpt,
                body: body.body,
            },
        );
        return cmsJsonResponse({ success: true });
    } catch (error) {
        return cmsErrorResponse(error);
    }
}
