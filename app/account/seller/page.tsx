"use client";

import { useEffect, useState } from "react";

interface Application {
    id: string;
    applicant_name: string;
    business_type: string;
    business_name: string | null;
    application_status: string;
    submitted_at: string;
}

interface Shop {
    id: string;
    shop_name: string;
    shop_slug: string;
    shop_description: string | null;
    shop_status: string;
    updated_at: string;
}

interface Product {
    id: string;
    product_name: string;
    product_status: string;
    created_at: string;
}

const statusLabels: Record<string, string> = {
    pending: "Đang chờ tiếp nhận",
    under_review: "Đang được xem xét",
    approved: "Đã chấp thuận",
    rejected: "Chưa được chấp thuận",
    withdrawn: "Đã rút hồ sơ",
    active: "Đang hoạt động",
    draft: "Bản nháp",
    pending_review: "Chờ duyệt",
    published: "Đang hiển thị",
    archived: "Đã lưu trữ",
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function readList<T>(value: unknown, key: string): T[] | null {
    if (!isRecord(value) || value.success !== true || !Array.isArray(value[key])) return null;
    return value[key] as T[];
}

async function getJson(url: string): Promise<{ response: Response; data: unknown }> {
    const response = await fetch(url, { method: "GET", cache: "no-store" });
    let data: unknown = null;
    try { data = await response.json(); } catch { /* handled by caller */ }
    return { response, data };
}

export default function SellerCenterPage() {
    const [loading, setLoading] = useState(true);
    const [unauthorized, setUnauthorized] = useState(false);
    const [shop, setShop] = useState<Shop | null>(null);
    const [setupRequired, setSetupRequired] = useState(false);
    const [applications, setApplications] = useState<Application[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [message, setMessage] = useState("");

    useEffect(() => {
        let active = true;
        async function load() {
            try {
                const appResult = await getJson("/api/seller/applications");
                if (appResult.response.status === 401) {
                    if (active) setUnauthorized(true);
                    return;
                }
                const appList = readList<Application>(appResult.data, "applications");
                if (!appResult.response.ok || !appList) throw new Error("Không thể tải hồ sơ người bán.");
                if (!active) return;
                setApplications(appList);

                const shopResult = await getJson("/api/seller/shop");
                if (shopResult.response.ok && isRecord(shopResult.data) && shopResult.data.success === true && isRecord(shopResult.data.shop)) {
                    setShop(shopResult.data.shop as unknown as Shop);
                    setSetupRequired(false);
                    const productResult = await getJson("/api/seller/products");
                    const productList = readList<Product>(productResult.data, "products");
                    if (productResult.response.ok && productList) setProducts(productList);
                } else if (shopResult.response.ok && isRecord(shopResult.data) && shopResult.data.success === true && shopResult.data.setupRequired === true) {
                    setSetupRequired(true);
                    setShop(null);
                } else if (shopResult.response.status !== 403) {
                    throw new Error("Không thể xác minh gian hàng.");
                }
            } catch (error) {
                if (active) setMessage(error instanceof Error ? error.message : "Có lỗi khi tải Trung tâm người bán.");
            } finally {
                if (active) setLoading(false);
            }
        }
        void load();
        return () => { active = false; };
    }, []);

    const openApplication = applications.some((item) => item.application_status === "pending" || item.application_status === "under_review");

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-5xl">
                <a href="/account" className="text-sm font-bold text-[#302052] hover:text-[#8C641F]">← Trung tâm thành viên</a>
                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">PI MARKET CỘNG ĐỒNG</p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">Trung tâm người bán</h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">Quản lý hồ sơ đăng ký, gian hàng và sản phẩm trên cùng một tài khoản.</p>
                </header>

                {loading && <section className="mt-6 rounded-2xl bg-white p-6" role="status">Đang tải dữ liệu người bán…</section>}
                {unauthorized && <section className="mt-6 rounded-2xl border border-amber-200 bg-white p-6"><h2 className="font-bold text-[#302052]">Vui lòng đăng nhập</h2><p className="mt-2 text-sm text-[#625D70]">Anh/chị cần đăng nhập và xác minh email để truy cập khu vực người bán.</p><a className="mt-4 inline-flex rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white" href="/account">Đến trung tâm thành viên</a></section>}
                {!loading && !unauthorized && message && <p className="mt-6 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">{message}</p>}

                {!loading && !unauthorized && !message && <>
                    <section className="mt-6 grid gap-4 sm:grid-cols-3">
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-5"><p className="text-sm text-[#777184]">Hồ sơ đăng ký</p><p className="mt-2 text-2xl font-black text-[#302052]">{applications.length}</p><p className="mt-1 text-xs text-[#625D70]">{openApplication ? "Có hồ sơ đang xử lý" : "Không có hồ sơ đang xử lý"}</p></article>
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-5"><p className="text-sm text-[#777184]">Trạng thái gian hàng</p><p className="mt-2 text-lg font-black text-[#302052]">{shop ? (statusLabels[shop.shop_status] ?? shop.shop_status) : setupRequired ? "Đã duyệt – cần hoàn tất" : "Chưa kích hoạt"}</p><p className="mt-1 text-xs text-[#625D70]">{shop?.shop_name ?? (setupRequired ? "Bổ sung địa chỉ để tạo gian hàng" : "Hồ sơ cần được chấp thuận")}</p></article>
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-5"><p className="text-sm text-[#777184]">Sản phẩm</p><p className="mt-2 text-2xl font-black text-[#302052]">{products.length}</p><p className="mt-1 text-xs text-[#625D70]">Dữ liệu trả về từ gian hàng của bạn</p></article>
                    </section>

                    <section className="mt-6 grid gap-4 md:grid-cols-2">
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-6"><h2 className="font-extrabold text-[#302052]">Hồ sơ đăng ký bán hàng</h2><p className="mt-2 text-sm leading-6 text-[#625D70]">Gửi hồ sơ hoặc theo dõi trạng thái xét duyệt. Việc gửi hồ sơ không tự động cấp quyền bán hàng.</p><a href="/account/seller/register" className="mt-4 inline-flex rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white">Quản lý hồ sơ</a></article>
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-6"><h2 className="font-extrabold text-[#302052]">Thông tin gian hàng</h2><p className="mt-2 text-sm leading-6 text-[#625D70]">{shop ? "Cập nhật tên và mô tả công khai của gian hàng." : setupRequired ? "Hồ sơ đã được duyệt. Hoàn tất địa chỉ để kích hoạt gian hàng." : "Chức năng sẽ mở khi tài khoản được cấp quyền người bán."}</p><a href="/account/seller/shop" className={`mt-4 inline-flex rounded-full px-5 py-2.5 text-sm font-bold ${shop || setupRequired ? "bg-[#302052] text-white" : "pointer-events-none bg-gray-100 text-gray-400"}`}>{setupRequired ? "Hoàn tất gian hàng" : "Quản lý gian hàng"}</a></article>
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-6"><h2 className="font-extrabold text-[#302052]">Quản lý sản phẩm</h2><p className="mt-2 text-sm leading-6 text-[#625D70]">Tạo và quản lý sản phẩm thuộc gian hàng. Sản phẩm mới được tạo ở trạng thái nháp theo quy trình hiện tại.</p><a href="/account/seller/products" aria-disabled={!shop} className={`mt-4 inline-flex rounded-full px-5 py-2.5 text-sm font-bold ${shop ? "bg-[#302052] text-white" : "pointer-events-none bg-gray-100 text-gray-400"}`}>Mở quản lý sản phẩm</a></article>
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-6"><h2 className="font-extrabold text-[#302052]">Trợ lý AI người bán</h2><p className="mt-2 text-sm leading-6 text-[#625D70]">Trợ lý AI hiện đang tắt. Không có dữ liệu sản phẩm được gửi đến nhà cung cấp AI.</p><a href="/account/seller/ai" aria-disabled={!shop} className={`mt-4 inline-flex rounded-full px-5 py-2.5 text-sm font-bold ${shop ? "border border-[#DED4EC] text-[#302052]" : "pointer-events-none bg-gray-100 text-gray-400"}`}>Xem trạng thái AI</a></article>
                    </section>

                    <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6"><h2 className="font-extrabold text-[#302052]">Lịch sử hồ sơ</h2>{applications.length === 0 ? <p className="mt-3 text-sm text-[#625D70]">Chưa có hồ sơ đăng ký bán hàng.</p> : <ul className="mt-3 divide-y divide-[#EEE8F6]">{applications.map((item) => <li key={item.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between"><span className="text-sm font-semibold text-[#302052]">{item.business_name || item.applicant_name}</span><span className="text-xs text-[#625D70]">{statusLabels[item.application_status] ?? item.application_status}</span></li>)}</ul>}</section>
                </>}
            </div>
        </main>
    );
}
