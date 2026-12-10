
import { env } from "cloudflare:workers";

import {
    getAuthenticatedPrincipal,
    hasPermission,
} from "@/lib/auth/authorization";

import { runAICore } from "@/lib/ai/core";

import {
    createAIProvider,
    getAIProviderName,
} from "@/lib/ai/provider-factory";

import {
    isAIEnabledOnServer,
} from "@/lib/ai/server-config";

import {
    createAIConversation,
    saveAIConversationMessage,
} from "@/lib/ai/conversation-store";

import {
    getAIUsageSnapshot,
    reserveAIUsage,
    completeAIUsage,
} from "@/lib/ai/usage-store";

import type {
    AIRequest,
    AIUserContext,
} from "@/lib/ai/types";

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
 * Xác thực Super Admin và quyền sử dụng AI Quản trị.
 *
 * Kiểm tra lại trong từng request:
 * - Phiên đăng nhập.
 * - Vai trò Super Admin.
 * - Quyền ai.admin.use.
 * - Step-up hợp lệ nếu quyền yêu cầu.
 */
async function authenticateAdmin(request: Request) {
    const principal = await getAuthenticatedPrincipal(
        env.YEUPI_DB,
        request,
    );

    if (!principal) {
        return {
            error: jsonResponse({
                success: false,
                code: "UNAUTHENTICATED",
                message: "Vui lòng đăng nhập.",
            }, 401),
        };
    }

    if (!principal.isSuperAdmin) {
        return {
            error: jsonResponse({
                success: false,
                code: "SUPER_ADMIN_REQUIRED",
                message: "Chỉ Super Admin được sử dụng trợ lý AI Quản trị.",
            }, 403),
        };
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
            return {
                error: jsonResponse({
                    success: false,
                    code: "STEP_UP_REQUIRED_OR_FORBIDDEN",
                    message: "Bạn chưa được xác thực Step-up hoặc không có quyền sử dụng AI Quản trị.",
                }, 403),
            };
        }

        return { principal };
    } catch (error) {
        console.error(
            "Admin AI authorization failed.",
            error,
        );

        return {
            error: jsonResponse({
                success: false,
                code: "ADMIN_AI_AUTHORIZATION_UNAVAILABLE",
                message: "Không thể xác minh quyền sử dụng AI Quản trị.",
            }, 500),
        };
    }
}

/**
 * Kiểm tra trạng thái AI Quản trị.
 */
export async function GET(
    request: Request,
): Promise<Response> {
    try {
        const auth = await authenticateAdmin(request);

        if (auth.error) {
            return auth.error;
        }

        const enabled =
            isAIEnabledOnServer() &&
            getAIProviderName() === "google";

        return jsonResponse({
            success: true,
            enabled,
            provider: "google",
            assistantType: "admin",
            message: enabled
                ? "Trợ lý AI Quản trị đã sẵn sàng."
                : "Trợ lý AI Quản trị đang chờ kích hoạt trên máy chủ.",
            limits: {
                requestsPerDay: 300,
                requestsPerMinute: 20,
                maxTokensPerRequest: 4096,
            },
        });
    } catch (error) {
        console.error(
            "Admin AI status failed.",
            error,
        );

        return jsonResponse({
            success: false,
            code: "ADMIN_AI_STATUS_UNAVAILABLE",
            message: "Không thể kiểm tra trạng thái AI Quản trị.",
        }, 500);
    }
}

/**
 * Gửi câu hỏi đến Google Gemini và lưu lịch sử hội thoại Admin.
 */
export async function POST(
    request: Request,
): Promise<Response> {
    try {
        // 1. Xác thực Super Admin và Step-up.
        const auth = await authenticateAdmin(request);

        if (auth.error) {
            return auth.error;
        }

        const { principal } = auth;

        // 2. Chỉ cho phép Google Gemini.
        if (getAIProviderName() !== "google") {
            return jsonResponse({
                success: false,
                code: "GEMINI_REQUIRED",
                message: "Hệ thống hiện chỉ cho phép sử dụng Google Gemini.",
            }, 503);
        }

        if (!isAIEnabledOnServer()) {
            return jsonResponse({
                success: false,
                code: "AI_ADMIN_DISABLED",
                message: "Trợ lý AI Quản trị chưa được kích hoạt.",
            }, 503);
        }

        // 3. Đọc và kiểm tra dữ liệu đầu vào.
        let body: Record<string, unknown>;

        try {
            body = await request.json() as Record<string, unknown>;
        } catch {
            return jsonResponse({
                success: false,
                code: "INVALID_JSON",
                message: "Dữ liệu gửi lên không hợp lệ.",
            }, 400);
        }

        if (
            typeof body.message !== "string" ||
            !body.message.trim() ||
            body.message.length > 12000
        ) {
            return jsonResponse({
                success: false,
                code: "INVALID_MESSAGE",
                message: "Nội dung câu hỏi không hợp lệ hoặc quá dài.",
            }, 400);
        }

        if (
            body.conversationId !== undefined &&
            (
                typeof body.conversationId !== "string" ||
                !body.conversationId.trim() ||
                body.conversationId.length > 100
            )
        ) {
            return jsonResponse({
                success: false,
                code: "INVALID_CONVERSATION_ID",
                message: "Mã cuộc trò chuyện không hợp lệ.",
            }, 400);
        }

        const message = body.message.trim();

        const conversationId =
            typeof body.conversationId === "string"
                ? body.conversationId.trim()
                : undefined;

        // 4. Tạo ngữ cảnh từ tài khoản đã xác thực.
        // Không nhận userId hoặc permissions từ trình duyệt.
        const context: AIUserContext = {
            userId: principal.userId,
            assistantType: "admin",
            permissions: ["ai:admin"],
        };

        const aiRequest: AIRequest = {
            assistantType: "admin",
            message,
            conversationId,
        };

        // 5. Lấy thống kê sử dụng từ D1.
        const snapshot = await getAIUsageSnapshot(
            env.YEUPI_DB,
            principal.userId,
            "admin",
        );

        // 6. Đặt trước một lượt sử dụng.
        const reservation = await reserveAIUsage(
            env.YEUPI_DB,
            principal.userId,
            "admin",
            "google",
            "gemini-default",
        );

        if (!reservation.allowed) {
            const status =
                reservation.code === "AI_USAGE_LIMIT_EXCEEDED"
                    ? 429
                    : 503;

            return jsonResponse({
                success: false,
                code: reservation.code,
                message: reservation.message,
                limits: reservation.limits,
            }, status);
        }

        // 7. Gọi AI Core.
        // Core kiểm tra quyền sở hữu hội thoại và đọc tối đa
        // 50 tin nhắn gần nhất từ D1.
        const result = await runAICore({
            request: aiRequest,
            context,
            provider: createAIProvider(),
            usageSnapshot: snapshot,
            db: env.YEUPI_DB,
        });

        if (!result.success) {
            return jsonResponse({
                success: false,
                code: "GEMINI_REQUEST_FAILED",
                message: result.message,
                conversationId,
            }, 502);
        }

        // 8. Tạo hội thoại mới nếu chưa có.
        let finalConversationId = conversationId;

        if (!finalConversationId) {
            const conversation = await createAIConversation(
                env.YEUPI_DB,
                {
                    userId: principal.userId,
                    assistantType: "admin",
                },
            );

            finalConversationId = conversation.id;
        }

        // 9. Lưu câu hỏi của Super Admin.
        await saveAIConversationMessage(
            env.YEUPI_DB,
            {
                userId: principal.userId,
                assistantType: "admin",
                conversationId: finalConversationId,
                role: "user",
                content: message,
            },
        );

        // 10. Lưu câu trả lời của Gemini.
        await saveAIConversationMessage(
            env.YEUPI_DB,
            {
                userId: principal.userId,
                assistantType: "admin",
                conversationId: finalConversationId,
                role: "assistant",
                content: result.message,
                provider: result.provider ?? "google",
                model: result.model,
                inputTokens: result.usage?.inputTokens,
                outputTokens: result.usage?.outputTokens,
            },
        );

        // 11. Cập nhật thống kê token thực tế.
        if (reservation.reservationId) {
            const completed = await completeAIUsage(
                env.YEUPI_DB,
                reservation.reservationId,
                principal.userId,
                result.usage ?? {},
            );

            if (!completed) {
                console.error(
                    "Không thể cập nhật thống kê token AI Admin.",
                );
            }
        }

        // 12. Trả kết quả.
        return jsonResponse({
            success: true,
            message: result.message,
            conversationId: finalConversationId,
            provider: "google",
            model: result.model,
            usage: result.usage,
            limits: {
                requestsPerDay: 300,
                requestsPerMinute: 20,
                maxTokensPerRequest: 4096,
            },
        });
    } catch (error) {
        console.error(
            "Admin AI request failed.",
            error,
        );

        return jsonResponse({
            success: false,
            code: "ADMIN_AI_REQUEST_FAILED",
            message: "AI Quản trị chưa thể xử lý yêu cầu. Vui lòng thử lại sau.",
        }, 500);
    }
}