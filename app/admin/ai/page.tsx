"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import AIChatPanel from "@/components/ai/ai-chat-panel";

interface AdminAIStatus {
    enabled: boolean;
    code: string;
    message: string;
    provider?: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAdminAIStatus(value: unknown): value is AdminAIStatus {
    return (
        isRecord(value) &&
        value.success === true &&
        typeof value.enabled === "boolean" &&
        typeof value.code === "string" &&
        typeof value.message === "string"
    );
}

export default function AdminAIPage() {
    const [status, setStatus] = useState<AdminAIStatus | null>(null);
    const [errorMessage, setErrorMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [stepUpRequired, setStepUpRequired] = useState(false);
    const [stepUpPassword, setStepUpPassword] = useState("");
    const [isVerifying, setIsVerifying] = useState(false);
    const [verified, setVerified] = useState(false);

    const loadStatus = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");

        try {
            const response = await fetch("/api/admin/ai/status", {
                method: "GET",
                cache: "no-store",
            });
            const data: unknown = await response.json();

            if (
                response.status === 403 &&
                isRecord(data) &&
                data.code === "STEP_UP_REQUIRED_OR_FORBIDDEN"
            ) {
                setStepUpRequired(true);
                setVerified(false);
                setStatus(null);
                return;
            }

            if (
                !isAdminAIStatus(data) ||
                (!response.ok && data.code !== "AI_ADMIN_DISABLED" && data.code !== "GEMINI_REQUIRED")
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải trạng thái AI quản trị.",
                );
            }

            setStatus(data);
            setStepUpRequired(false);
            setVerified(true);
        } catch (error) {
            setErrorMessage(
                error instanceof Error ? error.message : "Không thể tải trạng thái AI quản trị.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadStatus();
    }, [loadStatus]);

    async function handleStepUp(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!stepUpPassword || stepUpPassword.length > 128 || isVerifying) return;

        setIsVerifying(true);
        setErrorMessage("");

        try {
            const response = await fetch("/api/admin/ai/step-up", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                cache: "no-store",
                body: JSON.stringify({ stepUpPassword }),
            });
            const data: unknown = await response.json();

            if (!response.ok || !isRecord(data) || data.success !== true) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Xác thực bảo mật không thành công.",
                );
            }

            setStepUpPassword("");
            setStepUpRequired(false);
            await loadStatus();
        } catch (error) {
            setErrorMessage(
                error instanceof Error ? error.message : "Xác thực bảo mật không thành công.",
            );
        } finally {
            setIsVerifying(false);
        }
    }

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-5xl">
                <a
                    href="/account"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    <span aria-hidden="true">←</span> Trung tâm thành viên
                </a>

                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        TRUNG TÂM QUẢN TRỊ
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Trợ lý AI quản trị
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-white/85">
                        Google Gemini hỗ trợ phân tích, tổng hợp, soạn thảo và đề xuất
                        phương án. Super Admin giữ quyền quyết định cuối cùng.
                        AI không tự thực hiện thao tác quản trị.
                    </p>
                </header>

                <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-6" aria-live="polite">
                    {isLoading && <p className="text-sm text-[#625D70]">Đang kiểm tra quyền Super Admin và Step-up...</p>}

                    {!isLoading && stepUpRequired && !verified && (
                        <div>
                            <h2 className="font-extrabold text-[#302052]">Xác thực bảo mật Super Admin</h2>
                            <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                Nhập lại mật khẩu tài khoản để xác thực quyền sử dụng AI quản trị.
                                Phiên Step-up có hiệu lực trong 10 phút.
                            </p>
                            <form onSubmit={handleStepUp} className="mt-4 flex flex-col gap-3 sm:flex-row">
                                <label className="sr-only" htmlFor="admin-ai-step-up">Mật khẩu tài khoản</label>
                                <input
                                    id="admin-ai-step-up"
                                    type="password"
                                    autoComplete="current-password"
                                    maxLength={128}
                                    required
                                    value={stepUpPassword}
                                    onChange={(event) => setStepUpPassword(event.target.value)}
                                    placeholder="Mật khẩu Super Admin"
                                    className="min-w-0 flex-1 rounded-xl border border-[#D8D0E4] px-4 py-3 text-sm outline-none focus:border-[#60468E] focus:ring-2 focus:ring-[#60468E]/15"
                                />
                                <button
                                    type="submit"
                                    disabled={isVerifying || !stepUpPassword}
                                    className="rounded-xl bg-[#302052] px-5 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isVerifying ? "Đang xác thực..." : "Xác thực"}
                                </button>
                            </form>
                        </div>
                    )}

                    {!isLoading && status && verified && (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-extrabold text-[#302052]">
                                    {status.enabled ? "AI quản trị đã sẵn sàng" : "AI quản trị chưa sẵn sàng"}
                                </h2>
                                <p className="mt-1 text-sm text-[#625D70]">{status.message}</p>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                                status.enabled ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-800"
                            }`}>
                                {status.enabled ? "ĐÃ SẴN SÀNG" : "CHƯA SẴN SÀNG"}
                            </span>
                        </div>
                    )}

                    {!isLoading && errorMessage && (
                        <p className="mt-3 text-sm text-red-700" role="alert">{errorMessage}</p>
                    )}
                </section>

                {!isLoading && status?.enabled && verified && (
                    <AIChatPanel
                        endpoint="/api/admin/ai/chat"
                        actorLabel="Super Admin"
                        assistantTitle="Trợ lý AI quản trị"
                        placeholder="Ví dụ: Hãy phân tích các ưu tiên cần triển khai tiếp theo cho Pi Market..."
                        welcomeMessage="Tôi có thể hỗ trợ Super Admin phân tích, tổng hợp dữ liệu được cung cấp, soạn thảo kế hoạch và đề xuất phương án quản trị."
                        onStepUpRequired={() => { void loadStatus(); }}
                    />
                )}

                <p className="mt-4 text-xs leading-5 text-[#81798D]">
                    Không nhập mật khẩu, mã OTP, API key hoặc dữ liệu bí mật vào hội thoại.
                    Mọi quyết định và thao tác quản trị vẫn do Super Admin trực tiếp thực hiện.
                </p>
            </div>
        </main>
    );
}
