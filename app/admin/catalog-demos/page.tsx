"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

interface DemoProduct {
    id: string;
    product_name: string;
    category_name: string;
    description: string;
    icon: string;
    is_active: number;
    display_order: number;
    updated_at: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isDemoProduct(value: unknown): value is DemoProduct {
    if (!isRecord(value)) return false;
    return (
        typeof value.id === "string" &&
        typeof value.product_name === "string" &&
        typeof value.category_name === "string" &&
        typeof value.description === "string" &&
        typeof value.icon === "string" &&
        typeof value.is_active === "number" &&
        typeof value.display_order === "number" &&
        typeof value.updated_at === "string"
    );
}

export default function CatalogDemoAdminPage() {
    const [products, setProducts] = useState<DemoProduct[]>([]);
    const [productId, setProductId] = useState("");
    const [editingId, setEditingId] = useState("");
    const [productName, setProductName] = useState("");
    const [categoryName, setCategoryName] = useState("");
    const [description, setDescription] = useState("");
    const [icon, setIcon] = useState("");
    const [displayOrder, setDisplayOrder] = useState("10");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [notice, setNotice] = useState("");

    const loadProducts = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");
        try {
            const response = await fetch("/api/admin/catalog-demos", {
                method: "GET",
                cache: "no-store",
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !Array.isArray(data.products) ||
                !data.products.every(isDemoProduct)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải sản phẩm minh họa.",
                );
            }
            setProducts(data.products);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải sản phẩm minh họa.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadProducts();
    }, [loadProducts]);

    function resetForm() {
        setProductId("");
        setEditingId("");
        setProductName("");
        setCategoryName("");
        setDescription("");
        setIcon("");
        setDisplayOrder(String(products.length + 1));
    }

    function selectProduct(product: DemoProduct) {
        setProductId(product.id);
        setEditingId(product.id);
        setProductName(product.product_name);
        setCategoryName(product.category_name);
        setDescription(product.description);
        setIcon(product.icon);
        setDisplayOrder(String(product.display_order));
        setErrorMessage("");
        setNotice("");
    }

    async function saveProduct(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSaving(true);
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch("/api/admin/catalog-demos", {
                method: editingId ? "PATCH" : "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    id: productId,
                    productName,
                    categoryName,
                    description,
                    icon,
                    displayOrder: Number(displayOrder),
                }),
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể lưu sản phẩm minh họa.",
                );
            }
            setNotice(
                editingId
                    ? "Đã cập nhật sản phẩm minh họa."
                    : "Đã tạo sản phẩm minh họa.",
            );
            resetForm();
            await loadProducts();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể lưu sản phẩm minh họa.",
            );
        } finally {
            setIsSaving(false);
        }
    }

    async function setActive(product: DemoProduct, isActive: boolean) {
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch("/api/admin/catalog-demos", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    id: product.id,
                    isActive,
                }),
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể cập nhật trạng thái.",
                );
            }
            setNotice(
                isActive
                    ? "Đã hiển thị thẻ minh họa."
                    : "Đã gỡ thẻ minh họa khỏi trang chủ.",
            );
            await loadProducts();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể cập nhật trạng thái.",
            );
        }
    }

    async function deleteProduct(product: DemoProduct) {
        if (
            !window.confirm(
                `Xóa vĩnh viễn thẻ minh họa "${product.product_name}"?`,
            )
        ) {
            return;
        }

        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch("/api/admin/catalog-demos", {
                method: "DELETE",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ id: product.id }),
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể xóa sản phẩm minh họa.",
                );
            }
            setNotice("Đã xóa thẻ minh họa; thao tác vẫn được lưu trong audit.");
            await loadProducts();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể xóa sản phẩm minh họa.",
            );
        }
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-6xl">
                <a
                    href="/account"
                    className="text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    ← Trung tâm thành viên
                </a>
                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        SUPER ADMIN
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Sản phẩm minh họa
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Chỉ quản lý nội dung minh họa; không tạo hàng hóa, giá,
                        tồn kho hoặc giao dịch thật.
                    </p>
                </header>

                <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
                    <section className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
                        <h2 className="text-lg font-extrabold text-[#302052]">
                            {editingId
                                ? "Sửa thẻ minh họa"
                                : "Thêm thẻ minh họa"}
                        </h2>
                        <form onSubmit={saveProduct} className="mt-5 grid gap-4">
                            {!editingId && (
                                <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                    Mã thẻ (duy nhất)
                                    <input
                                        required
                                        maxLength={100}
                                        value={productId}
                                        onChange={(event) =>
                                            setProductId(event.target.value)
                                        }
                                        className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                    />
                                </label>
                            )}
                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                Tên
                                <input
                                    required
                                    minLength={2}
                                    maxLength={120}
                                    value={productName}
                                    onChange={(event) =>
                                        setProductName(event.target.value)
                                    }
                                    className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                />
                            </label>
                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                Danh mục
                                <input
                                    required
                                    maxLength={80}
                                    value={categoryName}
                                    onChange={(event) =>
                                        setCategoryName(event.target.value)
                                    }
                                    className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                />
                            </label>
                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                Mô tả
                                <textarea
                                    required
                                    maxLength={500}
                                    rows={3}
                                    value={description}
                                    onChange={(event) =>
                                        setDescription(event.target.value)
                                    }
                                    className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                />
                            </label>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                    Biểu tượng
                                    <input
                                        required
                                        maxLength={16}
                                        value={icon}
                                        onChange={(event) =>
                                            setIcon(event.target.value)
                                        }
                                        className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                    />
                                </label>
                                <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                    Thứ tự
                                    <input
                                        required
                                        type="number"
                                        min="0"
                                        step="1"
                                        value={displayOrder}
                                        onChange={(event) =>
                                            setDisplayOrder(event.target.value)
                                        }
                                        className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                    />
                                </label>
                            </div>
                            {errorMessage && (
                                <p className="text-sm text-red-700" role="alert">
                                    {errorMessage}
                                </p>
                            )}
                            {notice && (
                                <p className="text-sm text-green-700" role="status">
                                    {notice}
                                </p>
                            )}
                            <div className="flex flex-wrap gap-3">
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                                >
                                    {isSaving ? "Đang lưu…" : "Lưu"}
                                </button>
                                {productId && (
                                    <button
                                        type="button"
                                        onClick={resetForm}
                                        className="rounded-full border border-[#DED4EC] px-5 py-2.5 text-sm font-bold text-[#302052]"
                                    >
                                        Hủy sửa
                                    </button>
                                )}
                            </div>
                        </form>
                    </section>

                    <section className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
                        <h2 className="text-lg font-extrabold text-[#302052]">
                            Danh sách thẻ
                        </h2>
                        {isLoading && (
                            <p className="mt-4 text-sm text-[#625D70]" aria-live="polite">
                                Đang tải…
                            </p>
                        )}
                        {!isLoading && products.length === 0 && (
                            <p className="mt-4 text-sm text-[#625D70]">
                                Chưa có thẻ minh họa.
                            </p>
                        )}
                        <ul className="mt-4 divide-y divide-[#EEE8F6]">
                            {products.map((product) => (
                                <li key={product.id} className="py-4">
                                    <div className="flex items-start gap-3">
                                        <span className="text-3xl">{product.icon}</span>
                                        <div className="min-w-0 flex-1">
                                            <h3 className="font-bold text-[#302052]">
                                                {product.product_name}
                                            </h3>
                                            <p className="text-xs text-[#625D70]">
                                                {product.category_name} ·{" "}
                                                {product.is_active
                                                    ? "Hiển thị"
                                                    : "Đã gỡ"}
                                            </p>
                                            <div className="mt-3 flex flex-wrap gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        selectProduct(product)
                                                    }
                                                    className="rounded-full border border-[#DED4EC] px-3 py-1.5 text-xs font-bold text-[#302052]"
                                                >
                                                    Sửa
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void setActive(
                                                            product,
                                                            !product.is_active,
                                                        )
                                                    }
                                                    className="rounded-full border border-[#DED4EC] px-3 py-1.5 text-xs font-bold text-[#302052]"
                                                >
                                                    {product.is_active
                                                        ? "Gỡ khỏi trang chủ"
                                                        : "Hiển thị"}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        void deleteProduct(product)
                                                    }
                                                    className="rounded-full border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700"
                                                >
                                                    Xóa hẳn
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </div>
        </main>
    );
}
