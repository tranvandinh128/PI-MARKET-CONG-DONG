import { env } from "cloudflare:workers";
import {
    getSupportRuntimeGate,
    setSupportCaseIntake,
    SupportRuntimeGateError,
} from "@/lib/support/runtime-gate";
import {
    authorizeSupportSuperAdmin,
    readSupportJsonRecord,
    supportJsonResponse,
    verifySupportStepUp,
} from "@/lib/support/support-http";

export async function GET(request: Request): Promise<Response> {
    const authorization = await authorizeSupportSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    try {
        const gate = await getSupportRuntimeGate(env.YEUPI_DB);
        if (!gate) {
            return supportJsonResponse(
                {
                    success: false,
                    message: "Chưa khởi tạo công tắc Support Operations.",
                    code: "RUNTIME_GATE_UNAVAILABLE",
                },
                503,
            );
        }
        return supportJsonResponse({ success: true, gate });
    } catch (error) {
        console.error("Support runtime gate query failed:", error);
        return supportJsonResponse(
            {
                success: false,
                message: "Không thể tải trạng thái Support Operations.",
                code: "RUNTIME_GATE_UNAVAILABLE",
            },
            503,
        );
    }
}

export async function PUT(request: Request): Promise<Response> {
    const authorization = await authorizeSupportSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    const body = await readSupportJsonRecord(request, 4096);
    if (
        !body ||
        typeof body.caseIntakeEnabled !== "boolean" ||
        typeof body.stepUpPassword !== "string" ||
        body.stepUpPassword.length < 1 ||
        body.stepUpPassword.length > 128
    ) {
        return supportJsonResponse(
            {
                success: false,
                message: "Yêu cầu cập nhật công tắc không hợp lệ.",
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
        const gate = await setSupportCaseIntake(
            env.YEUPI_DB,
            authorization.principal.userId,
            body.caseIntakeEnabled,
        );
        return supportJsonResponse({ success: true, gate });
    } catch (error) {
        if (error instanceof SupportRuntimeGateError) {
            return supportJsonResponse(
                {
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                },
                409,
            );
        }
        if (
            error instanceof Error &&
            error.message.includes("support_retention_policy_required")
        ) {
            return supportJsonResponse(
                {
                    success: false,
                    message:
                        "Cần duyệt chính sách retention trước khi bật tiếp nhận case.",
                    code: "RETENTION_POLICY_REQUIRED",
                },
                409,
            );
        }
        console.error("Support runtime gate update failed:", error);
        return supportJsonResponse(
            {
                success: false,
                message: "Không thể cập nhật công tắc Support Operations.",
                code: "RUNTIME_GATE_UPDATE_FAILED",
            },
            500,
        );
    }
}
