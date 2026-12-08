
"use client";

import { useCallback, useEffect, useState } from "react";

interface AdminAIStatus {
    enabled: false;
    code: "AI_ADMIN_DISABLED";
    message: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

function isAdminAIStatus(value: unknown): value is AdminAIStatus {
    return (
        isRecord(value) &&
        value.success === true &&
        value.enabled === false &&
        value.code === "AI_ADMIN_DISABLED" &&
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
                setStatus(null);
                return;
            }

            if (!response.ok || !isAdminAIStatus(data)) {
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
                error instanceof Error
                    ? error.message
                    : "Không thể tải trạng thái AI quản trị.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadStatus();
    }, [loadStatus]);

    async function handleStepUp(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (
            !stepUpPassword ||
            stepUpPassword.length > 128 ||
            isVerifying
        ) {
            return;
        }

        setIsVerifying(true);
        setErrorMessage("");

        try {
            const response = await fetch("/api/admin/ai/step-up", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                cache: "no-store",
                body: JSON.stringify({
                    stepUpPassword,
                }),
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
                error instanceof Error
                    ? error.message
                    : "Xác thực bảo mật không thành công.",
            );
        } finally {
            setIsVerifying(false);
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
                        TRUNG TÂM QUẢN TRỊ
                    </p>

                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Trợ lý AI quản trị
                    </h1>

                    <p className="mt-2 text-sm leading-6 text-white/85">
                        AI chỉ hỗ trợ soạn thảo và đề xuất. Super Admin
                        giữ quyền quyết định cuối cùng; AI không được tự
                        xuất bản hoặc thực hiện hành động quản trị.
                    </p>
                </header>

                <section
                    className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8"
                    aria-live="polite"
                >
                    {isLoading && (
                        <p className="text-sm text-[#625D70]">
                            Đang kiểm tra trạng thái...
                        </p>
                    )}

                    {!isLoading && stepUpRequired && !verified && (
                        <div>
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Xác thực bảo mật Super Admin
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                Vui lòng nhập lại mật khẩu tài khoản để
                                xác thực quyền truy cập AI quản trị.
                                Phiên xác thực có hiệu lực trong 10 phút.
                            </p>

                            <form
                                onSubmit={handleStepUp}
                                className="mt-5 space-y-4"
                            >
                                <div>
                                    <label
                                        htmlFor="step-up-password"
                                        className="mb-2 block text-sm font-bold text-[#302052]"
                                    >
                                        Mật khẩu tài khoản
                                    </label>

                                    <input
                                        id="step-up-password"
                                        type="password"
                                        autoComplete="current-password"
                                        maxLength={128}
                                        required
                                        value={stepUpPassword}
                                        onChange={(event) =>
                                            setStepUpPassword(event.target.value)
                                        }
                                        className="w-full rounded-xl border border-[#D8D0E4] px-4 py-3 text-sm outline-none focus:border-[#60468E] focus:ring-2 focus:ring-[#60468E]/20"
                                        placeholder="Nhập mật khẩu Super Admin"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={
                                        isVerifying ||
                                        stepUpPassword.length === 0
                                    }
                                    className="w-full rounded-xl bg-[#302052] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#49316F] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isVerifying
                                        ? "Đang xác thực..."
                                        : "Xác thực và tiếp tục"}
                                </button>
                            </form>
                        </div>
                    )}

                    {!isLoading && status && verified && (
                        <div role="status">
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Trợ lý AI hiện chưa được bật
                            </h2>

                            <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                {status.message} Chưa có nội dung quản trị
                                nào được gửi đến nhà cung cấp AI.
                            </p>

                            <p className="mt-4 text-xs font-semibold text-amber-700">
                                Phiên xác thực Step-up có thời hạn 10 phút.
                            </p>
                        </div>
                    )}

                    {!isLoading && errorMessage && (
                        <p className="mt-3 text-sm text-red-700" role="alert">
                            {errorMessage}
                        </p>
                    )}
                </section>
            </div>
        </main>
    );
}