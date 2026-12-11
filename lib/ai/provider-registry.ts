
import type { AIProviderName } from "./provider-factory";

export interface AIProviderDefinition {
    id: AIProviderName;
    name: string;
    enabled: boolean;
    supportsText: boolean;
    supportsImages: boolean;
    supportsStructuredOutput: boolean;
    description: string;
}

/**
 * Pi Market hiện chỉ tích hợp Google Gemini.
 */
const PROVIDER_REGISTRY: AIProviderDefinition[] = [
    {
        id: "google",
        name: "Google Gemini",
        enabled: true,
        supportsText: true,
        supportsImages: true,
        supportsStructuredOutput: true,
        description:
            "Nhà cung cấp AI duy nhất hiện được tích hợp trong Pi Market.",
    },
    {
        id: "none",
        name: "Chưa kết nối",
        enabled: false,
        supportsText: false,
        supportsImages: false,
        supportsStructuredOutput: false,
        description:
            "Google Gemini chưa được cấu hình hoặc chưa sẵn sàng.",
    },
];

export function getAIProviderRegistry(): AIProviderDefinition[] {
    return PROVIDER_REGISTRY.map((provider) => ({
        ...provider,
    }));
}

export function getAIProviderDefinition(
    providerId: AIProviderName,
): AIProviderDefinition | undefined {
    return PROVIDER_REGISTRY.find(
        (provider) => provider.id === providerId,
    );
}

export function getEnabledAIProviders(): AIProviderDefinition[] {
    return PROVIDER_REGISTRY.filter(
        (provider) => provider.enabled,
    ).map((provider) => ({
        ...provider,
    }));
}
