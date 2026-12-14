
-- Store automatic PI-USDT market snapshots from OKX.
-- Keep automatic snapshots separate from manual Super Admin snapshots.

CREATE TABLE IF NOT EXISTS pricing_market_auto_snapshots (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    instrument TEXT NOT NULL
        CHECK (instrument = 'PI-USDT'),

    pi_usdt_rate TEXT NOT NULL
        CHECK (length(trim(pi_usdt_rate)) > 0),

    observed_at TEXT NOT NULL,

    source TEXT NOT NULL DEFAULT 'OKX',

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (instrument, observed_at)
);

CREATE INDEX IF NOT EXISTS idx_pricing_market_auto_snapshots_latest
ON pricing_market_auto_snapshots (
    instrument,
    observed_at DESC,
    id DESC
);
