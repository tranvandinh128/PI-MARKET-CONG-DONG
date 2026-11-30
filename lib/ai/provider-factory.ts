
import type {
    AIProvider,
    AIProviderRequest,
    AIProviderResponse,
} from "./types";

/**
 * Danh sách nhà cung cấp AI được hỗ trợ.
 */
export type AIProviderName =
    | "openai"
    | "dola"
    | "anthropic"
    | "google"
    | "custom"
    | "none";

/**
 * Provider chưa được cấu hình kết nối thực tế.
 *
 * Không gọi API bên ngoài và không phát sinh chi phí.
 */
class UnconfiguredAIProvider implements AIProvider {
    async generate(
        _request: AIProviderRequest,
    ): Promise<AIProviderResponse> {
        throw new Error("AI_PROVIDER_NOT_CONFIGURED");
    }
}

/**
 * Đọc tên Provider từ cấu hình máy chủ.
 *
 * Việc lựa chọn Provider thực tế sẽ được hoàn thiện
 * trong các bước tích hợp API tiếp theo.
 */
export function getAIProviderName(): AIProviderName {
    const configuredProvider =
        process.env.AI_PROVIDER?.trim().toLowerCase();

    const supportedProviders: AIProviderName[] = [
        "openai",
        "dola",
        "anthropic",
        "google",
        "custom",
        "none",
    ];

    if (
        configuredProvider &&
        supportedProviders.includes(
            configuredProvider as AIProviderName,
        )
    ) {
        return configuredProvider as AIProviderName;
    }

    return "none";
}

/**
 * Khởi tạo Provider.
 *
 * Hiện tại tất cả Provider vẫn ở trạng thái
 * chưa kết nối API thực tế.
 */
export function createAIProvider(): AIProvider {
    return new UnconfiguredAIProvider();
}

/**
 * Kiểm tra Provider đã được khai báo
 * trong cấu hình máy chủ hay chưa.
 */
export function isAIProviderConfigured(): boolean {
    return getAIProviderName() !== "none";
}
