
import { env } from "cloudflare:workers";
import type {
    AIProvider,
    AIProviderRequest,
    AIProviderResponse,
} from "./types";

import { GoogleAIProvider } from "./providers/google";

export type AIProviderName = "google" | "none";

interface AIEnvironment {
    AI_PROVIDER?: string;
    GEMINI_API_KEY?: string;
}

class UnconfiguredAIProvider implements AIProvider {
    async generate(
        _request: AIProviderRequest,
    ): Promise<AIProviderResponse> {
        throw new Error("AI_PROVIDER_NOT_CONFIGURED");
    }
}

/**
 * Pi Market hiện chỉ sử dụng Google Gemini.
 * Không hỗ trợ tự động chuyển sang nhà cung cấp khác.
 */
export function getAIProviderName(): AIProviderName {
    const runtimeEnv = env as unknown as AIEnvironment;
    const configured = runtimeEnv.AI_PROVIDER?.trim().toLowerCase();

    if (!configured || configured === "google") {
        return "google";
    }

    return "none";
}

/**
 * Chỉ khởi tạo Google Gemini.
 */
export function createAIProvider(): AIProvider {
    if (getAIProviderName() === "google") {
        return new GoogleAIProvider();
    }

    return new UnconfiguredAIProvider();
}

/**
 * Kiểm tra sự tồn tại của Gemini API key.
 * Không xác minh API key có hoạt động hay không.
 */
export function isAIProviderConfigured(): boolean {
    const runtimeEnv = env as unknown as AIEnvironment;

    return (
        getAIProviderName() === "google" &&
        Boolean(runtimeEnv.GEMINI_API_KEY?.trim())
    );
}
