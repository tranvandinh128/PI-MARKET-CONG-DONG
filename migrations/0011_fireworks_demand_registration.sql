-- PI MARKET CONG DONG
-- MIGRATION 0011: TET 2027 FIREWORKS DEMAND REGISTRATION
-- Requires governance audit tables from migration 0004.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS registration_campaigns (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL
        CHECK (length(trim(title)) BETWEEN 3 AND 160),
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'open', 'closed')),
    opens_at TEXT,
    closes_at TEXT,
    closed_at TEXT,
    retention_days INTEGER NOT NULL DEFAULT 30
        CHECK (retention_days > 0),
    updated_by_user_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        status <> 'open'
        OR (
            opens_at IS NOT NULL
            AND closes_at IS NOT NULL
            AND julianday(closes_at) > julianday(opens_at)
        )
    ),
    CHECK (
        (status = 'closed' AND closed_at IS NOT NULL)
        OR (status <> 'closed' AND closed_at IS NULL)
    )
);

INSERT OR IGNORE INTO registration_campaigns (
    id, title, status, retention_days
) VALUES (
    'fireworks-tet-2027',
    'Ghi nhận nhu cầu pháo hoa Tết 2027',
    'draft',
    30
);

CREATE TABLE IF NOT EXISTS demand_registrations (
    id TEXT PRIMARY KEY,
    campaign_id TEXT NOT NULL,
    full_name TEXT NOT NULL
        CHECK (length(trim(full_name)) BETWEEN 2 AND 120),
    phone TEXT NOT NULL
        CHECK (length(trim(phone)) BETWEEN 9 AND 20),
    email TEXT NOT NULL
        CHECK (length(trim(email)) BETWEEN 3 AND 254),
    province TEXT NOT NULL
        CHECK (length(trim(province)) BETWEEN 2 AND 100),
    quantity INTEGER NOT NULL
        CHECK (quantity BETWEEN 1 AND 100000),
    preferred_delivery_time TEXT NOT NULL
        CHECK (length(trim(preferred_delivery_time)) BETWEEN 2 AND 100),
    consent_version TEXT NOT NULL
        CHECK (length(trim(consent_version)) BETWEEN 1 AND 40),
    consent_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    delete_token_hash TEXT NOT NULL UNIQUE
        CHECK (length(delete_token_hash) = 64),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id)
        REFERENCES registration_campaigns(id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS registration_audit_events (
    id TEXT PRIMARY KEY,
    actor_user_id TEXT,
    registration_id TEXT,
    campaign_id TEXT NOT NULL,
    event_code TEXT NOT NULL
        CHECK (
            event_code IN (
                'submission.created',
                'submission.deleted',
                'submission.expired',
                'admin.viewed',
                'admin.exported'
            )
        ),
    record_count INTEGER NOT NULL DEFAULT 0
        CHECK (record_count >= 0),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (actor_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL,
    FOREIGN KEY (campaign_id)
        REFERENCES registration_campaigns(id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_demand_registrations_campaign_created
ON demand_registrations(campaign_id, created_at DESC, id);

CREATE INDEX IF NOT EXISTS idx_demand_registrations_delete_token
ON demand_registrations(id, delete_token_hash);

CREATE INDEX IF NOT EXISTS idx_registration_audit_campaign_created
ON registration_audit_events(campaign_id, created_at DESC);

CREATE TRIGGER IF NOT EXISTS trg_registration_campaign_validate_update
BEFORE UPDATE ON registration_campaigns
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
        OR NEW.created_at IS NOT OLD.created_at
        OR NEW.updated_by_user_id IS NULL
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
      THEN RAISE(ABORT, 'registration_super_admin_required') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_registration_campaign_audit
AFTER UPDATE ON registration_campaigns
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'registration-campaign:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'registration.campaign.updated',
        json_object(
            'status', OLD.status,
            'opensAt', OLD.opens_at,
            'closesAt', OLD.closes_at,
            'closedAt', OLD.closed_at,
            'retentionDays', OLD.retention_days
        ),
        json_object(
            'status', NEW.status,
            'opensAt', NEW.opens_at,
            'closesAt', NEW.closes_at,
            'closedAt', NEW.closed_at,
            'retentionDays', NEW.retention_days
        ),
        'Super Admin đã cập nhật cấu hình chiến dịch đăng ký.',
        'database_trigger',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_demand_registration_validate_insert
BEFORE INSERT ON demand_registrations
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM registration_campaigns campaign
        WHERE campaign.id = NEW.campaign_id
          AND campaign.status = 'open'
          AND campaign.opens_at IS NOT NULL
          AND campaign.closes_at IS NOT NULL
          AND julianday('now') >= julianday(campaign.opens_at)
          AND julianday('now') < julianday(campaign.closes_at)
          AND NEW.consent_version = 'registration-notice-v1'
    ) THEN RAISE(ABORT, 'registration_campaign_not_open_or_consent_missing') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_demand_registration_audit_insert
AFTER INSERT ON demand_registrations
BEGIN
    INSERT INTO registration_audit_events (
        id, registration_id, campaign_id, event_code, record_count
    ) VALUES (
        'registration-created:' || NEW.id,
        NEW.id,
        NEW.campaign_id,
        'submission.created',
        1
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_demand_registration_audit_delete
AFTER DELETE ON demand_registrations
BEGIN
    INSERT INTO registration_audit_events (
        id, registration_id, campaign_id, event_code, record_count
    ) VALUES (
        'registration-deleted:' || lower(hex(randomblob(16))),
        OLD.id,
        OLD.campaign_id,
        CASE WHEN EXISTS (
            SELECT 1
            FROM registration_campaigns campaign
            WHERE campaign.id = OLD.campaign_id
              AND julianday(COALESCE(campaign.closed_at, campaign.closes_at))
                  <= julianday(
                      'now',
                      '-' || campaign.retention_days || ' days'
                  )
        ) THEN 'submission.expired'
        ELSE 'submission.deleted' END,
        1
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_registration_admin_audit_validate
BEFORE INSERT ON registration_audit_events
WHEN NEW.event_code IN ('admin.viewed', 'admin.exported')
BEGIN
    SELECT CASE WHEN
        NEW.actor_user_id IS NULL
        OR NEW.record_count < 0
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
            WHERE actor.id = NEW.actor_user_id
              AND actor.status = 'active'
              AND actor.email_verified = 1
        )
      THEN RAISE(ABORT, 'registration_super_admin_required') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_registration_audit_no_update
BEFORE UPDATE ON registration_audit_events
BEGIN
    SELECT RAISE(ABORT, 'registration_audit_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_registration_audit_no_delete
BEFORE DELETE ON registration_audit_events
BEGIN
    SELECT RAISE(ABORT, 'registration_audit_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_demand_registration_no_update
BEFORE UPDATE ON demand_registrations
BEGIN
    SELECT RAISE(ABORT, 'registration_records_are_immutable');
END;

-- END MIGRATION 0011
