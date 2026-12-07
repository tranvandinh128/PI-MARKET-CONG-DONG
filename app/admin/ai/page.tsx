"use client";

import { useEffect, useState } from "react";

interface AdminAIStatus {
    enabled: false;
    code: "AI_ADMIN_DISABLED";
    message: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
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

    useEffect(() => {
        let isCurrent = true;

        async function loadStatus() {
            try {
                const response = await fetch("/api/admin/ai/status", {
                    method: "GET",
                    cache: "no-store",
                });
                const data: unknown = await response.json();

                if (!response.ok || !isAdminAIStatus(data)) {
                    throw new Error(
                        isRecord(data) && typeof data.message === "string"
                            ? data.message
                            : "Không thể tải trạng thái trợ lý AI quản trị.",
                    );
                }

                if (isCurrent) setStatus(data);
            } catch (error) {
                if (isCurrent) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Không thể tải trạng thái trợ lý AI quản trị.",
                    );
                }
            } finally {
                if (isCurrent) setIsLoading(false);
            }
        }

        void loadStatus();

        return () => {
            isCurrent = false;
        };
    }, []);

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
                        AI chỉ được hỗ trợ soạn thảo và đề xuất. Super Admin
                        giữ quyền quyết định cuối cùng; AI không được tự xuất
                        bản hoặc thực hiện hành động quản trị.
                    </p>
                </header>

                <section
                    className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-8"
                    aria-live="polite"
                >
                    {isLoading && (
                        <p className="text-sm text-[#625D70]">
                            Đang kiểm tra trạng thái…
                        </p>
                    )}

                    {!isLoading && status && (
                        <div role="status">
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Trợ lý AI hiện chưa được bật
                            </h2>
                            <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                {status.message} Chưa có nội dung quản trị nào
                                được gửi đến nhà cung cấp AI.
                            </p>
                        </div>
                    )}

                    {!isLoading && errorMessage && (
                        <p className="text-sm text-red-700" role="alert">
                            {errorMessage}
                        </p>
                    )}
                </section>
            </div>
        </main>
    );
}
