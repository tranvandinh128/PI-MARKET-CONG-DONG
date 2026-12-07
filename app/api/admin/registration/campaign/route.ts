import { env } from "cloudflare:workers";
import { verifyStepUpPassword } from "@/lib/auth/step-up";
import {
    getRegistrationCampaign,
    RegistrationError,
    updateRegistrationCampaign,
} from "@/lib/registration/demand-registration";
import {
    authorizeRegistrationSuperAdmin,
    readJsonRecord,
    registrationJsonResponse,
} from "@/lib/registration/registration-http";

function isCampaignUpdate(
    value: Record<string, unknown>,
): value is Record<string, unknown> & {
    status: "draft" | "open" | "closed";
    opensAt: string | null;
    closesAt: string | null;
    retentionDays: number;
    stepUpPassword: string;
} {
    return (
        (value.status === "draft" ||
            value.status === "open" ||
            value.status === "closed") &&
        (typeof value.opensAt === "string" || value.opensAt === null) &&
        (typeof value.closesAt === "string" || value.closesAt === null) &&
        typeof value.retentionDays === "number" &&
        typeof value.stepUpPassword === "string" &&
        value.stepUpPassword.length >= 1 &&
        value.stepUpPassword.length <= 128
    );
}

export async function GET(request: Request): Promise<Response> {
    const authorization = await authorizeRegistrationSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    try {
        const campaign = await getRegistrationCampaign(env.YEUPI_DB);
        if (!campaign) {
            return registrationJsonResponse(
                {
                    success: false,
                    message: "Không tìm thấy chiến dịch đăng ký.",
                    code: "CAMPAIGN_NOT_FOUND",
                },
                404,
            );
        }
        return registrationJsonResponse({ success: true, campaign });
    } catch (error) {
        console.error("Registration campaign admin query failed:", error);
        return registrationJsonResponse(
            {
                success: false,
                message: "Không thể tải cấu hình chiến dịch.",
                code: "CAMPAIGN_QUERY_FAILED",
            },
            503,
        );
    }
}

export async function PUT(request: Request): Promise<Response> {
    const authorization = await authorizeRegistrationSuperAdmin(
        env.YEUPI_DB,
        request,
    );
    if ("response" in authorization) return authorization.response;

    const body = await readJsonRecord(request);
    if (!body || !isCampaignUpdate(body)) {
        return registrationJsonResponse(
            {
                success: false,
                message: "Cấu hình chiến dịch không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await verifyStepUpPassword(
            env.YEUPI_DB,
            authorization.principal.userId,
            body.stepUpPassword,
            request,
        );
    } catch (error) {
        const limited =
            error instanceof Error &&
            "code" in error &&
            error.code === "step_up_rate_limited";
        return registrationJsonResponse(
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
        const campaign = await updateRegistrationCampaign(
            env.YEUPI_DB,
            authorization.principal.userId,
            body,
        );
        return registrationJsonResponse({ success: true, campaign });
    } catch (error) {
        if (error instanceof RegistrationError) {
            return registrationJsonResponse(
                {
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                },
                error.code === "invalid_input" ? 400 : 404,
            );
        }
        console.error("Registration campaign update failed:", error);
        return registrationJsonResponse(
            {
                success: false,
                message: "Không thể cập nhật cấu hình chiến dịch.",
                code: "CAMPAIGN_UPDATE_FAILED",
            },
            500,
        );
    }
}
