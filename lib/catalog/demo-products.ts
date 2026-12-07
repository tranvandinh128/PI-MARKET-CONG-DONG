export interface DemoProduct {
    id: string;
    product_name: string;
    category_name: string;
    description: string;
    icon: string;
    is_active: number;
    display_order: number;
    updated_at: string;
}

export interface DemoProductInput {
    id?: string;
    productName: string;
    categoryName: string;
    description: string;
    icon: string;
    displayOrder: number;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

export class DemoProductError extends Error {
    readonly code:
        | "invalid_input"
        | "not_found"
        | "already_exists";

    constructor(
        message: string,
        code: "invalid_input" | "not_found" | "already_exists",
    ) {
        super(message);
        this.name = "DemoProductError";
        this.code = code;
    }
}

function normalizeInput(input: DemoProductInput): DemoProductInput {
    const productName = input.productName.trim();
    const categoryName = input.categoryName.trim();
    const description = input.description.trim();
    const icon = input.icon.trim();

    if (
        productName.length < 2 ||
        productName.length > 120 ||
        categoryName.length < 1 ||
        categoryName.length > 80 ||
        description.length < 1 ||
        description.length > 500 ||
        icon.length < 1 ||
        icon.length > 16 ||
        !Number.isSafeInteger(input.displayOrder) ||
        input.displayOrder < 0
    ) {
        throw new DemoProductError(
            "Thông tin sản phẩm minh họa không hợp lệ.",
            "invalid_input",
        );
    }

    if (
        input.id !== undefined &&
        (
            input.id.length < 1 ||
            input.id.length > 100 ||
            input.id !== input.id.trim()
        )
    ) {
        throw new DemoProductError(
            "Mã sản phẩm minh họa không hợp lệ.",
            "invalid_input",
        );
    }

    return {
        ...(input.id === undefined ? {} : { id: input.id }),
        productName,
        categoryName,
        description,
        icon,
        displayOrder: input.displayOrder,
    };
}

export async function listDemoProducts(
    db: D1Database,
    includeInactive = false,
): Promise<DemoProduct[]> {
    const query = includeInactive
        ? `SELECT id, product_name, category_name, description,
                  icon, is_active, display_order, updated_at
           FROM catalog_demo_products
           ORDER BY display_order, id
           LIMIT 100`
        : `SELECT id, product_name, category_name, description,
                  icon, is_active, display_order, updated_at
           FROM catalog_demo_products
           WHERE is_active = 1
           ORDER BY display_order, id
           LIMIT 100`;
    const result = await db.prepare(query).all<DemoProduct>();
    return result.results;
}

export async function createDemoProduct(
    db: D1Database,
    actorUserId: string,
    input: DemoProductInput,
): Promise<void> {
    const normalized = normalizeInput(input);
    if (!normalized.id) {
        throw new DemoProductError(
            "Mã sản phẩm minh họa là bắt buộc.",
            "invalid_input",
        );
    }

    try {
        const result = await db
            .prepare(
                `INSERT INTO catalog_demo_products (
                    id, product_name, category_name, description,
                    icon, display_order, updated_by_user_id
                 ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            )
            .bind(
                normalized.id,
                normalized.productName,
                normalized.categoryName,
                normalized.description,
                normalized.icon,
                normalized.displayOrder,
                actorUserId,
            )
            .run<MutationResult>();

        if (result.meta.changes !== 1) {
            throw new Error(
                "Demo product insert did not insert exactly one row.",
            );
        }
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes("UNIQUE constraint failed")
        ) {
            throw new DemoProductError(
                "Mã sản phẩm minh họa đã tồn tại.",
                "already_exists",
            );
        }
        throw error;
    }
}

export async function updateDemoProduct(
    db: D1Database,
    actorUserId: string,
    id: string,
    input: Omit<DemoProductInput, "id">,
): Promise<void> {
    const normalized = normalizeInput({ ...input, id });
    const result = await db
        .prepare(
            `UPDATE catalog_demo_products
             SET product_name = ?,
                 category_name = ?,
                 description = ?,
                 icon = ?,
                 display_order = ?,
                 updated_by_user_id = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
        )
        .bind(
            normalized.productName,
            normalized.categoryName,
            normalized.description,
            normalized.icon,
            normalized.displayOrder,
            actorUserId,
            id,
        )
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new DemoProductError(
            "Không tìm thấy sản phẩm minh họa.",
            "not_found",
        );
    }
}

export async function setDemoProductActive(
    db: D1Database,
    actorUserId: string,
    id: string,
    isActive: boolean,
): Promise<void> {
    const result = await db
        .prepare(
            `UPDATE catalog_demo_products
             SET is_active = ?,
                 updated_by_user_id = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
        )
        .bind(Number(isActive), actorUserId, id)
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new DemoProductError(
            "Không tìm thấy sản phẩm minh họa.",
            "not_found",
        );
    }
}

export async function deleteDemoProduct(
    db: D1Database,
    actorUserId: string,
    id: string,
): Promise<void> {
    const results = await db.batch([
        db
            .prepare(
                `UPDATE catalog_demo_products
                 SET updated_by_user_id = ?,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = ?`,
            )
            .bind(actorUserId, id),
        db
            .prepare(
                `DELETE FROM catalog_demo_products
                 WHERE id = ?
                   AND updated_by_user_id = ?`,
            )
            .bind(id, actorUserId),
    ]);

    if (
        results.length !== 2 ||
        results[0]?.meta.changes !== 1 ||
        results[1]?.meta.changes !== 1
    ) {
        throw new DemoProductError(
            "Không tìm thấy sản phẩm minh họa.",
            "not_found",
        );
    }
}
