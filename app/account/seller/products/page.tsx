"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";

interface ProductImage {
    id: string;
    url: string;
    altText: string | null;
    displayOrder: number;
    isPrimary: boolean;
}

interface SellerProductChangeRequest {
    id: string;
    product_id: string;
    request_type: "edit" | "delete";
    status: "pending" | "approved" | "rejected";
    reason: string;
    review_note: string | null;
    created_at: string;
}

interface SellerProduct {
    id: string;
    product_name: string;
    short_description: string | null;
    price_vnd: number;
    pi_pricing_mode?: "market_reference" | "seller_fixed" | "both";
    seller_fixed_price_pi?: string | null;
    product_status: string;
    created_at: string;
    updated_at: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isProduct(value: unknown): value is SellerProduct {
    if (!isRecord(value)) return false;
    return (
        typeof value.id === "string" &&
        typeof value.product_name === "string" &&
        (typeof value.short_description === "string" ||
            value.short_description === null) &&
        typeof value.price_vnd === "number" &&
        typeof value.product_status === "string" &&
        typeof value.created_at === "string" &&
        typeof value.updated_at === "string"
    );
}

function formatPrice(value: number): string {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(value);
}

export default function SellerProductsPage() {
    const [products, setProducts] = useState<SellerProduct[]>([]);
    const [changeRequests, setChangeRequests] = useState<SellerProductChangeRequest[]>([]);
    const [productImages, setProductImages] = useState<Record<string, ProductImage[]>>({});
    const [imageBusy, setImageBusy] = useState<Record<string, boolean>>({});
    const [imageMessage, setImageMessage] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [submitError, setSubmitError] = useState("");
    const [submitSuccess, setSubmitSuccess] = useState("");
    const [productName, setProductName] = useState("");
    const [description, setDescription] = useState("");
    const [priceVnd, setPriceVnd] = useState("");
    const [editingProductId, setEditingProductId] = useState<string | null>(
        null,
    );
    const [isPublicEditRequest, setIsPublicEditRequest] = useState(false);
    const [requestReason, setRequestReason] = useState("");
    const [editingPiPricingMode, setEditingPiPricingMode] = useState<"market_reference" | "seller_fixed" | "both">("market_reference");
    const [editingFixedPiPrice, setEditingFixedPiPrice] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const productCounts = useMemo(() => ({
        all: products.length,
        draft: products.filter((item) => item.product_status === "draft").length,
        pending: products.filter((item) => item.product_status === "pending_review").length,
        rejected: products.filter((item) => item.product_status === "rejected").length,
        approved: products.filter((item) => item.product_status === "approved").length,
    }), [products]);

    const filteredProducts = useMemo(() => {
        const normalizedSearch = searchTerm.trim().toLocaleLowerCase("vi-VN");
        return products.filter((product) => {
            const matchesSearch = !normalizedSearch ||
                product.product_name.toLocaleLowerCase("vi-VN").includes(normalizedSearch) ||
                (product.short_description ?? "").toLocaleLowerCase("vi-VN").includes(normalizedSearch);
            const matchesStatus = statusFilter === "all" || product.product_status === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [products, searchTerm, statusFilter]);

    const loadProducts = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            const response = await fetch("/api/seller/products", {
                method: "GET",
                cache: "no-store",
            });
            const data: unknown = await response.json();

            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !Array.isArray(data.products) ||
                !data.products.every(isProduct)
            ) {
                const message =
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải danh sách sản phẩm.";
                throw new Error(message);
            }

            setProducts(data.products);
            try {
                const requestResponse = await fetch("/api/seller/products/requests", { cache: "no-store" });
                const requestData: unknown = await requestResponse.json();
                if (requestResponse.ok && isRecord(requestData) && Array.isArray(requestData.requests)) {
                    setChangeRequests(requestData.requests as SellerProductChangeRequest[]);
                }
            } catch {
                setChangeRequests([]);
            }
            const imageEntries = await Promise.all(
                data.products.map(async (product) => {
                    try {
                        const imageResponse = await fetch(
                            `/api/seller/products/${encodeURIComponent(product.id)}/images`,
                            { cache: "no-store" },
                        );
                        const imageData: unknown = await imageResponse.json();
                        if (
                            imageResponse.ok && isRecord(imageData) &&
                            imageData.success === true && Array.isArray(imageData.images)
                        ) {
                            return [product.id, imageData.images as ProductImage[]] as const;
                        }
                    } catch {
                        // Image listing errors are shown when the seller opens the image area.
                    }
                    return [product.id, []] as const;
                }),
            );
            setProductImages(Object.fromEntries(imageEntries));
        } catch (error) {
            setLoadError(
                error instanceof Error
                    ? error.message
                    : "Không thể tải danh sách sản phẩm.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadProducts();
    }, [loadProducts]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSubmitting(true);
        setSubmitError("");
        setSubmitSuccess("");

        try {
            const payload = {
                productName,
                description,
                priceVnd: Number(priceVnd),
                ...(editingProductId ? { productId: editingProductId } : { categoryId: null }),
            };
            const response = isPublicEditRequest
                ? await fetch("/api/seller/products/requests", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        productId: editingProductId,
                        requestType: "edit",
                        reason: requestReason,
                        proposal: { productName, description, priceVnd: Number(priceVnd), piPricingMode: editingPiPricingMode, sellerFixedPricePi: editingFixedPiPrice },
                    }),
                })
                : await fetch("/api/seller/products", {
                    method: editingProductId ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
            const data: unknown = await response.json();

            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true
            ) {
                const message =
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tạo sản phẩm nháp.";
                throw new Error(message);
            }

            setProductName("");
            setDescription("");
            setPriceVnd("");
            setEditingProductId(null);
            setIsPublicEditRequest(false);
            setRequestReason("");
            setSubmitSuccess(
                isPublicEditRequest
                    ? "Đã gửi yêu cầu chỉnh sửa đến Super Admin. Nội dung công khai hiện tại vẫn được giữ nguyên trong lúc chờ duyệt."
                    : editingProductId
                        ? "Đã cập nhật sản phẩm nháp."
                        : "Đã lưu sản phẩm ở trạng thái nháp.",
            );
            await loadProducts();
        } catch (error) {
            setSubmitError(
                error instanceof Error
                    ? error.message
                    : "Không thể tạo sản phẩm nháp.",
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    function startEditing(product: SellerProduct) {
        setEditingProductId(product.id);
        setIsPublicEditRequest(product.product_status === "approved");
        setRequestReason(product.product_status === "approved" ? "Tôi đề nghị cập nhật thông tin sản phẩm để nội dung chính xác hơn." : "");
        setEditingPiPricingMode(product.pi_pricing_mode ?? "market_reference");
        setEditingFixedPiPrice(product.seller_fixed_price_pi ?? null);
        setProductName(product.product_name);
        setDescription(product.short_description ?? "");
        setPriceVnd(String(product.price_vnd));
        setSubmitError("");
        setSubmitSuccess("");
    }

    async function uploadProductImage(productId: string, file: File | undefined) {
        if (!file) return;
        setImageBusy((current) => ({ ...current, [productId]: true }));
        setImageMessage((current) => ({ ...current, [productId]: "Đang tải ảnh lên…" }));
        try {
            const form = new FormData();
            form.set("image", file);
            const response = await fetch(
                `/api/seller/products/${encodeURIComponent(productId)}/images`,
                { method: "POST", body: form },
            );
            const data: unknown = await response.json();
            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(isRecord(data) && typeof data.message === "string" ? data.message : "Không thể tải ảnh lên.");
            }
            setImageMessage((current) => ({ ...current, [productId]: "Đã tải ảnh lên thành công." }));
            const listResponse = await fetch(`/api/seller/products/${encodeURIComponent(productId)}/images`, { cache: "no-store" });
            const listData: unknown = await listResponse.json();
            if (listResponse.ok && isRecord(listData) && Array.isArray(listData.images)) {
                setProductImages((current) => ({ ...current, [productId]: listData.images as ProductImage[] }));
            }
        } catch (error) {
            setImageMessage((current) => ({ ...current, [productId]: error instanceof Error ? error.message : "Không thể tải ảnh lên." }));
        } finally {
            setImageBusy((current) => ({ ...current, [productId]: false }));
        }
    }

    async function deleteProductImage(productId: string, imageId: string) {
        setImageBusy((current) => ({ ...current, [productId]: true }));
        setImageMessage((current) => ({ ...current, [productId]: "Đang xóa ảnh…" }));
        try {
            const response = await fetch(`/api/seller/products/${encodeURIComponent(productId)}/images`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ imageId }),
            });
            const data: unknown = await response.json();
            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(isRecord(data) && typeof data.message === "string" ? data.message : "Không thể xóa ảnh.");
            }
            const listResponse = await fetch(`/api/seller/products/${encodeURIComponent(productId)}/images`, { cache: "no-store" });
            const listData: unknown = await listResponse.json();
            if (listResponse.ok && isRecord(listData) && Array.isArray(listData.images)) {
                setProductImages((current) => ({ ...current, [productId]: listData.images as ProductImage[] }));
            }
            setImageMessage((current) => ({ ...current, [productId]: "Đã xóa ảnh." }));
        } catch (error) {
            setImageMessage((current) => ({ ...current, [productId]: error instanceof Error ? error.message : "Không thể xóa ảnh." }));
        } finally {
            setImageBusy((current) => ({ ...current, [productId]: false }));
        }
    }

    async function submitForReview(productId: string) {
        setSubmitError("");
        setSubmitSuccess("");

        try {
            const response = await fetch("/api/seller/products/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId }),
            });
            const data: unknown = await response.json();
            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể gửi sản phẩm xét duyệt.",
                );
            }
            setSubmitSuccess(
                "Đã gửi đề xuất. Sản phẩm chỉ hiển thị công khai sau khi Super Admin duyệt.",
            );
            await loadProducts();
        } catch (error) {
            setSubmitError(
                error instanceof Error
                    ? error.message
                    : "Không thể gửi sản phẩm xét duyệt.",
            );
        }
    }

    async function requestProductDeletion(product: SellerProduct) {
        const reason = window.prompt(`Nhập lý do đề nghị Admin xóa sản phẩm “${product.product_name}” (ít nhất 10 ký tự):`);
        if (reason === null) return;
        if (reason.trim().length < 10) {
            setSubmitError("Lý do yêu cầu xóa phải có ít nhất 10 ký tự.");
            return;
        }
        setSubmitError(""); setSubmitSuccess("");
        try {
            const response = await fetch("/api/seller/products/requests", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId: product.id, requestType: "delete", reason }),
            });
            const data: unknown = await response.json();
            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(isRecord(data) && typeof data.message === "string" ? data.message : "Không gửi được yêu cầu xóa.");
            }
            setSubmitSuccess("Đã gửi yêu cầu xóa đến Super Admin. Sản phẩm vẫn công khai cho đến khi Admin chấp thuận.");
            await loadProducts();
        } catch (error) {
            setSubmitError(error instanceof Error ? error.message : "Không gửi được yêu cầu xóa.");
        }
    }

    function cancelEditing() {
        setEditingProductId(null);
        setIsPublicEditRequest(false);
        setRequestReason("");
        setEditingPiPricingMode("market_reference");
        setEditingFixedPiPrice(null);
        setProductName("");
        setDescription("");
        setPriceVnd("");
        setSubmitError("");
        setSubmitSuccess("");
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-5xl">
                <a
                    href="/account"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    <span aria-hidden="true">←</span> Trung tâm thành viên
                </a>

                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        TRUNG TÂM NGƯỜI BÁN
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Sản phẩm của gian hàng
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Sản phẩm được lưu nháp trước. Gửi đề xuất để Super Admin
                        duyệt thông tin và quyết định việc hiển thị công khai.
                    </p>
                    <a
                        href="/account/seller/ai"
                        className="mt-4 inline-flex rounded-full border border-white/50 px-4 py-2 text-sm font-bold text-white transition hover:bg-white/10"
                    >
                        Trợ lý AI người bán · Chưa bật
                    </a>
                </header>

                <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                    <h2 className="text-lg font-extrabold text-[#302052]">
                        {isPublicEditRequest
                            ? "Đề xuất chỉnh sửa sản phẩm đã công khai"
                            : editingProductId
                                ? "Chỉnh sửa sản phẩm nháp"
                                : "Tạo sản phẩm nháp"}
                    </h2>
                    <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
                        <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                            Tên sản phẩm
                            <input
                                required
                                minLength={2}
                                maxLength={150}
                                value={productName}
                                onChange={(event) =>
                                    setProductName(event.target.value)
                                }
                                className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal outline-none focus:border-[#60468E]"
                            />
                        </label>
                        <p className="text-xs leading-5 text-[#625D70]">
                            Giá sản phẩm được niêm yết bằng VND.
                            Giá Pi sẽ được hệ thống tự động quy đổi theo
                            tỷ giá toàn hệ thống do Super Admin quản lý.
                        </p>
                        <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                            Mô tả
                            <textarea
                                maxLength={2000}
                                rows={4}
                                value={description}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                                className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal outline-none focus:border-[#60468E]"
                            />
                        </label>
                        <label className="grid gap-2 text-sm font-semibold text-[#302052] sm:max-w-sm">
                            Giá niêm yết (VND)
                            <input
                                required
                                type="number"
                                min="0"
                                step="1"
                                inputMode="numeric"
                                value={priceVnd}
                                onChange={(event) =>
                                    setPriceVnd(event.target.value)
                                }
                                className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal outline-none focus:border-[#60468E]"
                            />
                        </label>

                        {isPublicEditRequest && (
                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                Lý do đề nghị chỉnh sửa (tối thiểu 10 ký tự)
                                <textarea required minLength={10} maxLength={2000} rows={3} value={requestReason} onChange={(event) => setRequestReason(event.target.value)} className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal" />
                                <span className="text-xs font-normal text-[#625D70]">Nội dung công khai không thay đổi cho đến khi Super Admin phê duyệt.</span>
                            </label>
                        )}
                        {submitError && (
                            <p className="text-sm text-red-700" role="alert">
                                {submitError}
                            </p>
                        )}
                        {submitSuccess && (
                            <p className="text-sm text-green-700" role="status">
                                {submitSuccess}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting || (isPublicEditRequest && requestReason.trim().length < 10)}
                            className="w-fit rounded-full bg-[#302052] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#46316D] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSubmitting
                                ? "Đang gửi…"
                                : isPublicEditRequest
                                    ? "Gửi yêu cầu Admin duyệt chỉnh sửa"
                                    : editingProductId
                                        ? "Lưu thay đổi"
                                        : "Lưu bản nháp"}
                        </button>
                        {editingProductId && (
                            <button
                                type="button"
                                onClick={cancelEditing}
                                disabled={isSubmitting}
                                className="w-fit rounded-full border border-[#DED4EC] px-6 py-3 text-sm font-bold text-[#302052] hover:bg-[#F7F4FA] disabled:opacity-50"
                            >
                                Hủy chỉnh sửa
                            </button>
                        )}
                    </form>
                </section>

                <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                    <h2 className="text-lg font-extrabold text-[#302052]">Yêu cầu chỉnh sửa / xóa đã gửi</h2>
                    {changeRequests.length === 0 ? <p className="mt-2 text-sm text-[#625D70]">Chưa có yêu cầu nào.</p> : (
                        <ul className="mt-3 divide-y divide-[#EEE8F6]">{changeRequests.slice(0, 10).map((request) => (
                            <li key={request.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                                <span>{request.request_type === "edit" ? "Yêu cầu chỉnh sửa" : "Yêu cầu xóa"} · {request.reason}</span>
                                <span className={`rounded-full px-3 py-1 text-xs font-bold ${request.status === "pending" ? "bg-amber-100 text-amber-900" : request.status === "approved" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{request.status === "pending" ? "Chờ Admin" : request.status === "approved" ? "Đã chấp thuận" : "Bị từ chối"}</span>
                                {request.review_note && <p className="w-full text-xs text-[#625D70]">Phản hồi Admin: {request.review_note}</p>}
                            </li>
                        ))}</ul>
                    )}
                </section>

                <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Danh sách sản phẩm
                            </h2>
                            <p className="mt-1 text-xs text-[#625D70]">
                                Quản lý sản phẩm thuộc gian hàng của anh. Quyền duyệt công khai vẫn thuộc Super Admin.
                            </p>
                        </div>
                        <button type="button" onClick={() => void loadProducts()} disabled={isLoading}
                            className="w-fit rounded-full border border-[#DED4EC] px-4 py-2 text-xs font-bold text-[#302052] hover:bg-[#F7F4FA] disabled:opacity-50">
                            {isLoading ? "Đang tải…" : "Làm mới danh sách"}
                        </button>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
                        {[
                            { key: "all", label: "Tất cả", count: productCounts.all },
                            { key: "draft", label: "Bản nháp", count: productCounts.draft },
                            { key: "pending_review", label: "Chờ duyệt", count: productCounts.pending },
                            { key: "rejected", label: "Cần sửa", count: productCounts.rejected },
                            { key: "approved", label: "Đã duyệt", count: productCounts.approved },
                        ].map((item) => (
                            <button key={item.key} type="button" onClick={() => setStatusFilter(item.key)}
                                aria-pressed={statusFilter === item.key}
                                className={`rounded-xl border p-3 text-left transition ${statusFilter === item.key ? "border-[#60468E] bg-[#F1ECF8]" : "border-[#E5DFED] bg-[#FCFAFE] hover:bg-[#F7F4FA]"}`}>
                                <span className="block text-xs font-semibold text-[#625D70]">{item.label}</span>
                                <span className="mt-1 block text-xl font-black text-[#302052]">{item.count}</span>
                            </button>
                        ))}
                    </div>
                    <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
                        <label className="grid gap-1 text-xs font-bold text-[#51436D]">
                            Tìm sản phẩm
                            <input type="search" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)}
                                placeholder="Nhập tên hoặc mô tả sản phẩm…"
                                className="rounded-xl border border-[#DED4EC] px-4 py-3 text-sm font-normal outline-none focus:border-[#60468E]" />
                        </label>
                        <label className="grid gap-1 text-xs font-bold text-[#51436D]">
                            Lọc trạng thái
                            <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}
                                className="min-w-40 rounded-xl border border-[#DED4EC] bg-white px-4 py-3 text-sm font-normal outline-none focus:border-[#60468E]">
                                <option value="all">Tất cả trạng thái</option>
                                <option value="draft">Bản nháp</option>
                                <option value="pending_review">Chờ duyệt</option>
                                <option value="rejected">Cần chỉnh sửa</option>
                                <option value="approved">Đã duyệt</option>
                            </select>
                        </label>
                    </div>
                    {isLoading && (
                        <p className="mt-4 text-sm text-[#625D70]" aria-live="polite">
                            Đang tải sản phẩm…
                        </p>
                    )}
                    {loadError && (
                        <div className="mt-4" role="alert">
                            <p className="text-sm text-red-700">{loadError}</p>
                            <button
                                type="button"
                                onClick={() => void loadProducts()}
                                className="mt-3 text-sm font-bold text-[#302052] underline"
                            >
                                Thử lại
                            </button>
                        </div>
                    )}
                    {!isLoading && !loadError && products.length === 0 && (
                        <p className="mt-4 text-sm text-[#625D70]">Chưa có sản phẩm nào trong gian hàng.</p>
                    )}
                    {!loadError && products.length > 0 && filteredProducts.length === 0 && (
                        <p className="mt-4 rounded-xl bg-[#FCFAFE] p-4 text-sm text-[#625D70]">
                            Không tìm thấy sản phẩm phù hợp. Anh có thể đổi từ khóa hoặc trạng thái lọc.
                        </p>
                    )}
                    {!loadError && filteredProducts.length > 0 && (
                        <ul className="mt-4 divide-y divide-[#EEE8F6]">
                            {filteredProducts.map((product) => (
                                <li
                                    key={product.id}
                                    className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div>
                                        <h3 className="font-bold text-[#302052]">
                                            {product.product_name}
                                        </h3>
                                        {product.short_description && (
                                            <p className="mt-1 text-sm text-[#625D70]">
                                                {product.short_description}
                                            </p>
                                        )}
                                        <p className="mt-2 text-[11px] text-[#777184]">
                                            Tạo: {new Date(product.created_at).toLocaleDateString("vi-VN")} · Cập nhật: {new Date(product.updated_at).toLocaleDateString("vi-VN")}
                                        </p>
                                        <div className="mt-3 rounded-xl border border-[#E5DFED] bg-[#FCFAFE] p-3">
                                            <p className="text-xs font-bold text-[#302052]">Ảnh sản phẩm ({(productImages[product.id] ?? []).length}/5)</p>
                                            {(product.product_status === "draft" || product.product_status === "rejected") && (
                                                <label className="mt-2 inline-flex cursor-pointer rounded-full bg-[#302052] px-4 py-2 text-xs font-bold text-white hover:bg-[#46316D]">
                                                    {imageBusy[product.id] ? "Đang xử lý…" : "Chọn ảnh từ thiết bị"}
                                                    <input
                                                        type="file"
                                                        accept="image/jpeg,image/png,image/webp"
                                                        disabled={Boolean(imageBusy[product.id]) || (productImages[product.id] ?? []).length >= 5}
                                                        className="sr-only"
                                                        onChange={(event) => {
                                                            const file = event.currentTarget.files?.[0];
                                                            void uploadProductImage(product.id, file);
                                                            event.currentTarget.value = "";
                                                        }}
                                                    />
                                                </label>
                                            )}
                                            <p className="mt-1 text-[11px] text-[#625D70]">JPG, PNG hoặc WebP · tối đa 5 MB/ảnh · tối đa 5 ảnh/sản phẩm</p>
                                            {(productImages[product.id] ?? []).length > 0 && (
                                                <div className="mt-3 flex flex-wrap gap-3">
                                                    {(productImages[product.id] ?? []).map((image) => (
                                                        <div key={image.id} className="w-24">
                                                            <img src={image.url} alt={image.altText ?? product.product_name} className="h-20 w-24 rounded-lg border border-[#DED4EC] object-cover" />
                                                            {image.isPrimary && <span className="mt-1 block text-[10px] font-bold text-green-700">Ảnh đại diện</span>}
                                                            {(product.product_status === "draft" || product.product_status === "rejected") && (
                                                                <button type="button" disabled={Boolean(imageBusy[product.id])} onClick={() => void deleteProductImage(product.id, image.id)} className="mt-1 text-[10px] font-bold text-red-700 underline">Xóa ảnh</button>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            {imageMessage[product.id] && <p className="mt-2 text-xs text-[#51436D]" role="status">{imageMessage[product.id]}</p>}
                                        </div>

                                    </div>
                                    <div className="flex items-center gap-3 text-sm">
                                        <span className="font-semibold">
                                            {formatPrice(product.price_vnd)}
                                        </span>
                                        {(product.product_status === "draft" ||
                                            product.product_status === "rejected") && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    startEditing(product)
                                                }
                                                className="rounded-full border border-[#DED4EC] px-3 py-1 text-xs font-bold text-[#302052] hover:bg-[#F7F4FA]"
                                            >
                                                {product.product_status ===
                                                "rejected"
                                                    ? "Chỉnh sửa"
                                                    : "Sửa nháp"}
                                            </button>
                                        )}
                                        {product.product_status === "approved" && (
                                            <>
                                                <button type="button" onClick={() => startEditing(product)} className="rounded-full border border-[#DED4EC] px-3 py-1 text-xs font-bold text-[#302052] hover:bg-[#F7F4FA]">Yêu cầu chỉnh sửa</button>
                                                <button type="button" onClick={() => void requestProductDeletion(product)} className="rounded-full border border-red-200 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-50">Yêu cầu Admin xóa</button>
                                            </>
                                        )}
                                        <span className="rounded-full bg-[#EEE8F6] px-3 py-1 text-xs font-bold text-[#51436D]">
                                            {product.product_status === "draft"
                                                ? "Bản nháp"
                                                : product.product_status ===
                                                    "pending_review"
                                                  ? "Chờ duyệt"
                                                  : product.product_status ===
                                                      "rejected"
                                                    ? "Cần chỉnh sửa"
                                                    : product.product_status}
                                        </span>
                                        {(product.product_status === "draft" ||
                                            product.product_status === "rejected") && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void submitForReview(
                                                        product.id,
                                                    )
                                                }
                                                className="rounded-full bg-[#302052] px-3 py-1 text-xs font-bold text-white"
                                            >
                                                Gửi Super Admin duyệt
                                            </button>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </main>
    );
}
