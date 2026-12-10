
export type PricingMode = "FIXED" | "OKX_REFERENCE";

export type PriceDisplayMode = "PI" | "VND" | "BOTH";

export type PricingRoundingMode = "ceil" | "floor" | "half_up";

export interface PricingConfig {
    mode: PricingMode;
    fixedVndPerPi?: string;
    piUsdt?: string;
    usdtVnd?: string;
    source?: string;
    observedAt?: string;
    roundingMode?: PricingRoundingMode;
}

export interface PiQuote {
    vndPerPi: number;
    goodsVnd: number;
    goodsPi: number;
    goodsPiFormatted: string;
    goodsPiScaled: string;
    decimals: number;
    roundingMode: PricingRoundingMode;
    mode: PricingMode;
    source: string;
    observedAt: string;
}

interface Rational {
    numerator: bigint;
    denominator: bigint;
}

function toPositiveRational(value: string): Rational {
    if (
        typeof value !== "string" ||
        value.length > 40 ||
        !/^\d+(?:\.\d+)?$/.test(value)
    ) {
        throw new Error("Giá trị tỷ giá không hợp lệ.");
    }

    const [whole, fraction = ""] = value.split(".");
    const numerator = BigInt(`${whole}${fraction}`);

    if (numerator <= BigInt(0)) {
        throw new Error("Tỷ giá phải lớn hơn 0.");
    }

    return {
        numerator,
        denominator: BigInt(10) ** BigInt(fraction.length),
    };
}

function validateObservedAt(value: string | undefined): string {
    if (
        !value ||
        !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString() !== value
    ) {
        throw new Error("Thời điểm tỷ giá không hợp lệ.");
    }

    return value;
}

function formatScaledInteger(
    value: bigint,
    decimals: number,
): string {
    const negative = value < BigInt(0);
    const absoluteValue = negative ? -value : value;

    if (decimals === 0) {
        return `${negative ? "-" : ""}${absoluteValue.toString()}`;
    }

    const scale = BigInt(10) ** BigInt(decimals);
    const whole = absoluteValue / scale;
    const fraction = (absoluteValue % scale)
        .toString()
        .padStart(decimals, "0");

    const trimmedFraction = fraction.replace(/0+$/, "");

    if (!trimmedFraction) {
        return `${negative ? "-" : ""}${whole.toString()}`;
    }

    return `${negative ? "-" : ""}${whole.toString()}.${trimmedFraction}`;
}

function rationalToNumber(rate: Rational): number {
    const result =
        Number(rate.numerator) / Number(rate.denominator);

    if (!Number.isFinite(result) || result <= 0) {
        throw new Error("Không thể chuyển đổi tỷ giá.");
    }

    return result;
}

function getRate(config: PricingConfig): {
    rate: Rational;
    vndPerPi: number;
    source: string;
} {
    if (config.mode === "FIXED") {
        if (
            !config.fixedVndPerPi ||
            config.piUsdt !== undefined ||
            config.usdtVnd !== undefined
        ) {
            throw new Error("Cấu hình tỷ giá Pi cố định không hợp lệ.");
        }

        const rate = toPositiveRational(config.fixedVndPerPi);

        return {
            rate,
            vndPerPi: rationalToNumber(rate),
            source: "ADMIN:FIXED",
        };
    }

    if (config.mode === "OKX_REFERENCE") {
        if (
            !config.piUsdt ||
            !config.usdtVnd ||
            config.fixedVndPerPi !== undefined
        ) {
            throw new Error("Cấu hình tỷ giá OKX không hợp lệ.");
        }

        if (config.source !== "OKX:PI-USDT") {
            throw new Error("Nguồn tỷ giá Pi không hợp lệ.");
        }

        const piUsdt = toPositiveRational(config.piUsdt);
        const usdtVnd = toPositiveRational(config.usdtVnd);

        const rate: Rational = {
            numerator: piUsdt.numerator * usdtVnd.numerator,
            denominator: piUsdt.denominator * usdtVnd.denominator,
        };

        return {
            rate,
            vndPerPi: rationalToNumber(rate),
            source: "OKX:PI-USDT x ADMIN:USDT-VND",
        };
    }

    throw new Error("Phương thức định giá không được hỗ trợ.");
}

export function quoteGoodsInPi(
    goodsVnd: number,
    config: PricingConfig,
    decimals: number,
): PiQuote {
    if (
        !Number.isSafeInteger(goodsVnd) ||
        goodsVnd < 0
    ) {
        throw new Error("Giá sản phẩm VND không hợp lệ.");
    }

    if (
        !Number.isInteger(decimals) ||
        decimals < 0 ||
        decimals > 12
    ) {
        throw new Error("Số chữ số thập phân Pi không hợp lệ.");
    }

    const roundingMode =
        config.roundingMode ?? "half_up";

    if (
        roundingMode !== "ceil" &&
        roundingMode !== "floor" &&
        roundingMode !== "half_up"
    ) {
        throw new Error("Phương thức làm tròn không hợp lệ.");
    }

    const { rate, vndPerPi, source } = getRate(config);
    const observedAt = validateObservedAt(config.observedAt);

    const scale = BigInt(10) ** BigInt(decimals);

    const scaledNumerator =
        BigInt(goodsVnd) * scale * rate.denominator;

    let scaledQuote =
        scaledNumerator / rate.numerator;

    const remainder =
        scaledNumerator % rate.numerator;

    if (roundingMode === "ceil") {
        if (remainder !== BigInt(0)) {
            scaledQuote += BigInt(1);
        }
    } else if (roundingMode === "half_up") {
        if (remainder * BigInt(2) >= rate.numerator) {
            scaledQuote += BigInt(1);
        }
    }

    if (
        scaledQuote < BigInt(0) ||
        scaledQuote > BigInt(Number.MAX_SAFE_INTEGER)
    ) {
        throw new Error("Giá Pi vượt quá giới hạn cho phép.");
    }

    const goodsPiScaled = scaledQuote.toString();
    const goodsPiFormatted = formatScaledInteger(
        scaledQuote,
        decimals,
    );

    const goodsPi = Number(goodsPiFormatted);

    if (!Number.isFinite(goodsPi)) {
        throw new Error("Không thể chuyển đổi giá sản phẩm sang Pi.");
    }

    return {
        vndPerPi,
        goodsVnd,
        goodsPi,
        goodsPiFormatted,
        goodsPiScaled,
        decimals,
        roundingMode,
        mode: config.mode,
        source,
        observedAt,
    };
}
