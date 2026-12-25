"use client";

import { useCallback, useEffect, useState } from "react";

type ChangeRequest = {
    id: string; product_id: string; seller_user_id: string; seller_name: string; shop_name: string;
    request_type: "edit" | "delete"; reason: string; created_at: string;
    current_product_name: string; current_description: string | null; current_price_vnd: number;
    proposed_product_name: string | null; proposed_description: string | null; proposed_price_vnd: number | null;
    proposed_pi_pricing_mode: string | null; proposed_seller_fixed_price_pi: string | null;
};
type PublicProduct = { id: string; product_name: string; seller_name: string; shop_name: string; updated_at: string };
function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === "object" && value !== null; }
function formatVnd(value: number) { return new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 }).format(value); }

export default function AdminProductRequestsPage() {
    const [requests, setRequests] = useState<ChangeRequest[]>([]);
    const [products, setProducts] = useState<PublicProduct[]>([]);
    const [notes, setNotes] = useState<Record<string, string>>({});
    const [archiveReasons, setArchiveReasons] = useState<Record<string, string>>({});
    const [productSearch, setProductSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const load = useCallback(async () => {
        setLoading(true); setError("");
        try {
            const response = await fetch(`/api/admin/products/requests?q=${encodeURIComponent(productSearch)}`, { cache: "no-store" });
            const data: unknown = await response.json();
            if (!response.ok || !isRecord(data) || data.success !== true || !Array.isArray(data.requests) || !Array.isArray(data.products)) {
                throw new Error(isRecord(data) && typeof data.message === "string" ? data.message : "Không tải được yêu cầu sản phẩm.");
            }
            setRequests(data.requests as ChangeRequest[]); setProducts(data.products as PublicProduct[]);
        } catch (e) { setError(e instanceof Error ? e.message : "Không tải được dữ liệu."); }
        finally { setLoading(false); }
    }, [productSearch]);
    useEffect(() => { void load(); }, [load]);

    async function post(body: Record<string, unknown>, key: string) {
        setBusy(key); setError(""); setNotice("");
        try {
            const response = await fetch("/api/admin/products/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
            const data: unknown = await response.json();
            if (!response.ok || !isRecord(data) || data.success !== true) throw new Error(isRecord(data) && typeof data.message === "string" ? data.message : "Không thực hiện được thao tác.");
            setNotice(typeof data.message === "string" ? data.message : "Đã cập nhật."); await load();
        } catch (e) { setError(e instanceof Error ? e.message : "Không thực hiện được thao tác."); }
        finally { setBusy(""); }
    }

    return <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 text-[#292238]">
        <div className="mx-auto max-w-6xl">
            <a href="/admin/products/reviews" className="text-sm font-bold text-[#302052]">← Duyệt sản phẩm mới</a>
            <header className="mt-5 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-7 text-white">
                <p className="text-xs font-extrabold tracking-[.2em] text-[#FFF0CC]">SUPER ADMIN</p>
                <h1 className="mt-2 text-2xl font-black">Yêu cầu chỉnh sửa và xóa sản phẩm</h1>
                <p className="mt-2 text-sm text-white/85">Duyệt yêu cầu do người bán gửi hoặc chủ động gỡ sản phẩm vi phạm khỏi website. Mọi quyết định cần ghi lý do.</p>
            </header>
            {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
            {notice && <p role="status" className="mt-5 rounded-xl bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
            <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6">
                <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black text-[#302052]">Yêu cầu đang chờ ({requests.length})</h2><button onClick={() => void load()} className="rounded-full border px-4 py-2 text-sm font-bold">Làm mới</button></div>
                {loading && <p className="mt-4 text-sm">Đang tải…</p>}
                {!loading && requests.length === 0 && <p className="mt-4 text-sm text-[#625D70]">Không có yêu cầu đang chờ.</p>}
                <div className="mt-4 grid gap-4">
                    {requests.map((r) => <article key={r.id} className="rounded-2xl border border-[#E5DFED] p-5">
                        <div className="flex flex-wrap justify-between gap-2"><div><span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">{r.request_type === "edit" ? "Yêu cầu chỉnh sửa" : "Yêu cầu xóa"}</span><h3 className="mt-3 text-lg font-black text-[#302052]">{r.current_product_name}</h3><p className="text-sm text-[#625D70]">{r.shop_name} · {r.seller_name} · {new Date(r.created_at).toLocaleString("vi-VN")}</p></div><span className="text-xs text-[#625D70]">ID: {r.product_id}</span></div>
                        <p className="mt-3 text-sm"><b>Lý do người bán:</b> {r.reason}</p>
                        {r.request_type === "edit" && <div className="mt-4 grid gap-3 md:grid-cols-2"><div className="rounded-xl bg-[#FCFAFE] p-4"><h4 className="font-bold">Nội dung hiện tại</h4><p className="mt-2 text-sm">{r.current_product_name}</p><p className="text-sm">{r.current_description || "Không có mô tả"}</p><p className="mt-2 font-bold">{formatVnd(r.current_price_vnd)}</p></div><div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4"><h4 className="font-bold">Nội dung đề xuất</h4><p className="mt-2 text-sm">{r.proposed_product_name}</p><p className="text-sm">{r.proposed_description || "Không có mô tả"}</p><p className="mt-2 font-bold">{formatVnd(r.proposed_price_vnd ?? 0)}</p><p className="mt-1 text-xs">Định giá Pi: {r.proposed_pi_pricing_mode ?? "—"} {r.proposed_seller_fixed_price_pi ? `· ${r.proposed_seller_fixed_price_pi} Pi` : ""}</p></div></div>}
                        <label className="mt-4 grid gap-2 text-sm font-bold">Ghi chú quyết định (tối thiểu 10 ký tự)<textarea rows={2} minLength={10} maxLength={2000} value={notes[r.id] ?? ""} onChange={e => setNotes(v => ({ ...v, [r.id]: e.target.value }))} className="rounded-xl border p-3 font-normal" /></label>
                        <div className="mt-3 flex flex-wrap gap-2"><button disabled={busy === r.id || (notes[r.id] ?? "").trim().length < 10} onClick={() => void post({ action: "decide", requestId: r.id, decision: "approved", reviewNote: notes[r.id] }, r.id)} className="rounded-full bg-[#302052] px-4 py-2 text-sm font-bold text-white disabled:opacity-50">Chấp thuận</button><button disabled={busy === r.id || (notes[r.id] ?? "").trim().length < 10} onClick={() => void post({ action: "decide", requestId: r.id, decision: "rejected", reviewNote: notes[r.id] }, r.id)} className="rounded-full border border-red-300 px-4 py-2 text-sm font-bold text-red-700 disabled:opacity-50">Từ chối</button></div>
                    </article>)}
                </div>
            </section>
            <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6">
                <h2 className="text-xl font-black text-[#302052]">Quản lý sản phẩm đang công khai ({products.length})</h2><p className="mt-1 text-sm text-[#625D70]">Admin có thể chủ động gỡ sản phẩm vi phạm, kể cả khi người bán chưa gửi yêu cầu.</p>
                <input type="search" value={productSearch} onChange={e => setProductSearch(e.target.value)} placeholder="Tìm theo tên sản phẩm, gian hàng hoặc người bán…" className="mt-4 w-full rounded-xl border px-4 py-3 text-sm" />
                <div className="mt-4 grid gap-3">{products.map(p => <article key={p.id} className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between"><div><h3 className="font-bold">{p.product_name}</h3><p className="text-sm text-[#625D70]">{p.shop_name} · {p.seller_name}</p></div><div className="grid gap-2 sm:w-[420px] sm:grid-cols-[1fr_auto]"><input aria-label={`Lý do gỡ ${p.product_name}`} value={archiveReasons[p.id] ?? ""} onChange={e => setArchiveReasons(v => ({ ...v, [p.id]: e.target.value }))} placeholder="Lý do gỡ (ít nhất 10 ký tự)" className="rounded-lg border px-3 py-2 text-sm"/><button disabled={busy === p.id || (archiveReasons[p.id] ?? "").trim().length < 10} onClick={() => { if (window.confirm(`Gỡ sản phẩm “${p.product_name}” khỏi website?`)) void post({ action: "archive_product", productId: p.id, reason: archiveReasons[p.id] }, p.id); }} className="rounded-full bg-red-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">Gỡ sản phẩm</button></div></article>)}</div>
                {!loading && products.length === 0 && <p className="mt-4 text-sm text-[#625D70]">Không có sản phẩm công khai.</p>}
            </section>
        </div>
    </main>;
}
