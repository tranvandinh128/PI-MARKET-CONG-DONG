"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

interface Campaign {
    id: string;
    title: string;
    status: "draft" | "open" | "closed";
    opens_at: string | null;
    closes_at: string | null;
    closed_at: string | null;
    retention_days: number;
}

interface RegistrationRecord {
    id: string;
    full_name: string;
    phone: string;
    email: string;
    province: string;
    quantity: number;
    preferred_delivery_time: string;
    consent_version: string;
    consent_at: string;
    created_at: string;
}

interface CampaignForm {
    status: Campaign["status"];
    opensAt: string;
    closesAt: string;
    retentionDays: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isCampaign(value: unknown): value is Campaign {
    return (
        isRecord(value) &&
        typeof value.id === "string" &&
        typeof value.title === "string" &&
        (value.status === "draft" ||
            value.status === "open" ||
            value.status === "closed") &&
        (typeof value.opens_at === "string" || value.opens_at === null) &&
        (typeof value.closes_at === "string" || value.closes_at === null) &&
        (typeof value.closed_at === "string" || value.closed_at === null) &&
        typeof value.retention_days === "number"
    );
}

function isRegistrationRecord(value: unknown): value is RegistrationRecord {
    return (
        isRecord(value) &&
        typeof value.id === "string" &&
        typeof value.full_name === "string" &&
        typeof value.phone === "string" &&
        typeof value.email === "string" &&
        typeof value.province === "string" &&
        typeof value.quantity === "number" &&
        typeof value.preferred_delivery_time === "string" &&
        typeof value.consent_version === "string" &&
        typeof value.consent_at === "string" &&
        typeof value.created_at === "string"
    );
}

function toLocalDateTime(value: string | null): string {
    if (!value) return "";
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "";
    const localDate = new Date(
        date.getTime() - date.getTimezoneOffset() * 60000,
    );
    return localDate.toISOString().slice(0, 16);
}

function formFromCampaign(campaign: Campaign): CampaignForm {
    return {
        status: campaign.status,
        opensAt: toLocalDateTime(campaign.opens_at),
        closesAt: toLocalDateTime(campaign.closes_at),
        retentionDays: String(campaign.retention_days),
    };
}

export default function AdminRegistrationPage() {
    const [campaign, setCampaign] = useState<Campaign | null>(null);
    const [form, setForm] = useState<CampaignForm>({
        status: "draft",
        opensAt: "",
        closesAt: "",
        retentionDays: "30",
    });
    const [records, setRecords] = useState<RegistrationRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [offset, setOffset] = useState(0);
    const [stepUpPassword, setStepUpPassword] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [notice, setNotice] = useState("");

    const loadCampaign = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");
        try {
            const response = await fetch(
                "/api/admin/registration/campaign",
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
                        : "Không thể tải chiến dịch.",
                );
            }
            setCampaign(data.campaign);
            setForm(formFromCampaign(data.campaign));
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải chiến dịch.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadCampaign();
    }, [loadCampaign]);

    async function saveCampaign(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSaving(true);
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch(
                "/api/admin/registration/campaign",
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        status: form.status,
                        opensAt: form.opensAt
                            ? new Date(form.opensAt).toISOString()
                            : null,
                        closesAt: form.closesAt
                            ? new Date(form.closesAt).toISOString()
                            : null,
                        retentionDays: Number(form.retentionDays),
                        stepUpPassword,
                    }),
                },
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
                        : "Không thể cập nhật chiến dịch.",
                );
            }
            setCampaign(data.campaign);
            setForm(formFromCampaign(data.campaign));
            setStepUpPassword("");
            setNotice("Đã lưu cấu hình chiến dịch.");
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể cập nhật chiến dịch.",
            );
        } finally {
            setIsSaving(false);
        }
    }

    async function loadRecords(nextOffset = 0) {
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch(
                "/api/admin/registration/registrations",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        format: "json",
                        offset: nextOffset,
                        limit: 100,
                        stepUpPassword,
                    }),
                },
            );
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !Array.isArray(data.records) ||
                !data.records.every(isRegistrationRecord) ||
                typeof data.total !== "number"
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải dữ liệu đăng ký.",
                );
            }
            setRecords(data.records);
            setTotal(data.total);
            setOffset(nextOffset);
            setStepUpPassword("");
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải dữ liệu đăng ký.",
            );
        }
    }

    async function exportRecords() {
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch(
                "/api/admin/registration/registrations",
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        format: "csv",
                        offset,
                        limit: 500,
                        stepUpPassword,
                    }),
                },
            );
            if (!response.ok) {
                const data: unknown = await response.json();
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể xuất dữ liệu đăng ký.",
                );
            }
            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = objectUrl;
            link.download = `registration-export-${offset + 1}-${offset + 500}.csv`;
            link.click();
            window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
            setStepUpPassword("");
            setNotice("Đã xuất trang dữ liệu hiện tại.");
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể xuất dữ liệu đăng ký.",
            );
        }
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-6xl">
                <a
                    href="/"
                    className="text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    ← Trang chủ
                </a>
                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        KHU VỰC SUPER ADMIN
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Quản lý đăng ký nhu cầu G14
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Chỉ Super Admin được quản lý chiến dịch và xem/xuất
                        thông tin cá nhân. Mọi lần truy cập dữ liệu đều được
                        ghi audit; xem/xuất yêu cầu xác thực lại.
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
                        Đang tải chiến dịch…
                    </p>
                )}
                {!isLoading && campaign && (
                    <>
                        <form
                            onSubmit={(event) => void saveCampaign(event)}
                            className="mt-6 space-y-4 rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-7"
                        >
                            <div>
                                <h2 className="text-lg font-extrabold text-[#302052]">
                                    {campaign.title}
                                </h2>
                                <p className="mt-1 text-sm text-[#625D70]">
                                    Trạng thái hiện tại:{" "}
                                    <strong>{campaign.status}</strong>
                                </p>
                            </div>
                            <label className="block text-sm font-bold">
                                Trạng thái chiến dịch
                                <select
                                    value={form.status}
                                    onChange={(event) =>
                                        setForm((current) => ({
                                            ...current,
                                            status: event.target
                                                .value as Campaign["status"],
                                        }))
                                    }
                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                >
                                    <option value="draft">Bản nháp</option>
                                    <option value="open">Mở đăng ký</option>
                                    <option value="closed">Đóng</option>
                                </select>
                            </label>
                            <div className="grid gap-4 sm:grid-cols-3">
                                <label className="text-sm font-bold">
                                    Thời điểm mở
                                    <input
                                        type="datetime-local"
                                        value={form.opensAt}
                                        onChange={(event) =>
                                            setForm((current) => ({
                                                ...current,
                                                opensAt: event.target.value,
                                            }))
                                        }
                                        className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                    />
                                </label>
                                <label className="text-sm font-bold">
                                    Thời điểm đóng
                                    <input
                                        type="datetime-local"
                                        value={form.closesAt}
                                        onChange={(event) =>
                                            setForm((current) => ({
                                                ...current,
                                                closesAt: event.target.value,
                                            }))
                                        }
                                        className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                    />
                                </label>
                                <label className="text-sm font-bold">
                                    Lưu sau khi đóng (ngày)
                                    <input
                                        type="number"
                                        min={1}
                                        required
                                        value={form.retentionDays}
                                        onChange={(event) =>
                                            setForm((current) => ({
                                                ...current,
                                                retentionDays:
                                                    event.target.value,
                                            }))
                                        }
                                        className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                    />
                                </label>
                            </div>
                            <label className="block max-w-md text-sm font-bold">
                                Mật khẩu xác thực lại
                                <input
                                    type="password"
                                    value={stepUpPassword}
                                    onChange={(event) =>
                                        setStepUpPassword(event.target.value)
                                    }
                                    autoComplete="current-password"
                                    maxLength={128}
                                    required
                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                />
                            </label>
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="rounded-xl bg-[#302052] px-5 py-3 font-bold text-white hover:bg-[#44306B] disabled:opacity-60"
                            >
                                {isSaving
                                    ? "Đang lưu…"
                                    : "Lưu cấu hình chiến dịch"}
                            </button>
                        </form>

                        <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-7">
                            <div className="flex flex-wrap items-end justify-between gap-4">
                                <div>
                                    <h2 className="text-lg font-extrabold text-[#302052]">
                                        Hồ sơ đăng ký
                                    </h2>
                                    <p className="mt-1 text-sm text-[#625D70]">
                                        Tổng số: {total}. Hiển thị tối đa 100
                                        hồ sơ mỗi trang.
                                    </p>
                                </div>
                                <label className="min-w-60 text-sm font-bold">
                                    Mật khẩu xác thực lại
                                    <input
                                        type="password"
                                        value={stepUpPassword}
                                        onChange={(event) =>
                                            setStepUpPassword(
                                                event.target.value,
                                            )
                                        }
                                        autoComplete="current-password"
                                        maxLength={128}
                                        className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                    />
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => void loadRecords(0)}
                                        className="rounded-lg border border-[#D8D1E2] px-4 py-2 text-sm font-bold text-[#302052]"
                                    >
                                        Tải danh sách
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => void exportRecords()}
                                        className="rounded-lg border border-[#D8D1E2] px-4 py-2 text-sm font-bold text-[#302052]"
                                    >
                                        Xuất trang CSV
                                    </button>
                                </div>
                            </div>
                            <div className="mt-4 overflow-x-auto">
                                <table className="min-w-full text-left text-sm">
                                    <thead className="bg-[#F7F4FA] text-[#302052]">
                                        <tr>
                                            <th className="p-3">Họ tên</th>
                                            <th className="p-3">Liên hệ</th>
                                            <th className="p-3">Tỉnh/thành</th>
                                            <th className="p-3">Số lượng</th>
                                            <th className="p-3">Thời gian</th>
                                            <th className="p-3">Tạo lúc</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {records.map((record) => (
                                            <tr
                                                key={record.id}
                                                className="border-t border-[#E5DFED]"
                                            >
                                                <td className="p-3">
                                                    {record.full_name}
                                                </td>
                                                <td className="p-3">
                                                    <div>{record.phone}</div>
                                                    <div>{record.email}</div>
                                                </td>
                                                <td className="p-3">
                                                    {record.province}
                                                </td>
                                                <td className="p-3">
                                                    {record.quantity}
                                                </td>
                                                <td className="p-3">
                                                    {record.preferred_delivery_time}
                                                </td>
                                                <td className="p-3">
                                                    {record.created_at}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                                {records.length === 0 && (
                                    <p className="p-4 text-sm text-[#625D70]">
                                        Chưa có dữ liệu tải lên.
                                    </p>
                                )}
                            </div>
                            <div className="mt-4 flex items-center justify-between">
                                <button
                                    type="button"
                                    disabled={offset === 0}
                                    onClick={() =>
                                        void loadRecords(
                                            Math.max(0, offset - 100),
                                        )
                                    }
                                    className="rounded-lg border border-[#D8D1E2] px-4 py-2 text-sm font-bold disabled:opacity-50"
                                >
                                    Trang trước
                                </button>
                                <span className="text-xs text-[#625D70]">
                                    {total === 0
                                        ? "0 hồ sơ"
                                        : `${offset + 1}–${Math.min(
                                              offset + records.length,
                                              total,
                                          )} / ${total}`}
                                </span>
                                <button
                                    type="button"
                                    disabled={offset + records.length >= total}
                                    onClick={() =>
                                        void loadRecords(offset + 100)
                                    }
                                    className="rounded-lg border border-[#D8D1E2] px-4 py-2 text-sm font-bold disabled:opacity-50"
                                >
                                    Trang sau
                                </button>
                            </div>
                        </section>
                    </>
                )}
            </div>
        </main>
    );
}
