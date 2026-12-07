import type {
    AIAssistantType,
    AIUserContext,
} from "./types";

const ASSISTANT_PERMISSION_MAP: Record<
    AIAssistantType,
    string
> = {
    user: "ai:user",
    seller: "ai:seller",
    admin: "ai:admin",
};

export interface AIAccessCheckResult {
    allowed: boolean;
    code: string;
    message: string;
}

export function canUseAssistant(
    context: AIUserContext,
    assistantType: AIAssistantType,
): AIAccessCheckResult {
    if (
        !context ||
        !(
            assistantType === "user" ||
            assistantType === "seller" ||
            assistantType === "admin"
        ) ||
        context.assistantType !== assistantType ||
        typeof context.userId !== "string" ||
        context.userId.trim().length === 0 ||
        !Array.isArray(context.permissions) ||
        !context.permissions.every(
            (permission) => typeof permission === "string",
        )
    ) {
        return {
            allowed: false,
            code: "INVALID_AI_CONTEXT",
            message: "Ngữ cảnh trợ lý AI không hợp lệ.",
        };
    }

    const requiredPermission =
        ASSISTANT_PERMISSION_MAP[assistantType];

    if (context.permissions.includes(requiredPermission)) {
        return {
            allowed: true,
            code: "ACCESS_GRANTED",
            message: "Quyền sử dụng trợ lý AI đã được cấp.",
        };
    }

    return {
        allowed: false,
        code: "ACCESS_DENIED",
        message: "Bạn chưa được cấp quyền sử dụng trợ lý AI này.",
    };
}

export function getRequiredAIPermission(
    assistantType: AIAssistantType,
): string {
    return ASSISTANT_PERMISSION_MAP[assistantType];
}