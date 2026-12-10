
import { getAssistantConfig } from "./assistant-config";
import { canUseAssistant } from "./access-control";
import { validateAIRequest } from "./guard";
import {
    getAIServerConfig,
    isAIEnabledOnServer,
} from "./server-config";
import { checkAIUsageLimit } from "./usage-control";
import { getAIConversation } from "./conversation-store";

import type {
    AIRequest,
    AIResponse,
    AIProvider,
    AIUserContext,
    AIMessage,
} from "./types";

import type {
    AIUsageSnapshot,
} from "./usage-control";

export interface AICoreInput {
    request: AIRequest;
    context: AIUserContext;
    provider: AIProvider;
    usageSnapshot: AIUsageSnapshot;

    /**
     * D1 database phía máy chủ.
     * Dùng để đọc lịch sử hội thoại đã xác thực quyền sở hữu.
     */
    db: D1Database;
}

/**
 * Xử lý yêu cầu AI:
 * 1. Kiểm tra dữ liệu đầu vào.
 * 2. Kiểm tra ngữ cảnh trợ lý.
 * 3. Kiểm tra quyền sử dụng.
 * 4. Kiểm tra hạn mức sử dụng.
 * 5. Kiểm tra AI đã được bật phía máy chủ.
 * 6. Đọc lịch sử hội thoại từ D1.
 * 7. Gửi system prompt + lịch sử + câu hỏi mới đến Gemini.
 * 8. Trả kết quả.
 *
 * Việc lưu tin nhắn và cập nhật tiêu đề do API đảm nhiệm.
 */
export async function runAICore(
    input: AICoreInput,
): Promise<AIResponse> {
    const {
        request,
        context,
        provider,
        usageSnapshot,
        db,
    } = input;

    // 1. Kiểm tra yêu cầu đầu vào.
    const guardCheck = validateAIRequest(request);

    if (!guardCheck.allowed) {
        return {
            success: false,
            message: guardCheck.message,
        };
    }

    // 2. Kiểm tra loại trợ lý trong ngữ cảnh.
    if (
        context.assistantType !== request.assistantType
    ) {
        return {
            success: false,
            message: "Ngữ cảnh trợ lý AI không hợp lệ.",
        };
    }

    // Chỉ hỗ trợ hai loại trợ lý có lưu hội thoại.
    if (
        request.assistantType !== "seller" &&
        request.assistantType !== "admin"
    ) {
        return {
            success: false,
            message: "Loại trợ lý AI không được hỗ trợ.",
        };
    }

    // 3. Kiểm tra quyền sử dụng trợ lý.
    const accessCheck = canUseAssistant(
        context,
        request.assistantType,
    );

    if (!accessCheck.allowed) {
        return {
            success: false,
            message: accessCheck.message,
        };
    }

    // 4. Kiểm tra hạn mức sử dụng.
    const usageCheck = checkAIUsageLimit(
        context,
        usageSnapshot,
    );

    if (!usageCheck.allowed) {
        return {
            success: false,
            message: usageCheck.message,
        };
    }

    // 5. Kiểm tra AI đã được kích hoạt phía máy chủ.
    if (!isAIEnabledOnServer()) {
        return {
            success: false,
            message: "AI hiện chưa được kích hoạt trên máy chủ.",
        };
    }

    // 6. Lấy cấu hình trợ lý.
    const serverConfig = getAIServerConfig();

    const assistantConfig = getAssistantConfig(
        request.assistantType,
    );

    // 7. Đọc lịch sử hội thoại đã được xác thực.
    try {
        const messages: AIMessage[] = [
            {
                role: "system",
                content: assistantConfig.systemPrompt,
            },
        ];

        if (request.conversationId) {
            const conversation = await getAIConversation(
                db,
                context.userId,
                request.assistantType,
                request.conversationId,
            );

            if (!conversation) {
                return {
                    success: false,
                    message: "Cuộc trò chuyện không tồn tại hoặc bạn không có quyền truy cập.",
                };
            }

            // Chỉ lấy nội dung user và assistant.
            // Không đưa system prompt cũ từ D1 vào lịch sử.
            for (const message of conversation.messages) {
                if (
                    message.role !== "user" &&
                    message.role !== "assistant"
                ) {
                    continue;
                }

                messages.push({
                    role: message.role,
                    content: message.content,
                });
            }
        }

        // Câu hỏi mới luôn được đặt cuối cùng.
        messages.push({
            role: "user",
            content: request.message.trim(),
        });

        // 8. Gửi yêu cầu đến nhà cung cấp AI đã cấu hình.
        const result = await provider.generate({
            messages,
            maxTokens: serverConfig.maxTokens,
            temperature: serverConfig.temperature,
        });

        return {
            success: true,
            message: result.content,
            conversationId: request.conversationId,
            provider: result.provider,
            model: result.model,
            usage: result.usage,
        };
    } catch (error) {
        console.error(
            "AI conversation processing failed.",
            error instanceof Error
                ? error.message
                : "Unknown error",
        );

        return {
            success: false,
            message: "AI hiện chưa thể xử lý yêu cầu. Vui lòng thử lại sau.",
        };
    }
}