"use client";

import { useEffect, useMemo, useState } from "react";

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

function formatDate(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Chưa có thông tin ngày";
    return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(date);
}

function countByStatus<T>(items: T[], field: keyof T, status: string): number {
    return items.filter((item) => item[field] === status).length;
}

function statusClass(status: string): string {
    if (["approved", "active", "published"].includes(status)) return "bg-emerald-50 text-emerald-700";
    if (["pending", "under_review", "pending_review", "draft"].includes(status)) return "bg-amber-50 text-amber-700";
    if (["rejected", "withdrawn"].includes(status)) return "bg-rose-50 text-rose-700";
    if (status === "archived") return "bg-slate-100 text-slate-600";
    return "bg-violet-50 text-violet-700";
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
                    if (active && productResult.response.ok && productList) setProducts(productList);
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
    const productStatusCounts = useMemo(() => ({
        draft: countByStatus(products, "product_status", "draft"),
        pending: countByStatus(products, "product_status", "pending_review"),
        published: countByStatus(products, "product_status", "published") + countByStatus(products, "product_status", "approved"),
        rejected: countByStatus(products, "product_status", "rejected"),
        archived: countByStatus(products, "product_status", "archived"),
    }), [products]);
    const recentProducts = useMemo(() => [...products].sort((a, b) => {
        const timeA = new Date(a.created_at).getTime();
        const timeB = new Date(b.created_at).getTime();
        return (Number.isNaN(timeB) ? 0 : timeB) - (Number.isNaN(timeA) ? 0 : timeA);
    }).slice(0, 5), [products]);

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-5xl">
                <a href="/account" className="text-sm font-bold text-[#302052] hover:text-[#8C641F]">← Trung tâm thành viên</a>
                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">PI MARKET CỘNG ĐỒNG</p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">Trung tâm người bán</h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-white/85">Quản lý hồ sơ đăng ký, thông tin gian hàng và các sản phẩm thuộc quyền sở hữu của anh trên cùng một tài khoản.</p>
                    {shop && <div className="mt-5 flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold">{shop.shop_name}</span>
                        <span className="rounded-full bg-white/15 px-3 py-1 text-xs">{statusLabels[shop.shop_status] ?? shop.shop_status}</span>
                    </div>}
                </header>

                {loading && <section className="mt-6 rounded-2xl bg-white p-6" role="status">Đang tải dữ liệu người bán…</section>}
                {unauthorized && <section className="mt-6 rounded-2xl border border-amber-200 bg-white p-6"><h2 className="font-bold text-[#302052]">Vui lòng đăng nhập</h2><p className="mt-2 text-sm text-[#625D70]">Anh cần đăng nhập và xác minh email để truy cập khu vực người bán.</p><a className="mt-4 inline-flex rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white" href="/account">Đến trung tâm thành viên</a></section>}
                {!loading && !unauthorized && message && <p className="mt-6 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700" role="alert">{message}</p>}

                {!loading && !unauthorized && !message && <>
                    <section className="mt-6 grid gap-4 sm:grid-cols-3" aria-label="Tổng quan người bán">
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-5"><p className="text-sm text-[#777184]">Hồ sơ đăng ký</p><p className="mt-2 text-2xl font-black text-[#302052]">{applications.length}</p><p className="mt-1 text-xs text-[#625D70]">{openApplication ? "Có hồ sơ đang xử lý" : "Không có hồ sơ đang xử lý"}</p></article>
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-5"><p className="text-sm text-[#777184]">Trạng thái gian hàng</p><p className="mt-2 text-lg font-black text-[#302052]">{shop ? (statusLabels[shop.shop_status] ?? shop.shop_status) : setupRequired ? "Đã duyệt – cần hoàn tất" : "Chưa kích hoạt"}</p><p className="mt-1 text-xs text-[#625D70]">{shop?.shop_name ?? (setupRequired ? "Bổ sung địa chỉ để tạo gian hàng" : "Hồ sơ cần được chấp thuận")}</p></article>
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-5"><p className="text-sm text-[#777184]">Sản phẩm</p><p className="mt-2 text-2xl font-black text-[#302052]">{products.length}</p><p className="mt-1 text-xs text-[#625D70]">Sản phẩm thuộc gian hàng của anh</p></article>
                    </section>

                    {shop && <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div><p className="text-xs font-extrabold uppercase tracking-wider text-[#8C641F]">Thông tin hiện tại</p><h2 className="mt-1 text-xl font-black text-[#302052]">{shop.shop_name}</h2><p className="mt-1 text-xs text-[#777184]">Mã gian hàng: {shop.shop_slug}</p></div>
                            <a href="/account/seller/shop" className="inline-flex w-fit rounded-full border border-[#DED4EC] px-4 py-2 text-sm font-bold text-[#302052] hover:bg-[#F7F4FA]">Cập nhật gian hàng</a>
                        </div>
                        <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-[#625D70]">{shop.shop_description?.trim() || "Gian hàng chưa bổ sung phần giới thiệu."}</p>
                        <p className="mt-3 text-xs text-[#898394]">Cập nhật gần nhất: {formatDate(shop.updated_at)}</p>
                    </section>}

                    {shop && <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><div><h2 className="font-extrabold text-[#302052]">Tình trạng sản phẩm</h2><p className="mt-1 text-xs text-[#777184]">Thống kê theo dữ liệu sản phẩm gian hàng trả về.</p></div><a href="/account/seller/products" className="text-sm font-bold text-[#60468E] hover:text-[#8C641F]">Mở quản lý sản phẩm →</a></div>
                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                            <div className="rounded-xl bg-amber-50 p-3"><p className="text-xs text-amber-800">Bản nháp</p><p className="mt-1 text-xl font-black text-amber-900">{productStatusCounts.draft}</p></div>
                            <div className="rounded-xl bg-orange-50 p-3"><p className="text-xs text-orange-800">Chờ duyệt</p><p className="mt-1 text-xl font-black text-orange-900">{productStatusCounts.pending}</p></div>
                            <div className="rounded-xl bg-emerald-50 p-3"><p className="text-xs text-emerald-800">Đang công khai</p><p className="mt-1 text-xl font-black text-emerald-900">{productStatusCounts.published}</p></div>
                            <div className="rounded-xl bg-rose-50 p-3"><p className="text-xs text-rose-800">Bị từ chối</p><p className="mt-1 text-xl font-black text-rose-900">{productStatusCounts.rejected}</p></div>
                            <div className="rounded-xl bg-slate-100 p-3"><p className="text-xs text-slate-600">Lưu trữ</p><p className="mt-1 text-xl font-black text-slate-800">{productStatusCounts.archived}</p></div>
                        </div>
                    </section>}

                    <section className="mt-6 grid gap-4 md:grid-cols-2">
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-6"><h2 className="font-extrabold text-[#302052]">Hồ sơ đăng ký bán hàng</h2><p className="mt-2 text-sm leading-6 text-[#625D70]">Gửi hồ sơ hoặc theo dõi trạng thái xét duyệt. Việc gửi hồ sơ không tự động cấp quyền bán hàng.</p><a href="/account/seller/register" className="mt-4 inline-flex rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white">Quản lý hồ sơ</a></article>
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-6"><h2 className="font-extrabold text-[#302052]">Thông tin gian hàng</h2><p className="mt-2 text-sm leading-6 text-[#625D70]">{shop ? "Cập nhật tên, mô tả và các thông tin được hỗ trợ của gian hàng." : setupRequired ? "Hồ sơ đã được duyệt. Hoàn tất địa chỉ để kích hoạt gian hàng." : "Chức năng sẽ mở khi tài khoản được cấp quyền người bán."}</p><a href="/account/seller/shop" className={`mt-4 inline-flex rounded-full px-5 py-2.5 text-sm font-bold ${shop || setupRequired ? "bg-[#302052] text-white" : "pointer-events-none bg-gray-100 text-gray-400"}`} aria-disabled={!shop && !setupRequired}>{setupRequired ? "Hoàn tất gian hàng" : "Quản lý gian hàng"}</a></article>
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-6"><h2 className="font-extrabold text-[#302052]">Quản lý sản phẩm</h2><p className="mt-2 text-sm leading-6 text-[#625D70]">Tạo, cập nhật và theo dõi sản phẩm thuộc gian hàng. Sản phẩm mới được tạo ở trạng thái nháp; việc đưa sản phẩm ra công khai vẫn thực hiện theo quy trình xét duyệt hiện hành.</p><a href="/account/seller/products" aria-disabled={!shop} className={`mt-4 inline-flex rounded-full px-5 py-2.5 text-sm font-bold ${shop ? "bg-[#302052] text-white" : "pointer-events-none bg-gray-100 text-gray-400"}`}>Mở quản lý sản phẩm</a></article>
                        <article className="rounded-2xl border border-[#E5DFED] bg-white p-6"><h2 className="font-extrabold text-[#302052]">Trợ lý AI người bán</h2><p className="mt-2 text-sm leading-6 text-[#625D70]">Trợ lý AI hiện đang tắt. Không có dữ liệu sản phẩm được gửi đến nhà cung cấp AI.</p><a href="/account/seller/ai" aria-disabled={!shop} className={`mt-4 inline-flex rounded-full px-5 py-2.5 text-sm font-bold ${shop ? "border border-[#DED4EC] text-[#302052]" : "pointer-events-none bg-gray-100 text-gray-400"}`}>Xem trạng thái AI</a></article>
                    </section>

                    {shop && <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"><h2 className="font-extrabold text-[#302052]">Sản phẩm cập nhật gần đây</h2><a href="/account/seller/products" className="text-sm font-bold text-[#60468E] hover:text-[#8C641F]">Xem tất cả →</a></div>
                        {recentProducts.length === 0 ? <p className="mt-3 text-sm text-[#625D70]">Gian hàng chưa có sản phẩm. Anh có thể bắt đầu bằng cách tạo sản phẩm mới.</p> : <ul className="mt-3 divide-y divide-[#EEE8F6]">{recentProducts.map((product) => <li key={product.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"><div><p className="text-sm font-bold text-[#302052]">{product.product_name}</p><p className="mt-1 text-xs text-[#898394]">Tạo ngày {formatDate(product.created_at)}</p></div><span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${statusClass(product.product_status)}`}>{statusLabels[product.product_status] ?? product.product_status}</span></li>)}</ul>}
                    </section>}

                    <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6"><h2 className="font-extrabold text-[#302052]">Lịch sử hồ sơ</h2>{applications.length === 0 ? <p className="mt-3 text-sm text-[#625D70]">Chưa có hồ sơ đăng ký bán hàng.</p> : <ul className="mt-3 divide-y divide-[#EEE8F6]">{applications.map((item) => <li key={item.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"><div><span className="text-sm font-semibold text-[#302052]">{item.business_name || item.applicant_name}</span><p className="mt-1 text-xs text-[#898394]">{item.business_type} · Gửi ngày {formatDate(item.submitted_at)}</p></div><span className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${statusClass(item.application_status)}`}>{statusLabels[item.application_status] ?? item.application_status}</span></li>)}</ul>}</section>

                    <p className="mt-5 px-1 text-xs leading-5 text-[#898394]">Lưu ý: Người bán chỉ quản lý dữ liệu thuộc gian hàng của mình. Quyền phê duyệt sản phẩm để công khai vẫn thuộc cấp quản trị có thẩm quyền.</p>
                </>}
            </div>
        </main>
    );
}
