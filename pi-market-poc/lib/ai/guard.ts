
import type {
    AIAssistantType,
    AIRequest,
} from "./types";

import { getAIServerConfig } from "./server-config";

const VALID_ASSISTANT_TYPES: AIAssistantType[] = [
    "user",
    "seller",
    "admin",
];

export interface AIGuardResult {
    allowed: boolean;
    code: string;
    message: string;
}

export function validateAIRequest(
    request: AIRequest,
): AIGuardResult {
    if (
        !request ||
        typeof request.message !== "string"
    ) {
        return {
            allowed: false,
            code: "INVALID_REQUEST",
            message: "Yêu cầu AI không hợp lệ.",
        };
    }

    if (
        !VALID_ASSISTANT_TYPES.includes(
            request.assistantType,
        )
    ) {
        return {
            allowed: false,
            code: "INVALID_ASSISTANT",
            message: "Loại trợ lý AI không hợp lệ.",
        };
    }

    const message = request.message.trim();

    if (!message) {
        return {
            allowed: false,
            code: "EMPTY_MESSAGE",
            message: "Bạn chưa nhập nội dung yêu cầu.",
        };
    }

    const config = getAIServerConfig();

    if (
        message.length >
        config.maxRequestLength
    ) {
        return {
            allowed: false,
            code: "REQUEST_TOO_LONG",
            message: "Nội dung yêu cầu vượt quá giới hạn.",
        };
    }

    return {
        allowed: true,
        code: "REQUEST_VALID",
        message: "Yêu cầu đã vượt qua kiểm tra đầu vào.",
    };
}
