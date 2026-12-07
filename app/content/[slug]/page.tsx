"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

interface PublishedArticle {
    slug: string;
    title: string;
    excerpt: string;
    body: string;
    published_at: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isPublishedArticle(value: unknown): value is PublishedArticle {
    return (
        isRecord(value) &&
        typeof value.slug === "string" &&
        typeof value.title === "string" &&
        typeof value.excerpt === "string" &&
        typeof value.body === "string" &&
        typeof value.published_at === "string"
    );
}

export default function ContentArticlePage() {
    const params = useParams<{ slug: string }>();
    const slug = params.slug;
    const [article, setArticle] = useState<PublishedArticle | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        let isCurrent = true;

        async function loadArticle() {
            setIsLoading(true);
            setErrorMessage("");
            try {
                const response = await fetch(
                    `/api/content/${encodeURIComponent(slug)}`,
                    {
                        method: "GET",
                        cache: "no-store",
                    },
                );
                const data: unknown = await response.json();
                if (
                    !response.ok ||
                    !isRecord(data) ||
                    data.success !== true ||
                    !isPublishedArticle(data.article)
                ) {
                    throw new Error(
                        isRecord(data) && typeof data.message === "string"
                            ? data.message
                            : "Không tìm thấy nội dung đã xuất bản.",
                    );
                }
                if (isCurrent) setArticle(data.article);
            } catch (error) {
                if (isCurrent) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Không thể tải nội dung.",
                    );
                }
            } finally {
                if (isCurrent) setIsLoading(false);
            }
        }

        if (slug) void loadArticle();
        return () => {
            isCurrent = false;
        };
    }, [slug]);

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <article className="mx-auto max-w-3xl">
                <a
                    href="/content"
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#302052] hover:text-[#8C641F]"
                >
                    <span aria-hidden="true">←</span> Tin tức và thông tin
                </a>
                <section
                    className="mt-6 rounded-3xl border border-[#E5DFED] bg-white p-6 shadow-sm sm:p-10"
                    aria-live="polite"
                >
                    {isLoading && (
                        <p className="text-sm text-[#625D70]">
                            Đang tải nội dung…
                        </p>
                    )}
                    {!isLoading && errorMessage && (
                        <p className="text-sm text-red-700" role="alert">
                            {errorMessage}
                        </p>
                    )}
                    {!isLoading && article && (
                        <>
                            <h1 className="text-2xl font-black text-[#302052] sm:text-3xl">
                                {article.title}
                            </h1>
                            {article.excerpt && (
                                <p className="mt-3 text-base leading-7 text-[#625D70]">
                                    {article.excerpt}
                                </p>
                            )}
                            <p className="mt-4 text-xs text-[#777184]">
                                Xuất bản:{" "}
                                {new Date(article.published_at).toLocaleDateString(
                                    "vi-VN",
                                )}
                            </p>
                            <div className="mt-7 border-t border-[#E5DFED] pt-6">
                                <p className="whitespace-pre-wrap break-words text-sm leading-7 text-[#292238]">
                                    {article.body}
                                </p>
                            </div>
                        </>
                    )}
                </section>
            </article>
        </main>
    );
}
