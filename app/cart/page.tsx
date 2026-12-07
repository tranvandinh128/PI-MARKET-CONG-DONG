"use client";

import { useCallback, useEffect, useState } from "react";

interface CartItem {
    id: string;
    product_id: string;
    product_name: string;
    product_slug: string;
    price_vnd: number;
    quantity: number;
    shop_name: string;
    is_available: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isCartItem(value: unknown): value is CartItem {
    if (!isRecord(value)) return false;
    return (
        typeof value.id === "string" &&
        typeof value.product_id === "string" &&
        typeof value.product_name === "string" &&
        typeof value.product_slug === "string" &&
        typeof value.price_vnd === "number" &&
        typeof value.quantity === "number" &&
        typeof value.shop_name === "string" &&
        typeof value.is_available === "boolean"
    );
}

function formatPrice(value: number): string {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(value);
}

export default function CartPage() {
    const [items, setItems] = useState<CartItem[]>([]);
    const [quantities, setQuantities] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [busyItemId, setBusyItemId] = useState<string | null>(null);
    const [errorMessage, setErrorMessage] = useState("");
    const [notice, setNotice] = useState("");

    const loadCart = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");
        try {
            const response = await fetch("/api/cart", {
                method: "GET",
                cache: "no-store",
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !Array.isArray(data.items) ||
                !data.items.every(isCartItem)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải giỏ hàng.",
                );
            }
            setItems(data.items);
            setQuantities(
                Object.fromEntries(
                    data.items.map((item) => [item.id, String(item.quantity)]),
                ),
            );
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải giỏ hàng.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadCart();
    }, [loadCart]);

    async function mutateItem(
        itemId: string,
        method: "PATCH" | "DELETE",
    ) {
        setBusyItemId(itemId);
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch("/api/cart", {
                method,
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(
                    method === "DELETE"
                        ? { itemId }
                        : {
                              itemId,
                              quantity: Number(quantities[itemId]),
                          },
                ),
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
                        : "Không thể cập nhật giỏ hàng.",
                );
            }
            setNotice(
                method === "DELETE"
                    ? "Đã xóa mặt hàng khỏi giỏ."
                    : "Đã cập nhật số lượng.",
            );
            await loadCart();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể cập nhật giỏ hàng.",
            );
        } finally {
            setBusyItemId(null);
        }
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-4xl">
                <a
                    href="/"
                    className="text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    ← Tiếp tục xem sản phẩm
                </a>
                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        PI MARKET CỘNG ĐỒNG
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Giỏ hàng
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Giỏ hàng chỉ lưu lựa chọn của bạn; chưa tạo đơn, giữ tồn
                        kho hay thực hiện thanh toán.
                    </p>
                </header>

                <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                    {isLoading && (
                        <p aria-live="polite" className="text-sm text-[#625D70]">
                            Đang tải giỏ hàng…
                        </p>
                    )}
                    {errorMessage && (
                        <div role="alert">
                            <p className="text-sm text-red-700">{errorMessage}</p>
                            <button
                                type="button"
                                onClick={() => void loadCart()}
                                className="mt-3 text-sm font-bold text-[#302052] underline"
                            >
                                Thử lại
                            </button>
                        </div>
                    )}
                    {!isLoading && !errorMessage && items.length === 0 && (
                        <div className="py-6 text-center">
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Giỏ hàng đang trống
                            </h2>
                            <p className="mt-2 text-sm text-[#625D70]">
                                Chỉ sản phẩm thật đã được duyệt mới có thể thêm
                                vào giỏ.
                            </p>
                            <a
                                href="/"
                                className="mt-5 inline-flex rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white"
                            >
                                Xem sản phẩm
                            </a>
                        </div>
                    )}
                    {items.length > 0 && (
                        <ul className="divide-y divide-[#EEE8F6]">
                            {items.map((item) => (
                                <li key={item.id} className="py-5">
                                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                        <div>
                                            <h2 className="font-extrabold text-[#302052]">
                                                {item.product_name}
                                            </h2>
                                            <p className="mt-1 text-sm text-[#625D70]">
                                                Gian hàng: {item.shop_name}
                                            </p>
                                            <p className="mt-2 text-sm font-bold text-[#8C641F]">
                                                {formatPrice(item.price_vnd)}
                                            </p>
                                            {!item.is_available && (
                                                <p className="mt-2 text-sm font-semibold text-amber-800">
                                                    Sản phẩm hiện không khả dụng;
                                                    vui lòng xóa khỏi giỏ.
                                                </p>
                                            )}
                                        </div>
                                        <div className="flex flex-wrap items-end gap-3">
                                            <label className="grid gap-1 text-xs font-semibold text-[#625D70]">
                                                Số lượng
                                                <input
                                                    type="number"
                                                    min="1"
                                                    step="1"
                                                    inputMode="numeric"
                                                    disabled={
                                                        !item.is_available ||
                                                        busyItemId === item.id
                                                    }
                                                    value={
                                                        quantities[item.id] ??
                                                        String(item.quantity)
                                                    }
                                                    onChange={(event) =>
                                                        setQuantities(
                                                            (current) => ({
                                                                ...current,
                                                                [item.id]:
                                                                    event.target
                                                                        .value,
                                                            }),
                                                        )
                                                    }
                                                    className="w-24 rounded-lg border border-[#DED4EC] px-3 py-2 text-sm text-[#302052] disabled:bg-[#F7F4FA]"
                                                />
                                            </label>
                                            <button
                                                type="button"
                                                disabled={
                                                    !item.is_available ||
                                                    busyItemId === item.id
                                                }
                                                onClick={() =>
                                                    void mutateItem(
                                                        item.id,
                                                        "PATCH",
                                                    )
                                                }
                                                className="rounded-full border border-[#DED4EC] px-4 py-2 text-xs font-bold text-[#302052] disabled:opacity-50"
                                            >
                                                Cập nhật
                                            </button>
                                            <button
                                                type="button"
                                                disabled={busyItemId === item.id}
                                                onClick={() =>
                                                    void mutateItem(
                                                        item.id,
                                                        "DELETE",
                                                    )
                                                }
                                                className="rounded-full border border-red-200 px-4 py-2 text-xs font-bold text-red-700 disabled:opacity-50"
                                            >
                                                Xóa
                                            </button>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                    {notice && (
                        <p className="mt-4 text-sm text-green-700" role="status">
                            {notice}
                        </p>
                    )}
                    {items.length > 0 && (
                        <p className="mt-5 border-t border-[#E5DFED] pt-4 text-sm text-[#625D70]">
                            Chức năng đặt hàng và thanh toán sẽ được bổ sung sau
                            khi hoàn thành chính sách tồn kho, vận chuyển và
                            thanh toán.
                        </p>
                    )}
                </section>
            </div>
        </main>
    );
}
