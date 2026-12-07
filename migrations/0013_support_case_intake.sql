-- PI MARKET CONG DONG
-- MIGRATION 0013: GATED TEXT-ONLY SUPPORT CASE INTAKE
-- Attachments, email, AI, assignment scopes, severity and SLA remain disabled.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS support_runtime_gate (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    case_intake_enabled INTEGER NOT NULL DEFAULT 0
        CHECK (case_intake_enabled IN (0, 1)),
    updated_by_user_id TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);

INSERT OR IGNORE INTO support_runtime_gate (id)
VALUES (1);

CREATE TABLE IF NOT EXISTS support_runtime_gate_versions (
    id TEXT PRIMARY KEY,
    version_number INTEGER NOT NULL UNIQUE CHECK (version_number > 0),
    case_intake_enabled INTEGER NOT NULL
        CHECK (case_intake_enabled IN (0, 1)),
    changed_by_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (changed_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS support_cases (
    id TEXT PRIMARY KEY,
    requester_user_id TEXT,
    category TEXT NOT NULL
        CHECK (length(trim(category)) BETWEEN 2 AND 64),
    subject TEXT NOT NULL
        CHECK (length(trim(subject)) BETWEEN 5 AND 160),
    status TEXT NOT NULL DEFAULT 'open'
        CHECK (
            status IN (
                'open',
                'in_progress',
                'waiting_on_user',
                'resolved',
                'closed'
            )
        ),
    created_at TEXT NOT NULL
        DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL
        DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    closed_at TEXT,
    updated_by_user_id TEXT,
    FOREIGN KEY (requester_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL,
    CHECK (
        (status = 'closed' AND closed_at IS NOT NULL)
        OR (status <> 'closed' AND closed_at IS NULL)
    )
);

CREATE TABLE IF NOT EXISTS support_case_messages (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL,
    sender_user_id TEXT,
    body TEXT NOT NULL
        CHECK (length(trim(body)) BETWEEN 1 AND 4000),
    created_at TEXT NOT NULL
        DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    FOREIGN KEY (case_id)
        REFERENCES support_cases(id)
        ON DELETE CASCADE,
    FOREIGN KEY (sender_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS support_case_events (
    id TEXT PRIMARY KEY,
    case_id TEXT NOT NULL,
    actor_user_id TEXT,
    event_code TEXT NOT NULL
        CHECK (
            event_code IN (
                'case.created',
                'case.status_changed',
                'message.created',
                'case.expired',
                'case.admin_viewed'
            )
        ),
    from_status TEXT,
    to_status TEXT,
    created_at TEXT NOT NULL
        DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    FOREIGN KEY (actor_user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_support_cases_requester_updated
ON support_cases(requester_user_id, updated_at DESC, id);

CREATE INDEX IF NOT EXISTS idx_support_cases_status_updated
ON support_cases(status, updated_at DESC, id);

CREATE INDEX IF NOT EXISTS idx_support_case_messages_case_created
ON support_case_messages(case_id, created_at, id);

CREATE INDEX IF NOT EXISTS idx_support_case_events_case_created
ON support_case_events(case_id, created_at, id);

CREATE TRIGGER IF NOT EXISTS trg_support_runtime_gate_validate_update
BEFORE UPDATE ON support_runtime_gate
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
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
      THEN RAISE(ABORT, 'support_runtime_super_admin_required') END;

    SELECT CASE WHEN NEW.case_intake_enabled = 1
        AND NOT EXISTS (
            SELECT 1
            FROM support_policy_gate policy
            WHERE policy.id = 1
              AND policy.case_retention_approved = 1
              AND policy.case_retention_days IS NOT NULL
              AND length(trim(policy.case_retention_policy)) >= 20
        )
      THEN RAISE(ABORT, 'support_retention_policy_required') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_support_runtime_gate_audit
AFTER UPDATE ON support_runtime_gate
BEGIN
    INSERT INTO support_runtime_gate_versions (
        id, version_number, case_intake_enabled, changed_by_user_id
    ) VALUES (
        'support-runtime-version:' || lower(hex(randomblob(16))),
        (SELECT COALESCE(MAX(version_number), 0) + 1
         FROM support_runtime_gate_versions),
        NEW.case_intake_enabled,
        NEW.updated_by_user_id
    );

    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'support-runtime:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'support.runtime_gate.updated',
        json_object('caseIntakeEnabled', OLD.case_intake_enabled),
        json_object(
            'caseIntakeEnabled', NEW.case_intake_enabled,
            'runtimeGateVersion', (
                SELECT MAX(version_number)
                FROM support_runtime_gate_versions
            )
        ),
        'Super Admin đã cập nhật công tắc tiếp nhận case văn bản.',
        'database_trigger',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_support_runtime_gate_no_delete
BEFORE DELETE ON support_runtime_gate
BEGIN
    SELECT RAISE(ABORT, 'support_runtime_gate_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_support_runtime_versions_no_update
BEFORE UPDATE ON support_runtime_gate_versions
BEGIN
    SELECT RAISE(ABORT, 'support_runtime_versions_are_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_support_runtime_versions_no_delete
BEFORE DELETE ON support_runtime_gate_versions
BEGIN
    SELECT RAISE(ABORT, 'support_runtime_versions_are_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_support_disable_intake_without_retention
AFTER UPDATE ON support_policy_gate
WHEN NEW.case_retention_approved = 0
  OR NEW.case_retention_days IS NULL
BEGIN
    UPDATE support_runtime_gate
    SET case_intake_enabled = 0,
        updated_by_user_id = NEW.updated_by_user_id,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = 1
      AND case_intake_enabled = 1;
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_validate_insert
BEFORE INSERT ON support_cases
BEGIN
    SELECT CASE WHEN
        NEW.requester_user_id IS NULL
        OR NOT EXISTS (
            SELECT 1
            FROM users requester
            WHERE requester.id = NEW.requester_user_id
              AND requester.status = 'active'
              AND requester.email_verified = 1
        )
        OR NOT EXISTS (
            SELECT 1
            FROM support_runtime_gate runtime
            JOIN support_policy_gate policy ON policy.id = 1
            WHERE runtime.id = 1
              AND runtime.case_intake_enabled = 1
              AND policy.case_retention_approved = 1
              AND policy.case_retention_days IS NOT NULL
        )
      THEN RAISE(ABORT, 'support_case_intake_disabled_or_requester_inactive') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_audit_insert
AFTER INSERT ON support_cases
BEGIN
    INSERT INTO support_case_events (
        id, case_id, actor_user_id, event_code, to_status
    ) VALUES (
        'support-case-created:' || lower(hex(randomblob(16))),
        NEW.id,
        NEW.requester_user_id,
        'case.created',
        NEW.status
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_validate_update
BEFORE UPDATE ON support_cases
BEGIN
    SELECT CASE WHEN
        NEW.id IS NOT OLD.id
        OR NEW.requester_user_id IS NOT OLD.requester_user_id
        OR NEW.category IS NOT OLD.category
        OR NEW.subject IS NOT OLD.subject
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
      THEN RAISE(ABORT, 'support_case_super_admin_update_required') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_audit_status_update
AFTER UPDATE ON support_cases
WHEN OLD.status <> NEW.status
BEGIN
    INSERT INTO support_case_events (
        id, case_id, actor_user_id, event_code, from_status, to_status
    ) VALUES (
        'support-case-status:' || lower(hex(randomblob(16))),
        NEW.id,
        NEW.updated_by_user_id,
        'case.status_changed',
        OLD.status,
        NEW.status
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_validate_delete
BEFORE DELETE ON support_cases
BEGIN
    SELECT CASE WHEN NOT EXISTS (
        SELECT 1
        FROM support_policy_gate policy
        WHERE policy.id = 1
          AND policy.case_retention_approved = 1
          AND policy.case_retention_days IS NOT NULL
          AND OLD.status = 'closed'
          AND OLD.closed_at IS NOT NULL
          AND julianday(OLD.closed_at) + policy.case_retention_days
              <= julianday('now')
    ) THEN RAISE(ABORT, 'support_case_retention_not_elapsed') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_audit_expiration
AFTER DELETE ON support_cases
BEGIN
    INSERT INTO support_case_events (
        id, case_id, actor_user_id, event_code, from_status, to_status
    ) VALUES (
        'support-case-expired:' || lower(hex(randomblob(16))),
        OLD.id,
        NULL,
        'case.expired',
        OLD.status,
        NULL
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_message_validate_insert
BEFORE INSERT ON support_case_messages
BEGIN
    SELECT CASE WHEN
        NEW.sender_user_id IS NULL
        OR NOT EXISTS (
            SELECT 1
            FROM users sender
            WHERE sender.id = NEW.sender_user_id
              AND sender.status = 'active'
              AND sender.email_verified = 1
        )
        OR NOT EXISTS (
            SELECT 1
            FROM support_cases support_case
            WHERE support_case.id = NEW.case_id
              AND support_case.status <> 'closed'
              AND (
                  support_case.requester_user_id = NEW.sender_user_id
                  OR EXISTS (
                      SELECT 1
                      FROM user_roles role_assignment
                      JOIN roles role_definition
                        ON role_definition.id = role_assignment.role_id
                       AND role_definition.role_code = 'super_admin'
                      JOIN users actor
                        ON actor.id = role_assignment.user_id
                       AND actor.status = 'active'
                       AND actor.email_verified = 1
                      WHERE role_assignment.user_id = NEW.sender_user_id
                        AND role_assignment.status = 'active'
                        AND role_assignment.expires_at IS NULL
                  )
              )
        )
      THEN RAISE(ABORT, 'support_case_message_forbidden') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_message_audit_insert
AFTER INSERT ON support_case_messages
BEGIN
    INSERT INTO support_case_events (
        id, case_id, actor_user_id, event_code
    ) VALUES (
        'support-case-message:' || lower(hex(randomblob(16))),
        NEW.case_id,
        NEW.sender_user_id,
        'message.created'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_event_validate_admin_view
BEFORE INSERT ON support_case_events
WHEN NEW.event_code = 'case.admin_viewed'
BEGIN
    SELECT CASE WHEN
        NEW.actor_user_id IS NULL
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
      THEN RAISE(ABORT, 'support_case_admin_audit_super_admin_required') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_message_no_update
BEFORE UPDATE ON support_case_messages
BEGIN
    SELECT RAISE(ABORT, 'support_case_messages_are_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_events_no_update
BEFORE UPDATE ON support_case_events
BEGIN
    SELECT RAISE(ABORT, 'support_case_events_are_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_support_case_events_no_delete
BEFORE DELETE ON support_case_events
BEGIN
    SELECT RAISE(ABORT, 'support_case_events_are_append_only');
END;

-- END MIGRATION 0013
