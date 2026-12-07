import { env } from "cloudflare:workers";
import {
    deleteDemandRegistration,
    RegistrationError,
} from "@/lib/registration/demand-registration";
import {
    readJsonRecord,
    registrationJsonResponse,
} from "@/lib/registration/registration-http";

interface RouteContext {
    params: Promise<{ registrationId: string }>;
}

export async function DELETE(
    request: Request,
    context: RouteContext,
): Promise<Response> {
    const body = await readJsonRecord(request, 2048);
    if (!body || typeof body.deleteToken !== "string") {
        return registrationJsonResponse(
            {
                success: false,
                message: "Mã yêu cầu xóa không hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        const { registrationId } = await context.params;
        const deleted = await deleteDemandRegistration(
            env.YEUPI_DB,
            registrationId,
            body.deleteToken,
        );
        if (!deleted) {
            return registrationJsonResponse(
                {
                    success: false,
                    message:
                        "Không tìm thấy hồ sơ phù hợp với mã yêu cầu xóa.",
                    code: "REGISTRATION_NOT_FOUND",
                },
                404,
            );
        }
        return registrationJsonResponse({
            success: true,
            message: "Đã xóa hồ sơ đăng ký theo yêu cầu.",
        });
    } catch (error) {
        if (error instanceof RegistrationError) {
            return registrationJsonResponse(
                {
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                },
                400,
            );
        }
        console.error("Demand registration deletion failed:", error);
        return registrationJsonResponse(
            {
                success: false,
                message: "Không thể xử lý yêu cầu xóa lúc này.",
                code: "REGISTRATION_DELETE_FAILED",
            },
            503,
        );
    }
}
