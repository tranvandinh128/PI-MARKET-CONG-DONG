"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

interface SupportPolicy {
    id: number;
    case_retention_days: number | null;
    case_retention_policy: string;
    case_retention_approved: number;
    severity_sla_policy: string;
    severity_sla_approved: number;
    assignment_policy: string;
    assignment_approved: number;
    attachment_policy: string;
    attachment_approved: number;
    email_policy: string;
    email_approved: number;
    ai_policy: string;
    ai_approved: number;
    updated_by_user_id: string | null;
    updated_at: string;
    operations_enabled: 0;
}

interface PolicyVersion {
    id: string;
    version_number: number;
    case_retention_days: number | null;
    case_retention_approved: number;
    severity_sla_approved: number;
    assignment_approved: number;
    attachment_approved: number;
    email_approved: number;
    ai_approved: number;
    changed_by_user_id: string;
    created_at: string;
}

interface PolicyForm {
    caseRetentionDays: string;
    caseRetentionPolicy: string;
    caseRetentionApproved: boolean;
    severitySlaPolicy: string;
    severitySlaApproved: boolean;
    assignmentPolicy: string;
    assignmentApproved: boolean;
    attachmentPolicy: string;
    attachmentApproved: boolean;
    emailPolicy: string;
    emailApproved: boolean;
    aiPolicy: string;
    aiApproved: boolean;
}

const EMPTY_FORM: PolicyForm = {
    caseRetentionDays: "",
    caseRetentionPolicy: "",
    caseRetentionApproved: false,
    severitySlaPolicy: "",
    severitySlaApproved: false,
    assignmentPolicy: "",
    assignmentApproved: false,
    attachmentPolicy: "",
    attachmentApproved: false,
    emailPolicy: "",
    emailApproved: false,
    aiPolicy: "",
    aiApproved: false,
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isPolicy(value: unknown): value is SupportPolicy {
    return (
        isRecord(value) &&
        value.id === 1 &&
        (typeof value.case_retention_days === "number" ||
            value.case_retention_days === null) &&
        typeof value.case_retention_policy === "string" &&
        typeof value.case_retention_approved === "number" &&
        typeof value.severity_sla_policy === "string" &&
        typeof value.severity_sla_approved === "number" &&
        typeof value.assignment_policy === "string" &&
        typeof value.assignment_approved === "number" &&
        typeof value.attachment_policy === "string" &&
        typeof value.attachment_approved === "number" &&
        typeof value.email_policy === "string" &&
        typeof value.email_approved === "number" &&
        typeof value.ai_policy === "string" &&
        typeof value.ai_approved === "number" &&
        (typeof value.updated_by_user_id === "string" ||
            value.updated_by_user_id === null) &&
        typeof value.updated_at === "string" &&
        value.operations_enabled === 0
    );
}

function isVersion(value: unknown): value is PolicyVersion {
    return (
        isRecord(value) &&
        typeof value.id === "string" &&
        typeof value.version_number === "number" &&
        (typeof value.case_retention_days === "number" ||
            value.case_retention_days === null) &&
        typeof value.case_retention_approved === "number" &&
        typeof value.severity_sla_approved === "number" &&
        typeof value.assignment_approved === "number" &&
        typeof value.attachment_approved === "number" &&
        typeof value.email_approved === "number" &&
        typeof value.ai_approved === "number" &&
        typeof value.changed_by_user_id === "string" &&
        typeof value.created_at === "string"
    );
}

function formFromPolicy(policy: SupportPolicy): PolicyForm {
    return {
        caseRetentionDays:
            policy.case_retention_days === null
                ? ""
                : String(policy.case_retention_days),
        caseRetentionPolicy: policy.case_retention_policy,
        caseRetentionApproved: policy.case_retention_approved === 1,
        severitySlaPolicy: policy.severity_sla_policy,
        severitySlaApproved: policy.severity_sla_approved === 1,
        assignmentPolicy: policy.assignment_policy,
        assignmentApproved: policy.assignment_approved === 1,
        attachmentPolicy: policy.attachment_policy,
        attachmentApproved: policy.attachment_approved === 1,
        emailPolicy: policy.email_policy,
        emailApproved: policy.email_approved === 1,
        aiPolicy: policy.ai_policy,
        aiApproved: policy.ai_approved === 1,
    };
}

export default function AdminSupportPolicyPage() {
    const [policy, setPolicy] = useState<SupportPolicy | null>(null);
    const [versions, setVersions] = useState<PolicyVersion[]>([]);
    const [form, setForm] = useState<PolicyForm>(EMPTY_FORM);
    const [stepUpPassword, setStepUpPassword] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [notice, setNotice] = useState("");

    const loadPolicy = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");
        try {
            const response = await fetch("/api/admin/support/policy", {
                method: "GET",
                cache: "no-store",
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !isPolicy(data.policy) ||
                !Array.isArray(data.versions) ||
                !data.versions.every(isVersion)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải chính sách hỗ trợ.",
                );
            }
            setPolicy(data.policy);
            setVersions(data.versions);
            setForm(formFromPolicy(data.policy));
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải chính sách hỗ trợ.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadPolicy();
    }, [loadPolicy]);

    function updateForm<K extends keyof PolicyForm>(
        key: K,
        value: PolicyForm[K],
    ) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    async function savePolicy(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSaving(true);
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch("/api/admin/support/policy", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    caseRetentionDays:
                        form.caseRetentionDays === ""
                            ? null
                            : Number(form.caseRetentionDays),
                    caseRetentionPolicy: form.caseRetentionPolicy,
                    caseRetentionApproved: form.caseRetentionApproved,
                    severitySlaPolicy: form.severitySlaPolicy,
                    severitySlaApproved: form.severitySlaApproved,
                    assignmentPolicy: form.assignmentPolicy,
                    assignmentApproved: form.assignmentApproved,
                    attachmentPolicy: form.attachmentPolicy,
                    attachmentApproved: form.attachmentApproved,
                    emailPolicy: form.emailPolicy,
                    emailApproved: form.emailApproved,
                    aiPolicy: form.aiPolicy,
                    aiApproved: form.aiApproved,
                    stepUpPassword,
                }),
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !isPolicy(data.policy)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể lưu chính sách hỗ trợ.",
                );
            }
            setPolicy(data.policy);
            setForm(formFromPolicy(data.policy));
            setStepUpPassword("");
            setNotice(
                "Đã lưu phiên bản chính sách. Công tắc intake văn bản được quản lý riêng; các tích hợp vẫn DISABLED.",
            );
            await loadPolicy();
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể lưu chính sách hỗ trợ.",
            );
        } finally {
            setIsSaving(false);
        }
    }

    function policySection(
        title: string,
        textKey:
            | "caseRetentionPolicy"
            | "severitySlaPolicy"
            | "assignmentPolicy"
            | "attachmentPolicy"
            | "emailPolicy"
            | "aiPolicy",
        approvedKey:
            | "caseRetentionApproved"
            | "severitySlaApproved"
            | "assignmentApproved"
            | "attachmentApproved"
            | "emailApproved"
            | "aiApproved",
        placeholder: string,
    ) {
        return (
            <section className="rounded-xl border border-[#E5DFED] p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-bold text-[#302052]">{title}</h3>
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={form[approvedKey]}
                            onChange={(event) =>
                                updateForm(approvedKey, event.target.checked)
                            }
                        />
                        Super Admin đã duyệt chính sách
                    </label>
                </div>
                <textarea
                    value={form[textKey]}
                    onChange={(event) =>
                        updateForm(textKey, event.target.value)
                    }
                    maxLength={5000}
                    rows={3}
                    placeholder={placeholder}
                    className="mt-3 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 text-sm outline-none focus:border-[#60468E]"
                />
            </section>
        );
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-4xl">
                <a
                    href="/"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    <span aria-hidden="true">←</span> Trang chủ
                </a>
                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        KHU VỰC SUPER ADMIN
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Chính sách Support Operations
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Trang này lưu hồ sơ chính sách đã soạn/duyệt. Tiếp nhận
                        case văn bản chỉ được bật riêng bởi Super Admin sau khi
                        retention đã được duyệt.
                    </p>
                </header>

                <section className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-950">
                    <strong>
                        Phê duyệt chính sách không tự bật runtime.
                    </strong>{" "}
                    Super Admin quản lý công tắc tiếp nhận riêng. Luồng hiện
                    tại chỉ hỗ trợ case văn bản; attachment, email, AI, phân
                    công theo vai trò, severity và SLA vẫn DISABLED.
                    Retention đã duyệt được áp dụng bởi tác vụ purge theo lịch.
                </section>
                <a
                    href="/admin/support/cases"
                    className="mt-5 inline-flex rounded-xl bg-[#302052] px-5 py-3 text-sm font-bold text-white hover:bg-[#44306B]"
                >
                    Mở công tắc và danh sách case
                </a>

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
                        Đang tải chính sách…
                    </p>
                )}
                {!isLoading && policy && (
                    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(240px,0.6fr)]">
                        <form
                            onSubmit={(event) => void savePolicy(event)}
                            className="space-y-4 rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-6"
                        >
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Hồ sơ chính sách chờ duyệt
                            </h2>
                            <label className="block text-sm font-bold text-[#302052]">
                                Số ngày lưu case sau khi đóng
                                <input
                                    type="number"
                                    min={1}
                                    value={form.caseRetentionDays}
                                    onChange={(event) =>
                                        updateForm(
                                            "caseRetentionDays",
                                            event.target.value,
                                        )
                                    }
                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                />
                            </label>
                            {policySection(
                                "Retention và yêu cầu xóa",
                                "caseRetentionPolicy",
                                "caseRetentionApproved",
                                "Ghi rõ case đang mở, thời hạn, yêu cầu xóa/ẩn danh và ngoại lệ pháp lý.",
                            )}
                            {policySection(
                                "Severity và SLA",
                                "severitySlaPolicy",
                                "severitySlaApproved",
                                "Ghi các mức severity và thời hạn phản hồi/xử lý đã được duyệt.",
                            )}
                            {policySection(
                                "Phân công và quyền truy cập",
                                "assignmentPolicy",
                                "assignmentApproved",
                                "Ghi vai trò, phạm vi dữ liệu, quy tắc nhận/giao case.",
                            )}
                            {policySection(
                                "Tệp đính kèm",
                                "attachmentPolicy",
                                "attachmentApproved",
                                "Ghi private storage, định dạng, giới hạn, quét và retention.",
                            )}
                            {policySection(
                                "Email và cảnh báo",
                                "emailPolicy",
                                "emailApproved",
                                "Ghi recipients, lịch, acknowledgement và giới hạn retry; không nhập secret.",
                            )}
                            {policySection(
                                "AI hỗ trợ",
                                "aiPolicy",
                                "aiApproved",
                                "Ghi loại dữ liệu được gửi, provider được duyệt, retention và giới hạn AI; Super Admin giữ quyết định cuối.",
                            )}
                            <label className="block text-sm font-bold text-[#302052]">
                                Mật khẩu xác thực lại
                                <input
                                    type="password"
                                    autoComplete="current-password"
                                    value={stepUpPassword}
                                    onChange={(event) =>
                                        setStepUpPassword(event.target.value)
                                    }
                                    maxLength={128}
                                    required
                                    className="mt-1 w-full rounded-lg border border-[#D8D1E2] px-3 py-2 font-normal"
                                />
                            </label>
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="w-full rounded-xl bg-[#302052] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#44336A] disabled:opacity-60 sm:w-auto"
                            >
                                {isSaving
                                    ? "Đang lưu…"
                                    : "Lưu hồ sơ chính sách"}
                            </button>
                        </form>

                        <aside className="space-y-4">
                            <section className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm">
                                <h2 className="font-extrabold text-[#302052]">
                                    Trạng thái duyệt
                                </h2>
                                <ul className="mt-3 space-y-2 text-sm">
                                    {[
                                        ["Retention", policy.case_retention_approved],
                                        ["Severity / SLA", policy.severity_sla_approved],
                                        ["Phân công", policy.assignment_approved],
                                        ["Tệp đính kèm", policy.attachment_approved],
                                        ["Email / cảnh báo", policy.email_approved],
                                        ["AI", policy.ai_approved],
                                    ].map(([label, approved]) => (
                                        <li
                                            key={String(label)}
                                            className="flex justify-between gap-3"
                                        >
                                            <span>{label}</span>
                                            <strong>
                                                {approved === 1
                                                    ? "Đã duyệt"
                                                    : "Chờ duyệt"}
                                            </strong>
                                        </li>
                                    ))}
                                </ul>
                                <p className="mt-4 text-xs leading-5 text-[#625D70]">
                                    Được cập nhật: {policy.updated_at}
                                </p>
                            </section>
                            <section className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm">
                                <h2 className="font-extrabold text-[#302052]">
                                    Lịch sử policy
                                </h2>
                                {versions.length === 0 ? (
                                    <p className="mt-3 text-sm text-[#625D70]">
                                        Chưa có phiên bản được lưu.
                                    </p>
                                ) : (
                                    <ol className="mt-3 space-y-2">
                                        {versions.map((version) => (
                                            <li
                                                key={version.id}
                                                className="rounded-lg bg-[#F7F4FA] p-3 text-sm"
                                            >
                                                <strong>
                                                    Phiên bản{" "}
                                                    {version.version_number}
                                                </strong>
                                                <p className="mt-1 text-xs text-[#625D70]">
                                                    {version.created_at} ·{" "}
                                                    {version.changed_by_user_id}
                                                </p>
                                            </li>
                                        ))}
                                    </ol>
                                )}
                            </section>
                        </aside>
                    </div>
                )}
            </div>
        </main>
    );
}
