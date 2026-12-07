export interface SellerProductDraft {
    productName: string;
    shortDescription: string;
}

export class SellerDraftValidationError extends Error {
    readonly code:
        | "invalid_json"
        | "invalid_shape"
        | "invalid_product_name"
        | "invalid_description";

    constructor(
        message: string,
        code:
            | "invalid_json"
            | "invalid_shape"
            | "invalid_product_name"
            | "invalid_description",
    ) {
        super(message);
        this.name = "SellerDraftValidationError";
        this.code = code;
    }
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseSellerProductDraft(
    content: string,
): SellerProductDraft {
    let value: unknown;
    try {
        value = JSON.parse(content);
    } catch {
        throw new SellerDraftValidationError(
            "AI không trả về bản nháp đúng định dạng.",
            "invalid_json",
        );
    }

    if (
        !isRecord(value) ||
        Object.keys(value).some(
            (key) => key !== "productName" && key !== "shortDescription",
        )
    ) {
        throw new SellerDraftValidationError(
            "Bản nháp chứa trường không được phép.",
            "invalid_shape",
        );
    }

    if (
        typeof value.productName !== "string" ||
        value.productName.trim().length < 2 ||
        value.productName.trim().length > 150
    ) {
        throw new SellerDraftValidationError(
            "Tên sản phẩm trong bản nháp không hợp lệ.",
            "invalid_product_name",
        );
    }

    if (
        typeof value.shortDescription !== "string" ||
        value.shortDescription.trim().length < 2 ||
        value.shortDescription.trim().length > 2000
    ) {
        throw new SellerDraftValidationError(
            "Mô tả sản phẩm trong bản nháp không hợp lệ.",
            "invalid_description",
        );
    }

    return {
        productName: value.productName.trim(),
        shortDescription: value.shortDescription.trim(),
    };
}
