
import { env } from "cloudflare:workers";
import { archiveCmsArticle } from "@/lib/content/cms";
import {
    authorizeCmsSuperAdmin,
    cmsJsonResponse,
} from "@/lib/content/cms-http";
import { cmsErrorResponse } from "@/lib/content/cms-http-errors";

interface RouteContext {
    params: Promise<{ id: string }>;
}

export async function POST(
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
        await archiveCmsArticle(env.YEUPI_DB, authorization.userId, id);
        return cmsJsonResponse({ success: true });
    } catch (error) {
        return cmsErrorResponse(error);
    }
}
