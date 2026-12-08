"use client";

import { useCallback, useEffect, useState } from "react";

type SellerApplication = {
    id: string;
    user_id: string;
    applicant_name: string;
    phone: string;
    email: string;
    business_type: string;
    business_name: string | null;
    application_status: string;
    submitted_at: string;
    applicant_display_name: string | null;
};

type Decision = "approved" | "rejected";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isApplication(value: unknown): value is SellerApplication {
    if (!isRecord(value)) return false;

    return (
        typeof value.id === "string" &&
        typeof value.user_id === "string" &&
        typeof value.applicant_name === "string" &&
        typeof value.phone === "string" &&
        typeof value.email === "string" &&
        typeof value.business_type === "string" &&
        typeof value.application_status === "string" &&
        typeof value.submitted_at === "string"
    );
}

function formatDate(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat("vi-VN", {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

function businessTypeLabel(value: string): string {
    const labels: Record<string, string> = {
        individual: "Cá nhân",
        household: "Hộ kinh doanh",
        company: "Doanh nghiệp",
    };

    return labels[value] ?? value;
}

export default function SellerApplicationsPage() {
    const [applications, setApplications] = useState<SellerApplication[]>([]);
    const [stepUpPassword, setStepUpPassword] = useState("");
    const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);
    const [submittingId, setSubmittingId] = useState<string | null>(null);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadApplications = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const response = await fetch("/api/admin/seller-applications", {
                method: "GET",
                cache: "no-store",
            });

            const data: unknown = await response.json();

            if (!response.ok) {
                const message =
                    isRecord(data) && typeof data.error === "string"
                        ? data.error
                        : "Không thể tải danh sách hồ sơ người bán.";

                throw new Error(message);
            }

            if (!isRecord(data) || !Array.isArray(data.applications)) {
                throw new Error("Dữ liệu hồ sơ trả về không hợp lệ.");
            }

            setApplications(data.applications.filter(isApplication));
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Đã xảy ra lỗi khi tải hồ sơ.",
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadApplications();
    }, [loadApplications]);

    async function handleDecision(
        applicationId: string,
        decision: Decision,
    ) {
        const note = (reviewNotes[applicationId] ?? "").trim();

        if (!stepUpPassword.trim()) {
            setError("Vui lòng nhập mật khẩu Super Admin để xác nhận.");
            return;
        }

        if (note.length < 10 || note.length > 2000) {
            setError("Nội dung ghi chú phải có từ 10 đến 2.000 ký tự.");
            return;
        }

        const confirmed = window.confirm(
            decision === "approved"
                ? "Anh xác nhận PHÊ DUYỆT hồ sơ đăng ký người bán này?"
                : "Anh xác nhận TỪ CHỐI hồ sơ đăng ký người bán này?",
        );

        if (!confirmed) return;

        setSubmittingId(applicationId);
        setError("");
        setSuccess("");

        try {
            const response = await fetch("/api/admin/seller-applications", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    applicationId,
                    decision,
                    reviewNote: note,
                    stepUpPassword,
                }),
            });

            const data: unknown = await response.json();

            if (!response.ok) {
                const message =
                    isRecord(data) && typeof data.error === "string"
                        ? data.error
                        : "Không thể xử lý hồ sơ.";

                throw new Error(message);
            }

            setSuccess(
                decision === "approved"
                    ? "Đã phê duyệt hồ sơ. Tài khoản đã được cấp quyền người bán."
                    : "Đã từ chối hồ sơ đăng ký người bán.",
            );

            setReviewNotes((previous) => {
                const next = { ...previous };
                delete next[applicationId];
                return next;
            });

            await loadApplications();
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Đã xảy ra lỗi khi xử lý hồ sơ.",
            );
        } finally {
            setSubmittingId(null);
        }
    }

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-800 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-6xl">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="mb-1 text-sm font-semibold text-purple-700">
                            PI MARKET CỘNG ĐỒNG
                        </p>

                        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
                            Xét duyệt hồ sơ người bán
                        </h1>

                        <p className="mt-2 text-sm text-slate-600">
                            Quản lý và phê duyệt các hồ sơ đăng ký trở thành người bán.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => void loadApplications()}
                        disabled={loading}
                        className="rounded-lg border border-purple-200 bg-white px-4 py-2 text-sm font-semibold text-purple-700 hover:bg-purple-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading ? "Đang tải..." : "Làm mới danh sách"}
                    </button>
                </div>

                <section className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <h2 className="font-semibold text-amber-900">
                        Xác thực Super Admin
                    </h2>

                    <p className="mt-1 text-sm text-amber-800">
                        Nhập mật khẩu tài khoản Super Admin để xác nhận thao tác xét duyệt.
                    </p>

                    <div className="mt-3 max-w-md">
                        <input
                            type="password"
                            value={stepUpPassword}
                            onChange={(event) => setStepUpPassword(event.target.value)}
                            autoComplete="current-password"
                            placeholder="Mật khẩu Super Admin"
                            className="w-full rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                        />
                    </div>
                </section>

                {error && (
                    <div
                        role="alert"
                        className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                    >
                        {error}
                    </div>
                )}

                {success && (
                    <div
                        role="status"
                        className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
                    >
                        {success}
                    </div>
                )}

                <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-semibold text-slate-900">
                        Hồ sơ đang chờ xét duyệt
                    </h2>

                    <span className="rounded-full bg-purple-100 px-3 py-1 text-sm font-semibold text-purple-800">
                        {applications.length} hồ sơ
                    </span>
                </div>

                {loading ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                        Đang tải danh sách hồ sơ...
                    </div>
                ) : applications.length === 0 ? (
                    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
                        <p className="font-semibold text-slate-700">
                            Hiện chưa có hồ sơ nào đang chờ xét duyệt.
                        </p>
                        <p className="mt-2 text-sm text-slate-500">
                            Khi có hồ sơ đăng ký người bán mới, hồ sơ sẽ xuất hiện tại đây.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {applications.map((application) => {
                            const note = reviewNotes[application.id] ?? "";
                            const isSubmitting = submittingId === application.id;

                            return (
                                <article
                                    key={application.id}
                                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4">
                                        <div>
                                            <h3 className="text-lg font-bold text-slate-900">
                                                {application.applicant_name}
                                            </h3>

                                            <p className="mt-1 text-xs text-slate-500">
                                                Mã hồ sơ: {application.id}
                                            </p>
                                        </div>

                                        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                                            {application.application_status === "under_review"
                                                ? "Đang xem xét"
                                                : "Chờ xét duyệt"}
                                        </span>
                                    </div>

                                    <div className="grid gap-4 p-5 sm:grid-cols-2">
                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Tên tài khoản
                                            </p>
                                            <p className="mt-1 font-medium">
                                                {application.applicant_display_name || "Chưa cập nhật"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Số điện thoại
                                            </p>
                                            <p className="mt-1 font-medium">
                                                {application.phone}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Email
                                            </p>
                                            <p className="mt-1 break-all font-medium">
                                                {application.email}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Loại hình kinh doanh
                                            </p>
                                            <p className="mt-1 font-medium">
                                                {businessTypeLabel(application.business_type)}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Tên cửa hàng / đơn vị kinh doanh
                                            </p>
                                            <p className="mt-1 font-medium">
                                                {application.business_name || "Chưa cung cấp"}
                                            </p>
                                        </div>

                                        <div>
                                            <p className="text-xs text-slate-500">
                                                Thời gian đăng ký
                                            </p>
                                            <p className="mt-1 font-medium">
                                                {formatDate(application.submitted_at)}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="border-t border-slate-100 px-5 py-4">
                                        <label
                                            htmlFor={`review-note-${application.id}`}
                                            className="mb-2 block text-sm font-semibold text-slate-700"
                                        >
                                            Nội dung xét duyệt
                                        </label>

                                        <textarea
                                            id={`review-note-${application.id}`}
                                            value={note}
                                            onChange={(event) =>
                                                setReviewNotes((previous) => ({
                                                    ...previous,
                                                    [application.id]: event.target.value,
                                                }))
                                            }
                                            rows={3}
                                            maxLength={2000}
                                            placeholder="Nhập nhận xét hoặc lý do phê duyệt/từ chối (tối thiểu 10 ký tự)..."
                                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
                                        />

                                        <div className="mt-1 text-right text-xs text-slate-400">
                                            {note.length}/2000 ký tự
                                        </div>

                                        <div className="mt-4 flex flex-wrap justify-end gap-3">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleDecision(application.id, "rejected")
                                                }
                                                disabled={
                                                    isSubmitting ||
                                                    !stepUpPassword.trim() ||
                                                    note.trim().length < 10
                                                }
                                                className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                {isSubmitting ? "Đang xử lý..." : "Từ chối hồ sơ"}
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void handleDecision(application.id, "approved")
                                                }
                                                disabled={
                                                    isSubmitting ||
                                                    !stepUpPassword.trim() ||
                                                    note.trim().length < 10
                                                }
                                                className="rounded-lg bg-purple-700 px-5 py-2 text-sm font-semibold text-white hover:bg-purple-800 disabled:cursor-not-allowed disabled:opacity-40"
                                            >
                                                {isSubmitting ? "Đang xử lý..." : "Phê duyệt hồ sơ"}
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}

                <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
                    <p className="font-semibold text-slate-800">
                        Lưu ý về quyền người bán
                    </p>
                    <p className="mt-1">
                        Khi phê duyệt, hệ thống cấp quyền người bán cho tài khoản tương ứng.
                        Việc tạo và thiết lập gian hàng là bước riêng, chưa được thực hiện
                        trong chức năng xét duyệt hồ sơ này.
                    </p>
                </div>
            </div>
        </main>
    );
}