interface PricingDatabase {
    prepare(query: string): D1PreparedStatement;
}

interface PricingSettingsRow {
    pricing_mode: string;
    is_enabled: number;
    market_max_age_seconds: number | null;
}

interface OkxTicker {
    instId: string;
    last: string;
    ts: string;
}

const OKX_TICKER_URL =
    "https://www.okx.com/api/v5/market/ticker?instId=PI-USDT";
const OKX_REQUEST_TIMEOUT_MS = 8_000;
const OKX_INSTRUMENT = "PI-USDT";

function isRecord(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

function isPositiveDecimal(value: string): boolean {
    return (
        value.length <= 40 &&
        /^\d+(?:\.\d+)?$/.test(value) &&
        /[1-9]/.test(value)
    );
}

function isOkxTicker(value: unknown): value is OkxTicker {
    return (
        isRecord(value) &&
        value.instId === OKX_INSTRUMENT &&
        typeof value.last === "string" &&
        isPositiveDecimal(value.last) &&
        typeof value.ts === "string" &&
        /^\d{13}$/.test(value.ts)
    );
}

async function readPricingSettings(
    db: PricingDatabase,
): Promise<PricingSettingsRow | null> {
    return db
        .prepare(
            `SELECT pricing_mode, is_enabled, market_max_age_seconds
             FROM global_pricing_settings
             WHERE id = 1
             LIMIT 1`,
        )
        .first<PricingSettingsRow>();
}

function isAutomaticOkxEnabled(
    settings: PricingSettingsRow | null,
): settings is PricingSettingsRow & {
    market_max_age_seconds: number;
} {
    return (
        settings !== null &&
        settings.is_enabled === 1 &&
        settings.pricing_mode === "OKX_REFERENCE" &&
        settings.market_max_age_seconds !== null &&
        Number.isSafeInteger(settings.market_max_age_seconds) &&
        settings.market_max_age_seconds >= 1
    );
}

async function fetchOkxTicker(): Promise<unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(
        () => controller.abort(),
        OKX_REQUEST_TIMEOUT_MS,
    );

    try {
        const response = await fetch(OKX_TICKER_URL, {
            method: "GET",
            headers: {
                Accept: "application/json",
            },
            signal: controller.signal,
        });

        if (!response.ok) {
            throw new Error(`OKX_HTTP_${response.status}`);
        }

        return await response.json() as unknown;
    } finally {
        clearTimeout(timeout);
    }
}

function getFreshTickerTimestamp(
    ticker: OkxTicker,
    maxAgeSeconds: number,
): { timestamp: number; observedAt: string } {
    const timestamp = Number(ticker.ts);

    if (!Number.isSafeInteger(timestamp) || timestamp <= 0) {
        throw new Error("OKX_INVALID_TICKER_TIMESTAMP");
    }

    const ageMilliseconds = Date.now() - timestamp;

    if (
        ageMilliseconds < 0 ||
        ageMilliseconds > maxAgeSeconds * 1_000
    ) {
        throw new Error("OKX_TICKER_STALE");
    }

    return {
        timestamp,
        observedAt: new Date(timestamp).toISOString(),
    };
}

/**
 * Tự động lấy tỷ giá PI-USDT từ OKX.
 *
 * Chỉ ghi snapshot khi:
 * - Giá Pi đang được bật và dùng chế độ OKX_REFERENCE.
 * - API trả về đúng mã PI-USDT và giá hợp lệ.
 * - Timestamp của ticker hợp lệ, không ở tương lai và còn mới.
 * - Cấu hình vẫn bật OKX tại thời điểm ghi dữ liệu.
 *
 * Snapshot tự động được lưu riêng, không ghi vào lịch sử cập nhật thủ công.
 * Timestamp đã tồn tại sẽ được bỏ qua nhờ UNIQUE(instrument, observed_at).
 *
 * Lỗi kết nối, HTTP hoặc dữ liệu API không hợp lệ sẽ được ném ra để Worker
 * có thể ghi log; tuyệt đối không tạo giá thay thế hoặc dùng giá giả.
 */
export async function refreshOkxMarketRateAutomatically(
    db: PricingDatabase,
): Promise<"stored" | "skipped"> {
    const initialSettings = await readPricingSettings(db);

    if (!isAutomaticOkxEnabled(initialSettings)) {
        return "skipped";
    }

    const payload = await fetchOkxTicker();

    if (
        !isRecord(payload) ||
        payload.code !== "0" ||
        !Array.isArray(payload.data) ||
        payload.data.length === 0 ||
        !isOkxTicker(payload.data[0])
    ) {
        throw new Error("OKX_INVALID_TICKER_RESPONSE");
    }

    const ticker = payload.data[0];
    const initialFreshness = getFreshTickerTimestamp(
        ticker,
        initialSettings.market_max_age_seconds,
    );

    // Kiểm tra lại cấu hình sau khi gọi OKX. Việc kiểm tra lần cuối trong
    // câu INSERT bên dưới còn ngăn lưu nếu cấu hình đổi giữa hai thao tác.
    const currentSettings = await readPricingSettings(db);

    if (!isAutomaticOkxEnabled(currentSettings)) {
        return "skipped";
    }

    // Tính lại tuổi dữ liệu tại thời điểm chuẩn bị ghi, không dùng tuổi dữ
    // liệu đã tính trước khi đọc lại cấu hình.
    const currentFreshness = getFreshTickerTimestamp(
        ticker,
        currentSettings.market_max_age_seconds,
    );

    if (currentFreshness.timestamp !== initialFreshness.timestamp) {
        throw new Error("OKX_TICKER_TIMESTAMP_CHANGED");
    }

    /*
     * INSERT ... SELECT kiểm tra cấu hình ngay trong câu lệnh ghi:
     * - Chế độ và trạng thái bật vẫn đúng.
     * - Snapshot vẫn nằm trong giới hạn tuổi hiện hành.
     * - Timestamp không nằm trong tương lai.
     *
     * INSERT OR IGNORE xử lý timestamp trùng theo UNIQUE(instrument,
     * observed_at) của migration 0022.
     */
    const result = await db
        .prepare(
            `INSERT OR IGNORE INTO pricing_market_auto_snapshots (
                instrument,
                pi_usdt_rate,
                observed_at,
                source
            )
            SELECT
                'PI-USDT',
                ?,
                ?,
                'OKX'
            WHERE EXISTS (
                SELECT 1
                FROM global_pricing_settings
                WHERE id = 1
                  AND is_enabled = 1
                  AND pricing_mode = 'OKX_REFERENCE'
                  AND market_max_age_seconds IS NOT NULL
                  AND market_max_age_seconds >= 1
                  AND julianday(?) IS NOT NULL
                  AND julianday(?) <= julianday('now')
                  AND julianday(?) >= julianday(
                      'now',
                      '-' || market_max_age_seconds || ' seconds'
                  )
            )`,
        )
        .bind(
            ticker.last,
            currentFreshness.observedAt,
            currentFreshness.observedAt,
            currentFreshness.observedAt,
            currentFreshness.observedAt,
        )
        .run();

    if (result.meta.changes === 0) {
        return "skipped";
    }

    if (result.meta.changes !== 1) {
        throw new Error("OKX_AUTO_SNAPSHOT_NOT_STORED");
    }

    return "stored";
}

/**
 * Dọn dữ liệu snapshot tự động đã quá 2 ngày.
 * Không xóa lịch sử tỷ giá thủ công của Super Admin.
 */
export async function purgeOldAutomaticOkxSnapshots(
    db: PricingDatabase,
): Promise<number> {
    const result = await db
        .prepare(
            `DELETE FROM pricing_market_auto_snapshots
             WHERE julianday(observed_at) < julianday('now', '-2 days')`,
        )
        .run();

    return result.meta.changes;
}
