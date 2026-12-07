
import type {
    AIAssistantType,
    AIUserContext,
} from "./types";

export interface AIUsageLimits {
    maxRequestsPerMinute: number;
    maxRequestsPerDay: number;
    maxTokensPerRequest: number;
}

export interface AIUsageSnapshot {
    requestsThisMinute: number;
    requestsToday: number;
}

export interface AIUsageCheckResult {
    allowed: boolean;
    code: string;
    message: string;
}

const DEFAULT_USAGE_LIMITS: Record<
    AIAssistantType,
    AIUsageLimits
> = {
    user: {
        maxRequestsPerMinute: 10,
        maxRequestsPerDay: 100,
        maxTokensPerRequest: 2048,
    },

    seller: {
        maxRequestsPerMinute: 10,
        maxRequestsPerDay: 200,
        maxTokensPerRequest: 4096,
    },

    admin: {
        maxRequestsPerMinute: 20,
        maxRequestsPerDay: 300,
        maxTokensPerRequest: 4096,
    },
};

/**
 * Lấy hạn mức mặc định theo loại trợ lý AI.
 *
 * Đây mới là hạn mức nền tảng dự kiến.
 * Chưa phải hệ thống ghi nhận sử dụng thực tế.
 */
export function getDefaultAIUsageLimits(
    assistantType: AIAssistantType,
): AIUsageLimits {
    return {
        ...DEFAULT_USAGE_LIMITS[assistantType],
    };
}

/**
 * Kiểm tra người dùng có vượt hạn mức hay không.
 *
 * Snapshot sử dụng phải được cung cấp bởi hệ thống
 * kiểm soát phía máy chủ, không được tin dữ liệu
 * tự khai báo từ trình duyệt.
 */
export function checkAIUsageLimit(
    context: AIUserContext,
    snapshot: AIUsageSnapshot | null | undefined,
): AIUsageCheckResult {
    if (
        !context ||
        !(
            context.assistantType === "user" ||
            context.assistantType === "seller" ||
            context.assistantType === "admin"
        ) ||
        !snapshot ||
        !Number.isSafeInteger(snapshot.requestsThisMinute) ||
        snapshot.requestsThisMinute < 0 ||
        !Number.isSafeInteger(snapshot.requestsToday) ||
        snapshot.requestsToday < 0
    ) {
        return {
            allowed: false,
            code: "AI_USAGE_SNAPSHOT_INVALID",
            message: "Không thể xác minh hạn mức sử dụng AI.",
        };
    }

    const limits = getDefaultAIUsageLimits(
        context.assistantType,
    );

    if (
        snapshot.requestsThisMinute >=
        limits.maxRequestsPerMinute
    ) {
        return {
            allowed: false,
            code: "AI_RATE_LIMIT_EXCEEDED",
            message: "Bạn đã đạt giới hạn yêu cầu AI trong phút này.",
        };
    }

    if (
        snapshot.requestsToday >=
        limits.maxRequestsPerDay
    ) {
        return {
            allowed: false,
            code: "AI_DAILY_LIMIT_EXCEEDED",
            message: "Bạn đã đạt giới hạn sử dụng AI trong ngày.",
        };
    }

    return {
        allowed: true,
        code: "AI_USAGE_ALLOWED",
        message: "Mức sử dụng AI nằm trong giới hạn.",
    };
}
