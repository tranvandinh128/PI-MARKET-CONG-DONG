
import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";

function json(data: Record<string, unknown>, status = 200): Response {
    return Response.json(data, {
        status,
        headers: { "Cache-Control": "no-store" },
    });
}

function record(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clean(value: unknown, max: number): string {
    return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function validPhone(phone: string): boolean {
    return /^[+0-9().\s-]{8,20}$/.test(phone);
}

async function getUserId(request: Request): Promise<string | null> {
    const principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request);
    return principal?.userId ?? null;
}

// GET: Lấy hồ sơ người mua và danh sách địa chỉ
export async function GET(request: Request): Promise<Response> {
    try {
        const userId = await getUserId(request);

        if (!userId) {
            return json({ success: false, message: "Vui lòng đăng nhập." }, 401);
        }

        const [profile, addresses] = await Promise.all([
            env.YEUPI_DB.prepare(`
                SELECT
                    full_name AS fullName,
                    phone,
                    street_address AS streetAddress
                FROM buyer_profiles
                WHERE user_id = ?
            `).bind(userId).first(),

            env.YEUPI_DB.prepare(`
                SELECT
                    id,
                    recipient_name AS recipientName,
                    phone,
                    address_line AS addressLine,
                    label,
                    is_default AS isDefault
                FROM buyer_addresses
                WHERE user_id = ?
                ORDER BY is_default DESC, updated_at DESC
            `).bind(userId).all(),
        ]);

        return json({
            success: true,
            profile: profile ?? {
                fullName: "",
                phone: "",
                streetAddress: "",
            },
            addresses: addresses.results,
        });
    } catch (error) {
        console.error("Buyer address lookup failed", error);
        return json({
            success: false,
            message: "Không thể tải hồ sơ và sổ địa chỉ.",
        }, 500);
    }
}

// POST: Thêm địa chỉ nhận hàng
export async function POST(request: Request): Promise<Response> {
    try {
        const userId = await getUserId(request);

        if (!userId) {
            return json({ success: false, message: "Vui lòng đăng nhập." }, 401);
        }

        const body: unknown = await request.json();

        if (!record(body)) {
            return json({ success: false, message: "Dữ liệu không hợp lệ." }, 400);
        }

        const recipientName = clean(body.recipientName, 120);
        const phone = clean(body.phone, 30);
        const addressLine = clean(body.addressLine, 500);
        const label = clean(body.label, 40) || "Nhà riêng";
        const makeDefault = body.isDefault === true;

        if (!recipientName || !phone || !addressLine || !validPhone(phone)) {
            return json({
                success: false,
                message: "Vui lòng nhập đầy đủ người nhận, số điện thoại và địa chỉ hợp lệ.",
            }, 400);
        }

        const db = env.YEUPI_DB;
        const id = crypto.randomUUID();

        const existing = await db.prepare(`
            SELECT COUNT(*) AS total
            FROM buyer_addresses
            WHERE user_id = ?
        `).bind(userId).first<{ total: number }>();

        const shouldDefault = makeDefault || !existing?.total;

        const statements = [];

        if (shouldDefault) {
            statements.push(
                db.prepare(`
                    UPDATE buyer_addresses
                    SET is_default = 0, updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = ?
                `).bind(userId)
            );
        }

        statements.push(
            db.prepare(`
                INSERT INTO buyer_addresses (
                    id,
                    user_id,
                    recipient_name,
                    phone,
                    address_line,
                    label,
                    is_default
                )
                VALUES (?, ?, ?, ?, ?, ?, ?)
            `).bind(
                id,
                userId,
                recipientName,
                phone,
                addressLine,
                label,
                Number(shouldDefault),
            )
        );

        await db.batch(statements);

        return json({ success: true, id }, 201);
    } catch (error) {
        console.error("Buyer address create failed", error);
        return json({
            success: false,
            message: "Không thể lưu địa chỉ nhận hàng.",
        }, 500);
    }
}

// PATCH: Cập nhật địa chỉ
export async function PATCH(request: Request): Promise<Response> {
    try {
        const userId = await getUserId(request);

        if (!userId) {
            return json({ success: false, message: "Vui lòng đăng nhập." }, 401);
        }

        const body: unknown = await request.json();

        if (!record(body)) {
            return json({ success: false, message: "Dữ liệu không hợp lệ." }, 400);
        }

        const id = clean(body.id, 80);
        const recipientName = clean(body.recipientName, 120);
        const phone = clean(body.phone, 30);
        const addressLine = clean(body.addressLine, 500);
        const label = clean(body.label, 40) || "Nhà riêng";
        const makeDefault = body.isDefault === true;

        if (!id || !recipientName || !phone || !addressLine || !validPhone(phone)) {
            return json({
                success: false,
                message: "Thông tin địa chỉ chưa hợp lệ.",
            }, 400);
        }

        const db = env.YEUPI_DB;

        const ownedAddress = await db.prepare(`
            SELECT id
            FROM buyer_addresses
            WHERE id = ? AND user_id = ?
        `).bind(id, userId).first();

        if (!ownedAddress) {
            return json({
                success: false,
                message: "Không tìm thấy địa chỉ.",
            }, 404);
        }

        const statements = [];

        if (makeDefault) {
            statements.push(
                db.prepare(`
                    UPDATE buyer_addresses
                    SET is_default = 0, updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = ?
                `).bind(userId)
            );
        }

        statements.push(
            db.prepare(`
                UPDATE buyer_addresses
                SET
                    recipient_name = ?,
                    phone = ?,
                    address_line = ?,
                    label = ?,
                    is_default = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND user_id = ?
            `).bind(
                recipientName,
                phone,
                addressLine,
                label,
                Number(makeDefault),
                id,
                userId,
            )
        );

        const result = await db.batch(statements);
        const update = result[result.length - 1];

        if (!update?.meta?.changes) {
            return json({
                success: false,
                message: "Không tìm thấy địa chỉ.",
            }, 404);
        }

        return json({ success: true });
    } catch (error) {
        console.error("Buyer address update failed", error);
        return json({
            success: false,
            message: "Không thể cập nhật địa chỉ.",
        }, 500);
    }
}

// DELETE: Xóa địa chỉ
export async function DELETE(request: Request): Promise<Response> {
    try {
        const userId = await getUserId(request);

        if (!userId) {
            return json({ success: false, message: "Vui lòng đăng nhập." }, 401);
        }

        const body: unknown = await request.json();

        if (!record(body)) {
            return json({ success: false, message: "Dữ liệu không hợp lệ." }, 400);
        }

        const id = clean(body.id, 80);

        if (!id) {
            return json({ success: false, message: "Thiếu mã địa chỉ." }, 400);
        }

        const db = env.YEUPI_DB;

        const deleted = await db.prepare(`
            DELETE FROM buyer_addresses
            WHERE id = ? AND user_id = ?
        `).bind(id, userId).run();

        if (!deleted.meta.changes) {
            return json({
                success: false,
                message: "Không tìm thấy địa chỉ.",
            }, 404);
        }

        const currentDefault = await db.prepare(`
            SELECT id
            FROM buyer_addresses
            WHERE user_id = ? AND is_default = 1
            LIMIT 1
        `).bind(userId).first();

        if (!currentDefault) {
            const nextAddress = await db.prepare(`
                SELECT id
                FROM buyer_addresses
                WHERE user_id = ?
                ORDER BY updated_at DESC
                LIMIT 1
            `).bind(userId).first<{ id: string }>();

            if (nextAddress) {
                await db.prepare(`
                    UPDATE buyer_addresses
                    SET is_default = 1, updated_at = CURRENT_TIMESTAMP
                    WHERE id = ? AND user_id = ?
                `).bind(nextAddress.id, userId).run();
            }
        }

        return json({ success: true });
    } catch (error) {
        console.error("Buyer address delete failed", error);
        return json({
            success: false,
            message: "Không thể xóa địa chỉ.",
        }, 500);
    }
}