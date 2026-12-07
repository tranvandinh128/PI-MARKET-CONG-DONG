import { env } from "cloudflare:workers";
import {
    addSupportCaseMessage,
    getSuperAdminSupportCase,
    isSupportCaseStatus,
    setSupportCaseStatus,
} from "@/lib/support/cases";
import {
    authorizeSupportSuperAdmin,
    readSupportJsonRecord,
    supportCaseErrorResponse,
    supportJsonResponse,
    verifySupportStepUp,
} from "@/lib/support/support-http";

interface RouteContext {
    params: Promise<{ caseId: string }>;
}

export async function POST(
    request: Request,
    context: RouteContext,
): Promise<Response> {
    const authorization = await authorizeSupportSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    const body = await readSupportJsonRecord(request, 12000);
    if (
        !body ||
        (body.action !== "view" &&
            body.action !== "status" &&
            body.action !== "reply") ||
        typeof body.stepUpPassword !== "string" ||
        body.stepUpPassword.length < 1 ||
            body.stepUpPassword.length > 128
    ) {
        return supportJsonResponse(
            {
                success: false,
                message: "Yêu cầu thao tác case không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    const stepUpResponse = await verifySupportStepUp(
        env.YEUPI_DB,
        authorization.principal.userId,
        body.stepUpPassword,
        request,
    );
    if (stepUpResponse) return stepUpResponse;

    try {
        const { caseId } = await context.params;
        if (body.action === "status") {
            if (!isSupportCaseStatus(body.status)) {
                return supportJsonResponse(
                    {
                        success: false,
                        message: "Trạng thái case không hợp lệ.",
                        code: "INVALID_INPUT",
                    },
                    400,
                );
            }
            await setSupportCaseStatus(
                env.YEUPI_DB,
                caseId,
                authorization.principal.userId,
                body.status,
            );
        } else if (body.action === "reply") {
            if (typeof body.message !== "string") {
                return supportJsonResponse(
                    {
                        success: false,
                        message: "Nội dung phản hồi không hợp lệ.",
                        code: "INVALID_INPUT",
                    },
                    400,
                );
            }
            await addSupportCaseMessage(
                env.YEUPI_DB,
                caseId,
                authorization.principal.userId,
                body.message,
                true,
            );
        }
        const supportCase = await getSuperAdminSupportCase(
            env.YEUPI_DB,
            caseId,
            authorization.principal.userId,
        );
        if (!supportCase) {
            return supportJsonResponse(
                {
                    success: false,
                    message: "Không tìm thấy case hỗ trợ.",
                    code: "CASE_NOT_FOUND",
                },
                404,
            );
        }
        return supportJsonResponse({ success: true, supportCase });
    } catch (error) {
        return supportCaseErrorResponse(error);
    }
}
