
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
 * Danh mục các nhà cung cấp AI của Pi Market Cộng Đồng.
 *
 * Đây là danh mục cấu trúc.
 * Chưa kết nối API thực tế và chưa phát sinh chi phí.
 */
const PROVIDER_REGISTRY: AIProviderDefinition[] = [
    {
        id: "openai",
        name: "ChatGPT (OpenAI)",
        enabled: false,
        supportsText: true,
        supportsImages: true,
        supportsStructuredOutput: true,
        description:
            "Nhà cung cấp AI hỗ trợ văn bản, hình ảnh và dữ liệu cấu trúc.",
    },
    {
        id: "dola",
        name: "Dola",
        enabled: false,
        supportsText: true,
        supportsImages: false,
        supportsStructuredOutput: false,
        description:
            "Nhà cung cấp AI Dola, chờ xác định API và khả năng tích hợp thực tế.",
    },
    {
        id: "anthropic",
        name: "Anthropic",
        enabled: false,
        supportsText: true,
        supportsImages: true,
        supportsStructuredOutput: true,
        description:
            "Nhà cung cấp AI hỗ trợ xử lý văn bản và hình ảnh.",
    },
    {
        id: "google",
        name: "Google AI",
        enabled: false,
        supportsText: true,
        supportsImages: true,
        supportsStructuredOutput: true,
        description:
            "Nhà cung cấp AI hỗ trợ đa phương thức.",
    },
    {
        id: "custom",
        name: "Custom Provider",
        enabled: false,
        supportsText: true,
        supportsImages: false,
        supportsStructuredOutput: false,
        description:
            "Nhà cung cấp AI tùy chỉnh được tích hợp trong tương lai.",
    },
    {
        id: "none",
        name: "Chưa kết nối",
        enabled: false,
        supportsText: false,
        supportsImages: false,
        supportsStructuredOutput: false,
        description:
            "Chưa có nhà cung cấp AI hoạt động.",
    },
];

/**
 * Trả về danh mục Provider.
 */
export function getAIProviderRegistry(): AIProviderDefinition[] {
    return PROVIDER_REGISTRY.map((provider) => ({
        ...provider,
    }));
}

/**
 * Tìm Provider theo ID.
 */
export function getAIProviderDefinition(
    providerId: AIProviderName,
): AIProviderDefinition | undefined {
    return PROVIDER_REGISTRY.find(
        (provider) => provider.id === providerId,
    );
}

/**
 * Trả về các Provider được bật.
 */
export function getEnabledAIProviders(): AIProviderDefinition[] {
    return PROVIDER_REGISTRY.filter(
        (provider) => provider.enabled,
    ).map((provider) => ({
        ...provider,
    }));
}
