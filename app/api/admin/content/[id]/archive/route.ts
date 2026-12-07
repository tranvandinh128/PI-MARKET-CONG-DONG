import { env } from "cloudflare:workers";
import { verifyStepUpPassword } from "@/lib/auth/step-up";
import { archiveCmsArticle } from "@/lib/content/cms";
import {
    authorizeCmsSuperAdmin,
    cmsJsonResponse,
    readCmsJsonRecord,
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

    const body = await readCmsJsonRecord(request);
    if (
        !body ||
        typeof body.stepUpPassword !== "string" ||
        body.stepUpPassword.length < 1 ||
        body.stepUpPassword.length > 128
    ) {
        return cmsJsonResponse(
            {
                success: false,
                message: "Cần xác thực lại trước khi lưu trữ nội dung.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await verifyStepUpPassword(
            env.YEUPI_DB,
            authorization.userId,
            body.stepUpPassword,
            request,
        );
    } catch (error) {
        const limited =
            error instanceof Error &&
            "code" in error &&
            error.code === "step_up_rate_limited";
        return cmsJsonResponse(
            {
                success: false,
                message:
                    error instanceof Error
                        ? error.message
                        : "Xác thực lại không thành công.",
                code:
                    error instanceof Error && "code" in error
                        ? String(error.code).toUpperCase()
                        : "STEP_UP_FAILED",
            },
            limited ? 429 : 403,
        );
    }

    try {
        const { id } = await context.params;
        await archiveCmsArticle(env.YEUPI_DB, authorization.userId, id);
        return cmsJsonResponse({ success: true });
    } catch (error) {
        return cmsErrorResponse(error);
    }
}
