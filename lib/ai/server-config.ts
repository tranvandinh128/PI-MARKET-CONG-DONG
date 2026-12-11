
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
    if (!value) return defaultValue;

    const parsed = Number.parseInt(value, 10);

    if (!Number.isFinite(parsed)) return defaultValue;

    return Math.min(max, Math.max(min, parsed));
}

function readProvider(
    value: string | undefined,
): AIProviderName {
    const configured = value?.trim().toLowerCase();

    // Pi Market currently supports Gemini only. Any other configured
    // provider is treated as unconfigured instead of silently falling back.
    if (!configured || configured === "google") {
        return "google";
    }

    return "none";
}

/**
 * Cấu hình AI phía máy chủ.
 * Mặc định ưu tiên Google Gemini.
 * AI chỉ hoạt động khi AI_ENABLED được bật.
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

export function isAIEnabledOnServer(): boolean {
    const config = getAIServerConfig();

    return (
        config.enabled &&
        config.provider !== "none" &&
        isAIProviderConfigured()
    );
}
