
import { getAssistantConfig } from "./assistant-config";
import { canUseAssistant } from "./access-control";
import { validateAIRequest } from "./guard";
import {
    getAIServerConfig,
    isAIEnabledOnServer,
} from "./server-config";
import { checkAIUsageLimit } from "./usage-control";

import type {
    AIRequest,
    AIResponse,
    AIProvider,
    AIUserContext,
} from "./types";

import type {
    AIUsageSnapshot,
} from "./usage-control";

export interface AICoreInput {
    request: AIRequest;
    context: AIUserContext;
    provider: AIProvider;

    /**
     * Snapshot sử dụng được lấy từ hệ thống phía máy chủ.
     * Không được tin dữ liệu tự khai báo từ trình duyệt.
     */
    usageSnapshot: AIUsageSnapshot;
}

/**
 * Xử lý yêu cầu AI qua các bước:
 * 1. Kiểm tra yêu cầu đầu vào.
 * 2. Kiểm tra ngữ cảnh trợ lý.
 * 3. Kiểm tra quyền sử dụng.
 * 4. Kiểm tra hạn mức sử dụng.
 * 5. Kiểm tra trạng thái kích hoạt AI.
 * 6. Lấy cấu hình hệ thống.
 * 7. Gửi yêu cầu đến Provider.
 * 8. Trả kết quả.
 */
export async function runAICore(
    input: AICoreInput,
): Promise<AIResponse> {
    const {
        request,
        context,
        provider,
        usageSnapshot,
    } = input;

    // 1. Kiểm tra yêu cầu đầu vào.
    const guardCheck = validateAIRequest(request);

    if (!guardCheck.allowed) {
        return {
            success: false,
            message: guardCheck.message,
        };
    }

    // 2. Kiểm tra ngữ cảnh trợ lý.
    if (
        context.assistantType !==
        request.assistantType
    ) {
        return {
            success: false,
            message: "Ngữ cảnh trợ lý AI không hợp lệ.",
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

    // 5. Kiểm tra AI đã được kích hoạt phía máy chủ chưa.
    if (!isAIEnabledOnServer()) {
        return {
            success: false,
            message: "AI hiện chưa được kích hoạt trên máy chủ.",
        };
    }

    // 6. Lấy cấu hình hệ thống.
    const serverConfig = getAIServerConfig();

    const assistantConfig = getAssistantConfig(
        request.assistantType,
    );

    // 7. Chuẩn bị yêu cầu gửi tới Provider.
    try {
        const result = await provider.generate({
            messages: [
                {
                    role: "system",
                    content: assistantConfig.systemPrompt,
                },
                {
                    role: "user",
                    content: request.message.trim(),
                },
            ],
            maxTokens: serverConfig.maxTokens,
            temperature: serverConfig.temperature,
        });

        // 8. Trả kết quả.
        return {
            success: true,
            message: result.content,
            conversationId: request.conversationId,
            provider: result.provider,
            model: result.model,
            usage: result.usage,
        };
    } catch {
        console.error("AI provider generation failed.");
        return {
            success: false,
            message: "AI hiện chưa thể xử lý yêu cầu. Vui lòng thử lại sau.",
        };
    }
}
