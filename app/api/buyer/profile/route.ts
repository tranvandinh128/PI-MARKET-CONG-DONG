import { env } from "cloudflare:workers";
import { getAuthenticatedPrincipal } from "@/lib/auth/authorization";
function json(data: Record<string, unknown>, status = 200): Response { return Response.json(data, { status, headers: { "Cache-Control": "no-store" } }); }
export async function PUT(request: Request): Promise<Response> {
    try {
        const principal = await getAuthenticatedPrincipal(env.YEUPI_DB, request);
        if (!principal) return json({ success: false, message: "Vui lòng đăng nhập." }, 401);
        const body: unknown = await request.json();
        if (typeof body !== "object" || body === null || Array.isArray(body)) return json({ success: false, message: "Dữ liệu không hợp lệ." }, 400);
        const input = body as Record<string, unknown>;
        const fullName = typeof input.fullName === "string" ? input.fullName.trim().slice(0, 120) : "";
        const phone = typeof input.phone === "string" ? input.phone.trim().slice(0, 30) : "";
        const streetAddress = typeof input.streetAddress === "string" ? input.streetAddress.trim().slice(0, 500) : "";
        if (!fullName || !phone || !streetAddress || !/^[+0-9().\s-]{8,20}$/.test(phone)) return json({ success: false, message: "Vui lòng nhập họ tên, số điện thoại và địa chỉ hợp lệ." }, 400);
        await env.YEUPI_DB.prepare(`INSERT INTO buyer_profiles (user_id, full_name, phone, street_address, updated_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(user_id) DO UPDATE SET full_name = excluded.full_name, phone = excluded.phone, street_address = excluded.street_address, updated_at = CURRENT_TIMESTAMP`).bind(principal.userId, fullName, phone, streetAddress).run();
        return json({ success: true });
    } catch (error) {
        console.error("Buyer profile update failed", error);
        return json({ success: false, message: "Không thể lưu hồ sơ người mua." }, 500);
    }
}
