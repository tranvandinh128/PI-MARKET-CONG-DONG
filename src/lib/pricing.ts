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
    if (value.length > 40 || !/^\d+(?:\.\d+)?$/.test(value)) {
        throw new Error("Rates must be positive decimal strings.");
    }

    const [whole, fraction = ""] = value.split(".");
    const digits = BigInt(`${whole}${fraction}`);
    if (digits <= BigInt(0)) {
        throw new Error("Rates must be positive decimal strings.");
    }

    return {
        numerator: digits,
        denominator: BigInt(10) ** BigInt(fraction.length),
    };
}

function validateObservedAt(value: string | undefined): string {
    if (
        !value ||
        !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString() !== value
    ) {
        throw new Error("A valid ISO 8601 observedAt timestamp is required.");
    }

    return value;
}

function formatScaledInteger(value: bigint, decimals: number): string {
    const digits = value.toString().padStart(decimals + 1, "0");
    if (decimals === 0) return digits;

    const whole = digits.slice(0, -decimals);
    const fraction = digits.slice(-decimals).replace(/0+$/, "");
    return fraction.length > 0 ? `${whole}.${fraction}` : whole;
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
            throw new Error("FIXED mode requires only fixedVndPerPi.");
        }

        return {
            rate: toPositiveRational(config.fixedVndPerPi),
            vndPerPi: Number(config.fixedVndPerPi),
            source: "ADMIN_FIXED",
        };
    }

    if (
        config.mode !== "OKX_REFERENCE" ||
        !config.piUsdt ||
        !config.usdtVnd ||
        config.fixedVndPerPi !== undefined ||
        config.source !== "OKX:PI-USDT"
    ) {
        throw new Error(
            "OKX_REFERENCE requires a fresh PI-USDT quote and configured USDT/VND rate.",
        );
    }

    const piUsdt = toPositiveRational(config.piUsdt);
    const usdtVnd = toPositiveRational(config.usdtVnd);
    return {
        rate: {
            numerator: piUsdt.numerator * usdtVnd.numerator,
            denominator: piUsdt.denominator * usdtVnd.denominator,
        },
        vndPerPi: Number(config.piUsdt) * Number(config.usdtVnd),
        source: "OKX:PI-USDT × ADMIN:USDT-VND",
    };
}

export function quoteGoodsInPi(
    goodsVnd: number,
    config: PricingConfig,
    decimals: number,
): PiQuote {
    if (!Number.isSafeInteger(goodsVnd) || goodsVnd < 0) {
        throw new Error("goodsVnd must be a non-negative safe integer.");
    }
    if (!Number.isInteger(decimals) || decimals < 0 || decimals > 12) {
        throw new Error("decimals must be an integer between 0 and 12.");
    }
    if (
        config.roundingMode !== "ceil" &&
        config.roundingMode !== "floor" &&
        config.roundingMode !== "half_up"
    ) {
        throw new Error("An approved roundingMode must be provided.");
    }

    const { rate, vndPerPi, source } = getRate(config);
    if (!Number.isFinite(vndPerPi)) {
        throw new Error("Calculated VND per Pi rate is out of range.");
    }
    const observedAt = validateObservedAt(config.observedAt);
    const scale = BigInt(10) ** BigInt(decimals);
    const scaledNumerator =
        BigInt(goodsVnd) * scale * rate.denominator;
    let scaledQuote = scaledNumerator / rate.numerator;
    const remainder = scaledNumerator % rate.numerator;

    if (
        config.roundingMode === "ceil" &&
        remainder !== BigInt(0)
    ) {
        scaledQuote += BigInt(1);
    } else if (
        config.roundingMode === "half_up" &&
        remainder * BigInt(2) >= rate.numerator
    ) {
        scaledQuote += BigInt(1);
    }

    if (scaledQuote < BigInt(0) ||
        scaledQuote > BigInt(Number.MAX_SAFE_INTEGER)
    ) {
        throw new Error("Quoted Pi amount exceeds the supported precision.");
    }

    return {
        vndPerPi,
        goodsVnd,
        goodsPi: Number(scaledQuote) / Number(scale),
        goodsPiFormatted: formatScaledInteger(scaledQuote, decimals),
        goodsPiScaled: scaledQuote.toString(),
        decimals,
        roundingMode: config.roundingMode,
        mode: config.mode,
        source,
        observedAt,
    };
}
