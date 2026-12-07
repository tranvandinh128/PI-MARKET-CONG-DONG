import { env } from "cloudflare:workers";
import {
    addSupportCaseMessage,
    getMySupportCase,
} from "@/lib/support/cases";
import {
    authorizeSupportUser,
    readSupportJsonRecord,
    supportCaseErrorResponse,
    supportJsonResponse,
} from "@/lib/support/support-http";

interface RouteContext {
    params: Promise<{ caseId: string }>;
}

export async function GET(
    request: Request,
    context: RouteContext,
): Promise<Response> {
    const authorization = await authorizeSupportUser(env.YEUPI_DB, request);
    if ("response" in authorization) return authorization.response;

    try {
        const { caseId } = await context.params;
        const supportCase = await getMySupportCase(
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
        const {
            requester_user_id: _requesterUserId,
            ...visibleCase
        } = supportCase;
        return supportJsonResponse({
            success: true,
            supportCase: visibleCase,
        });
    } catch (error) {
        return supportCaseErrorResponse(error);
    }
}

export async function POST(
    request: Request,
    context: RouteContext,
): Promise<Response> {
    const authorization = await authorizeSupportUser(env.YEUPI_DB, request);
    if ("response" in authorization) return authorization.response;

    const body = await readSupportJsonRecord(request, 12000);
    if (!body || typeof body.message !== "string") {
        return supportJsonResponse(
            {
                success: false,
                message: "Nội dung phản hồi không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const { caseId } = await context.params;
        await addSupportCaseMessage(
            env.YEUPI_DB,
            caseId,
            authorization.principal.userId,
            body.message,
            false,
        );
        return supportJsonResponse({
            success: true,
            message: "Đã gửi phản hồi.",
        });
    } catch (error) {
        return supportCaseErrorResponse(error);
    }
}
