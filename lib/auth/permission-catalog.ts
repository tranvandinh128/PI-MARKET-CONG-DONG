export type PermissionScopeType =
    | "global"
    | "user"
    | "seller_application"
    | "shop"
    | "product"
    | "category";

export type PermissionRiskLevel =
    | "low"
    | "medium"
    | "high"
    | "critical";

export type PermissionAvailability = "enabled" | "locked";

export interface PermissionDefinition {
    description: string;
    moduleCode: string;
    scopeTypes: readonly PermissionScopeType[];
    riskLevel: PermissionRiskLevel;
    requiresStepUp: boolean;
    audience: "admin" | "super_admin";
    availability: PermissionAvailability;
}

export const PERMISSION_REGISTRY = {
    "members.read": {
        description: "Đọc hồ sơ thành viên",
        moduleCode: "members",
        scopeTypes: ["global", "user"],
        riskLevel: "medium",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "members.status.manage": {
        description: "Thay đổi trạng thái thành viên",
        moduleCode: "members",
        scopeTypes: ["user"],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "seller_applications.read": {
        description: "Đọc hồ sơ đăng ký người bán",
        moduleCode: "seller_applications",
        scopeTypes: ["global", "seller_application"],
        riskLevel: "high",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "seller_applications.review": {
        description: "Xét duyệt hồ sơ người bán",
        moduleCode: "seller_applications",
        scopeTypes: ["global", "seller_application"],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "shops.read": {
        description: "Đọc gian hàng",
        moduleCode: "shops",
        scopeTypes: ["global", "shop"],
        riskLevel: "medium",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "shops.status.manage": {
        description: "Thay đổi trạng thái gian hàng",
        moduleCode: "shops",
        scopeTypes: ["global", "shop"],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "products.read": {
        description: "Đọc sản phẩm",
        moduleCode: "products",
        scopeTypes: ["global", "product", "shop"],
        riskLevel: "low",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "products.moderate": {
        description: "Kiểm duyệt sản phẩm",
        moduleCode: "products",
        scopeTypes: ["product", "shop"],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "categories.manage": {
        description: "Quản lý danh mục sản phẩm",
        moduleCode: "categories",
        scopeTypes: ["global"],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "inventory.read": {
        description: "Đọc tồn kho",
        moduleCode: "inventory",
        scopeTypes: ["product", "shop"],
        riskLevel: "medium",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "inventory.adjust": {
        description: "Điều chỉnh tồn kho",
        moduleCode: "inventory",
        scopeTypes: ["product", "shop"],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "orders.read": {
        description: "Đọc đơn hàng; scope chưa xác định trong source",
        moduleCode: "orders",
        scopeTypes: [],
        riskLevel: "high",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "orders.manage": {
        description: "Quản lý đơn hàng; scope chưa xác định trong source",
        moduleCode: "orders",
        scopeTypes: [],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "orders.tracking.manage": {
        description: "Quản lý vận chuyển; scope chưa xác định trong source",
        moduleCode: "orders",
        scopeTypes: [],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "payments.read": {
        description: "Đọc thanh toán; scope chưa xác định trong source",
        moduleCode: "payments",
        scopeTypes: [],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "payments.verify": {
        description: "Xác minh thanh toán; scope chưa xác định trong source",
        moduleCode: "payments",
        scopeTypes: [],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "reconciliation.manage": {
        description: "Quản lý đối soát; scope chưa xác định trong source",
        moduleCode: "finance",
        scopeTypes: [],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "pricing.read": {
        description: "Đọc cấu hình tỷ giá",
        moduleCode: "pricing",
        scopeTypes: ["global"],
        riskLevel: "medium",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "pricing.config.manage": {
        description: "Thay đổi cấu hình tỷ giá",
        moduleCode: "pricing",
        scopeTypes: ["global"],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "super_admin",
        availability: "locked",
    },
    "fees.config.manage": {
        description: "Quản lý phí; chưa có schema/API",
        moduleCode: "fees",
        scopeTypes: ["global"],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "super_admin",
        availability: "locked",
    },
    "payment_destinations.manage": {
        description: "Thay đổi đích nhận tiền; chưa có schema/API",
        moduleCode: "payments",
        scopeTypes: ["global"],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "super_admin",
        availability: "locked",
    },
    "content.read": {
        description: "Đọc nội dung CMS; chưa có schema/API",
        moduleCode: "content",
        scopeTypes: [],
        riskLevel: "medium",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "content.publish": {
        description: "Xuất bản nội dung; chưa có schema/API",
        moduleCode: "content",
        scopeTypes: [],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "content.manage": {
        description: "Quản lý nội dung CMS; chưa có schema/API",
        moduleCode: "content",
        scopeTypes: [],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "support.read": {
        description: "Đọc yêu cầu hỗ trợ; chưa có schema/API",
        moduleCode: "support",
        scopeTypes: [],
        riskLevel: "high",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "support.assign": {
        description: "Phân công yêu cầu hỗ trợ; chưa có schema/API",
        moduleCode: "support",
        scopeTypes: [],
        riskLevel: "medium",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "support.resolve": {
        description: "Giải quyết yêu cầu hỗ trợ; chưa có schema/API",
        moduleCode: "support",
        scopeTypes: [],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "admin",
        availability: "locked",
    },
    "reports.read": {
        description: "Đọc báo cáo; chưa có reporting API",
        moduleCode: "reports",
        scopeTypes: [],
        riskLevel: "medium",
        requiresStepUp: false,
        audience: "admin",
        availability: "locked",
    },
    "admin.grants.read": {
        description: "Đọc quyền Admin",
        moduleCode: "admin_governance",
        scopeTypes: ["global"],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "super_admin",
        availability: "locked",
    },
    "admin.grants.manage": {
        description: "Quản lý quyền Admin",
        moduleCode: "admin_governance",
        scopeTypes: ["global"],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "super_admin",
        availability: "locked",
    },
    "security.audit.read": {
        description: "Đọc nhật ký đặc quyền",
        moduleCode: "security",
        scopeTypes: ["global"],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "super_admin",
        availability: "locked",
    },
    "security.config.manage": {
        description: "Thay đổi cấu hình bảo mật",
        moduleCode: "security",
        scopeTypes: ["global"],
        riskLevel: "critical",
        requiresStepUp: true,
        audience: "super_admin",
        availability: "locked",
    },
    "ai.admin.use": {
        description: "Sử dụng AI Admin quản trị hệ thống",
        moduleCode: "ai",
        scopeTypes: ["global"],
        riskLevel: "high",
        requiresStepUp: true,
        audience: "super_admin",
        availability: "enabled",
    },
} as const satisfies Record<string, PermissionDefinition>;

export type PermissionCode = keyof typeof PERMISSION_REGISTRY;

export function isPermissionCode(
    permissionCode: string,
): permissionCode is PermissionCode {
    return Object.prototype.hasOwnProperty.call(
        PERMISSION_REGISTRY,
        permissionCode,
    );
}

export function getPermissionDefinition(
    permissionCode: string,
): PermissionDefinition | null {
    if (!isPermissionCode(permissionCode)) {
        return null;
    }

    return PERMISSION_REGISTRY[permissionCode];
}
