
import type {
    AIAssistantType,
} from "./types";

export type AITaskType =
    | "general_support"
    | "product_image_analysis"
    | "product_copywriting"
    | "market_research"
    | "catalog_import"
    | "business_analysis"
    | "customer_support"
    | "admin_content";

export interface AITaskDefinition {
    task: AITaskType;
    assistantType: AIAssistantType;
    description: string;
    requiresImage: boolean;
    requiresWebResearch: boolean;
}

const AI_TASK_REGISTRY: Record<
    AITaskType,
    AITaskDefinition
> = {
    general_support: {
        task: "general_support",
        assistantType: "user",
        description: "Hỗ trợ người dùng sử dụng Pi Market.",
        requiresImage: false,
        requiresWebResearch: false,
    },

    product_image_analysis: {
        task: "product_image_analysis",
        assistantType: "seller",
        description: "Nhận diện và phân tích ảnh sản phẩm.",
        requiresImage: true,
        requiresWebResearch: false,
    },

    product_copywriting: {
        task: "product_copywriting",
        assistantType: "seller",
        description: "Viết tiêu đề và mô tả sản phẩm.",
        requiresImage: false,
        requiresWebResearch: false,
    },

    market_research: {
        task: "market_research",
        assistantType: "seller",
        description: "Nghiên cứu thị trường và thông tin tham khảo.",
        requiresImage: false,
        requiresWebResearch: true,
    },

    catalog_import: {
        task: "catalog_import",
        assistantType: "seller",
        description: "Phân tích và chuẩn hóa danh sách hàng hóa.",
        requiresImage: true,
        requiresWebResearch: false,
    },

    business_analysis: {
        task: "business_analysis",
        assistantType: "seller",
        description: "Phân tích hoạt động kinh doanh.",
        requiresImage: false,
        requiresWebResearch: false,
    },

    customer_support: {
        task: "customer_support",
        assistantType: "user",
        description: "Hỗ trợ khách hàng và giải đáp thắc mắc.",
        requiresImage: false,
        requiresWebResearch: false,
    },

    admin_content: {
        task: "admin_content",
        assistantType: "admin",
        description: "Hỗ trợ xây dựng nội dung quản trị.",
        requiresImage: false,
        requiresWebResearch: false,
    },
};

/**
 * Lấy định nghĩa nhiệm vụ AI.
 */
export function getAITaskDefinition(
    task: AITaskType,
): AITaskDefinition {
    return {
        ...AI_TASK_REGISTRY[task],
    };
}

/**
 * Lấy danh mục nhiệm vụ AI.
 */
export function getAITaskRegistry(): AITaskDefinition[] {
    return Object.values(AI_TASK_REGISTRY).map(
        (task) => ({
            ...task,
        }),
    );
}
