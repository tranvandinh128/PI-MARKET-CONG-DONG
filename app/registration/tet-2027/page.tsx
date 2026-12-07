"use client";

import { useEffect, useState, type FormEvent } from "react";

interface PublicCampaign {
    id: string;
    title: string;
    closesAt: string | null;
    retentionDays: number;
    consentVersion: string;
}

interface SubmissionReceipt {
    registrationId: string;
    deleteToken: string;
}

const CAMPAIGN_ID = "fireworks-tet-2027";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isCampaign(value: unknown): value is PublicCampaign {
    return (
        isRecord(value) &&
        value.id === CAMPAIGN_ID &&
        typeof value.title === "string" &&
        (typeof value.closesAt === "string" || value.closesAt === null) &&
        typeof value.retentionDays === "number" &&
        typeof value.consentVersion === "string"
    );
}

export default function FireworksRegistrationPage() {
    const [campaign, setCampaign] = useState<PublicCampaign | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [notice, setNotice] = useState("");
    const [receipt, setReceipt] = useState<SubmissionReceipt | null>(null);
    const [registrationId, setRegistrationId] = useState("");
    const [deleteToken, setDeleteToken] = useState("");

    useEffect(() => {
        let cancelled = false;
        async function loadCampaign() {
            try {
                const response = await fetch(
                    `/api/registration/${CAMPAIGN_ID}`,
                    { cache: "no-store" },
                );
                const data: unknown = await response.json();
                if (
                    !response.ok ||
                    !isRecord(data) ||
                    data.success !== true ||
                    !isCampaign(data.campaign)
                ) {
                    throw new Error(
                        isRecord(data) && typeof data.message === "string"
                            ? data.message
                            : "Chiến dịch đăng ký hiện không mở.",
                    );
                }
                if (!cancelled) setCampaign(data.campaign);
            } catch (error) {
                if (!cancelled) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Không thể tải chiến dịch.",
                    );
                }
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        }
        void loadCampaign();
        return () => {
            cancelled = true;
        };
    }, []);

    async function submitRegistration(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!campaign) return;
        const form = event.currentTarget;
        setIsSubmitting(true);
        setErrorMessage("");
        setNotice("");

        const formData = new FormData(event.currentTarget);
        const quantity = Number(formData.get("quantity"));
        try {
            const response = await fetch(
                `/api/registration/${CAMPAIGN_ID}/submissions`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        fullName: formData.get("fullName"),
                        phone: formData.get("phone"),
                        email: formData.get("email"),
                        province: formData.get("province"),
                        quantity,
                        preferredDeliveryTime: formData.get(
                            "preferredDeliveryTime",
                        ),
                        consent: formData.get("consent") === "on",
                    }),
                },
            );
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                typeof data.registrationId !== "string" ||
                typeof data.deleteToken !== "string"
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể ghi nhận đăng ký.",
                );
            }
            const nextReceipt = {
                registrationId: data.registrationId,
                deleteToken: data.deleteToken,
            };
            setReceipt(nextReceipt);
            setRegistrationId(nextReceipt.registrationId);
            setDeleteToken(nextReceipt.deleteToken);
            setNotice(
                "Đã ghi nhận nhu cầu. Đây không phải đơn hàng và không phát sinh thanh toán.",
            );
            form.reset();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể ghi nhận đăng ký.",
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    async function deleteRegistration(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsDeleting(true);
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch(
                `/api/registration/submissions/${encodeURIComponent(registrationId)}`,
                {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ deleteToken }),
                },
            );
            const data: unknown = await response.json();
            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể xử lý yêu cầu xóa.",
                );
            }
            setReceipt(null);
            setRegistrationId("");
            setDeleteToken("");
            setNotice("Đã xóa hồ sơ đăng ký.");
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể xử lý yêu cầu xóa.",
            );
        } finally {
            setIsDeleting(false);
        }
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-3xl">
                <a
                    href="/"
                    className="text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    ← Trang chủ
                </a>
                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        G14 · GHI NHẬN NHU CẦU
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        {campaign?.title ?? "Đăng ký nhu cầu pháo hoa Tết 2027"}
                    </h1>
                    <p className="mt-3 text-sm leading-6 text-white/85">
                        Biểu mẫu chỉ ghi nhận nhu cầu tham khảo, không tạo đơn
                        hàng, không thu tiền và không yêu cầu địa chỉ đường
                        phố.
                    </p>
                </header>

                {errorMessage && (
                    <p
                        className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                        role="alert"
                    >
                        {errorMessage}
                    </p>
                )}
                {notice && (
                    <p
                        className="mt-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800"
                        role="status"
                    >
                        {notice}
                    </p>
                )}
                {isLoading && (
                    <p className="mt-6 text-sm text-[#625D70]">
                        Đang kiểm tra trạng thái chiến dịch…
                    </p>
                )}
                {!isLoading && campaign && (
                    <form
                        onSubmit={(event) => void submitRegistration(event)}
                        className="mt-6 space-y-4 rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-7"
                    >
                        <div className="grid gap-4 sm:grid-cols-2">
                            <label className="text-sm font-bold">
                                Họ và tên
                                <input
                                    name="fullName"
                                    required
                                    minLength={2}
                                    maxLength={120}
                                    autoComplete="name"
                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                />
                            </label>
                            <label className="text-sm font-bold">
                                Số điện thoại
                                <input
                                    name="phone"
                                    required
                                    inputMode="tel"
                                    minLength={9}
                                    maxLength={20}
                                    autoComplete="tel"
                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                />
                            </label>
                            <label className="text-sm font-bold">
                                Email
                                <input
                                    name="email"
                                    type="email"
                                    required
                                    maxLength={254}
                                    autoComplete="email"
                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                />
                            </label>
                            <label className="text-sm font-bold">
                                Tỉnh/thành phố
                                <input
                                    name="province"
                                    required
                                    minLength={2}
                                    maxLength={100}
                                    autoComplete="address-level1"
                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                />
                            </label>
                            <label className="text-sm font-bold">
                                Số lượng dự kiến
                                <input
                                    name="quantity"
                                    type="number"
                                    required
                                    min={1}
                                    max={100000}
                                    step={1}
                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                />
                            </label>
                            <label className="text-sm font-bold">
                                Thời gian dự kiến
                                <input
                                    name="preferredDeliveryTime"
                                    required
                                    minLength={2}
                                    maxLength={100}
                                    placeholder="Ví dụ: trước Tết 1 tuần"
                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                />
                            </label>
                        </div>
                        <label className="flex items-start gap-3 rounded-xl bg-[#F7F4FA] p-4 text-sm leading-6">
                            <input
                                name="consent"
                                type="checkbox"
                                required
                                className="mt-1"
                            />
                            <span>
                                Tôi đồng ý cung cấp các thông tin trên để ghi
                                nhận nhu cầu cho chiến dịch này. Dữ liệu được
                                giới hạn quyền xem cho Super Admin và dự kiến
                                xóa sau {campaign.retentionDays} ngày kể từ khi
                                chiến dịch đóng. Tôi có thể yêu cầu xóa ngay
                                bằng mã xóa hiển thị sau khi gửi.
                            </span>
                        </label>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full rounded-xl bg-[#302052] px-5 py-3 font-bold text-white hover:bg-[#44306B] disabled:opacity-60"
                        >
                            {isSubmitting ? "Đang gửi…" : "Gửi nhu cầu"}
                        </button>
                    </form>
                )}

                {!isLoading && !campaign && !receipt && (
                    <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6">
                        <h2 className="font-bold text-[#302052]">
                            Chiến dịch chưa mở
                        </h2>
                        <p className="mt-2 text-sm leading-6 text-[#625D70]">
                            Hiện chưa thể gửi đăng ký. Không có đơn hàng hoặc
                            khoản thanh toán nào được tạo.
                        </p>
                    </section>
                )}

                {receipt && (
                    <section className="mt-6 space-y-4 rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-7">
                        <div>
                            <h2 className="font-bold text-[#302052]">
                                Mã hồ sơ đăng ký
                            </h2>
                            <p className="mt-1 break-all rounded-lg bg-[#F7F4FA] p-3 font-mono text-sm">
                                {receipt.registrationId}
                            </p>
                        </div>
                        <div>
                            <h2 className="font-bold text-[#302052]">
                                Mã xóa một lần
                            </h2>
                            <p className="mt-1 break-all rounded-lg bg-[#F7F4FA] p-3 font-mono text-sm">
                                {receipt.deleteToken}
                            </p>
                            <p className="mt-2 text-xs leading-5 text-[#625D70]">
                                Hãy lưu mã này ở nơi riêng tư. Hệ thống chỉ lưu
                                bản băm và không thể khôi phục mã sau khi rời
                                trang.
                            </p>
                        </div>
                    </section>
                )}

                <form
                    onSubmit={(event) => void deleteRegistration(event)}
                    className="mt-6 space-y-3 rounded-2xl border border-[#E5DFED] bg-white p-5"
                >
                    <h2 className="font-bold text-[#302052]">
                        Yêu cầu xóa đăng ký
                    </h2>
                    <p className="text-sm leading-6 text-[#625D70]">
                        Nhập mã hồ sơ và mã xóa đã lưu. Yêu cầu hợp lệ sẽ xóa
                        hồ sơ ngay lập tức.
                    </p>
                    <label className="block text-sm font-bold">
                        Mã hồ sơ
                        <input
                            value={registrationId}
                            onChange={(event) =>
                                setRegistrationId(event.target.value)
                            }
                            required
                            maxLength={128}
                            className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-mono font-normal"
                        />
                    </label>
                    <label className="block text-sm font-bold">
                        Mã xóa
                        <input
                            value={deleteToken}
                            onChange={(event) =>
                                setDeleteToken(event.target.value)
                            }
                            required
                            minLength={64}
                            maxLength={64}
                            className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-mono font-normal"
                        />
                    </label>
                    <button
                        type="submit"
                        disabled={isDeleting}
                        className="rounded-xl border border-red-300 px-5 py-2 font-bold text-red-800 hover:bg-red-50 disabled:opacity-60"
                    >
                        {isDeleting ? "Đang xóa…" : "Xóa hồ sơ"}
                    </button>
                </form>
            </div>
        </main>
    );
}
