-- PI MARKET CONG DONG
-- MIGRATION 0010: VERSIONED, SUPER-ADMIN-MANAGED CMS CONTENT
-- Requires governance audit tables from migration 0004.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS cms_articles (
    id TEXT PRIMARY KEY,
    current_revision_id TEXT,
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'archived')),
    created_by_user_id TEXT NOT NULL,
    updated_by_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    archived_at TEXT,
    FOREIGN KEY (current_revision_id)
        REFERENCES cms_article_revisions(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        (status = 'archived' AND archived_at IS NOT NULL)
        OR (status <> 'archived' AND archived_at IS NULL)
    )
);

CREATE TABLE IF NOT EXISTS cms_article_revisions (
    id TEXT PRIMARY KEY,
    article_id TEXT NOT NULL,
    revision_number INTEGER NOT NULL CHECK (revision_number > 0),
    base_revision_id TEXT,
    slug TEXT NOT NULL
        CHECK (
            length(slug) BETWEEN 3 AND 100
            AND slug = lower(slug)
            AND slug NOT GLOB '*[^a-z0-9-]*'
            AND slug NOT GLOB '-*'
            AND slug NOT GLOB '*-'
            AND instr(slug, '--') = 0
        ),
    title TEXT NOT NULL
        CHECK (length(trim(title)) BETWEEN 3 AND 160),
    excerpt TEXT NOT NULL DEFAULT ''
        CHECK (length(trim(excerpt)) <= 500),
    body TEXT NOT NULL
        CHECK (length(trim(body)) BETWEEN 20 AND 20000),
    created_by_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (article_id, revision_number),
    FOREIGN KEY (article_id)
        REFERENCES cms_articles(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (base_revision_id)
        REFERENCES cms_article_revisions(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS cms_published_articles (
    article_id TEXT PRIMARY KEY,
    revision_id TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    published_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_by_user_id TEXT NOT NULL,
    FOREIGN KEY (article_id)
        REFERENCES cms_articles(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (revision_id)
        REFERENCES cms_article_revisions(id)
        ON DELETE RESTRICT,
    FOREIGN KEY (published_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_cms_articles_status_updated
ON cms_articles(status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_cms_article_revisions_article
ON cms_article_revisions(article_id, revision_number DESC);

CREATE INDEX IF NOT EXISTS idx_cms_published_articles_date
ON cms_published_articles(published_at DESC);

CREATE TRIGGER IF NOT EXISTS trg_cms_article_validate_insert
BEFORE INSERT ON cms_articles
BEGIN
    SELECT CASE WHEN
        NEW.current_revision_id IS NOT NULL
        OR NEW.status <> 'draft'
        OR NEW.archived_at IS NOT NULL
        OR NEW.created_by_user_id <> NEW.updated_by_user_id
        OR NOT EXISTS (
            SELECT 1
            FROM users actor
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE actor.id = NEW.created_by_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'cms_super_admin_required') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_article_validate_update
BEFORE UPDATE ON cms_articles
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
        OR NEW.created_by_user_id IS NOT OLD.created_by_user_id
        OR NEW.created_at IS NOT OLD.created_at
        OR NOT EXISTS (
            SELECT 1
            FROM users actor
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE actor.id = NEW.updated_by_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
        OR (
            NEW.current_revision_id IS NOT OLD.current_revision_id
            AND NOT EXISTS (
                SELECT 1
                FROM cms_article_revisions revision
                WHERE revision.id = NEW.current_revision_id
                  AND revision.article_id = NEW.id
                  AND revision.created_by_user_id = NEW.updated_by_user_id
            )
        )
        OR (
            NEW.status = 'published'
            AND NOT EXISTS (
                SELECT 1
                FROM cms_published_articles publication
                WHERE publication.article_id = NEW.id
            )
        )
      THEN RAISE(ABORT, 'cms_article_update_invalid') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_revision_validate_insert
BEFORE INSERT ON cms_article_revisions
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM cms_articles article
        JOIN users actor ON actor.id = NEW.created_by_user_id
        JOIN user_roles role_assignment
          ON role_assignment.user_id = actor.id
         AND role_assignment.status = 'active'
         AND role_assignment.expires_at IS NULL
        JOIN roles role_definition
          ON role_definition.id = role_assignment.role_id
         AND role_definition.role_code = 'super_admin'
        WHERE article.id = NEW.article_id
          AND article.status <> 'archived'
          AND article.current_revision_id IS NEW.base_revision_id
          AND actor.status = 'active'
          AND actor.email_verified = 1
          AND NEW.revision_number = (
              SELECT COALESCE(MAX(revision.revision_number), 0) + 1
              FROM cms_article_revisions revision
              WHERE revision.article_id = NEW.article_id
          )
          AND (
              NEW.base_revision_id IS NULL
              OR EXISTS (
                  SELECT 1
                  FROM cms_article_revisions base
                  WHERE base.id = NEW.base_revision_id
                    AND base.article_id = NEW.article_id
              )
          )
    ) THEN RAISE(ABORT, 'cms_revision_conflict_or_actor_invalid') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_article_revision_pointer_validate
BEFORE UPDATE OF current_revision_id ON cms_articles
WHEN NEW.current_revision_id IS NOT NULL
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM cms_article_revisions revision
        WHERE revision.id = NEW.current_revision_id
          AND revision.article_id = NEW.id
          AND revision.created_by_user_id = NEW.updated_by_user_id
    ) THEN RAISE(ABORT, 'cms_revision_pointer_invalid') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_publication_validate_insert
BEFORE INSERT ON cms_published_articles
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM cms_articles article
        JOIN cms_article_revisions revision
          ON revision.id = NEW.revision_id
         AND revision.article_id = article.id
         AND revision.id = article.current_revision_id
         AND revision.slug = NEW.slug
        JOIN users actor ON actor.id = NEW.published_by_user_id
        JOIN user_roles role_assignment
          ON role_assignment.user_id = actor.id
         AND role_assignment.status = 'active'
         AND role_assignment.expires_at IS NULL
        JOIN roles role_definition
          ON role_definition.id = role_assignment.role_id
         AND role_definition.role_code = 'super_admin'
        WHERE article.id = NEW.article_id
          AND actor.status = 'active'
          AND actor.email_verified = 1
    ) THEN RAISE(ABORT, 'cms_publication_invalid') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_publication_validate_update
BEFORE UPDATE ON cms_published_articles
BEGIN
    SELECT CASE WHEN
        NEW.article_id IS NOT OLD.article_id
        OR NOT EXISTS (
            SELECT 1
            FROM cms_articles article
            JOIN cms_article_revisions revision
              ON revision.id = NEW.revision_id
             AND revision.article_id = article.id
             AND revision.id = article.current_revision_id
             AND revision.slug = NEW.slug
            JOIN users actor ON actor.id = NEW.published_by_user_id
            JOIN user_roles role_assignment
              ON role_assignment.user_id = actor.id
             AND role_assignment.status = 'active'
             AND role_assignment.expires_at IS NULL
            JOIN roles role_definition
              ON role_definition.id = role_assignment.role_id
             AND role_definition.role_code = 'super_admin'
            WHERE article.id = NEW.article_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'cms_publication_invalid') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_revision_audit
AFTER INSERT ON cms_article_revisions
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'cms-revision:' || NEW.id,
        NEW.created_by_user_id,
        NEW.created_by_user_id,
        CASE WHEN NEW.revision_number = 1
            THEN 'cms.content.created'
            ELSE 'cms.content.revised'
        END,
        NULL,
        json_object(
            'articleId', NEW.article_id,
            'revisionId', NEW.id,
            'revisionNumber', NEW.revision_number,
            'slug', NEW.slug,
            'title', NEW.title
        ),
        CASE WHEN NEW.revision_number = 1
            THEN 'Super Admin đã tạo bản nháp CMS.'
            ELSE 'Super Admin đã tạo phiên bản nội dung CMS.'
        END,
        'database_trigger',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_publication_audit_insert
AFTER INSERT ON cms_published_articles
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'cms-publish:' || lower(hex(randomblob(16))),
        NEW.published_by_user_id,
        NEW.published_by_user_id,
        'cms.content.published',
        NULL,
        json_object(
            'articleId', NEW.article_id,
            'revisionId', NEW.revision_id,
            'slug', NEW.slug
        ),
        'Super Admin đã xuất bản nội dung CMS.',
        'database_trigger',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_publication_audit_update
AFTER UPDATE ON cms_published_articles
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'cms-publish:' || lower(hex(randomblob(16))),
        NEW.published_by_user_id,
        NEW.published_by_user_id,
        'cms.content.published',
        json_object(
            'articleId', OLD.article_id,
            'revisionId', OLD.revision_id,
            'slug', OLD.slug
        ),
        json_object(
            'articleId', NEW.article_id,
            'revisionId', NEW.revision_id,
            'slug', NEW.slug
        ),
        'Super Admin đã cập nhật phiên bản xuất bản CMS.',
        'database_trigger',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_archive_audit
AFTER UPDATE OF status ON cms_articles
WHEN OLD.status <> 'archived' AND NEW.status = 'archived'
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'cms-archive:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'cms.content.archived',
        json_object('articleId', NEW.id, 'status', OLD.status),
        json_object('articleId', NEW.id, 'status', NEW.status),
        'Super Admin đã lưu trữ nội dung CMS.',
        'database_trigger',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_articles_no_delete
BEFORE DELETE ON cms_articles
BEGIN
    SELECT RAISE(ABORT, 'cms_article_history_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_revisions_no_update
BEFORE UPDATE ON cms_article_revisions
BEGIN
    SELECT RAISE(ABORT, 'cms_revision_history_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_revisions_no_delete
BEFORE DELETE ON cms_article_revisions
BEGIN
    SELECT RAISE(ABORT, 'cms_revision_history_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_cms_publications_no_delete
BEFORE DELETE ON cms_published_articles
BEGIN
    SELECT RAISE(ABORT, 'cms_publication_history_is_append_only');
END;

-- END MIGRATION 0010
