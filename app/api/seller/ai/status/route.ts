
import { env } from "cloudflare:workers";

import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
import {
    getActiveSellerShopId,
    SellerProductError,
} from "@/lib/seller/products";

import { runAICore } from "@/lib/ai/core";
import {
    createAIProvider,
    getAIProviderName,
} from "@/lib/ai/provider-factory";
import { isAIEnabledOnServer } from "@/lib/ai/server-config";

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
 * Xác thực tài khoản và gian hàng Seller.
 */
async function authenticateSeller(request: Request) {
    const principal = await getAuthenticatedPrincipal(
        env.YEUPI_DB,
        request,
    );

    if (!principal) {
        return {
            error: jsonResponse({
                success: false,
                message: "Vui lòng đăng nhập.",
                code: "UNAUTHENTICATED",
            }, 401),
        };
    }

    try {
        const shopId = await getActiveSellerShopId(
            env.YEUPI_DB,
            principal.userId,
        );

        return {
            principal,
            shopId,
        };
    } catch (error) {
        if (error instanceof SellerProductError) {
            return {
                error: jsonResponse({
                    success: false,
                    message: error.message,
                    code: error.code.toUpperCase(),
                }, error.code === "no_active_shop" ? 403 : 400),
            };
        }

        console.error(
            "Seller AI authorization failed.",
            error,
        );

        return {
            error: jsonResponse({
                success: false,
                message: "Không thể xác minh gian hàng.",
                code: "SELLER_AUTHORIZATION_UNAVAILABLE",
            }, 500),
        };
    }
}

/**
 * Kiểm tra trạng thái trợ lý AI Seller.
 */
export async function GET(
    request: Request,
): Promise<Response> {
    try {
        const auth = await authenticateSeller(request);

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
            assistantType: "seller",
            message: enabled
                ? "Trợ lý AI người bán đã sẵn sàng."
                : "Trợ lý AI đang chờ kích hoạt trên máy chủ.",
            limits: {
                requestsPerDay: 200,
                requestsPerMinute: 10,
            },
        });
    } catch (error) {
        console.error(
            "Seller AI status failed.",
            error,
        );

        return jsonResponse({
            success: false,
            code: "SELLER_AI_STATUS_UNAVAILABLE",
            message: "Không thể kiểm tra trạng thái AI.",
        }, 500);
    }
}

/**
 * Gửi câu hỏi đến Gemini và lưu lịch sử hội thoại.
 */
export async function POST(
    request: Request,
): Promise<Response> {
    try {
        // 1. Xác thực tài khoản và gian hàng.
        const auth = await authenticateSeller(request);

        if (auth.error) {
            return auth.error;
        }

        const { principal } = auth;

        // 2. Chỉ sử dụng Google Gemini.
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
                code: "AI_SELLER_DISABLED",
                message: "Trợ lý AI người bán chưa được kích hoạt.",
            }, 503);
        }

        // 3. Đọc dữ liệu yêu cầu.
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

        const conversationId =
            typeof body.conversationId === "string"
                ? body.conversationId.trim()
                : undefined;

        // 4. Tạo ngữ cảnh từ tài khoản đã xác thực.
        // Không tin userId hoặc permissions do trình duyệt gửi lên.
        const context: AIUserContext = {
            userId: principal.userId,
            assistantType: "seller",
            permissions: ["ai:seller"],
        };

        const aiRequest: AIRequest = {
            assistantType: "seller",
            message: body.message.trim(),
            conversationId,
        };

        // 5. Lấy thống kê sử dụng từ D1.
        const snapshot = await getAIUsageSnapshot(
            env.YEUPI_DB,
            principal.userId,
            "seller",
        );

        // 6. Đặt trước một lượt sử dụng.
        const reservation = await reserveAIUsage(
            env.YEUPI_DB,
            principal.userId,
            "seller",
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

        // 7. Gọi Core.
        // Core tự kiểm tra quyền sở hữu cuộc trò chuyện
        // và đọc tối đa 50 tin nhắn gần nhất từ D1.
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

        // 8. Xác định cuộc trò chuyện.
        // Nếu là yêu cầu đầu tiên, tạo cuộc trò chuyện
        // sau khi Gemini đã trả lời thành công.
        let finalConversationId = conversationId;

        if (!finalConversationId) {
            const conversation = await createAIConversation(
                env.YEUPI_DB,
                {
                    userId: principal.userId,
                    assistantType: "seller",
                },
            );

            finalConversationId = conversation.id;
        }

        // 9. Lưu câu hỏi và câu trả lời vào D1.
        // Chỉ lưu dữ liệu theo tài khoản Seller đã xác thực.
        await saveAIConversationMessage(
            env.YEUPI_DB,
            {
                userId: principal.userId,
                assistantType: "seller",
                conversationId: finalConversationId,
                role: "user",
                content: body.message.trim(),
            },
        );

        await saveAIConversationMessage(
            env.YEUPI_DB,
            {
                userId: principal.userId,
                assistantType: "seller",
                conversationId: finalConversationId,
                role: "assistant",
                content: result.message,
                provider: result.provider ?? "google",
                model: result.model,
                inputTokens: result.usage?.inputTokens,
                outputTokens: result.usage?.outputTokens,
            },
        );

        // 10. Cập nhật thống kê token thực tế.
        if (reservation.reservationId) {
            const completed = await completeAIUsage(
                env.YEUPI_DB,
                reservation.reservationId,
                principal.userId,
                result.usage ?? {},
            );

            if (!completed) {
                console.error(
                    "Không thể cập nhật thống kê token AI Seller.",
                );
            }
        }

        // 11. Trả kết quả.
        return jsonResponse({
            success: true,
            message: result.message,
            conversationId: finalConversationId,
            provider: "google",
            model: result.model,
            usage: result.usage,
            limits: {
                requestsPerDay: 200,
                requestsPerMinute: 10,
            },
        });

    } catch (error) {
        console.error(
            "Seller AI request failed.",
            error,
        );

        return jsonResponse({
            success: false,
            code: "SELLER_AI_REQUEST_FAILED",
            message: "AI chưa thể xử lý yêu cầu. Vui lòng thử lại sau.",
        }, 500);
    }
}