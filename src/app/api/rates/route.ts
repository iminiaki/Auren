import { NextResponse } from "next/server";

// Ensure this API route is always dynamic (no Next static caching)
export const dynamic = "force-dynamic";
export const revalidate = 0;

// Simple TTL cache for fiat rates
type CacheEntry = { value: { usd_to_toman: number }; expiresAt: number };
let ratesCache: CacheEntry | null = null;
const RATES_TTL_MS = 20 * 60 * 1000; // 20 minutes

// We need USD -> Toman. Many APIs expose IRR (Rial). 1 Toman = 10 Rials.
// Prefer local Iranian providers (e.g., Navasan) if configured, else fall back.
export async function GET() {
  const now = Date.now();
  if (ratesCache && ratesCache.expiresAt > now) {
    return NextResponse.json({ source: "cache", data: ratesCache.value }, { status: 200 });
  }

  // Optional manual override for quick hotfixing
  const manualOverride = Number(process.env.TOMAN_OVERRIDE_RATE || "");
  if (Number.isFinite(manualOverride) && manualOverride > 0) {
    const payload = { usd_to_toman: manualOverride };
    ratesCache = { value: payload, expiresAt: now + RATES_TTL_MS };
    return NextResponse.json({ source: "override", data: payload }, { status: 200 });
  }

  // Provider 1: Navasan (Iran local). Uses provided key or env var.
  const navasanKey = process.env.NAVASAN_API_KEY || "freeOaiXkNcYzrG0PWzDoyrvZjkwQPmR";
  if (navasanKey) {
    try {
      // Per docs, latest endpoint supports item filtering. Use usd_sell to get market USD price.
      // Docs: http://api.navasan.tech/latest/?api_key=...&item=usd_sell
      const res = await fetch(
        `http://api.navasan.tech/latest/?api_key=${encodeURIComponent(navasanKey)}&item=usd_sell`,
        { cache: "no-store" }
      );
      if (!res.ok) throw new Error("navasan failed");
      const json = (await res.json()) as { usd_sell?: { value?: string | number } };
      // Expected shape: { usd_sell: { value: "11290", ... } }
      const candidate = json?.usd_sell?.value;
      const toman = Number(candidate);
      if (!Number.isFinite(toman) || toman! <= 0) throw new Error("navasan parse error");
      // Navasan returns toman already, no IRR->toman conversion needed
      const payload = { usd_to_toman: toman! };
      ratesCache = { value: payload, expiresAt: now + RATES_TTL_MS };
      return NextResponse.json({ source: "navasan", data: payload }, { status: 200 });
    } catch {}
  }

  // Provider 2: Generic FX (last resort)
  try {
    const res = await fetch("https://api.exchangerate.host/latest?base=USD&symbols=IRR", { cache: "no-store" });
    if (!res.ok) throw new Error("exchangerate.host failed");
    const json = await res.json();
    const irr = json?.rates?.IRR;
    if (!irr) throw new Error("missing IRR");
    const payload = { usd_to_toman: irr / 10 };
    ratesCache = { value: payload, expiresAt: now + RATES_TTL_MS };
    return NextResponse.json({ source: "exchangerate.host", data: payload }, { status: 200 });
  } catch {}

  if (ratesCache) {
    return NextResponse.json({ source: "cache-stale", data: ratesCache.value }, { status: 200 });
  }
  return NextResponse.json({ error: "Failed to load rates" }, { status: 502 });
}


