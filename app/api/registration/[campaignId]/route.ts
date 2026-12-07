import { env } from "cloudflare:workers";
import {
    getOpenRegistrationCampaign,
    RegistrationError,
} from "@/lib/registration/demand-registration";
import { registrationJsonResponse } from "@/lib/registration/registration-http";

interface RouteContext {
    params: Promise<{ campaignId: string }>;
}

export async function GET(
    _request: Request,
    context: RouteContext,
): Promise<Response> {
    try {
        const { campaignId } = await context.params;
        const campaign = await getOpenRegistrationCampaign(
            env.YEUPI_DB,
            campaignId,
        );
        if (!campaign) {
            return registrationJsonResponse(
                {
                    success: false,
                    message: "Chiến dịch đăng ký hiện không mở.",
                    code: "CAMPAIGN_UNAVAILABLE",
                },
                404,
            );
        }
        return registrationJsonResponse({
            success: true,
            campaign: {
                id: campaign.id,
                title: campaign.title,
                closesAt: campaign.closes_at,
                retentionDays: campaign.retention_days,
                consentVersion: "registration-notice-v1",
            },
        });
    } catch (error) {
        if (error instanceof RegistrationError) {
            return registrationJsonResponse(
                {
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                },
                404,
            );
        }
        console.error("Public registration campaign query failed:", error);
        return registrationJsonResponse(
            {
                success: false,
                message: "Không thể tải thông tin chiến dịch.",
                code: "REGISTRATION_UNAVAILABLE",
            },
            503,
        );
    }
}
