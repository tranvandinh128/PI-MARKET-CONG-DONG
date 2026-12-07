import { env } from "cloudflare:workers";
import {
    createSupportCase,
    listMySupportCases,
} from "@/lib/support/cases";
import { getSupportRuntimeGate } from "@/lib/support/runtime-gate";
import {
    authorizeSupportUser,
    readSupportJsonRecord,
    supportCaseErrorResponse,
    supportJsonResponse,
} from "@/lib/support/support-http";

export async function GET(request: Request): Promise<Response> {
    const authorization = await authorizeSupportUser(env.YEUPI_DB, request);
    if ("response" in authorization) return authorization.response;

    try {
        const [cases, gate] = await Promise.all([
            listMySupportCases(
                env.YEUPI_DB,
                authorization.principal.userId,
            ),
            getSupportRuntimeGate(env.YEUPI_DB),
        ]);
        if (!gate) {
            return supportJsonResponse(
                {
                    success: false,
                    message: "Chưa khởi tạo trạng thái hỗ trợ.",
                    code: "SUPPORT_UNAVAILABLE",
                },
                503,
            );
        }
        return supportJsonResponse({
            success: true,
            cases: cases.map(
                ({
                    requester_user_id: _requesterUserId,
                    ...supportCase
                }) => supportCase,
            ),
            intakeEnabled: gate.case_intake_enabled === 1,
        });
    } catch (error) {
        return supportCaseErrorResponse(error);
    }
}

export async function POST(request: Request): Promise<Response> {
    const authorization = await authorizeSupportUser(env.YEUPI_DB, request);
    if ("response" in authorization) return authorization.response;

    const body = await readSupportJsonRecord(request);
    if (
        !body ||
        typeof body.category !== "string" ||
        typeof body.subject !== "string" ||
        typeof body.message !== "string"
    ) {
        return supportJsonResponse(
            {
                success: false,
                message: "Thông tin case hỗ trợ không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const caseId = await createSupportCase(
            env.YEUPI_DB,
            authorization.principal.userId,
            {
                category: body.category,
                subject: body.subject,
                message: body.message,
            },
        );
        return supportJsonResponse(
            {
                success: true,
                caseId,
                message: "Đã tạo yêu cầu hỗ trợ.",
            },
            201,
        );
    } catch (error) {
        return supportCaseErrorResponse(error);
    }
}
