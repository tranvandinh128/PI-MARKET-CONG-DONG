
CREATE TABLE IF NOT EXISTS ai_usage_logs (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL,
    assistant_type TEXT NOT NULL
        CHECK (assistant_type IN ('user', 'seller', 'admin')),
    provider TEXT NOT NULL,
    model TEXT NOT NULL,
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_user_time
ON ai_usage_logs(user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_type_time
ON ai_usage_logs(assistant_type, created_at);
