
import { env } from "cloudflare:workers";
import {
    getAuthenticatedPrincipal,
    hasPermission,
} from "@/lib/auth/authorization";
import {
    StepUpAuthenticationError,
    verifyStepUpPassword,
} from "@/lib/auth/step-up";

function jsonResponse(
    data: Record<string, unknown>,
    status = 200,
): Response {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store",
        },
    });
}

function isRecord(
    value: unknown,
): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

export async function POST(request: Request): Promise<Response> {
    let principal;

    try {
        principal = await getAuthenticatedPrincipal(
            env.YEUPI_DB,
            request,
        );
    } catch (error) {
        console.error("AI Admin Step-up authentication failed:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể xác minh phiên đăng nhập.",
                code: "AUTHENTICATION_UNAVAILABLE",
            },
            500,
        );
    }

    if (!principal) {
        return jsonResponse(
            {
                success: false,
                message: "Vui lòng đăng nhập để tiếp tục.",
                code: "UNAUTHENTICATED",
            },
            401,
        );
    }

    if (!principal.isSuperAdmin) {
        return jsonResponse(
            {
                success: false,
                message: "Chỉ Super Admin được xác thực AI quản trị.",
                code: "FORBIDDEN",
            },
            403,
        );
    }

    let body: unknown;

    try {
        body = await request.json();
    } catch {
        return jsonResponse(
            {
                success: false,
                message: "Dữ liệu gửi lên không hợp lệ.",
                code: "INVALID_JSON",
            },
            400,
        );
    }

    if (
        !isRecord(body) ||
        typeof body.stepUpPassword !== "string" ||
        body.stepUpPassword.length < 1 ||
        body.stepUpPassword.length > 128
    ) {
        return jsonResponse(
            {
                success: false,
                message: "Vui lòng nhập mật khẩu xác thực hợp lệ.",
                code: "INVALID_INPUT",
            },
            400,
        );
    }

    try {
        await verifyStepUpPassword(
            env.YEUPI_DB,
            principal.userId,
            body.stepUpPassword,
            request,
        );
    } catch (error) {
        if (error instanceof StepUpAuthenticationError) {
            const limited = error.code === "step_up_rate_limited";

            return jsonResponse(
                {
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                },
                limited ? 429 : 403,
            );
        }

        console.error("AI Admin Step-up verification failed:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể hoàn tất xác thực bảo mật.",
                code: "STEP_UP_UNAVAILABLE",
            },
            500,
        );
    }

    try {
        const authorized = await hasPermission(
            env.YEUPI_DB,
            principal,
            "ai.admin.use",
            {
                type: "global",
                id: null,
            },
        );

        if (!authorized) {
            return jsonResponse(
                {
                    success: false,
                    message: "Không đủ quyền sử dụng AI quản trị.",
                    code: "FORBIDDEN",
                },
                403,
            );
        }
    } catch (error) {
        console.error("AI Admin permission verification failed:", error);

        return jsonResponse(
            {
                success: false,
                message: "Không thể xác minh quyền AI quản trị.",
                code: "AUTHORIZATION_UNAVAILABLE",
            },
            500,
        );
    }

    return jsonResponse({
        success: true,
        stepUpVerified: true,
        expiresInSeconds: 600,
        message: "Xác thực bảo mật thành công.",
    });
}
