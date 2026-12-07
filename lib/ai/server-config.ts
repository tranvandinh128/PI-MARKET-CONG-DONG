
import type { AIProviderName } from "./provider-factory";
import { isAIProviderConfigured } from "./provider-factory";

/**
 * Cấu hình AI phía máy chủ.
 *
 * AI mặc định bị tắt.
 * Chưa kết nối Provider và chưa phát sinh API request.
 */

function readBoolean(
    value: string | undefined,
    defaultValue: boolean,
): boolean {
    if (!value) {
        return defaultValue;
    }

    return value.trim().toLowerCase() === "true";
}

function readInteger(
    value: string | undefined,
    defaultValue: number,
    min: number,
    max: number,
): number {
    const parsed = Number(value);

    if (!Number.isInteger(parsed)) {
        return defaultValue;
    }

    return Math.min(max, Math.max(min, parsed));
}

export interface AIServerConfig {
    enabled: boolean;
    provider: AIProviderName;
    maxRequestLength: number;
    maxTokens: number;
    temperature: number;
}

function readProvider(value: string | undefined): AIProviderName {
    const configured = value?.trim().toLowerCase();
    const allowedProviders: readonly AIProviderName[] = [
        "openai",
        "dola",
        "anthropic",
        "google",
        "custom",
        "none",
    ];

    return allowedProviders.find(
        (provider) => provider === configured,
    ) ?? "none";
}

export function getAIServerConfig(): AIServerConfig {
    return {
        enabled: readBoolean(
            process.env.AI_ENABLED,
            false,
        ),

        provider: readProvider(process.env.AI_PROVIDER),

        maxRequestLength: readInteger(
            process.env.AI_MAX_REQUEST_LENGTH,
            12000,
            100,
            50000,
        ),

        maxTokens: readInteger(
            process.env.AI_MAX_TOKENS,
            2048,
            128,
            8192,
        ),

        temperature: 0.7,
    };
}

/**
 * Chỉ cho phép AI hoạt động khi:
 * - AI được bật.
 * - Provider đã được nhận diện.
 */
export function isAIEnabledOnServer(): boolean {
    const config = getAIServerConfig();

    return (
        config.enabled &&
        config.provider !== "none" &&
        isAIProviderConfigured()
    );
}
