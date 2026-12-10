"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

type ChatMessage = {
    role: "user" | "assistant";
    content: string;
};

type AIChatPanelProps = {
    endpoint: string;
    actorLabel: string;
    assistantTitle: string;
    placeholder: string;
    welcomeMessage: string;
    onStepUpRequired?: () => void;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default function AIChatPanel({
    endpoint,
    actorLabel,
    assistantTitle,
    placeholder,
    welcomeMessage,
    onStepUpRequired,
}: AIChatPanelProps) {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [conversationId, setConversationId] = useState("");
    const [inputMessage, setInputMessage] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const node = scrollRef.current;
        if (node) node.scrollTop = node.scrollHeight;
    }, [messages, isSending]);

    function startNewConversation() {
        if (isSending) return;
        setMessages([]);
        setConversationId("");
        setInputMessage("");
        setErrorMessage("");
    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const message = inputMessage.trim();

        if (!message || isSending || message.length > 12000) return;

        setErrorMessage("");
        setIsSending(true);
        setMessages((current) => [...current, { role: "user", content: message }]);
        setInputMessage("");

        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                cache: "no-store",
                body: JSON.stringify({
                    message,
                    ...(conversationId ? { conversationId } : {}),
                }),
            });

            const data: unknown = await response.json();

            if (
                response.status === 403 &&
                isRecord(data) &&
                data.code === "STEP_UP_REQUIRED_OR_FORBIDDEN"
            ) {
                setMessages((current) => current.slice(0, -1));
                setInputMessage(message);
                onStepUpRequired?.();
                return;
            }

            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                typeof data.message !== "string"
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "AI chưa thể xử lý yêu cầu. Vui lòng thử lại.",
                );
            }

            if (typeof data.conversationId === "string") {
                setConversationId(data.conversationId);
            }

            setMessages((current) => [
                ...current,
                { role: "assistant", content: data.message as string },
            ]);
        } catch (error) {
            setMessages((current) => current.slice(0, -1));
            setInputMessage(message);
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể kết nối với trợ lý AI.",
            );
        } finally {
            setIsSending(false);
        }
    }

    return (
        <section className="mt-6 overflow-hidden rounded-2xl border border-[#E5DFED] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEE9F3] px-5 py-4 sm:px-6">
                <div>
                    <h2 className="font-extrabold text-[#302052]">{assistantTitle}</h2>
                    <p className="mt-1 text-xs text-[#81798D]">
                        Google Gemini · Nội dung trao đổi được lưu trong hệ thống
                    </p>
                </div>
                <button
                    type="button"
                    onClick={startNewConversation}
                    disabled={isSending || (messages.length === 0 && !conversationId)}
                    className="rounded-lg border border-[#D8D0E4] px-3 py-2 text-xs font-bold text-[#60468E] transition hover:bg-[#F7F4FA] disabled:cursor-not-allowed disabled:opacity-40"
                >
                    + Cuộc trò chuyện mới
                </button>
            </div>

            <div
                ref={scrollRef}
                className="h-[420px] space-y-4 overflow-y-auto bg-[#FAF9FC] p-4 sm:h-[500px] sm:p-6"
                aria-live="polite"
                aria-label="Nội dung hội thoại"
            >
                {messages.length === 0 && (
                    <div className="mx-auto flex h-full max-w-lg flex-col items-center justify-center text-center">
                        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EEE8F6] text-2xl">
                            ✦
                        </div>
                        <h3 className="text-base font-extrabold text-[#302052]">
                            Xin chào! Tôi là {assistantTitle}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-[#716A7D]">
                            {welcomeMessage}
                        </p>
                        <p className="mt-4 text-xs text-[#91899D]">
                            Hãy nhập câu hỏi bên dưới để bắt đầu.
                        </p>
                    </div>
                )}

                {messages.map((item, index) => (
                    <div
                        key={`${index}-${item.role}`}
                        className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                        <div
                            className={`max-w-[92%] whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 sm:max-w-[82%] ${
                                item.role === "user"
                                    ? "rounded-br-md bg-[#302052] text-white"
                                    : "rounded-bl-md border border-[#E7E1EE] bg-white text-[#292238] shadow-sm"
                            }`}
                        >
                            <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider opacity-65">
                                {item.role === "user" ? actorLabel : "Gemini"}
                            </p>
                            {item.content}
                        </div>
                    </div>
                ))}

                {isSending && (
                    <div className="flex justify-start">
                        <div className="rounded-2xl rounded-bl-md border border-[#E7E1EE] bg-white px-4 py-3 text-sm text-[#81798D]">
                            <span className="mr-2 inline-block animate-pulse">●</span>
                            Gemini đang suy nghĩ...
                        </div>
                    </div>
                )}
            </div>

            {errorMessage && (
                <p className="mx-4 mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:mx-6" role="alert">
                    {errorMessage}
                </p>
            )}

            <form onSubmit={handleSubmit} className="border-t border-[#EEE9F3] bg-white p-4 sm:p-5">
                <label htmlFor={`ai-chat-${actorLabel}`} className="sr-only">
                    Nhập câu hỏi
                </label>
                <div className="flex items-end gap-2">
                    <textarea
                        id={`ai-chat-${actorLabel}`}
                        value={inputMessage}
                        onChange={(event) => setInputMessage(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === "Enter" && !event.shiftKey) {
                                event.preventDefault();
                                event.currentTarget.form?.requestSubmit();
                            }
                        }}
                        maxLength={12000}
                        rows={2}
                        disabled={isSending}
                        placeholder={placeholder}
                        className="max-h-40 min-h-[52px] flex-1 resize-y rounded-xl border border-[#D8D0E4] px-4 py-3 text-sm leading-6 outline-none transition focus:border-[#60468E] focus:ring-2 focus:ring-[#60468E]/15 disabled:bg-gray-50"
                    />
                    <button
                        type="submit"
                        disabled={isSending || !inputMessage.trim()}
                        className="inline-flex min-h-[52px] items-center justify-center rounded-xl bg-[#302052] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#49316F] disabled:cursor-not-allowed disabled:opacity-45 sm:px-6"
                    >
                        {isSending ? "Đang gửi" : "Gửi"}
                    </button>
                </div>
                <p className="mt-2 text-[11px] leading-5 text-[#91899D]">
                    Enter để gửi · Shift + Enter để xuống dòng · Tối đa 12.000 ký tự
                </p>
            </form>
        </section>
    );
}
