
import { env } from "cloudflare:workers";
import type { AIProviderName } from "./provider-factory";
import { isAIProviderConfigured } from "./provider-factory";

interface AIEnvironment {
    AI_ENABLED?: string;
    AI_PROVIDER?: string;
    AI_MAX_REQUEST_LENGTH?: string;
    AI_MAX_TOKENS?: string;
    GEMINI_API_KEY?: string;
}

export interface AIServerConfig {
    enabled: boolean;
    provider: AIProviderName;
    maxRequestLength: number;
    maxTokens: number;
    temperature: number;
}

function readBoolean(
    value: string | undefined,
    defaultValue: boolean,
): boolean {
    if (value === undefined || value.trim() === "") {
        return defaultValue;
    }

    return ["true", "1", "yes", "on"].includes(
        value.trim().toLowerCase(),
    );
}

function readInteger(
    value: string | undefined,
    defaultValue: number,
    min: number,
    max: number,
): number {
    if (!value) {
        return defaultValue;
    }

    const parsed = Number.parseInt(value, 10);

    if (!Number.isFinite(parsed)) {
        return defaultValue;
    }

    return Math.min(max, Math.max(min, parsed));
}

/**
 * Pi Market hiện chỉ sử dụng Google Gemini.
 * Không tự động chuyển sang nhà cung cấp AI khác.
 */
function readProvider(
    value: string | undefined,
): AIProviderName {
    const configured = value?.trim().toLowerCase();

    if (!configured || configured === "google") {
        return "google";
    }

    return "none";
}

/**
 * Đọc cấu hình AI phía máy chủ.
 * AI chỉ hoạt động khi AI_ENABLED được bật,
 * Provider là Google và có Gemini API key.
 */
export function getAIServerConfig(): AIServerConfig {
    const runtimeEnv = env as unknown as AIEnvironment;

    return {
        enabled: readBoolean(runtimeEnv.AI_ENABLED, false),
        provider: readProvider(runtimeEnv.AI_PROVIDER),
        maxRequestLength: readInteger(
            runtimeEnv.AI_MAX_REQUEST_LENGTH,
            12000,
            100,
            50000,
        ),
        maxTokens: readInteger(
            runtimeEnv.AI_MAX_TOKENS,
            2048,
            128,
            8192,
        ),
        temperature: 0.7,
    };
}

/**
 * Kiểm tra AI có đủ điều kiện hoạt động trên máy chủ hay không.
 */
export function isAIEnabledOnServer(): boolean {
    const config = getAIServerConfig();

    return (
        config.enabled &&
        config.provider === "google" &&
        isAIProviderConfigured()
    );
}
