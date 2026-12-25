
"use client";

import { useCallback, useEffect, useState } from "react";

interface ProductReview {
    submission_id: string;
    product_id: string;
    seller_user_id: string;
    seller_name: string;
    shop_name: string;
    product_name: string;
    short_description: string | null;
    price_vnd: number;
    pi_pricing_mode: "market_reference" | "seller_fixed" | "both";
    seller_fixed_price_pi: string | null;
    created_at: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isReview(value: unknown): value is ProductReview {
    return (
        isRecord(value) &&
        typeof value.submission_id === "string" &&
        typeof value.product_id === "string" &&
        typeof value.seller_user_id === "string" &&
        typeof value.seller_name === "string" &&
        typeof value.shop_name === "string" &&
        typeof value.product_name === "string" &&
        (typeof value.short_description === "string" ||
            value.short_description === null) &&
        typeof value.price_vnd === "number" &&
        (value.pi_pricing_mode === "market_reference" ||
            value.pi_pricing_mode === "seller_fixed" ||
            value.pi_pricing_mode === "both") &&
        (typeof value.seller_fixed_price_pi === "string" ||
            value.seller_fixed_price_pi === null) &&
        typeof value.created_at === "string"
    );
}

function formatVnd(value: number): string {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0,
    }).format(value);
}

export default function ProductReviewsPage() {
    const [reviews, setReviews] = useState<ProductReview[]>([]);
    const [notes, setNotes] = useState<Record<string, string>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [busySubmissionId, setBusySubmissionId] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [notice, setNotice] = useState("");

    const loadReviews = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");

        try {
            const response = await fetch("/api/admin/products/reviews", {
                method: "GET",
                cache: "no-store",
            });

            const data: unknown = await response.json();

            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !Array.isArray(data.reviews) ||
                !data.reviews.every(isReview)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải hàng chờ sản phẩm.",
                );
            }

            setReviews(data.reviews);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải hàng chờ sản phẩm.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadReviews();
    }, [loadReviews]);

    async function decide(
        review: ProductReview,
        decision: "approved" | "rejected",
    ) {
        const reviewNote = notes[review.submission_id] ?? "";

        if (reviewNote.trim().length < 10) {
            setErrorMessage("Vui lòng nhập lý do xét duyệt tối thiểu 10 ký tự.");
            return;
        }

        const actionLabel =
            decision === "approved" ? "DUYỆT CÔNG KHAI" : "TỪ CHỐI";

        const confirmed = window.confirm(
            `Bạn có chắc chắn muốn ${actionLabel} sản phẩm "${review.product_name}" không?`,
        );

        if (!confirmed) return;

        setBusySubmissionId(review.submission_id);
        setErrorMessage("");
        setNotice("");

        try {
            const response = await fetch("/api/admin/products/reviews", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    submissionId: review.submission_id,
                    decision,
                    reviewNote,
                }),
            });

            const data: unknown = await response.json();

            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể ghi quyết định kiểm duyệt.",
                );
            }

            setNotes((current) => {
                const next = { ...current };
                delete next[review.submission_id];
                return next;
            });

            setNotice(
                decision === "approved"
                    ? "Đã duyệt; thông tin này có thể xuất hiện công khai."
                    : "Đã từ chối đề xuất; người bán có thể chỉnh sửa và gửi lại.",
            );

            await loadReviews();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể ghi quyết định kiểm duyệt.",
            );
        } finally {
            setBusySubmissionId("");
        }
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-5xl">
                <a
                    href="/account"
                    className="text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    ← Trung tâm thành viên
                </a>

                <div className="mt-4">
                    <a href="/admin/products/requests" className="inline-flex rounded-full border border-[#60468E] bg-white px-4 py-2 text-sm font-bold text-[#302052] hover:bg-[#F1ECF8]">
                        Quản lý yêu cầu chỉnh sửa / xóa sản phẩm đã công khai →
                    </a>
                </div>
                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        SUPER ADMIN
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Duyệt thông tin sản phẩm
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Chỉ nội dung được duyệt mới được đưa vào danh mục công
                        khai. Thao tác được thực hiện bằng phiên đăng nhập
                        Super Admin hiện tại và có ghi nhận lý do xét duyệt.
                    </p>
                </header>

                <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm">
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
                </section>

                {isLoading && (
                    <p className="mt-6 text-sm text-[#625D70]" aria-live="polite">
                        Đang tải đề xuất…
                    </p>
                )}

                {!isLoading && reviews.length === 0 && (
                    <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 text-sm text-[#625D70]">
                        Hiện không có đề xuất nào đang chờ duyệt.
                    </section>
                )}

                <ul className="mt-6 grid gap-4">
                    {reviews.map((review) => (
                        <li
                            key={review.submission_id}
                            className="rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-extrabold text-[#302052]">
                                        {review.product_name}
                                    </h2>
                                    <p className="mt-1 text-sm text-[#625D70]">
                                        {review.shop_name} · {review.seller_name}
                                    </p>
                                </div>

                                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                                    Chờ duyệt
                                </span>
                            </div>

                            <p className="mt-4 text-sm leading-6 text-[#51436D]">
                                {review.short_description ||
                                    "Chưa có mô tả ngắn."}
                            </p>

                            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                                <div>
                                    <dt className="text-xs text-[#777184]">
                                        Giá niêm yết VNĐ
                                    </dt>
                                    <dd className="font-bold text-[#302052]">
                                        {formatVnd(review.price_vnd)}
                                    </dd>
                                </div>

                                <div>
                                    <dt className="text-xs text-[#777184]">
                                        Hình thức Pi đề xuất
                                    </dt>
                                    <dd className="font-bold text-[#302052]">
                                        {review.pi_pricing_mode ===
                                        "market_reference"
                                            ? "Tỷ giá toàn hệ thống"
                                            : review.pi_pricing_mode ===
                                                "seller_fixed"
                                              ? "Pi cố định người bán đề xuất"
                                              : "Tham chiếu và Pi cố định"}
                                        {review.seller_fixed_price_pi &&
                                            ` · ${review.seller_fixed_price_pi} Pi`}
                                    </dd>
                                </div>
                            </dl>

                            <label className="mt-4 grid gap-2 text-sm font-semibold text-[#302052]">
                                Lý do xét duyệt (tối thiểu 10 ký tự)
                                <textarea
                                    required
                                    minLength={10}
                                    maxLength={2000}
                                    rows={3}
                                    value={notes[review.submission_id] ?? ""}
                                    onChange={(event) =>
                                        setNotes((current) => ({
                                            ...current,
                                            [review.submission_id]:
                                                event.target.value,
                                        }))
                                    }
                                    className="rounded-xl border border-[#DED4EC] px-4 py-3 font-normal"
                                />
                            </label>

                            <div className="mt-4 flex flex-wrap gap-3">
                                <button
                                    type="button"
                                    disabled={
                                        isLoading ||
                                        busySubmissionId === review.submission_id ||
                                        (notes[review.submission_id] ?? "").trim().length < 10
                                    }
                                    onClick={() =>
                                        void decide(review, "approved")
                                    }
                                    className="rounded-full bg-[#302052] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50"
                                >
                                    {busySubmissionId === review.submission_id
                                        ? "Đang xử lý…"
                                        : "Duyệt công khai"}
                                </button>

                                <button
                                    type="button"
                                    disabled={
                                        isLoading ||
                                        busySubmissionId === review.submission_id ||
                                        (notes[review.submission_id] ?? "").trim().length < 10
                                    }
                                    onClick={() =>
                                        void decide(review, "rejected")
                                    }
                                    className="rounded-full border border-red-200 px-5 py-2.5 text-sm font-bold text-red-700 disabled:opacity-50"
                                >
                                    Từ chối
                                </button>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </main>
    );
}
