-- PI MARKET CONG DONG
-- MIGRATION 0008: GLOBAL PRICING AND OKX RATE SNAPSHOTS
-- Requires governance tables from migration 0004.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS global_pricing_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    pricing_mode TEXT NOT NULL
        CHECK (pricing_mode IN ('FIXED', 'OKX_REFERENCE')),
    display_mode TEXT NOT NULL
        CHECK (display_mode IN ('PI', 'VND', 'BOTH')),
    is_enabled INTEGER NOT NULL DEFAULT 0
        CHECK (is_enabled IN (0, 1)),
    fixed_vnd_per_pi TEXT,
    usdt_vnd_rate TEXT,
    rounding_mode TEXT
        CHECK (
            rounding_mode IS NULL
            OR rounding_mode IN ('ceil', 'floor', 'half_up')
        ),
    pi_decimals INTEGER
        CHECK (pi_decimals IS NULL OR pi_decimals BETWEEN 0 AND 12),
    market_max_age_seconds INTEGER
        CHECK (
            market_max_age_seconds IS NULL
            OR market_max_age_seconds > 0
        ),
    version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
    updated_by_user_id TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (updated_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,
    CHECK (
        is_enabled = 0
        OR (
            rounding_mode IS NOT NULL
            AND pi_decimals IS NOT NULL
            AND (
                (
                    pricing_mode = 'FIXED'
                    AND fixed_vnd_per_pi IS NOT NULL
                    AND length(trim(fixed_vnd_per_pi)) > 0
                    AND usdt_vnd_rate IS NULL
                    AND market_max_age_seconds IS NULL
                )
                OR (
                    pricing_mode = 'OKX_REFERENCE'
                    AND fixed_vnd_per_pi IS NULL
                    AND usdt_vnd_rate IS NOT NULL
                    AND length(trim(usdt_vnd_rate)) > 0
                    AND market_max_age_seconds IS NOT NULL
                )
            )
        )
    )
);

INSERT OR IGNORE INTO global_pricing_settings (
    id, pricing_mode, display_mode, is_enabled
) VALUES (1, 'FIXED', 'BOTH', 0);

CREATE TABLE IF NOT EXISTS pricing_rate_snapshots (
    id TEXT PRIMARY KEY,
    instrument TEXT NOT NULL CHECK (instrument = 'PI-USDT'),
    pi_usdt_rate TEXT NOT NULL
        CHECK (length(trim(pi_usdt_rate)) > 0),
    observed_at TEXT NOT NULL,
    source TEXT NOT NULL CHECK (source = 'OKX'),
    created_by_user_id TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by_user_id)
        REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_pricing_rate_snapshots_latest
ON pricing_rate_snapshots(created_at DESC, id);

CREATE TRIGGER IF NOT EXISTS trg_pricing_settings_require_actor_update
BEFORE UPDATE ON global_pricing_settings
WHEN NEW.updated_by_user_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'pricing_settings_actor_required');
END;

CREATE TRIGGER IF NOT EXISTS trg_pricing_settings_audit_update
AFTER UPDATE ON global_pricing_settings
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        before_state, after_state, reason, source, outcome
    ) VALUES (
        'pricing-config:' || lower(hex(randomblob(16))),
        NEW.updated_by_user_id,
        NEW.updated_by_user_id,
        'pricing.config.update',
        json_object(
            'mode', OLD.pricing_mode,
            'displayMode', OLD.display_mode,
            'enabled', OLD.is_enabled,
            'version', OLD.version
        ),
        json_object(
            'mode', NEW.pricing_mode,
            'displayMode', NEW.display_mode,
            'enabled', NEW.is_enabled,
            'version', NEW.version
        ),
        'Super Admin cập nhật cấu hình giá toàn hệ thống.',
        'database_trigger',
        'success'
    );
END;

CREATE TRIGGER IF NOT EXISTS trg_pricing_snapshot_require_actor
BEFORE INSERT ON pricing_rate_snapshots
WHEN NEW.created_by_user_id IS NULL
BEGIN
    SELECT RAISE(ABORT, 'pricing_snapshot_actor_required');
END;

CREATE TRIGGER IF NOT EXISTS trg_pricing_snapshot_audit_insert
AFTER INSERT ON pricing_rate_snapshots
BEGIN
    INSERT INTO privileged_operation_audit_logs (
        operation_id, actor_user_id, target_user_id, action_code,
        after_state, reason, source, outcome
    ) VALUES (
        'pricing-market-refresh:' || lower(hex(randomblob(16))),
        NEW.created_by_user_id,
        NEW.created_by_user_id,
        'pricing.market.refresh',
        json_object(
            'instrument', NEW.instrument,
            'rate', NEW.pi_usdt_rate,
            'observedAt', NEW.observed_at,
            'source', NEW.source
        ),
        'Super Admin làm mới tỷ giá tham chiếu OKX.',
        'database_trigger',
        'success'
    );
END;

-- ============================================================
-- END MIGRATION 0008
-- ============================================================
