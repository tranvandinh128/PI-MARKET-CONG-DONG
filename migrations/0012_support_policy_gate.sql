-- PI MARKET CONG DONG
-- MIGRATION 0012: SUPPORT OPERATIONS POLICY GATE
-- This migration records policy decisions only. It does not enable case intake,
-- file storage, notifications, email, AI processing, or SLA automation.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS support_policy_gate (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    case_retention_days INTEGER
        CHECK (
            case_retention_days IS NULL
            OR case_retention_days > 0
        ),
    case_retention_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(case_retention_policy) <= 5000),
    case_retention_approved INTEGER NOT NULL DEFAULT 0
        CHECK (case_retention_approved IN (0, 1)),
    severity_sla_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(severity_sla_policy) <= 5000),
    severity_sla_approved INTEGER NOT NULL DEFAULT 0
        CHECK (severity_sla_approved IN (0, 1)),
    assignment_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(assignment_policy) <= 5000),
    assignment_approved INTEGER NOT NULL DEFAULT 0
        CHECK (assignment_approved IN (0, 1)),
    attachment_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(attachment_policy) <= 5000),
    attachment_approved INTEGER NOT NULL DEFAULT 0
        CHECK (attachment_approved IN (0, 1)),
    email_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(email_policy) <= 5000),
    email_approved INTEGER NOT NULL DEFAULT 0
        CHECK (email_approved IN (0, 1)),
    ai_policy TEXT NOT NULL DEFAULT ''
        CHECK (length(ai_policy) <= 5000),
    ai_approved INTEGER NOT NULL DEFAULT 0
        CHECK (ai_approved IN (0, 1)),
    updated_by_user_id TEXT,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        case_retention_approved = 0
        OR (
            case_retention_days IS NOT NULL
            AND length(trim(case_retention_policy)) >= 20
        )
    ),
    CHECK (
        severity_sla_approved = 0
        OR length(trim(severity_sla_policy)) >= 20
    ),
    CHECK (
        assignment_approved = 0
        OR length(trim(assignment_policy)) >= 20
    ),
    CHECK (
        attachment_approved = 0
        OR length(trim(attachment_policy)) >= 20
    ),
    CHECK (
        email_approved = 0
        OR length(trim(email_policy)) >= 20
    ),
    CHECK (
        ai_approved = 0
        OR length(trim(ai_policy)) >= 20
    )
);

INSERT OR IGNORE INTO support_policy_gate (id)
VALUES (1);

CREATE TABLE IF NOT EXISTS support_policy_versions (
    id TEXT PRIMARY KEY,
    version_number INTEGER NOT NULL UNIQUE CHECK (version_number > 0),
    case_retention_days INTEGER,
    case_retention_policy TEXT NOT NULL,
    case_retention_approved INTEGER NOT NULL
        CHECK (case_retention_approved IN (0, 1)),
    severity_sla_policy TEXT NOT NULL,
    severity_sla_approved INTEGER NOT NULL
        CHECK (severity_sla_approved IN (0, 1)),
    assignment_policy TEXT NOT NULL,
    assignment_approved INTEGER NOT NULL
        CHECK (assignment_approved IN (0, 1)),
    attachment_policy TEXT NOT NULL,
    attachment_approved INTEGER NOT NULL
        CHECK (attachment_approved IN (0, 1)),
    email_policy TEXT NOT NULL,
    email_approved INTEGER NOT NULL
        CHECK (email_approved IN (0, 1)),
    ai_policy TEXT NOT NULL,
    ai_approved INTEGER NOT NULL
        CHECK (ai_approved IN (0, 1)),
    changed_by_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (changed_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_support_policy_versions_created
ON support_policy_versions(created_at DESC, version_number DESC);

CREATE TRIGGER IF NOT EXISTS trg_support_policy_gate_validate_update
BEFORE UPDATE ON support_policy_gate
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
      THEN RAISE(ABORT, 'support_policy_super_admin_required') END;
END;

CREATE TRIGGER IF NOT EXISTS trg_support_policy_gate_audit
AFTER UPDATE ON support_policy_gate
BEGIN
    INSERT INTO support_policy_versions (
        id, version_number, case_retention_days, case_retention_policy,
        case_retention_approved, severity_sla_policy,
        severity_sla_approved, assignment_policy, assignment_approved,
        attachment_policy, attachment_approved, email_policy,
        email_approved, ai_policy, ai_approved, changed_by_user_id
    ) VALUES (
        'support-policy-version:' || lower(hex(randomblob(16))),
        (SELECT COALESCE(MAX(version_number), 0) + 1
         FROM support_policy_versions),
        NEW.case_retention_days,
        NEW.case_retention_policy,
        NEW.case_retention_approved,
        NEW.severity_sla_policy,
        NEW.severity_sla_approved,
        NEW.assignment_policy,
        NEW.assignment_approved,
        NEW.attachment_policy,
        NEW.attachment_approved,
        NEW.email_policy,
        NEW.email_approved,
        NEW.ai_policy,
        NEW.ai_approved,
        NEW.updated_by_user_id
    );

    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'support-policy:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'support.policy_gate.updated',
        json_object(
            'retentionDays', OLD.case_retention_days,
            'retentionApproved', OLD.case_retention_approved,
            'severitySlaApproved', OLD.severity_sla_approved,
            'assignmentApproved', OLD.assignment_approved,
            'attachmentApproved', OLD.attachment_approved,
            'emailApproved', OLD.email_approved,
            'aiApproved', OLD.ai_approved
        ),
        json_object(
            'retentionDays', NEW.case_retention_days,
            'retentionApproved', NEW.case_retention_approved,
            'severitySlaApproved', NEW.severity_sla_approved,
            'assignmentApproved', NEW.assignment_approved,
            'attachmentApproved', NEW.attachment_approved,
            'emailApproved', NEW.email_approved,
            'aiApproved', NEW.ai_approved,
            'policyVersion', (
                SELECT MAX(version_number)
                FROM support_policy_versions
            ),
            'operationsEnabled', 0
        ),
        'Super Admin đã cập nhật hồ sơ chính sách hỗ trợ.',
        'database_trigger',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_support_policy_gate_no_delete
BEFORE DELETE ON support_policy_gate
BEGIN
    SELECT RAISE(ABORT, 'support_policy_gate_is_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_support_policy_versions_no_update
BEFORE UPDATE ON support_policy_versions
BEGIN
    SELECT RAISE(ABORT, 'support_policy_versions_are_append_only');
END;

CREATE TRIGGER IF NOT EXISTS trg_support_policy_versions_no_delete
BEFORE DELETE ON support_policy_versions
BEGIN
    SELECT RAISE(ABORT, 'support_policy_versions_are_append_only');
END;

-- END MIGRATION 0012
