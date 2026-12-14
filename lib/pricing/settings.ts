import {
    quoteGoodsInPi,
} from "@/src/lib/pricing";

import type {
    PricingConfig,
    PricingMode,
    PricingRoundingMode,
    PriceDisplayMode,
} from "@/lib/pricing/types";

interface PricingDatabase {
    prepare(query: string): D1PreparedStatement;
    batch<T = unknown>(
        statements: D1PreparedStatement[],
    ): Promise<D1Result<T>[]>;
}

interface PricingSettingsRow {
    pricing_mode: PricingMode;
    display_mode: PriceDisplayMode;
    is_enabled: number;
    fixed_vnd_per_pi: string | null;
    usdt_vnd_rate: string | null;
    rounding_mode: PricingRoundingMode | null;
    pi_decimals: number | null;
    market_max_age_seconds: number | null;
    version: number;
    updated_at: string;
}

interface PricingSnapshotRow {
    pi_usdt_rate: string;
    observed_at: string;
}

export interface AdminPricingSettings {
    pricingMode: PricingMode;
    displayMode: PriceDisplayMode;
    enabled: boolean;
    fixedVndPerPi: string | null;
    usdtVndRate: string | null;
    roundingMode: PricingRoundingMode | null;
    piDecimals: number | null;
    marketMaxAgeSeconds: number | null;
    version: number;
    updatedAt: string;
    latestMarketRate: {
        piUsdtRate: string;
        observedAt: string;
    } | null;
}

export interface PublicPricingSettings {
    displayMode: PriceDisplayMode;
    enabled: boolean;
    pricingMode: PricingMode;
    piDecimals: number | null;
    roundingMode: PricingRoundingMode | null;
    rate: PricingConfig | null;
    unavailableReason: string | null;
}

export interface UpdatePricingInput {
    pricingMode: PricingMode;
    displayMode: PriceDisplayMode;
    enabled: boolean;
    fixedVndPerPi: string | null;
    usdtVndRate: string | null;
    roundingMode: PricingRoundingMode | null;
    piDecimals: number | null;
    marketMaxAgeSeconds: number | null;
    version: number;
}

interface MutationResult {
    meta: {
        changes: number;
    };
}

export class PricingSettingsError extends Error {
    readonly code: "invalid_input" | "version_conflict" | "market_rate_unavailable";

    constructor(
        code: "invalid_input" | "version_conflict" | "market_rate_unavailable",
        message: string,
    ) {
        super(message);
        this.name = "PricingSettingsError";
        this.code = code;
    }
}

function isPositiveDecimal(value: string): boolean {
    return (
        value.length <= 40 &&
        /^\d+(?:\.\d+)?$/.test(value) &&
        /[1-9]/.test(value)
    );
}

function asIsoTimestamp(value: string): string | null {
    const normalized = value.includes("T")
        ? value
        : `${value.replace(" ", "T")}Z`;
    const timestamp = Date.parse(normalized);
    if (!Number.isFinite(timestamp)) return null;
    return new Date(timestamp).toISOString();
}

function validateInput(input: UpdatePricingInput): void {
    if (
        (input.pricingMode !== "FIXED" &&
            input.pricingMode !== "OKX_REFERENCE") ||
        (input.displayMode !== "PI" &&
            input.displayMode !== "VND" &&
            input.displayMode !== "BOTH") ||
        typeof input.enabled !== "boolean" ||
        !Number.isSafeInteger(input.version) ||
        input.version < 0 ||
        (input.roundingMode !== null &&
            input.roundingMode !== "ceil" &&
            input.roundingMode !== "floor" &&
            input.roundingMode !== "half_up") ||
        (input.piDecimals !== null &&
            (!Number.isInteger(input.piDecimals) ||
                input.piDecimals < 0 ||
                input.piDecimals > 12)) ||
        (input.marketMaxAgeSeconds !== null &&
            (!Number.isSafeInteger(input.marketMaxAgeSeconds) ||
                input.marketMaxAgeSeconds < 1))
    ) {
        throw new PricingSettingsError(
            "invalid_input",
            "Cấu hình giá không hợp lệ.",
        );
    }

    if (
        input.fixedVndPerPi !== null &&
        !isPositiveDecimal(input.fixedVndPerPi)
    ) {
        throw new PricingSettingsError(
            "invalid_input",
            "Tỷ giá cố định phải là số thập phân dương.",
        );
    }
    if (
        input.usdtVndRate !== null &&
        !isPositiveDecimal(input.usdtVndRate)
    ) {
        throw new PricingSettingsError(
            "invalid_input",
            "Tỷ giá USDT/VNĐ phải là số thập phân dương.",
        );
    }

    if (input.pricingMode === "FIXED" && input.usdtVndRate !== null) {
        throw new PricingSettingsError(
            "invalid_input",
            "Chế độ cố định không nhận tỷ giá USDT/VNĐ.",
        );
    }
    if (
        input.pricingMode === "OKX_REFERENCE" &&
        input.fixedVndPerPi !== null
    ) {
        throw new PricingSettingsError(
            "invalid_input",
            "Chế độ tham chiếu OKX không nhận tỷ giá Pi cố định.",
        );
    }

    if (
        input.enabled &&
        (input.roundingMode === null || input.piDecimals === null)
    ) {
        throw new PricingSettingsError(
            "invalid_input",
            "Cần chọn quy tắc làm tròn và số chữ số Pi trước khi bật giá Pi.",
        );
    }
    if (
        input.enabled &&
        input.pricingMode === "FIXED" &&
        input.fixedVndPerPi === null
    ) {
        throw new PricingSettingsError(
            "invalid_input",
            "Nhập tỷ giá VNĐ/Pi trước khi bật chế độ cố định.",
        );
    }
    if (
        input.enabled &&
        input.pricingMode === "OKX_REFERENCE" &&
        (input.usdtVndRate === null ||
            input.marketMaxAgeSeconds === null)
    ) {
        throw new PricingSettingsError(
            "invalid_input",
            "Chế độ OKX cần tỷ giá USDT/VNĐ và giới hạn độ cũ của dữ liệu.",
        );
    }
}

async function getSettingsRow(
    db: PricingDatabase,
): Promise<PricingSettingsRow> {
    const settings = await db
        .prepare(
            `SELECT pricing_mode, display_mode, is_enabled,
                    fixed_vnd_per_pi, usdt_vnd_rate, rounding_mode,
                    pi_decimals, market_max_age_seconds, version, updated_at
             FROM global_pricing_settings
             WHERE id = 1
             LIMIT 1`,
        )
        .first<PricingSettingsRow>();

    if (!settings) {
        throw new Error("Global pricing settings row is missing.");
    }
    return settings;
}


async function getLatestMarketSnapshot(
    db: PricingDatabase,
): Promise<PricingSnapshotRow | null> {
    return db
        .prepare(
            `SELECT pi_usdt_rate, observed_at
             FROM (
                 SELECT pi_usdt_rate, observed_at, id
                 FROM pricing_rate_snapshots

                 UNION ALL

                 SELECT pi_usdt_rate, observed_at, id
                 FROM pricing_market_auto_snapshots
             )
             ORDER BY observed_at DESC, id DESC
             LIMIT 1`,
        )
        .first<PricingSnapshotRow>();
}


function isFresh(
    observedAt: string,
    maxAgeSeconds: number | null,
): boolean {
    if (maxAgeSeconds === null) return false;
    const isoTimestamp = asIsoTimestamp(observedAt);
    const timestamp = isoTimestamp ? Date.parse(isoTimestamp) : Number.NaN;
    const ageMilliseconds = Date.now() - timestamp;
    return (
        Number.isFinite(timestamp) &&
        ageMilliseconds >= 0 &&
        ageMilliseconds <= maxAgeSeconds * 1000
    );
}

export async function getAdminPricingSettings(
    db: PricingDatabase,
): Promise<AdminPricingSettings> {
    const [settings, snapshot] = await Promise.all([
        getSettingsRow(db),
        getLatestMarketSnapshot(db),
    ]);

    return {
        pricingMode: settings.pricing_mode,
        displayMode: settings.display_mode,
        enabled: settings.is_enabled === 1,
        fixedVndPerPi: settings.fixed_vnd_per_pi,
        usdtVndRate: settings.usdt_vnd_rate,
        roundingMode: settings.rounding_mode,
        piDecimals: settings.pi_decimals,
        marketMaxAgeSeconds: settings.market_max_age_seconds,
        version: settings.version,
        updatedAt: settings.updated_at,
        latestMarketRate: snapshot
            ? {
                piUsdtRate: snapshot.pi_usdt_rate,
                observedAt: snapshot.observed_at,
            }
            : null,
    };
}

export async function getPublicPricingSettings(
    db: PricingDatabase,
): Promise<PublicPricingSettings> {
    const settings = await getSettingsRow(db);
    const base = {
        displayMode: settings.display_mode,
        enabled: settings.is_enabled === 1,
        pricingMode: settings.pricing_mode,
        piDecimals: settings.pi_decimals,
        roundingMode: settings.rounding_mode,
    };

    if (!settings.is_enabled || !settings.rounding_mode) {
        return {
            ...base,
            rate: null,
            unavailableReason: "Giá Pi chưa được Super Admin kích hoạt.",
        };
    }

    if (settings.pricing_mode === "FIXED") {
        const observedAt = asIsoTimestamp(settings.updated_at);
        if (!settings.fixed_vnd_per_pi || !observedAt) {
            return {
                ...base,
                rate: null,
                unavailableReason: "Cấu hình giá cố định chưa hoàn chỉnh.",
            };
        }

        return {
            ...base,
            rate: {
                mode: "FIXED",
                fixedVndPerPi: settings.fixed_vnd_per_pi,
                roundingMode: settings.rounding_mode,
                observedAt,
            },
            unavailableReason: null,
        };
    }

    const snapshot = await getLatestMarketSnapshot(db);
    if (
        !snapshot ||
        !settings.usdt_vnd_rate ||
        !isFresh(snapshot.observed_at, settings.market_max_age_seconds) ||
        !asIsoTimestamp(snapshot.observed_at)
    ) {
        return {
            ...base,
            rate: null,
            unavailableReason:
                "Tỷ giá OKX chưa có hoặc đã quá thời hạn cho phép; giá Pi đang tạm ẩn.",
        };
    }

    return {
        ...base,
        rate: {
            mode: "OKX_REFERENCE",
            piUsdt: snapshot.pi_usdt_rate,
            usdtVnd: settings.usdt_vnd_rate,
            source: "OKX:PI-USDT",
            roundingMode: settings.rounding_mode,
            observedAt: asIsoTimestamp(snapshot.observed_at) as string,
        },
        unavailableReason: null,
    };
}

export async function saveGlobalPricingSettings(
    db: PricingDatabase,
    actorUserId: string,
    input: UpdatePricingInput,
): Promise<void> {
    validateInput(input);

    // Persist only the fields that belong to the selected pricing mode.
    // FIXED must never store OKX freshness settings; OKX must never store
    // the fixed VND/Pi rate. This keeps the row consistent with the D1 CHECK.
    const fixedVndPerPi =
        input.pricingMode === "FIXED" ? input.fixedVndPerPi : null;
    const usdtVndRate =
        input.pricingMode === "OKX_REFERENCE" ? input.usdtVndRate : null;
    const marketMaxAgeSeconds =
        input.pricingMode === "OKX_REFERENCE"
            ? input.marketMaxAgeSeconds
            : null;

    // Read the current row before deciding whether this request is a no-op.
    // A stale form must never be treated as a successful no-op.
    const current = await getSettingsRow(db);
    if (current.version !== input.version) {
        throw new PricingSettingsError(
            "version_conflict",
            "Cấu hình đã được thay đổi ở phiên khác. Hãy tải lại trước khi lưu.",
        );
    }

    const hasChanges =
        current.pricing_mode !== input.pricingMode ||
        current.display_mode !== input.displayMode ||
        current.is_enabled !== Number(input.enabled) ||
        current.fixed_vnd_per_pi !== fixedVndPerPi ||
        current.usdt_vnd_rate !== usdtVndRate ||
        current.rounding_mode !== input.roundingMode ||
        current.pi_decimals !== input.piDecimals ||
        current.market_max_age_seconds !== marketMaxAgeSeconds;

    // Do not update the row for an unchanged configuration. This avoids
    // incrementing version and firing the database audit trigger needlessly.
    if (!hasChanges) {
        return;
    }

    if (input.enabled && input.pricingMode === "OKX_REFERENCE") {
        const snapshot = await getLatestMarketSnapshot(db);
        if (
            !snapshot ||
            !isFresh(snapshot.observed_at, marketMaxAgeSeconds)
        ) {
            throw new PricingSettingsError(
                "market_rate_unavailable",
                "Không thể bật giá OKX khi chưa có tỷ giá PI-USDT còn mới.",
            );
        }
    }

    const result = await db
        .prepare(
            `UPDATE global_pricing_settings
             SET pricing_mode = ?,
                 display_mode = ?,
                 is_enabled = ?,
                 fixed_vnd_per_pi = ?,
                 usdt_vnd_rate = ?,
                 rounding_mode = ?,
                 pi_decimals = ?,
                 market_max_age_seconds = ?,
                 version = version + 1,
                 updated_by_user_id = ?,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = 1
               AND version = ?`,
        )
        .bind(
            input.pricingMode,
            input.displayMode,
            Number(input.enabled),
            fixedVndPerPi,
            usdtVndRate,
            input.roundingMode,
            input.piDecimals,
            marketMaxAgeSeconds,
            actorUserId,
            input.version,
        )
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new PricingSettingsError(
            "version_conflict",
            "Cấu hình đã được thay đổi ở phiên khác. Hãy tải lại trước khi lưu.",
        );
    }
}




export async function recordOkxMarketRate(
    db: PricingDatabase,
    actorUserId: string,
    piUsdtRate: string,
    observedAt: string,
): Promise<void> {
    const normalizedObservedAt = asIsoTimestamp(observedAt);
    const timestamp = normalizedObservedAt
        ? Date.parse(normalizedObservedAt)
        : Number.NaN;

    if (
        !isPositiveDecimal(piUsdtRate) ||
        !Number.isFinite(timestamp) ||
        timestamp <= 0 ||
        timestamp > Date.now()
    ) {
        throw new PricingSettingsError(
            "invalid_input",
            "Dữ liệu tỷ giá OKX không hợp lệ.",
        );
    }

    const result = await db
        .prepare(
            `INSERT INTO pricing_rate_snapshots (
                id,
                instrument,
                pi_usdt_rate,
                observed_at,
                source,
                created_by_user_id
            ) VALUES (?, 'PI-USDT', ?, ?, 'OKX', ?)`,
        )
        .bind(
            crypto.randomUUID(),
            piUsdtRate,
            normalizedObservedAt,
            actorUserId,
        )
        .run<MutationResult>();

    if (result.meta.changes !== 1) {
        throw new Error("OKX rate snapshot was not stored.");
    }
}





export function quoteProductPriceInPi(
    priceVnd: number,
    settings: PublicPricingSettings,
): string | null {
    if (
        !settings.enabled ||
        !settings.rate ||
        settings.piDecimals === null ||
        settings.roundingMode === null
    ) {
        return null;
    }

    return quoteGoodsInPi(priceVnd, {
        ...settings.rate,
        roundingMode: settings.roundingMode,
    }, settings.piDecimals).goodsPiFormatted;
}
