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
    const requiredPermission =
        ASSISTANT_PERMISSION_MAP[assistantType];

    if (
        context.permissions.includes("ai:*") ||
        context.permissions.includes(requiredPermission)
    ) {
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