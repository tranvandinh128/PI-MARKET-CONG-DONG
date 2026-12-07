"use client";

import {
    useCallback,
    useEffect,
    useState,
    type FormEvent,
} from "react";

interface RuntimeGate {
    case_intake_enabled: number;
    case_retention_days: number | null;
    case_retention_approved: number;
}

interface SupportCaseSummary {
    id: string;
    requester_user_id: string | null;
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

type SupportCaseStatusCounts = Record<
    "open" | "in_progress" | "waiting_on_user" | "resolved" | "closed",
    number
>;

const PAGE_SIZE = 50;

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isRuntimeGate(value: unknown): value is RuntimeGate {
    return (
        isRecord(value) &&
        typeof value.case_intake_enabled === "number" &&
        (typeof value.case_retention_days === "number" ||
            value.case_retention_days === null) &&
        typeof value.case_retention_approved === "number"
    );
}

function isCaseSummary(value: unknown): value is SupportCaseSummary {
    return (
        isRecord(value) &&
        typeof value.id === "string" &&
        (typeof value.requester_user_id === "string" ||
            value.requester_user_id === null) &&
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

function isSupportCaseStatusCounts(
    value: unknown,
): value is SupportCaseStatusCounts {
    return (
        isRecord(value) &&
        STATUSES.every(([status]) => typeof value[status] === "number")
    );
}

const STATUSES = [
    ["open", "Mới tiếp nhận"],
    ["in_progress", "Đang xử lý"],
    ["waiting_on_user", "Chờ người dùng"],
    ["resolved", "Đã xử lý"],
    ["closed", "Đã đóng"],
] as const;

export default function AdminSupportCasesPage() {
    const [gate, setGate] = useState<RuntimeGate | null>(null);
    const [intakeEnabled, setIntakeEnabled] = useState(false);
    const [cases, setCases] = useState<SupportCaseSummary[]>([]);
    const [caseTotal, setCaseTotal] = useState(0);
    const [caseStatusCounts, setCaseStatusCounts] =
        useState<SupportCaseStatusCounts | null>(null);
    const [caseOffset, setCaseOffset] = useState(0);
    const [selectedCase, setSelectedCase] =
        useState<SupportCaseDetail | null>(null);
    const [selectedCaseId, setSelectedCaseId] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [statusValue, setStatusValue] = useState("open");
    const [stepUpPassword, setStepUpPassword] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [notice, setNotice] = useState("");

    const loadGate = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");
        try {
            const response = await fetch("/api/admin/support/runtime", {
                cache: "no-store",
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !isRuntimeGate(data.gate)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải trạng thái Support Operations.",
                );
            }
            setGate(data.gate);
            setIntakeEnabled(data.gate.case_intake_enabled === 1);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải trạng thái Support Operations.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadGate();
    }, [loadGate]);

    async function saveRuntimeGate() {
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch("/api/admin/support/runtime", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    caseIntakeEnabled: intakeEnabled,
                    stepUpPassword,
                }),
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !isRuntimeGate(data.gate)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể cập nhật công tắc hỗ trợ.",
                );
            }
            setGate(data.gate);
            setIntakeEnabled(data.gate.case_intake_enabled === 1);
            setStepUpPassword("");
            setNotice("Đã cập nhật công tắc tiếp nhận case.");
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể cập nhật công tắc hỗ trợ.",
            );
        }
    }

    async function loadCases(offset = 0) {
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch("/api/admin/support/cases", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status: statusFilter || null,
                    offset,
                    limit: PAGE_SIZE,
                    stepUpPassword,
                }),
            });
            const data: unknown = await response.json();
            const statusCounts =
                isRecord(data) ? data.statusCounts : undefined;
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !Array.isArray(data.cases) ||
                !data.cases.every(isCaseSummary) ||
                typeof data.total !== "number" ||
                typeof data.offset !== "number" ||
                !isSupportCaseStatusCounts(statusCounts)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải danh sách case.",
                );
            }
            setCases(data.cases);
            setCaseTotal(data.total);
            setCaseOffset(data.offset);
            setCaseStatusCounts(statusCounts);
            setStepUpPassword("");
            setNotice("Đã tải danh sách case; thao tác xem đã được audit.");
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải danh sách case.",
            );
        }
    }

    async function operateOnCase(
        caseId: string,
        action: "view" | "status" | "reply",
        extra: { status?: string; message?: string } = {},
    ): Promise<boolean> {
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch(
                `/api/admin/support/cases/${encodeURIComponent(caseId)}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        action,
                        ...extra,
                        stepUpPassword,
                    }),
                },
            );
            const data: unknown = await response.json();
            const resultCase =
                isRecord(data) ? data.supportCase : undefined;
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !isCaseDetail(resultCase)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể xử lý case.",
                );
            }
            setSelectedCase(resultCase);
            setSelectedCaseId(resultCase.id);
            setStatusValue(resultCase.status);
            setStepUpPassword("");
            if (action !== "view") setNotice("Đã cập nhật case.");
            if (action === "status") {
                setCases((current) =>
                    current.map((currentCase) =>
                        currentCase.id === resultCase.id
                            ? {
                                  ...currentCase,
                                  status: resultCase.status,
                                  closed_at: resultCase.closed_at,
                                  updated_at: resultCase.updated_at,
                              }
                            : currentCase,
                    ),
                );
            }
            return true;
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể xử lý case.",
            );
            return false;
        }
    }

    async function sendAdminReply(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!selectedCase) return;
        const form = event.currentTarget;
        const values = new FormData(form);
        const sent = await operateOnCase(selectedCase.id, "reply", {
            message: String(values.get("message") ?? ""),
        });
        if (sent) form.reset();
    }

    async function changeCaseStatus() {
        if (!selectedCase) return;
        await operateOnCase(selectedCase.id, "status", {
            status: statusValue,
        });
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-6xl">
                <a
                    href="/admin/support"
                    className="text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    ← Chính sách Support Operations
                </a>
                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        KHU VỰC SUPER ADMIN
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Vận hành case hỗ trợ
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Luồng này chỉ xử lý văn bản và trạng thái. Tệp đính
                        kèm, email, AI, phân công theo vai trò, severity và
                        SLA vẫn DISABLED.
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
                        Đang tải trạng thái…
                    </p>
                )}

                {!isLoading && gate && (
                    <>
                        <section className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
                            <strong>
                                Intake:{" "}
                                {gate.case_intake_enabled
                                    ? "ENABLED"
                                    : "DISABLED"}
                                .
                            </strong>{" "}
                            Chỉ tiếp nhận khi retention được duyệt (
                            {gate.case_retention_approved
                                ? `${gate.case_retention_days} ngày`
                                : "chưa duyệt"}
                            ). Mỗi lần thay đổi cần xác thực lại và được audit.
                        </section>
                        <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm">
                            <h2 className="font-bold text-[#302052]">
                                Công tắc tiếp nhận case văn bản
                            </h2>
                            <label className="mt-3 flex items-center gap-3 text-sm">
                                <input
                                    type="checkbox"
                                    checked={intakeEnabled}
                                    onChange={(event) =>
                                        setIntakeEnabled(
                                            event.target.checked,
                                        )
                                    }
                                />
                                Cho phép người dùng đã đăng nhập tạo case mới
                            </label>
                            <div className="mt-4 flex flex-wrap items-end gap-3">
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
                                        maxLength={128}
                                        autoComplete="current-password"
                                        className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                    />
                                </label>
                                <button
                                    type="button"
                                    onClick={() => void saveRuntimeGate()}
                                    className="rounded-xl bg-[#302052] px-5 py-2.5 font-bold text-white"
                                >
                                    Lưu công tắc
                                </button>
                            </div>
                        </section>

                        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(280px,0.8fr)_minmax(0,1.2fr)]">
                            <section className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm">
                                <h2 className="font-bold text-[#302052]">
                                    Danh sách case
                                </h2>
                                <div className="mt-3 space-y-3">
                                    <label className="block text-sm font-bold">
                                        Lọc trạng thái
                                        <select
                                            value={statusFilter}
                                            onChange={(event) =>
                                                {
                                                    setStatusFilter(
                                                        event.target.value,
                                                    );
                                                    setCaseOffset(0);
                                                }
                                            }
                                            className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                        >
                                            <option value="">Tất cả</option>
                                            {STATUSES.map(([value, label]) => (
                                                <option
                                                    key={value}
                                                    value={value}
                                                >
                                                    {label}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="block text-sm font-bold">
                                        Mật khẩu xác thực lại
                                        <input
                                            type="password"
                                            value={stepUpPassword}
                                            onChange={(event) =>
                                                setStepUpPassword(
                                                    event.target.value,
                                                )
                                            }
                                            maxLength={128}
                                            autoComplete="current-password"
                                            className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                        />
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => void loadCases(0)}
                                        className="w-full rounded-xl border border-[#D8D1E2] px-4 py-2 font-bold text-[#302052]"
                                    >
                                        Tải danh sách có xác thực
                                    </button>
                                </div>
                                {caseStatusCounts && (
                                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                                        {STATUSES.map(([status, label]) => (
                                            <div
                                                key={status}
                                                className="rounded-lg bg-[#F7F4FA] p-2"
                                            >
                                                <span className="block text-[#625D70]">
                                                    {label}
                                                </span>
                                                <strong className="text-[#302052]">
                                                    {caseStatusCounts[status]}
                                                </strong>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                <div className="mt-4 space-y-2">
                                    {cases.map((supportCase) => (
                                        <button
                                            key={supportCase.id}
                                            type="button"
                                            onClick={() => {
                                                setSelectedCaseId(
                                                    supportCase.id,
                                                );
                                                setSelectedCase(null);
                                            }}
                                            className={`w-full rounded-xl border p-3 text-left ${
                                                selectedCaseId ===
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
                                                {supportCase.status}
                                            </span>
                                        </button>
                                    ))}
                                    {cases.length === 0 && (
                                        <p className="text-sm text-[#625D70]">
                                            Chưa tải case hoặc không có dữ liệu.
                                        </p>
                                    )}
                                </div>
                                <div className="mt-4 flex items-center justify-between gap-3 text-xs text-[#625D70]">
                                    <button
                                        type="button"
                                        disabled={caseOffset === 0}
                                        onClick={() =>
                                            void loadCases(
                                                Math.max(
                                                    0,
                                                    caseOffset - PAGE_SIZE,
                                                ),
                                            )
                                        }
                                        className="rounded-lg border border-[#D8D1E2] px-3 py-2 font-bold disabled:opacity-50"
                                    >
                                        Trước
                                    </button>
                                    <span>
                                        {caseTotal === 0
                                            ? "0 case"
                                            : `${caseOffset + 1}–${Math.min(
                                                  caseOffset + cases.length,
                                                  caseTotal,
                                              )} / ${caseTotal}`}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={
                                            caseOffset + cases.length >=
                                            caseTotal
                                        }
                                        onClick={() =>
                                            void loadCases(
                                                caseOffset + PAGE_SIZE,
                                            )
                                        }
                                        className="rounded-lg border border-[#D8D1E2] px-3 py-2 font-bold disabled:opacity-50"
                                    >
                                        Sau
                                    </button>
                                </div>
                            </section>

                            <section className="min-h-80 rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-7">
                                {selectedCase ? (
                                    <>
                                        <p className="text-xs font-bold uppercase tracking-wide text-[#8C641F]">
                                            {selectedCase.category} ·{" "}
                                            {selectedCase.status}
                                        </p>
                                        <h2 className="mt-2 text-xl font-extrabold text-[#302052]">
                                            {selectedCase.subject}
                                        </h2>
                                        <p className="mt-1 break-all text-xs text-[#625D70]">
                                            Người gửi:{" "}
                                            {selectedCase.requester_user_id ??
                                                "Tài khoản đã xóa"}
                                        </p>
                                        <div className="mt-4 space-y-3">
                                            {selectedCase.messages.map(
                                                (message) => (
                                                    <article
                                                        key={message.id}
                                                        className="rounded-xl bg-[#F7F4FA] p-4"
                                                    >
                                                        <div className="flex flex-wrap justify-between gap-2 text-xs font-bold text-[#625D70]">
                                                            <span>
                                                                {message.sender_display_name}
                                                                {message.is_staff
                                                                    ? " · Super Admin"
                                                                    : ""}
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
                                        <div className="mt-5 grid gap-3 border-t border-[#E5DFED] pt-5 sm:grid-cols-[1fr_auto]">
                                            <label className="text-sm font-bold">
                                                Trạng thái
                                                <select
                                                    value={statusValue}
                                                    onChange={(event) =>
                                                        setStatusValue(
                                                            event.target.value,
                                                        )
                                                    }
                                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                                >
                                                    {STATUSES.map(
                                                        ([value, label]) => (
                                                            <option
                                                                key={value}
                                                                value={value}
                                                            >
                                                                {label}
                                                            </option>
                                                        ),
                                                    )}
                                                </select>
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void changeCaseStatus()
                                                }
                                                className="self-end rounded-xl bg-[#302052] px-5 py-2 font-bold text-white"
                                            >
                                                Lưu trạng thái
                                            </button>
                                        </div>
                                        <form
                                            onSubmit={(event) =>
                                                void sendAdminReply(event)
                                            }
                                            className="mt-4 space-y-3"
                                        >
                                            <label className="block text-sm font-bold">
                                                Phản hồi người dùng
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
                                                className="rounded-xl border border-[#D8D1E2] px-5 py-2 font-bold text-[#302052]"
                                            >
                                                Gửi phản hồi
                                            </button>
                                        </form>
                                    </>
                                ) : (
                                    <div>
                                        <p className="text-sm text-[#625D70]">
                                            {selectedCaseId
                                                ? "Case đã chọn. Xác thực lại để xem nội dung."
                                                : "Chọn một case để xem nội dung. Mỗi thao tác đọc/ghi cần mật khẩu xác thực lại."}
                                        </p>
                                        <label className="mt-4 block max-w-md text-sm font-bold">
                                            Mật khẩu xác thực lại
                                            <input
                                                type="password"
                                                value={stepUpPassword}
                                                onChange={(event) =>
                                                    setStepUpPassword(
                                                        event.target.value,
                                                    )
                                                }
                                                maxLength={128}
                                                autoComplete="current-password"
                                                className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                            />
                                        </label>
                                        {selectedCaseId && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    void operateOnCase(
                                                        selectedCaseId,
                                                        "view",
                                                    )
                                                }
                                                className="mt-3 rounded-xl bg-[#302052] px-5 py-2 font-bold text-white"
                                            >
                                                Xem case có xác thực
                                            </button>
                                        )}
                                    </div>
                                )}
                            </section>
                        </div>
                    </>
                )}
            </div>
        </main>
    );
}
