
import { env } from "cloudflare:workers";

import {
    getAuthenticatedPrincipal,
    hasPermission,
} from "@/lib/auth/authorization";

import {
    getAIProviderName,
} from "@/lib/ai/provider-factory";

import {
    isAIEnabledOnServer,
} from "@/lib/ai/server-config";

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

/**
 * Kiểm tra trạng thái trợ lý AI Quản trị.
 *
 * Chỉ Super Admin có quyền ai.admin.use
 * và Step-up hợp lệ mới được truy cập.
 */
export async function GET(
    request: Request,
): Promise<Response> {
    let principal;

    // 1. Xác thực phiên đăng nhập.
    try {
        principal = await getAuthenticatedPrincipal(
            env.YEUPI_DB,
            request,
        );
    } catch (error) {
        console.error(
            "Admin AI status authentication failed:",
            error,
        );

        return jsonResponse({
            success: false,
            message: "Không thể xác minh phiên đăng nhập.",
            code: "AUTHENTICATION_UNAVAILABLE",
        }, 500);
    }

    if (!principal) {
        return jsonResponse({
            success: false,
            message: "Vui lòng đăng nhập để truy cập khu vực quản trị.",
            code: "UNAUTHENTICATED",
        }, 401);
    }

    // 2. Chỉ Super Admin được truy cập.
    if (!principal.isSuperAdmin) {
        return jsonResponse({
            success: false,
            message: "Chỉ Super Admin được truy cập AI quản trị.",
            code: "FORBIDDEN",
        }, 403);
    }

    // 3. Kiểm tra quyền và Step-up.
    let authorized = false;

    try {
        authorized = await hasPermission(
            env.YEUPI_DB,
            principal,
            "ai.admin.use",
            {
                type: "global",
                id: null,
            },
        );
    } catch (error) {
        console.error(
            "Admin AI permission check failed:",
            error,
        );

        return jsonResponse({
            success: false,
            message: "Không thể xác minh quyền truy cập AI quản trị.",
            code: "AUTHORIZATION_UNAVAILABLE",
        }, 500);
    }

    if (!authorized) {
        return jsonResponse({
            success: false,
            message: "Bạn chưa có quyền AI quản trị hoặc phiên Step-up đã hết hạn.",
            code: "STEP_UP_REQUIRED_OR_FORBIDDEN",
        }, 403);
    }

    // 4. Chỉ sử dụng Google Gemini.
    const provider = getAIProviderName();

    if (provider !== "google") {
        return jsonResponse({
            success: true,
            enabled: false,
            provider: "google",
            assistantType: "admin",
            code: "GEMINI_REQUIRED",
            message: "Hệ thống hiện chỉ cho phép sử dụng Google Gemini.",
        }, 503);
    }

    // 5. Kiểm tra cấu hình AI phía máy chủ.
    const enabled = isAIEnabledOnServer();

    if (!enabled) {
        return jsonResponse({
            success: true,
            enabled: false,
            provider: "google",
            assistantType: "admin",
            code: "AI_ADMIN_DISABLED",
            message: "Trợ lý AI Quản trị chưa được kích hoạt hoặc chưa có cấu hình Gemini hợp lệ.",
        });
    }

    // 6. Trả trạng thái hoạt động.
    return jsonResponse({
        success: true,
        enabled: true,
        provider: "google",
        assistantType: "admin",
        code: "AI_ADMIN_READY",
        message: "Trợ lý AI Quản trị đã sẵn sàng.",
        limits: {
            requestsPerDay: 300,
            requestsPerMinute: 20,
            maxTokensPerRequest: 4096,
        },
    });
}
