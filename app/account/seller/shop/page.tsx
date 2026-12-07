"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";

interface SellerShop {
    id: string;
    shop_name: string;
    shop_slug: string;
    shop_description: string | null;
    shop_status: string;
    updated_at: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isSellerShop(value: unknown): value is SellerShop {
    if (!isRecord(value)) return false;
    return (
        typeof value.id === "string" &&
        typeof value.shop_name === "string" &&
        typeof value.shop_slug === "string" &&
        (typeof value.shop_description === "string" ||
            value.shop_description === null) &&
        typeof value.shop_status === "string" &&
        typeof value.updated_at === "string"
    );
}

export default function SellerShopPage() {
    const [shop, setShop] = useState<SellerShop | null>(null);
    const [shopName, setShopName] = useState("");
    const [shopDescription, setShopDescription] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const loadShop = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");

        try {
            const response = await fetch("/api/seller/shop", {
                method: "GET",
                cache: "no-store",
            });
            const data: unknown = await response.json();

            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !isSellerShop(data.shop)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải hồ sơ gian hàng.",
                );
            }

            setShop(data.shop);
            setShopName(data.shop.shop_name);
            setShopDescription(data.shop.shop_description ?? "");
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải hồ sơ gian hàng.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadShop();
    }, [loadShop]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSaving(true);
        setErrorMessage("");
        setSuccessMessage("");

        try {
            const response = await fetch("/api/seller/shop", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    shopName,
                    shopDescription,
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
                        : "Không thể lưu hồ sơ gian hàng.",
                );
            }

            setSuccessMessage("Đã cập nhật thông tin công khai của gian hàng.");
            await loadShop();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể lưu hồ sơ gian hàng.",
            );
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-3xl">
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
                        Hồ sơ gian hàng
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Chỉ tên và mô tả công khai được chỉnh sửa tại đây. Thông
                        tin liên hệ và địa chỉ hồ sơ không bị thay đổi.
                    </p>
                </header>

                <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8">
                    {isLoading && (
                        <p className="text-sm text-[#625D70]" aria-live="polite">
                            Đang tải hồ sơ gian hàng…
                        </p>
                    )}

                    {!isLoading && shop && (
                        <form onSubmit={handleSubmit} className="grid gap-5">
                            <div>
                                <p className="text-xs font-semibold text-[#777184]">
                                    Trạng thái gian hàng
                                </p>
                                <p className="mt-1 text-sm font-bold text-[#302052]">
                                    Đang hoạt động
                                </p>
                            </div>

                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                Tên gian hàng
                                <input
                                    required
                                    minLength={2}
                                    maxLength={120}
                                    value={shopName}
                                    onChange={(event) =>
                                        setShopName(event.target.value)
                                    }
                                    className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal outline-none focus:border-[#60468E]"
                                />
                            </label>

                            <label className="grid gap-2 text-sm font-semibold text-[#302052]">
                                Mô tả công khai
                                <textarea
                                    maxLength={1500}
                                    rows={5}
                                    value={shopDescription}
                                    onChange={(event) =>
                                        setShopDescription(event.target.value)
                                    }
                                    className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal outline-none focus:border-[#60468E]"
                                />
                            </label>

                            <p className="text-xs leading-5 text-[#777184]">
                                Đường dẫn gian hàng hiện tại:{" "}
                                <span className="font-semibold">
                                    {shop.shop_slug}
                                </span>
                                . Đường dẫn ổn định và không đổi khi sửa tên.
                            </p>

                            {errorMessage && (
                                <p className="text-sm text-red-700" role="alert">
                                    {errorMessage}
                                </p>
                            )}
                            {successMessage && (
                                <p className="text-sm text-green-700" role="status">
                                    {successMessage}
                                </p>
                            )}

                            <button
                                type="submit"
                                disabled={isSaving}
                                className="w-fit rounded-full bg-[#302052] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#46316D] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isSaving ? "Đang lưu…" : "Lưu hồ sơ"}
                            </button>
                        </form>
                    )}

                    {!isLoading && !shop && (
                        <div role="alert">
                            <p className="text-sm text-red-700">
                                {errorMessage || "Chưa có gian hàng đang hoạt động."}
                            </p>
                            <button
                                type="button"
                                onClick={() => void loadShop()}
                                className="mt-3 text-sm font-bold text-[#302052] underline"
                            >
                                Thử lại
                            </button>
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}
