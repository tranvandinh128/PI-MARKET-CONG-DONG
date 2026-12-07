import { env } from "cloudflare:workers";
import {
    createDemandRegistration,
    RegistrationError,
} from "@/lib/registration/demand-registration";
import {
    readJsonRecord,
    registrationJsonResponse,
} from "@/lib/registration/registration-http";

interface RouteContext {
    params: Promise<{ campaignId: string }>;
}

function isRegistrationInput(
    value: Record<string, unknown>,
): value is Record<string, unknown> & {
    fullName: string;
    phone: string;
    email: string;
    province: string;
    quantity: number;
    preferredDeliveryTime: string;
    consent: boolean;
} {
    return (
        typeof value.fullName === "string" &&
        typeof value.phone === "string" &&
        typeof value.email === "string" &&
        typeof value.province === "string" &&
        typeof value.quantity === "number" &&
        typeof value.preferredDeliveryTime === "string" &&
        typeof value.consent === "boolean"
    );
}

export async function POST(
    request: Request,
    context: RouteContext,
): Promise<Response> {
    const clientIp = request.headers.get("CF-Connecting-IP")?.trim();
    if (!clientIp || clientIp.length > 64) {
        console.error("Registration rate limit unavailable: missing client IP.");
        return registrationJsonResponse(
            {
                success: false,
                message: "Biểu mẫu chưa sẵn sàng tiếp nhận yêu cầu.",
                code: "REGISTRATION_LIMITER_UNAVAILABLE",
            },
            503,
        );
    }

    try {
        const rateLimit = await env.YEUPI_REGISTRATION_LIMITER.limit({
            key: clientIp,
        });
        if (!rateLimit.success) {
            const response = registrationJsonResponse(
                {
                    success: false,
                    message: "Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.",
                    code: "RATE_LIMITED",
                },
                429,
            );
            response.headers.set("Retry-After", "60");
            return response;
        }
    } catch (error) {
        console.error("Registration rate limit check failed:", error);
        return registrationJsonResponse(
            {
                success: false,
                message: "Biểu mẫu chưa sẵn sàng tiếp nhận yêu cầu.",
                code: "REGISTRATION_LIMITER_UNAVAILABLE",
            },
            503,
        );
    }

    const body = await readJsonRecord(request);
    if (!body || !isRegistrationInput(body)) {
        return registrationJsonResponse(
            {
                success: false,
                message: "Thông tin đăng ký không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const { campaignId } = await context.params;
        const result = await createDemandRegistration(
            env.YEUPI_DB,
            campaignId,
            body,
        );
        return registrationJsonResponse(
            {
                success: true,
                registrationId: result.id,
                deleteToken: result.deleteToken,
                message:
                    "Đã ghi nhận nhu cầu. Mã xóa chỉ hiển thị một lần; hãy lưu lại nếu muốn tự gửi yêu cầu xóa.",
            },
            201,
        );
    } catch (error) {
        if (error instanceof RegistrationError) {
            const status =
                error.code === "invalid_input" ? 400 : 409;
            return registrationJsonResponse(
                {
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                },
                status,
            );
        }
        console.error("Demand registration submission failed:", error);
        return registrationJsonResponse(
            {
                success: false,
                message: "Không thể ghi nhận đăng ký lúc này.",
                code: "REGISTRATION_SUBMISSION_FAILED",
            },
            503,
        );
    }
}
