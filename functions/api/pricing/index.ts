interface Env {
  // Store secrets/configuration in Cloudflare environment variables or a DB.
  PRICING_CONFIG_JSON: string;
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  try {
    const config = JSON.parse(env.PRICING_CONFIG_JSON);
    return Response.json({
      mode: config.mode,
      fixedVndPerPi: config.fixedVndPerPi ?? null,
      piUsdt: config.piUsdt ?? null,
      usdtVnd: config.usdtVnd ?? null,
      source: config.source ?? null,
      observedAt: config.observedAt ?? null
    }, {
      headers: { "Cache-Control": "no-store" }
    });
  } catch {
    return Response.json({ error: "Pricing configuration unavailable" }, { status: 503 });
  }
};
