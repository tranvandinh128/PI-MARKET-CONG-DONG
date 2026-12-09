"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";

interface SellerShop {
    id: string; shop_name: string; shop_slug: string;
    shop_description: string | null; shop_status: string; updated_at: string;
}
interface SetupApplication {
    applicant_name: string; phone: string; email: string | null;
    business_type: string; business_name: string | null;
}
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isSellerShop(value: unknown): value is SellerShop {
    return isRecord(value) && typeof value.id === "string" && typeof value.shop_name === "string" &&
        typeof value.shop_slug === "string" && (typeof value.shop_description === "string" || value.shop_description === null) &&
        typeof value.shop_status === "string" && typeof value.updated_at === "string";
}
export default function SellerShopPage() {
    const [shop, setShop] = useState<SellerShop | null>(null);
    const [setup, setSetup] = useState<SetupApplication | null>(null);
    const [shopName, setShopName] = useState("");
    const [shopDescription, setShopDescription] = useState("");
    const [province, setProvince] = useState("");
    const [district, setDistrict] = useState("");
    const [ward, setWard] = useState("");
    const [streetAddress, setStreetAddress] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const loadShop = useCallback(async () => {
        setIsLoading(true); setErrorMessage("");
        try {
            const response = await fetch("/api/seller/shop", { method: "GET", cache: "no-store" });
            const data: unknown = await response.json();
            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(isRecord(data) && typeof data.message === "string" ? data.message : "Không thể tải hồ sơ gian hàng.");
            }
            if (data.setupRequired === true && isRecord(data.application)) {
                const application = data.application as unknown as SetupApplication;
                setSetup(application); setShop(null);
                setShopName(application.business_name?.trim() || "");
                setSuccessMessage("");
            } else if (isSellerShop(data.shop)) {
                setShop(data.shop); setSetup(null);
                setShopName(data.shop.shop_name); setShopDescription(data.shop.shop_description ?? "");
            } else throw new Error("Dữ liệu gian hàng trả về không hợp lệ.");
        } catch (error) {
            setShop(null); setSetup(null);
            setErrorMessage(error instanceof Error ? error.message : "Không thể tải hồ sơ gian hàng.");
        } finally { setIsLoading(false); }
    }, []);
    useEffect(() => { void loadShop(); }, [loadShop]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault(); setIsSaving(true); setErrorMessage(""); setSuccessMessage("");
        try {
            const creating = setup !== null;
            const response = await fetch("/api/seller/shop", {
                method: creating ? "POST" : "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(creating
                    ? { shopName, shopDescription, province, district, ward, streetAddress }
                    : { shopName, shopDescription }),
            });
            const data: unknown = await response.json();
            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(isRecord(data) && typeof data.message === "string" ? data.message : "Không thể lưu hồ sơ gian hàng.");
            }
            setSuccessMessage(creating ? "Đã tạo và kích hoạt gian hàng. Bạn có thể quản lý sản phẩm." : "Đã cập nhật thông tin công khai của gian hàng.");
            await loadShop();
        } catch (error) { setErrorMessage(error instanceof Error ? error.message : "Không thể lưu hồ sơ gian hàng."); }
        finally { setIsSaving(false); }
    }
    const inputClass = "w-full rounded-xl border border-[#DED4EC] px-4 py-3 font-normal outline-none focus:border-[#60468E]";
    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-3xl">
                <a href="/account/seller" className="inline-flex items-center gap-2 text-sm font-bold text-[#302052] hover:text-[#8C641F]">← Trung tâm người bán</a>
                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">TRUNG TÂM NGƯỜI BÁN</p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">{setup ? "Hoàn tất thông tin gian hàng" : "Hồ sơ gian hàng"}</h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">{setup ? "Hồ sơ của bạn đã được Super Admin chấp thuận. Hãy bổ sung thông tin địa chỉ để kích hoạt gian hàng; không cần đăng ký hay xét duyệt lại." : "Quản lý thông tin công khai của gian hàng."}</p>
                </header>
                <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                    {isLoading && <p className="text-sm text-[#625D70]" aria-live="polite">Đang tải hồ sơ gian hàng…</p>}
                    {!isLoading && setup && <form onSubmit={handleSubmit} className="grid gap-5">
                        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-900">Hồ sơ đã được duyệt. Thông tin liên hệ sẽ được lấy từ hồ sơ đã nộp.</div>
                        <div className="grid gap-1 text-sm"><span className="font-semibold text-[#302052]">Người liên hệ</span><span>{setup.applicant_name}</span><span className="text-[#625D70]">{setup.phone}{setup.email ? ` · ${setup.email}` : ""}</span></div>
                        <label className="grid gap-2 text-sm font-semibold text-[#302052]">Tên gian hàng<input required minLength={2} maxLength={120} value={shopName} onChange={e => setShopName(e.target.value)} className={inputClass} placeholder="Nhập tên gian hàng" /></label>
                        <label className="grid gap-2 text-sm font-semibold text-[#302052]">Tỉnh/thành phố<input required minLength={2} maxLength={120} value={province} onChange={e => setProvince(e.target.value)} className={inputClass} placeholder="Ví dụ: Thanh Hóa" /></label>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">Quận/huyện (không bắt buộc)<input maxLength={120} value={district} onChange={e => setDistrict(e.target.value)} className={inputClass} /></label>
                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">Phường/xã (không bắt buộc)<input maxLength={120} value={ward} onChange={e => setWard(e.target.value)} className={inputClass} /></label>
                        </div>
                        <label className="grid gap-2 text-sm font-semibold text-[#302052]">Địa chỉ cụ thể<input required minLength={5} maxLength={250} value={streetAddress} onChange={e => setStreetAddress(e.target.value)} className={inputClass} placeholder="Số nhà, đường/thôn, tổ dân phố…" /></label>
                        <label className="grid gap-2 text-sm font-semibold text-[#302052]">Mô tả gian hàng (không bắt buộc)<textarea maxLength={1500} rows={4} value={shopDescription} onChange={e => setShopDescription(e.target.value)} className={inputClass} /></label>
                        <p className="text-xs leading-5 text-[#777184]">Khi hoàn tất, hệ thống tạo gian hàng và địa chỉ kinh doanh mặc định. Tên, số điện thoại và email liên hệ lấy từ hồ sơ đã được duyệt.</p>
                        {errorMessage && <p className="text-sm text-red-700" role="alert">{errorMessage}</p>}
                        {successMessage && <p className="text-sm text-green-700" role="status">{successMessage}</p>}
                        <button type="submit" disabled={isSaving} className="w-fit rounded-full bg-[#302052] px-6 py-3 text-sm font-bold text-white disabled:opacity-50">{isSaving ? "Đang tạo gian hàng…" : "Hoàn tất và kích hoạt gian hàng"}</button>
                    </form>}
                    {!isLoading && shop && <form onSubmit={handleSubmit} className="grid gap-5">
                        <div><p className="text-xs font-semibold text-[#777184]">Trạng thái gian hàng</p><p className="mt-1 text-sm font-bold text-[#302052]">{shop.shop_status === "active" ? "Đang hoạt động" : shop.shop_status}</p></div>
                        <label className="grid gap-2 text-sm font-semibold text-[#302052]">Tên gian hàng<input required minLength={2} maxLength={120} value={shopName} onChange={e => setShopName(e.target.value)} className={inputClass} /></label>
                        <label className="grid gap-2 text-sm font-semibold text-[#302052]">Mô tả công khai<textarea maxLength={1500} rows={5} value={shopDescription} onChange={e => setShopDescription(e.target.value)} className={inputClass} /></label>
                        <p className="text-xs text-[#777184]">Đường dẫn gian hàng: <span className="font-semibold">{shop.shop_slug}</span></p>
                        {errorMessage && <p className="text-sm text-red-700" role="alert">{errorMessage}</p>}{successMessage && <p className="text-sm text-green-700" role="status">{successMessage}</p>}
                        <button type="submit" disabled={isSaving} className="w-fit rounded-full bg-[#302052] px-6 py-3 text-sm font-bold text-white disabled:opacity-50">{isSaving ? "Đang lưu…" : "Lưu hồ sơ"}</button>
                    </form>}
                    {!isLoading && !shop && !setup && <div role="alert"><p className="text-sm text-red-700">{errorMessage || "Tài khoản chưa có hồ sơ người bán đã được duyệt."}</p><button type="button" onClick={() => void loadShop()} className="mt-3 text-sm font-bold text-[#302052] underline">Thử lại</button></div>}
                </section>
            </div>
        </main>
    );
}
