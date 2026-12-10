"use client";

import { useEffect, useState } from "react";
import AIChatPanel from "@/components/ai/ai-chat-panel";

interface SellerAIStatus {
    success: true;
    enabled: boolean;
    provider: string | null;
    assistantType: "seller";
    message: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSellerAIStatus(value: unknown): value is SellerAIStatus {
    return (
        isRecord(value) &&
        value.success === true &&
        typeof value.enabled === "boolean" &&
        value.assistantType === "seller" &&
        typeof value.message === "string" &&
        (value.provider === null || typeof value.provider === "string")
    );
}

export default function SellerAIPage() {
    const [status, setStatus] = useState<SellerAIStatus | null>(null);
    const [errorMessage, setErrorMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let isCurrent = true;

        async function loadStatus() {
            try {
                const response = await fetch("/api/seller/ai/status", {
                    method: "GET",
                    cache: "no-store",
                });
                const data: unknown = await response.json();

                if (!response.ok || !isSellerAIStatus(data)) {
                    throw new Error(
                        isRecord(data) && typeof data.message === "string"
                            ? data.message
                            : "Không thể tải trạng thái trợ lý AI.",
                    );
                }

                if (isCurrent) {
                    setStatus(data);
                    setErrorMessage("");
                }
            } catch (error) {
                if (isCurrent) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Không thể tải trạng thái trợ lý AI.",
                    );
                }
            } finally {
                if (isCurrent) setIsLoading(false);
            }
        }

        void loadStatus();
        return () => { isCurrent = false; };
    }, []);

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-5xl">
                <a
                    href="/account/seller/products"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    <span aria-hidden="true">←</span> Sản phẩm của gian hàng
                </a>

                <header className="mt-6 rounded-3xl bg-gradient-to-br from-[#24163D] via-[#302052] to-[#60468E] p-6 text-white shadow-xl sm:p-9">
                    <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#FFF0CC]">
                        TRUNG TÂM NGƯỜI BÁN
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Trợ lý AI người bán
                    </h1>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-white/85">
                        Hỗ trợ viết mô tả sản phẩm, nội dung giới thiệu gian hàng,
                        trả lời khách hàng và gợi ý cách kinh doanh. Người bán luôn
                        kiểm tra và quyết định trước khi lưu hoặc đăng.
                    </p>
                </header>

                <section className="mt-6 rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-6" aria-live="polite">
                    {isLoading && (
                        <p className="text-sm text-[#625D70]">Đang kiểm tra tài khoản và gian hàng...</p>
                    )}

                    {!isLoading && status && (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="font-extrabold text-[#302052]">
                                    {status.enabled ? "Trợ lý AI đã sẵn sàng" : "Trợ lý AI chưa được bật"}
                                </h2>
                                <p className="mt-1 text-sm text-[#625D70]">{status.message}</p>
                            </div>
                            <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                                status.enabled ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-800"
                            }`}>
                                {status.enabled ? "ĐÃ SẴN SÀNG" : "CHƯA BẬT"}
                            </span>
                        </div>
                    )}

                    {!isLoading && errorMessage && (
                        <p className="text-sm text-red-700" role="alert">{errorMessage}</p>
                    )}
                </section>

                {!isLoading && status?.enabled && (
                    <AIChatPanel
                        endpoint="/api/seller/ai/status"
                        actorLabel="Người bán"
                        assistantTitle="Trợ lý AI người bán"
                        placeholder="Ví dụ: Hãy viết mô tả hấp dẫn cho sản phẩm nước mắm truyền thống..."
                        welcomeMessage="Tôi có thể hỗ trợ anh/chị xây dựng nội dung sản phẩm, giới thiệu gian hàng và tư vấn cách chăm sóc khách hàng."
                    />
                )}

                <p className="mt-4 text-xs leading-5 text-[#81798D]">
                    Không nhập mật khẩu, mã OTP, API key hoặc thông tin bí mật vào cuộc trò chuyện.
                    AI chỉ tạo nội dung đề xuất; người bán tự kiểm tra và quyết định.
                </p>
            </div>
        </main>
    );
}
