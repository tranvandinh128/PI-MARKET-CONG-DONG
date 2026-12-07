import { env } from "cloudflare:workers";
import {
    isSupportCaseStatus,
    listSuperAdminSupportCases,
} from "@/lib/support/cases";
import {
    authorizeSupportSuperAdmin,
    readSupportJsonRecord,
    supportCaseErrorResponse,
    supportJsonResponse,
    verifySupportStepUp,
} from "@/lib/support/support-http";

export async function POST(request: Request): Promise<Response> {
    const authorization = await authorizeSupportSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    const body = await readSupportJsonRecord(request, 4096);
    if (
        !body ||
        typeof body.stepUpPassword !== "string" ||
        body.stepUpPassword.length < 1 ||
        body.stepUpPassword.length > 128 ||
        (body.status !== undefined &&
            body.status !== null &&
            !isSupportCaseStatus(body.status)) ||
        (body.offset !== undefined &&
            (typeof body.offset !== "number" ||
                !Number.isSafeInteger(body.offset) ||
                body.offset < 0 ||
                body.offset > 100000)) ||
        (body.limit !== undefined &&
            (typeof body.limit !== "number" ||
                !Number.isSafeInteger(body.limit) ||
                body.limit < 1 ||
                body.limit > 100))
    ) {
        return supportJsonResponse(
            {
                success: false,
                message: "Yêu cầu tải danh sách case không hợp lệ.",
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
        const result = await listSuperAdminSupportCases(
            env.YEUPI_DB,
            authorization.principal.userId,
            isSupportCaseStatus(body.status) ? body.status : null,
            typeof body.offset === "number" ? body.offset : 0,
            typeof body.limit === "number" ? body.limit : 50,
        );
        return supportJsonResponse({
            success: true,
            cases: result.cases,
            total: result.total,
            statusCounts: result.statusCounts,
            offset: typeof body.offset === "number" ? body.offset : 0,
            limit: typeof body.limit === "number" ? body.limit : 50,
        });
    } catch (error) {
        return supportCaseErrorResponse(error);
    }
}
