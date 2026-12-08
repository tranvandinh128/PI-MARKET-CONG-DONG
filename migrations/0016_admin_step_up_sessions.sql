
CREATE TABLE IF NOT EXISTS admin_step_up_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    session_id TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    revoked_at TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (session_id)
        REFERENCES user_sessions(id)
        ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_admin_step_up_user_session
ON admin_step_up_sessions(user_id, session_id);

CREATE INDEX IF NOT EXISTS idx_admin_step_up_expiry
ON admin_step_up_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_admin_step_up_active
ON admin_step_up_sessions(user_id, session_id, revoked_at, expires_at);