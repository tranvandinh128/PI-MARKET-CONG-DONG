"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

type ArticleStatus = "draft" | "published" | "archived";

interface Article {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    body: string;
    status: ArticleStatus;
    revision_number: number;
    has_unpublished_changes: number;
    updated_at: string;
    published_at: string | null;
    archived_at: string | null;
}

interface ArticleRevision {
    id: string;
    revision_number: number;
    slug: string;
    title: string;
    excerpt: string;
    created_by_user_id: string;
    created_at: string;
}

interface ArticleForm {
    slug: string;
    title: string;
    excerpt: string;
    body: string;
}

const EMPTY_FORM: ArticleForm = {
    slug: "",
    title: "",
    excerpt: "",
    body: "",
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function isArticle(value: unknown): value is Article {
    return (
        isRecord(value) &&
        typeof value.id === "string" &&
        typeof value.slug === "string" &&
        typeof value.title === "string" &&
        typeof value.excerpt === "string" &&
        typeof value.body === "string" &&
        (value.status === "draft" ||
            value.status === "published" ||
            value.status === "archived") &&
        typeof value.revision_number === "number" &&
        typeof value.has_unpublished_changes === "number" &&
        typeof value.updated_at === "string" &&
        (typeof value.published_at === "string" ||
            value.published_at === null) &&
        (typeof value.archived_at === "string" || value.archived_at === null)
    );
}

function isRevision(value: unknown): value is ArticleRevision {
    return (
        isRecord(value) &&
        typeof value.id === "string" &&
        typeof value.revision_number === "number" &&
        typeof value.slug === "string" &&
        typeof value.title === "string" &&
        typeof value.excerpt === "string" &&
        typeof value.created_by_user_id === "string" &&
        typeof value.created_at === "string"
    );
}

function statusLabel(status: ArticleStatus): string {
    if (status === "published") return "Đã xuất bản";
    if (status === "archived") return "Đã lưu trữ";
    return "Bản nháp";
}

export default function AdminContentPage() {
    const [articles, setArticles] = useState<Omit<Article, "body">[]>([]);
    const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
    const [revisions, setRevisions] = useState<ArticleRevision[]>([]);
    const [form, setForm] = useState<ArticleForm>(EMPTY_FORM);
    const [stepUpPassword, setStepUpPassword] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isBusy, setIsBusy] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [notice, setNotice] = useState("");

    const loadArticles = useCallback(async () => {
        setIsLoading(true);
        setErrorMessage("");
        try {
            const response = await fetch("/api/admin/content", {
                method: "GET",
                cache: "no-store",
            });
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true ||
                !Array.isArray(data.articles)
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể tải danh sách nội dung.",
                );
            }
            setArticles(
                data.articles.filter(
                    (article): article is Omit<Article, "body"> =>
                        isRecord(article) &&
                        typeof article.id === "string" &&
                        typeof article.slug === "string" &&
                        typeof article.title === "string" &&
                        typeof article.excerpt === "string" &&
                        (article.status === "draft" ||
                            article.status === "published" ||
                            article.status === "archived") &&
                        typeof article.revision_number === "number" &&
                        typeof article.has_unpublished_changes === "number" &&
                        typeof article.updated_at === "string" &&
                        (typeof article.published_at === "string" ||
                            article.published_at === null) &&
                        (typeof article.archived_at === "string" ||
                            article.archived_at === null),
                ),
            );
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải danh sách nội dung.",
            );
        } finally {
            setIsLoading(false);
        }
    }, []);

    const loadArticle = useCallback(async (articleId: string) => {
        setErrorMessage("");
        const response = await fetch(
            `/api/admin/content/${encodeURIComponent(articleId)}`,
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
            !isArticle(data.article) ||
            !Array.isArray(data.revisions) ||
            !data.revisions.every(isRevision)
        ) {
            throw new Error(
                isRecord(data) && typeof data.message === "string"
                    ? data.message
                    : "Không thể tải nội dung và lịch sử phiên bản.",
            );
        }
        setSelectedArticle(data.article);
        setRevisions(data.revisions);
        setForm({
            slug: data.article.slug,
            title: data.article.title,
            excerpt: data.article.excerpt,
            body: data.article.body,
        });
    }, []);

    useEffect(() => {
        void loadArticles();
    }, [loadArticles]);

    function startNewDraft() {
        setSelectedArticle(null);
        setRevisions([]);
        setForm(EMPTY_FORM);
        setErrorMessage("");
        setNotice("");
        setStepUpPassword("");
    }

    async function selectArticle(articleId: string) {
        setNotice("");
        setStepUpPassword("");
        try {
            await loadArticle(articleId);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể tải nội dung.",
            );
        }
    }

    function updateForm<K extends keyof ArticleForm>(
        key: K,
        value: ArticleForm[K],
    ) {
        setForm((current) => ({ ...current, [key]: value }));
    }

    async function saveDraft(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsBusy(true);
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch(
                selectedArticle
                    ? `/api/admin/content/${encodeURIComponent(selectedArticle.id)}`
                    : "/api/admin/content",
                {
                    method: selectedArticle ? "PATCH" : "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(
                        selectedArticle
                            ? {
                                  ...form,
                                  expectedRevision:
                                      selectedArticle.revision_number,
                              }
                            : form,
                    ),
                },
            );
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể lưu bản nháp.",
                );
            }

            const articleId =
                selectedArticle?.id ??
                (typeof data.articleId === "string" ? data.articleId : null);
            if (!articleId) {
                throw new Error("Máy chủ không trả về mã nội dung CMS.");
            }
            setNotice(
                selectedArticle
                    ? "Đã lưu phiên bản nội dung mới."
                    : "Đã tạo bản nháp.",
            );
            await loadArticles();
            await loadArticle(articleId);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể lưu bản nháp.",
            );
        } finally {
            setIsBusy(false);
        }
    }

    async function runSensitiveAction(
        action: "publish" | "archive",
    ) {
        if (!selectedArticle) return;
        setIsBusy(true);
        setErrorMessage("");
        setNotice("");
        try {
            const response = await fetch(
                `/api/admin/content/${encodeURIComponent(selectedArticle.id)}/${action}`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ stepUpPassword }),
                },
            );
            const data: unknown = await response.json();
            if (
                !response.ok ||
                !isRecord(data) ||
                data.success !== true
            ) {
                throw new Error(
                    isRecord(data) && typeof data.message === "string"
                        ? data.message
                        : "Không thể hoàn tất thao tác CMS.",
                );
            }
            setStepUpPassword("");
            setNotice(
                action === "publish"
                    ? "Super Admin đã xuất bản phiên bản hiện tại."
                    : "Nội dung đã được lưu trữ và ẩn khỏi trang công khai.",
            );
            await loadArticles();
            await loadArticle(selectedArticle.id);
        } catch (error) {
            setErrorMessage(
                error instanceof Error
                    ? error.message
                    : "Không thể hoàn tất thao tác CMS.",
            );
        } finally {
            setIsBusy(false);
        }
    }

    const canEdit =
        selectedArticle !== null && selectedArticle.status !== "archived";

    return (
        <main className="min-h-screen bg-[#F7F4FA] px-4 py-8 pb-24 text-[#292238] sm:py-12">
            <div className="mx-auto max-w-6xl">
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
                        Quản lý nội dung CMS
                    </h1>
                    <p className="mt-2 max-w-3xl text-sm leading-6 text-white/85">
                        Nội dung được lưu dưới dạng văn bản thuần. Chỉ Super
                        Admin được quản lý và xuất bản; xuất bản hoặc lưu trữ
                        cần xác thực lại. Các bản đã xuất bản trước đó vẫn được
                        giữ trong lịch sử phiên bản.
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

                <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                    <section className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-6">
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                Nội dung
                            </h2>
                            <button
                                type="button"
                                onClick={startNewDraft}
                                className="rounded-xl bg-[#302052] px-4 py-2 text-sm font-bold text-white hover:bg-[#44336A]"
                            >
                                Tạo bản nháp
                            </button>
                        </div>
                        {isLoading && (
                            <p className="mt-5 text-sm text-[#625D70]">
                                Đang tải danh sách…
                            </p>
                        )}
                        {!isLoading && articles.length === 0 && (
                            <p className="mt-5 text-sm text-[#625D70]">
                                Chưa có nội dung CMS.
                            </p>
                        )}
                        <ul className="mt-4 space-y-2">
                            {articles.map((article) => (
                                <li key={article.id}>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void selectArticle(article.id)
                                        }
                                        className={`w-full rounded-xl border p-4 text-left hover:border-[#8C641F] ${
                                            selectedArticle?.id === article.id
                                                ? "border-[#8C641F] bg-[#FFF9EC]"
                                                : "border-[#E5DFED]"
                                        }`}
                                    >
                                        <span className="block font-bold text-[#302052]">
                                            {article.title}
                                        </span>
                                        <span className="mt-1 flex flex-wrap gap-2 text-xs text-[#625D70]">
                                            <span>
                                                {statusLabel(article.status)}
                                            </span>
                                            <span>
                                                Phiên bản {article.revision_number}
                                            </span>
                                            {article.has_unpublished_changes ===
                                                1 && (
                                                <span className="font-bold text-[#8C641F]">
                                                    Có bản nháp chưa xuất bản
                                                </span>
                                            )}
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>

                    <div className="space-y-6">
                        <section className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-6">
                            <h2 className="text-lg font-extrabold text-[#302052]">
                                {selectedArticle
                                    ? "Chỉnh sửa phiên bản"
                                    : "Tạo bản nháp"}
                            </h2>
                            {selectedArticle && (
                                <p className="mt-2 text-sm text-[#625D70]">
                                    Trạng thái:{" "}
                                    <strong>
                                        {statusLabel(selectedArticle.status)}
                                    </strong>
                                    {selectedArticle.has_unpublished_changes ===
                                        1 &&
                                        " — trang công khai vẫn dùng phiên bản đã xuất bản trước đó."}
                                </p>
                            )}
                            <form
                                className="mt-5 space-y-4"
                                onSubmit={(event) => void saveDraft(event)}
                            >
                                <label className="block text-sm font-bold text-[#302052]">
                                    Đường dẫn (slug)
                                    <input
                                        value={form.slug}
                                        onChange={(event) =>
                                            updateForm("slug", event.target.value)
                                        }
                                        maxLength={100}
                                        pattern="[a-z0-9]+(-[a-z0-9]+)*"
                                        required
                                        disabled={!!selectedArticle && !canEdit}
                                        className="mt-1 w-full rounded-xl border border-[#D8D1E2] px-3 py-2 font-normal text-[#292238] outline-none focus:border-[#60468E]"
                                    />
                                </label>
                                <label className="block text-sm font-bold text-[#302052]">
                                    Tiêu đề
                                    <input
                                        value={form.title}
                                        onChange={(event) =>
                                            updateForm("title", event.target.value)
                                        }
                                        minLength={3}
                                        maxLength={160}
                                        required
                                        disabled={!!selectedArticle && !canEdit}
                                        className="mt-1 w-full rounded-xl border border-[#D8D1E2] px-3 py-2 font-normal text-[#292238] outline-none focus:border-[#60468E]"
                                    />
                                </label>
                                <label className="block text-sm font-bold text-[#302052]">
                                    Mô tả ngắn
                                    <textarea
                                        value={form.excerpt}
                                        onChange={(event) =>
                                            updateForm("excerpt", event.target.value)
                                        }
                                        maxLength={500}
                                        rows={2}
                                        disabled={!!selectedArticle && !canEdit}
                                        className="mt-1 w-full rounded-xl border border-[#D8D1E2] px-3 py-2 font-normal text-[#292238] outline-none focus:border-[#60468E]"
                                    />
                                </label>
                                <label className="block text-sm font-bold text-[#302052]">
                                    Nội dung (văn bản thuần)
                                    <textarea
                                        value={form.body}
                                        onChange={(event) =>
                                            updateForm("body", event.target.value)
                                        }
                                        minLength={20}
                                        maxLength={20000}
                                        rows={10}
                                        required
                                        disabled={!!selectedArticle && !canEdit}
                                        className="mt-1 w-full rounded-xl border border-[#D8D1E2] px-3 py-2 font-normal leading-6 text-[#292238] outline-none focus:border-[#60468E]"
                                    />
                                </label>
                                {(!selectedArticle || canEdit) && (
                                    <button
                                        type="submit"
                                        disabled={isBusy}
                                        className="w-full rounded-xl bg-[#302052] px-4 py-3 text-sm font-extrabold text-white hover:bg-[#44336A] disabled:opacity-60 sm:w-auto"
                                    >
                                        {isBusy
                                            ? "Đang lưu…"
                                            : selectedArticle
                                              ? "Lưu phiên bản mới"
                                              : "Tạo bản nháp"}
                                    </button>
                                )}
                            </form>
                        </section>

                        {selectedArticle && (
                            <>
                                <section className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-6">
                                    <h2 className="text-lg font-extrabold text-[#302052]">
                                        Xem trước văn bản
                                    </h2>
                                    <h3 className="mt-4 text-xl font-bold">
                                        {form.title || "Tiêu đề"}
                                    </h3>
                                    {form.excerpt && (
                                        <p className="mt-2 text-sm leading-6 text-[#625D70]">
                                            {form.excerpt}
                                        </p>
                                    )}
                                    <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7">
                                        {form.body || "Nội dung xem trước"}
                                    </p>
                                </section>

                                <section className="rounded-2xl border border-[#E5DFED] bg-white p-5 shadow-sm sm:p-6">
                                    <h2 className="text-lg font-extrabold text-[#302052]">
                                        Lịch sử phiên bản
                                    </h2>
                                    <ol className="mt-3 space-y-2">
                                        {revisions.map((revision) => (
                                            <li
                                                key={revision.id}
                                                className="rounded-xl bg-[#F7F4FA] p-3 text-sm"
                                            >
                                                <strong>
                                                    Phiên bản{" "}
                                                    {revision.revision_number}
                                                </strong>
                                                <span className="ml-2 text-[#625D70]">
                                                    {revision.title} ·{" "}
                                                    {new Date(
                                                        revision.created_at,
                                                    ).toLocaleString("vi-VN")}
                                                </span>
                                            </li>
                                        ))}
                                    </ol>
                                    <label className="mt-5 block text-sm font-bold text-[#302052]">
                                        Mật khẩu xác thực lại
                                        <input
                                            type="password"
                                            autoComplete="current-password"
                                            value={stepUpPassword}
                                            onChange={(event) =>
                                                setStepUpPassword(
                                                    event.target.value,
                                                )
                                            }
                                            maxLength={128}
                                            className="mt-1 w-full rounded-xl border border-[#D8D1E2] px-3 py-2 font-normal text-[#292238] outline-none focus:border-[#60468E]"
                                        />
                                    </label>
                                    <div className="mt-4 flex flex-wrap gap-3">
                                        <button
                                            type="button"
                                            disabled={
                                                isBusy ||
                                                !stepUpPassword ||
                                                selectedArticle.status ===
                                                    "archived"
                                            }
                                            onClick={() =>
                                                void runSensitiveAction("publish")
                                            }
                                            className="rounded-xl bg-[#17663B] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                                        >
                                            Xuất bản phiên bản hiện tại
                                        </button>
                                        <button
                                            type="button"
                                            disabled={
                                                isBusy ||
                                                !stepUpPassword ||
                                                selectedArticle.status ===
                                                    "archived"
                                            }
                                            onClick={() =>
                                                void runSensitiveAction("archive")
                                            }
                                            className="rounded-xl border border-red-300 px-4 py-2 text-sm font-bold text-red-700 disabled:opacity-50"
                                        >
                                            Lưu trữ và ẩn công khai
                                        </button>
                                    </div>
                                </section>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}
