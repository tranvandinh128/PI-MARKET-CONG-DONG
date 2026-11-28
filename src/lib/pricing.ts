export type PricingMode = "FIXED" | "MARKET_REFERENCE";

export interface PricingConfig {
  mode: PricingMode;
  fixedVndPerPi?: number;
  piUsdt?: number;
  usdtVnd?: number;
  source?: string;
  observedAt?: string;
}

export interface PiQuote {
  vndPerPi: number;
  goodsVnd: number;
  goodsPi: number;
  mode: PricingMode;
  source: string;
  observedAt: string;
}

/**
 * Pure calculation only. Production must validate quote freshness,
 * source authenticity, configured rounding and minimum/maximum limits.
 */
export function quoteGoodsInPi(
  goodsVnd: number,
  config: PricingConfig,
  decimals = 6
): PiQuote {
  if (!Number.isFinite(goodsVnd) || goodsVnd <= 0) {
    throw new Error("goodsVnd must be a positive number");
  }

  let vndPerPi: number;
  let source: string;

  if (config.mode === "FIXED") {
    if (!config.fixedVndPerPi || config.fixedVndPerPi <= 0) {
      throw new Error("A positive fixedVndPerPi is required");
    }
    vndPerPi = config.fixedVndPerPi;
    source = "ADMIN_FIXED";
  } else {
    if (!config.piUsdt || config.piUsdt <= 0 ||
        !config.usdtVnd || config.usdtVnd <= 0) {
      throw new Error("Valid PI/USDT and USDT/VND rates are required");
    }
    vndPerPi = config.piUsdt * config.usdtVnd;
    source = config.source ?? "MARKET_REFERENCE";
  }

  const factor = 10 ** decimals;
  const goodsPi = Math.ceil((goodsVnd / vndPerPi) * factor) / factor;

  return {
    vndPerPi,
    goodsVnd,
    goodsPi,
    mode: config.mode,
    source,
    observedAt: config.observedAt ?? new Date().toISOString()
  };
}
