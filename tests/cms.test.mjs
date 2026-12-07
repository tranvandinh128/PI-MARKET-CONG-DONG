import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier.startsWith("@/")) {
            return nextResolve(
                new URL(`../${specifier.slice(2)}.ts`, import.meta.url).href,
                context,
            );
        }

        return nextResolve(specifier, context);
    },
});

const {
    archiveCmsArticle,
    CmsArticleError,
    createCmsArticle,
    getCmsArticle,
    getPublishedCmsArticle,
    listCmsArticleRevisions,
    listCmsArticles,
    listPublishedCmsArticles,
    publishCmsArticle,
    updateCmsArticle,
} = await import("../lib/content/cms.ts");

const migrationPaths = [
    "../migrations/0001_accounts_and_roles.sql",
    "../migrations/0002_sellers_and_shops.sql",
    "../migrations/0003_catalog_products_inventory.sql",
    "../migrations/0004_admin_governance.sql",
    "../migrations/0005_seller_application_pending_unique.sql",
    "../migrations/0006_shopping_cart_items.sql",
    "../migrations/0007_catalog_demo_products.sql",
    "../migrations/0008_global_pricing_settings.sql",
    "../migrations/0009_product_pricing_proposals_and_moderation.sql",
    "../migrations/0010_cms_content.sql",
];

function createDatabase() {
    const sqlite = new DatabaseSync(":memory:");
    sqlite.exec("PRAGMA foreign_keys = ON");

    return {
        sqlite,
        d1: {
            prepare(query) {
                const statement = sqlite.prepare(query);
                return {
                    async all() {
                        return { results: statement.all() };
                    },
                    bind(...values) {
                        return {
                            async all() {
                                return { results: statement.all(...values) };
                            },
                            async first() {
                                return statement.get(...values) ?? null;
                            },
                            async run() {
                                const result = statement.run(...values);
                                return {
                                    meta: {
                                        changes: Number(result.changes),
                                    },
                                };
                            },
                        };
                    },
                };
            },
            async batch(statements) {
                sqlite.exec("BEGIN");
                try {
                    const results = [];
                    for (const statement of statements) {
                        results.push(await statement.run());
                    }
                    sqlite.exec("COMMIT");
                    return results;
                } catch (error) {
                    sqlite.exec("ROLLBACK");
                    throw error;
                }
            },
        },
        close() {
            sqlite.close();
        },
    };
}

async function applyMigrations(sqlite) {
    for (const migrationPath of migrationPaths) {
        const sql = await readFile(
            new URL(migrationPath, import.meta.url),
            "utf8",
        );
        sqlite.exec(sql);
    }
}

function insertUser(sqlite, userId, roleId) {
    sqlite.prepare(
        `INSERT INTO users (id, display_name, status, email_verified)
         VALUES (?, ?, 'active', 1)`,
    ).run(userId, userId);
    sqlite.prepare(
        `INSERT INTO user_roles (
            id, user_id, role_id, granted_by, status, expires_at
         ) VALUES (?, ?, ?, ?, 'active', NULL)`,
    ).run(`${userId}-role`, userId, roleId, userId);
}

const validInput = {
    slug: "community-update",
    title: "Thông tin cộng đồng",
    excerpt: "Thông tin cập nhật dành cho cộng đồng.",
    body: "Đây là nội dung thông tin dành cho cộng đồng Pi Market.",
};

async function setup() {
    const fixture = createDatabase();
    await applyMigrations(fixture.sqlite);
    insertUser(fixture.sqlite, "super-admin", "role_super_admin");
    insertUser(fixture.sqlite, "admin-user", "role_admin");
    return fixture;
}

test("CMS drafts stay private and publish only the approved immutable version", async () => {
    const fixture = await setup();
    try {
        const articleId = await createCmsArticle(
            fixture.d1,
            "super-admin",
            validInput,
        );

        assert.equal((await listPublishedCmsArticles(fixture.d1)).length, 0);
        assert.equal((await listCmsArticles(fixture.d1))[0].status, "draft");
        assert.equal(
            (await listCmsArticleRevisions(fixture.d1, articleId)).length,
            1,
        );

        await publishCmsArticle(fixture.d1, "super-admin", articleId);
        const published = await getPublishedCmsArticle(
            fixture.d1,
            validInput.slug,
        );
        assert.equal(published?.title, validInput.title);
        assert.equal(published?.body, validInput.body);

        await updateCmsArticle(
            fixture.d1,
            "super-admin",
            articleId,
            1,
            {
                ...validInput,
                slug: "community-update-revised",
                title: "Thông tin cộng đồng mới",
                body: "Phiên bản mới đang chờ Super Admin quyết định xuất bản.",
            },
        );

        const article = await getCmsArticle(fixture.d1, articleId);
        assert.equal(article?.has_unpublished_changes, 1);
        assert.equal(article?.status, "published");
        assert.equal(
            (await getPublishedCmsArticle(fixture.d1, validInput.slug))?.title,
            validInput.title,
        );
        assert.equal(
            await getPublishedCmsArticle(
                fixture.d1,
                "community-update-revised",
            ),
            null,
        );

        await publishCmsArticle(fixture.d1, "super-admin", articleId);
        assert.equal(
            await getPublishedCmsArticle(fixture.d1, validInput.slug),
            null,
        );
        assert.equal(
            (
                await getPublishedCmsArticle(
                    fixture.d1,
                    "community-update-revised",
                )
            )?.title,
            "Thông tin cộng đồng mới",
        );

        await archiveCmsArticle(fixture.d1, "super-admin", articleId);
        assert.equal((await listPublishedCmsArticles(fixture.d1)).length, 0);
        assert.equal(
            await getPublishedCmsArticle(
                fixture.d1,
                "community-update-revised",
            ),
            null,
        );
        assert.equal((await getCmsArticle(fixture.d1, articleId))?.status, "archived");

        const auditActions = fixture.sqlite
            .prepare(
                `SELECT action_code
                 FROM privileged_operation_audit_logs
                 WHERE action_code LIKE 'cms.content.%'
                 ORDER BY action_code`,
            )
            .all()
            .map((row) => row.action_code);
        assert.deepEqual(
            auditActions.sort(),
            [
                "cms.content.archived",
                "cms.content.created",
                "cms.content.published",
                "cms.content.published",
                "cms.content.revised",
            ].sort(),
        );
    } finally {
        fixture.close();
    }
});

test("CMS rejects stale or invalid revisions without adding history", async () => {
    const fixture = await setup();
    try {
        const articleId = await createCmsArticle(
            fixture.d1,
            "super-admin",
            validInput,
        );
        await updateCmsArticle(
            fixture.d1,
            "super-admin",
            articleId,
            1,
            {
                ...validInput,
                title: "Thông tin cộng đồng cập nhật",
            },
        );

        await assert.rejects(
            updateCmsArticle(
                fixture.d1,
                "super-admin",
                articleId,
                1,
                {
                    ...validInput,
                    title: "Phiên bản bị cũ",
                },
            ),
            (error) =>
                error instanceof CmsArticleError &&
                error.code === "revision_conflict",
        );
        await assert.rejects(
            createCmsArticle(fixture.d1, "super-admin", {
                ...validInput,
                slug: "Bad Slug",
            }),
            (error) =>
                error instanceof CmsArticleError &&
                error.code === "invalid_input",
        );
        assert.equal(
            (await listCmsArticleRevisions(fixture.d1, articleId)).length,
            2,
        );
    } finally {
        fixture.close();
    }
});

test("CMS publication enforces unique public slugs and archive keeps history", async () => {
    const fixture = await setup();
    try {
        const firstId = await createCmsArticle(
            fixture.d1,
            "super-admin",
            validInput,
        );
        const secondId = await createCmsArticle(fixture.d1, "super-admin", {
            ...validInput,
            title: "Thông tin thứ hai",
        });
        await publishCmsArticle(fixture.d1, "super-admin", firstId);

        await assert.rejects(
            publishCmsArticle(fixture.d1, "super-admin", secondId),
            (error) =>
                error instanceof CmsArticleError &&
                error.code === "slug_conflict",
        );
        assert.equal((await getCmsArticle(fixture.d1, secondId))?.status, "draft");

        await archiveCmsArticle(fixture.d1, "super-admin", firstId);
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM cms_article_revisions
                     WHERE article_id = ?`,
                )
                .get(firstId).count,
            1,
        );
        assert.equal(
            fixture.sqlite
                .prepare(
                    `SELECT COUNT(*) AS count
                     FROM cms_published_articles
                     WHERE article_id = ?`,
                )
                .get(firstId).count,
            1,
        );
    } finally {
        fixture.close();
    }
});

test("CMS storage enforces Super Admin actors and append-only history", async () => {
    const fixture = await setup();
    try {
        await assert.rejects(
            createCmsArticle(fixture.d1, "admin-user", validInput),
            /cms_super_admin_required/,
        );

        const articleId = await createCmsArticle(
            fixture.d1,
            "super-admin",
            validInput,
        );
        const revisionId = fixture.sqlite
            .prepare(
                `SELECT id
                 FROM cms_article_revisions
                 WHERE article_id = ?`,
            )
            .get(articleId).id;

        assert.throws(
            () =>
                fixture.sqlite
                    .prepare(
                        `UPDATE cms_article_revisions
                         SET title = 'Nội dung đã bị sửa' WHERE id = ?`,
                    )
                    .run(revisionId),
            /cms_revision_history_is_append_only/,
        );
        assert.throws(
            () =>
                fixture.sqlite
                    .prepare("DELETE FROM cms_articles WHERE id = ?")
                    .run(articleId),
            /cms_article_history_is_append_only/,
        );
        assert.equal(
            (await listCmsArticles(fixture.d1)).length,
            1,
        );
    } finally {
        fixture.close();
    }
});
