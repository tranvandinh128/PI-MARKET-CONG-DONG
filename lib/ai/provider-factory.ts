
import { env } from "cloudflare:workers";
import type {
    AIProvider,
    AIProviderRequest,
    AIProviderResponse,
} from "./types";

import { GoogleAIProvider } from "./providers/google";
import { OpenAIProvider } from "./providers/openai";

export type AIProviderName =
    | "openai"
    | "dola"
    | "anthropic"
    | "google"
    | "custom"
    | "none";

interface AIEnvironment {
    AI_PROVIDER?: string;
    GEMINI_API_KEY?: string;
    OPENAI_API_KEY?: string;
}

class UnconfiguredAIProvider implements AIProvider {
    async generate(
        _request: AIProviderRequest,
    ): Promise<AIProviderResponse> {
        throw new Error("AI_PROVIDER_NOT_CONFIGURED");
    }
}

/**
 * Google Gemini là nhà cung cấp mặc định.
 * Không tự động chuyển sang API trả phí.
 */
export function getAIProviderName(): AIProviderName {
    const runtimeEnv = env as unknown as AIEnvironment;
    const configured = runtimeEnv.AI_PROVIDER?.trim().toLowerCase();

    if (!configured) {
        return "google";
    }

    const supported: AIProviderName[] = [
        "openai",
        "dola",
        "anthropic",
        "google",
        "custom",
        "none",
    ];

    return supported.includes(configured as AIProviderName)
        ? configured as AIProviderName
        : "none";
}

export function createAIProvider(): AIProvider {
    const runtimeEnv = env as unknown as AIEnvironment;

    switch (getAIProviderName()) {
        case "google":
            return new GoogleAIProvider();

        case "openai":
            return new OpenAIProvider();

        default:
            return new UnconfiguredAIProvider();
    }
}

export function isAIProviderConfigured(): boolean {
    const runtimeEnv = env as unknown as AIEnvironment;

    switch (getAIProviderName()) {
        case "google":
            return Boolean(runtimeEnv.GEMINI_API_KEY?.trim());

        case "openai":
            return Boolean(runtimeEnv.OPENAI_API_KEY?.trim());

        default:
            return false;
    }
}
