"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

interface SupportCaseSummary {
    id: string;
    category: string;
    subject: string;
    status: string;
    created_at: string;
    updated_at: string;
    closed_at: string | null;
}

interface SupportCaseMessage {
    id: string;
    sender_display_name: string;
    is_staff: number;
    body: string;
    created_at: string;
}

interface SupportCaseDetail extends SupportCaseSummary {
    messages: SupportCaseMessage[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isCaseSummary(value: unknown): value is SupportCaseSummary {
    return (
        isRecord(value) &&
        typeof value.id === "string" &&
        typeof value.category === "string" &&
        typeof value.subject === "string" &&
        typeof value.status === "string" &&
        typeof value.created_at === "string" &&
        typeof value.updated_at === "string" &&
        (typeof value.closed_at === "string" || value.closed_at === null)
    );
}

function isCaseDetail(value: unknown): value is SupportCaseDetail {
    return (
        isRecord(value) &&
        isCaseSummary(value) &&
        Array.isArray(value.messages) &&
        value.messages.every(
            (message: unknown) =>
                isRecord(message) &&
                typeof message.id === "string" &&
                typeof message.sender_display_name === "string" &&
                typeof message.is_staff === "number" &&
                typeof message.body === "string" &&
                typeof message.created_at === "string",
        )
    );
}

const STATUS_LABELS: Record<string, string> = {
    open: "Mới tiếp nhận",
    in_progress: "Đang xử lý",
    waiting_on_user: "Chờ bạn phản hồi",
    resolved: "Đã xử lý",
    closed: "Đã đóng",
};

export default function SupportPage() {
    const [cases, setCases] = useState<SupportCaseSummary[]>([]);
    const [selectedCase, setSelectedCase] =
        useState<SupportCaseDetail | null>(null);
    const [intakeEnabled, setIntakeEnabled] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSending, setIsSending] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [notice, setNotice] = useState("");

    const loadCases = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");
        try {
            const response = await fetch("/api/support/cases", {
                cache: "no-store",
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !Array.isArray(data.cases) ||
                !data.cases.every(isCaseSummary) ||
                typeof data.intakeEnabled !== "boolean"
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải yêu cầu hỗ trợ.",
                );
            }
            setCases(data.cases);
            setIntakeEnabled(data.intakeEnabled);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải yêu cầu hỗ trợ.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadCases();
    }, [loadCases]);

    async function openCase(caseId: string) {
        setErrorMessage("");
        try {
            const response = await fetch(
                `/api/support/cases/${encodeURIComponent(caseId)}`,
                { cache: "no-store" },
            );
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !isCaseDetail(data.supportCase)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải nội dung case.",
                );
            }
            setSelectedCase(data.supportCase);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải nội dung case.",
            );
        }
    }

    async function createCase(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSubmitting(true);
        setErrorMessage("");
        setNotice("");
        const form = event.currentTarget;
        const values = new FormData(form);
        try {
            const response = await fetch("/api/support/cases", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    category: values.get("category"),
                    subject: values.get("subject"),
                    message: values.get("message"),
                }),
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                typeof data.caseId !== "string"
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể gửi yêu cầu hỗ trợ.",
                );
            }
            form.reset();
            setNotice("Đã tạo yêu cầu hỗ trợ.");
            await loadCases();
            await openCase(data.caseId);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể gửi yêu cầu hỗ trợ.",
            );
        } finally {
            setIsSubmitting(false);
        }
    }

    async function sendMessage(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selectedCase) return;
        setIsSending(true);
        setErrorMessage("");
        const form = event.currentTarget;
        const values = new FormData(form);
        try {
            const response = await fetch(
                `/api/support/cases/${encodeURIComponent(selectedCase.id)}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        message: values.get("message"),
                    }),
                },
            );
            const data: unknown = await response.json();
            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể gửi phản hồi.",
                );
            }
            form.reset();
            await openCase(selectedCase.id);
            await loadCases();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể gửi phản hồi.",
            );
        } finally {
            setIsSending(false);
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
                        SUPPORT OPERATIONS · G15
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Yêu cầu hỗ trợ
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Hỗ trợ hiện dùng nội dung văn bản trong tài khoản. Không
                        gửi mật khẩu, mã xác minh hoặc thông tin thanh toán đầy
                        đủ.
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
                        Đang tải yêu cầu hỗ trợ…
                    </p>
                )}

                {!isLoading && (
                    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]">
                        <div className="space-y-6">
                            <section className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm">
                                <h2 className="font-bold text-[#302052]">
                                    Tạo yêu cầu
                                </h2>
                                {intakeEnabled ? (
                                    <form
                                        onSubmit={(event) =>
                                            void createCase(event)
                                        }
                                        className="mt-4 space-y-3"
                                    >
                                        <label className="block text-sm font-bold">
                                            Nhóm hỗ trợ
                                            <input
                                                name="category"
                                                required
                                                minLength={2}
                                                maxLength={64}
                                                placeholder="Ví dụ: tài khoản, đơn hàng"
                                                className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                            />
                                        </label>
                                        <label className="block text-sm font-bold">
                                            Tiêu đề
                                            <input
                                                name="subject"
                                                required
                                                minLength={5}
                                                maxLength={160}
                                                className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                            />
                                        </label>
                                        <label className="block text-sm font-bold">
                                            Nội dung
                                            <textarea
                                                name="message"
                                                required
                                                minLength={1}
                                                maxLength={4000}
                                                rows={5}
                                                className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                            />
                                        </label>
                                        <button
                                            type="submit"
                                            disabled={isSubmitting}
                                            className="w-full rounded-xl bg-[#302052] px-5 py-3 font-bold text-white disabled:opacity-60"
                                        >
                                            {isSubmitting
                                                ? "Đang gửi…"
                                                : "Gửi yêu cầu"}
                                        </button>
                                    </form>
                                ) : (
                                    <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm leading-6 text-amber-950">
                                        Tiếp nhận case mới hiện chưa được bật.
                                        Bạn vẫn có thể xem và phản hồi các case
                                        đang mở.
                                    </p>
                                )}
                            </section>

                            <section className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm">
                                <h2 className="font-bold text-[#302052]">
                                    Yêu cầu của tôi
                                </h2>
                                <div className="mt-3 space-y-2">
                                    {cases.map((supportCase) => (
                                        <button
                                            key={supportCase.id}
                                            type="button"
                                            onClick={() =>
                                                void openCase(supportCase.id)
                                            }
                                            className={`w-full rounded-xl border p-3 text-left ${
                                                selectedCase?.id ===
                                                supportCase.id
                                                    ? "border-[#60468E] bg-[#F7F4FA]"
                                                    : "border-[#E5DFED]"
                                            }`}
                                        >
                                            <span className="block font-bold text-[#302052]">
                                                {supportCase.subject}
                                            </span>
                                            <span className="mt-1 block text-xs text-[#625D70]">
                                                {supportCase.category} ·{" "}
                                                {STATUS_LABELS[
                                                    supportCase.status
                                                ] ?? supportCase.status}
                                            </span>
                                        </button>
                                    ))}
                                    {cases.length === 0 && (
                                        <p className="text-sm text-[#625D70]">
                                            Chưa có yêu cầu hỗ trợ.
                                        </p>
                                    )}
                                </div>
                            </section>
                        </div>

                        <section className="min-h-80 rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-7">
                            {selectedCase ? (
                                <>
                                    <div className="border-b border-[#E5DFED] pb-4">
                                        <p className="text-xs font-bold uppercase tracking-wide text-[#8C641F]">
                                            {selectedCase.category} ·{" "}
                                            {STATUS_LABELS[
                                                selectedCase.status
                                            ] ?? selectedCase.status}
                                        </p>
                                        <h2 className="mt-2 text-xl font-extrabold text-[#302052]">
                                            {selectedCase.subject}
                                        </h2>
                                    </div>
                                    <div className="mt-4 space-y-3">
                                        {selectedCase.messages.map(
                                            (message) => (
                                                <article
                                                    key={message.id}
                                                    className={`rounded-xl p-4 ${
                                                        message.is_staff
                                                            ? "bg-[#F1EDF7]"
                                                            : "bg-[#F7F4FA]"
                                                    }`}
                                                >
                                                    <div className="flex flex-wrap justify-between gap-2 text-xs font-bold text-[#625D70]">
                                                        <span>
                                                            {message.is_staff
                                                                ? "Đội hỗ trợ"
                                                                : "Bạn"}
                                                        </span>
                                                        <time>
                                                            {message.created_at}
                                                        </time>
                                                    </div>
                                                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6">
                                                        {message.body}
                                                    </p>
                                                </article>
                                            ),
                                        )}
                                    </div>
                                    {selectedCase.status !== "closed" && (
                                        <form
                                            onSubmit={(event) =>
                                                void sendMessage(event)
                                            }
                                            className="mt-5 space-y-3 border-t border-[#E5DFED] pt-5"
                                        >
                                            <label className="block text-sm font-bold">
                                                Phản hồi
                                                <textarea
                                                    name="message"
                                                    required
                                                    maxLength={4000}
                                                    rows={4}
                                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                                />
                                            </label>
                                            <button
                                                type="submit"
                                                disabled={isSending}
                                                className="rounded-xl bg-[#302052] px-5 py-2 font-bold text-white disabled:opacity-60"
                                            >
                                                {isSending
                                                    ? "Đang gửi…"
                                                    : "Gửi phản hồi"}
                                            </button>
                                        </form>
                                    )}
                                </>
                            ) : (
                                <p className="text-sm text-[#625D70]">
                                    Chọn một yêu cầu để xem trao đổi.
                                </p>
                            )}
                        </section>
                    </div>
                )}
            </div>
        </main>
    );
}
