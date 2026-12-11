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
 * Danh mục provider đang được ứng dụng hỗ trợ.
 * Pi Market hiện chỉ kết nối Google Gemini; không quảng bá các adapter
 * chưa được triển khai hoặc chưa được cho phép.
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
            "Nhà cung cấp AI duy nhất đang được phép sử dụng trong Pi Market.",
    },
    {
        id: "none",
        name: "Chưa kết nối",
        enabled: false,
        supportsText: false,
        supportsImages: false,
        supportsStructuredOutput: false,
        description:
            "Gemini chưa được cấu hình hoặc chưa được bật trên máy chủ.",
    },
];

/** Trả về danh mục Provider. */
export function getAIProviderRegistry(): AIProviderDefinition[] {
    return PROVIDER_REGISTRY.map((provider) => ({ ...provider }));
}

/** Tìm Provider theo ID. */
export function getAIProviderDefinition(
    providerId: AIProviderName,
): AIProviderDefinition | undefined {
    return PROVIDER_REGISTRY.find((provider) => provider.id === providerId);
}

/** Trả về các Provider được bật trong danh mục. */
export function getEnabledAIProviders(): AIProviderDefinition[] {
    return PROVIDER_REGISTRY
        .filter((provider) => provider.enabled)
        .map((provider) => ({ ...provider }));
}
