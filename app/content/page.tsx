"use client";

import { useEffect, useState } from "react";

interface PublishedArticle {
    slug: string;
    title: string;
    excerpt: string;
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
        typeof value.published_at === "string"
    );
}

export default function ContentIndexPage() {
    const [articles, setArticles] = useState<PublishedArticle[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        let isCurrent = true;

        async function loadArticles() {
            try {
                const response = await fetch("/api/content", {
                    method: "GET",
                    cache: "no-store",
                });
                const data: unknown = await response.json();
                if (
                    !response.ok ||
                    !isRecord(data) ||
                    data.success !== true ||
                    !Array.isArray(data.articles) ||
                    !data.articles.every(isPublishedArticle)
                ) {
                    throw new Error(
                        isRecord(data) && typeof data.message === "string"
                            ? data.message
                            : "Không thể tải nội dung đã xuất bản.",
                    );
                }
                if (isCurrent) setArticles(data.articles);
            } catch (error) {
                if (isCurrent) {
                    setErrorMessage(
                        error instanceof Error
                            ? error.message
                            : "Không thể tải nội dung đã xuất bản.",
                    );
                }
            } finally {
                if (isCurrent) setIsLoading(false);
            }
        }

        void loadArticles();
        return () => {
            isCurrent = false;
        };
    }, []);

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
                        PI MARKET CỘNG ĐỒNG
                    </p>
                    <h1 className="mt-3 text-2xl font-black sm:text-3xl">
                        Tin tức và thông tin
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-white/85">
                        Nội dung do quản trị viên có thẩm quyền biên soạn và
                        Super Admin quyết định xuất bản.
                    </p>
                </header>

                <section className="mt-6 space-y-4" aria-live="polite">
                    {isLoading && (
                        <p className="rounded-2xl bg-white p-6 text-sm text-[#625D70]">
                            Đang tải nội dung…
                        </p>
                    )}
                    {!isLoading && errorMessage && (
                        <p
                            className="rounded-2xl bg-white p-6 text-sm text-red-700"
                            role="alert"
                        >
                            {errorMessage}
                        </p>
                    )}
                    {!isLoading &&
                        !errorMessage &&
                        articles.length === 0 && (
                            <p className="rounded-2xl bg-white p-6 text-sm text-[#625D70]">
                                Chưa có nội dung nào được xuất bản.
                            </p>
                        )}
                    {articles.map((article) => (
                        <article
                            key={article.slug}
                            className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-7"
                        >
                            <a
                                href={`/content/${encodeURIComponent(article.slug)}`}
                                className="text-lg font-extrabold text-[#302052] hover:underline"
                            >
                                {article.title}
                            </a>
                            {article.excerpt && (
                                <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                    {article.excerpt}
                                </p>
                            )}
                            <p className="mt-4 text-xs text-[#777184]">
                                Xuất bản:{" "}
                                {new Date(article.published_at).toLocaleDateString(
                                    "vi-VN",
                                )}
                            </p>
                        </article>
                    ))}
                </section>
            </div>
        </main>
    );
}
