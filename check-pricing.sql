SELECT
    pricing_mode,
    display_mode,
    is_enabled,
    fixed_vnd_per_pi,
    usdt_vnd_rate,
    rounding_mode,
    pi_decimals,
    market_max_age_seconds,
    version,
    updated_at
FROM global_pricing_settings
WHERE id = 1;

SELECT
    instrument,
    pi_usdt_rate,
    observed_at,
    source
FROM pricing_rate_snapshots
ORDER BY observed_at DESC, id DESC
LIMIT 5;
