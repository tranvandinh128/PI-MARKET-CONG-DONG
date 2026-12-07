export type CmsArticleStatus = "draft" | "published" | "archived";

export interface CmsArticleInput {
    slug: string;
    title: string;
    excerpt: string;
    body: string;
}

export interface CmsArticleSummary {
    id: string;
    slug: string;
    title: string;
    excerpt: string;
    status: CmsArticleStatus;
    revision_number: number;
    has_unpublished_changes: number;
    updated_at: string;
    published_at: string | null;
    archived_at: string | null;
}

export interface CmsArticleDetail extends CmsArticleSummary {
    body: string;
}

export interface CmsArticleRevision {
    id: string;
    revision_number: number;
    slug: string;
    title: string;
    excerpt: string;
    created_by_user_id: string;
    created_at: string;
}

export interface PublishedCmsArticle {
    slug: string;
    title: string;
    excerpt: string;
    body: string;
    published_at: string;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

interface CurrentArticleRecord {
    status: CmsArticleStatus;
    current_revision_id: string;
    revision_number: number;
}

export class CmsArticleError extends Error {
    readonly code:
        | "invalid_input"
        | "not_found"
        | "revision_conflict"
        | "archived"
        | "slug_conflict";

    constructor(
        code: CmsArticleError["code"],
        message: string,
    ) {
        super(message);
        this.name = "CmsArticleError";
        this.code = code;
    }
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function normalizeInput(input: CmsArticleInput): CmsArticleInput {
    const slug = input.slug.trim();
    const title = input.title.trim();
    const excerpt = input.excerpt.trim();
    const body = input.body.trim();

    if (
        slug.length < 3 ||
        slug.length > 100 ||
        !SLUG_PATTERN.test(slug) ||
        title.length < 3 ||
        title.length > 160 ||
        excerpt.length > 500 ||
        body.length < 20 ||
        body.length > 20000 ||
        body.includes("\0")
    ) {
        throw new CmsArticleError(
            "invalid_input",
            "Slug, tiêu đề, mô tả hoặc nội dung không hợp lệ.",
        );
    }

    return { slug, title, excerpt, body };
}

function validateId(id: string): void {
    if (
        typeof id !== "string" ||
        id.length === 0 ||
        id.length > 128 ||
        id !== id.trim()
    ) {
        throw new CmsArticleError(
            "invalid_input",
            "Mã nội dung không hợp lệ.",
        );
    }
}

export async function listCmsArticles(
    db: D1Database,
): Promise<CmsArticleSummary[]> {
    const result = await db
        .prepare(
            `SELECT article.id, current.slug, current.title, current.excerpt,
                    article.status, current.revision_number,
                    CASE
                        WHEN publication.revision_id IS NOT NULL
                         AND publication.revision_id <> current.id
                        THEN 1 ELSE 0
                    END AS has_unpublished_changes,
                    article.updated_at, publication.published_at,
                    article.archived_at
             FROM cms_articles article
             JOIN cms_article_revisions current
               ON current.id = article.current_revision_id
             LEFT JOIN cms_published_articles publication
               ON publication.article_id = article.id
             ORDER BY article.updated_at DESC, article.id
             LIMIT 100`,
        )
        .all<CmsArticleSummary>();

    return result.results;
}

export async function getCmsArticle(
    db: D1Database,
    articleId: string,
): Promise<CmsArticleDetail | null> {
    validateId(articleId);
    return db
        .prepare(
            `SELECT article.id, current.slug, current.title, current.excerpt,
                    current.body, article.status, current.revision_number,
                    CASE
                        WHEN publication.revision_id IS NOT NULL
                         AND publication.revision_id <> current.id
                        THEN 1 ELSE 0
                    END AS has_unpublished_changes,
                    article.updated_at, publication.published_at,
                    article.archived_at
             FROM cms_articles article
             JOIN cms_article_revisions current
               ON current.id = article.current_revision_id
             LEFT JOIN cms_published_articles publication
               ON publication.article_id = article.id
             WHERE article.id = ?`,
        )
        .bind(articleId)
        .first<CmsArticleDetail>();
}

export async function listCmsArticleRevisions(
    db: D1Database,
    articleId: string,
): Promise<CmsArticleRevision[]> {
    validateId(articleId);
    const result = await db
        .prepare(
            `SELECT id, revision_number, slug, title, excerpt,
                    created_by_user_id, created_at
             FROM cms_article_revisions
             WHERE article_id = ?
             ORDER BY revision_number DESC`,
        )
        .bind(articleId)
        .all<CmsArticleRevision>();
    return result.results;
}

export async function listPublishedCmsArticles(
    db: D1Database,
): Promise<Omit<PublishedCmsArticle, "body">[]> {
    const result = await db
        .prepare(
            `SELECT revision.slug, revision.title, revision.excerpt,
                    publication.published_at
             FROM cms_published_articles publication
             JOIN cms_articles article
               ON article.id = publication.article_id
              AND article.status = 'published'
             JOIN cms_article_revisions revision
               ON revision.id = publication.revision_id
             ORDER BY publication.published_at DESC, publication.article_id
             LIMIT 50`,
        )
        .all<Omit<PublishedCmsArticle, "body">>();
    return result.results;
}

export async function getPublishedCmsArticle(
    db: D1Database,
    slug: string,
): Promise<PublishedCmsArticle | null> {
    if (
        typeof slug !== "string" ||
        slug.length < 3 ||
        slug.length > 100 ||
        !SLUG_PATTERN.test(slug)
    ) {
        return null;
    }

    return db
        .prepare(
            `SELECT revision.slug, revision.title, revision.excerpt,
                    revision.body, publication.published_at
             FROM cms_published_articles publication
             JOIN cms_articles article
               ON article.id = publication.article_id
              AND article.status = 'published'
             JOIN cms_article_revisions revision
               ON revision.id = publication.revision_id
             WHERE publication.slug = ?
             LIMIT 1`,
        )
        .bind(slug)
        .first<PublishedCmsArticle>();
}

export async function createCmsArticle(
    db: D1Database,
    actorUserId: string,
    input: CmsArticleInput,
): Promise<string> {
    const content = normalizeInput(input);
    const articleId = crypto.randomUUID();
    const revisionId = crypto.randomUUID();
    const results = await db.batch([
        db
            .prepare(
                `INSERT INTO cms_articles (
                    id, status, created_by_user_id, updated_by_user_id
                 ) VALUES (?, 'draft', ?, ?)`,
            )
            .bind(articleId, actorUserId, actorUserId),
        db
            .prepare(
                `INSERT INTO cms_article_revisions (
                    id, article_id, revision_number, base_revision_id,
                    slug, title, excerpt, body, created_by_user_id
                 ) VALUES (?, ?, 1, NULL, ?, ?, ?, ?, ?)`,
            )
            .bind(
                revisionId,
                articleId,
                content.slug,
                content.title,
                content.excerpt,
                content.body,
                actorUserId,
            ),
        db
            .prepare(
                `UPDATE cms_articles
                 SET current_revision_id = ?,
                     updated_by_user_id = ?,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = ?
                   AND current_revision_id IS NULL`,
            )
            .bind(revisionId, actorUserId, articleId),
    ]);

    if (
        results.length !== 3 ||
        results.some((result) => result.meta.changes !== 1)
    ) {
        throw new Error("CMS draft creation was not committed completely.");
    }
    return articleId;
}

export async function updateCmsArticle(
    db: D1Database,
    actorUserId: string,
    articleId: string,
    expectedRevision: number,
    input: CmsArticleInput,
): Promise<void> {
    validateId(articleId);
    const content = normalizeInput(input);
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 1) {
        throw new CmsArticleError(
            "invalid_input",
            "Phiên bản nội dung không hợp lệ.",
        );
    }

    const current = await db
        .prepare(
            `SELECT article.status, article.current_revision_id,
                    revision.revision_number
             FROM cms_articles article
             JOIN cms_article_revisions revision
               ON revision.id = article.current_revision_id
             WHERE article.id = ?`,
        )
        .bind(articleId)
        .first<CurrentArticleRecord>();

    if (!current) {
        throw new CmsArticleError(
            "not_found",
            "Không tìm thấy nội dung CMS.",
        );
    }
    if (current.status === "archived") {
        throw new CmsArticleError(
            "archived",
            "Nội dung đã lưu trữ và không thể chỉnh sửa.",
        );
    }
    if (current.revision_number !== expectedRevision) {
        throw new CmsArticleError(
            "revision_conflict",
            "Nội dung đã được cập nhật. Hãy tải lại trước khi chỉnh sửa.",
        );
    }

    const revisionId = crypto.randomUUID();
    const results = await db.batch([
        db
            .prepare(
                `INSERT INTO cms_article_revisions (
                    id, article_id, revision_number, base_revision_id,
                    slug, title, excerpt, body, created_by_user_id
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            )
            .bind(
                revisionId,
                articleId,
                current.revision_number + 1,
                current.current_revision_id,
                content.slug,
                content.title,
                content.excerpt,
                content.body,
                actorUserId,
            ),
        db
            .prepare(
                `UPDATE cms_articles
                 SET current_revision_id = ?,
                     updated_by_user_id = ?,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = ?
                   AND current_revision_id = ?`,
            )
            .bind(
                revisionId,
                actorUserId,
                articleId,
                current.current_revision_id,
            ),
    ]);

    if (
        results.length !== 2 ||
        results.some((result) => result.meta.changes !== 1)
    ) {
        throw new CmsArticleError(
            "revision_conflict",
            "Nội dung đã được cập nhật. Hãy tải lại trước khi chỉnh sửa.",
        );
    }
}

export async function publishCmsArticle(
    db: D1Database,
    actorUserId: string,
    articleId: string,
): Promise<void> {
    validateId(articleId);
    const current = await db
        .prepare(
            `SELECT article.current_revision_id
             FROM cms_articles article
             JOIN cms_article_revisions revision
               ON revision.id = article.current_revision_id
             WHERE article.id = ?`,
        )
        .bind(articleId)
        .first<{ current_revision_id: string }>();

    if (!current) {
        throw new CmsArticleError(
            "not_found",
            "Không tìm thấy nội dung CMS.",
        );
    }

    try {
        const results = await db.batch([
            db
                .prepare(
                    `INSERT INTO cms_published_articles (
                        article_id, revision_id, slug, published_by_user_id
                     )
                     SELECT article.id, revision.id, revision.slug, ?
                     FROM cms_articles article
                     JOIN cms_article_revisions revision
                       ON revision.id = article.current_revision_id
                     WHERE article.id = ?
                     ON CONFLICT(article_id) DO UPDATE SET
                        revision_id = excluded.revision_id,
                        slug = excluded.slug,
                        published_at = CURRENT_TIMESTAMP,
                        published_by_user_id = excluded.published_by_user_id`,
                )
                .bind(actorUserId, articleId),
            db
                .prepare(
                    `UPDATE cms_articles
                     SET status = 'published',
                         archived_at = NULL,
                         updated_by_user_id = ?,
                         updated_at = CURRENT_TIMESTAMP
                     WHERE id = ?`,
                )
                .bind(actorUserId, articleId),
        ]);

        if (
            results.length !== 2 ||
            results.some((result) => result.meta.changes !== 1)
        ) {
            throw new CmsArticleError(
                "not_found",
                "Không thể xuất bản nội dung CMS.",
            );
        }
    } catch (error) {
        if (
            error instanceof Error &&
            error.message.includes("cms_published_articles.slug")
        ) {
            throw new CmsArticleError(
                "slug_conflict",
                "Đường dẫn này đang được một nội dung đã xuất bản sử dụng.",
            );
        }
        throw error;
    }
}

export async function archiveCmsArticle(
    db: D1Database,
    actorUserId: string,
    articleId: string,
): Promise<void> {
    validateId(articleId);
    const result = await db
        .prepare(
            `UPDATE cms_articles
             SET status = 'archived',
                 archived_at = CURRENT_TIMESTAMP,
                 updated_by_user_id = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = ?
               AND status <> 'archived'`,
        )
        .bind(actorUserId, articleId)
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new CmsArticleError(
            "not_found",
            "Nội dung không tồn tại hoặc đã được lưu trữ.",
        );
    }
}
