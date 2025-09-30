import { NextRequest, NextResponse } from "next/server";

export const revalidate = 60;

type CacheEntry = { value: any; expiresAt: number };
const historyCache: Map<string, CacheEntry> = new Map();
const HISTORY_TTL_MS = 60_000;

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = (searchParams.get("id") || "bitcoin").trim();
  const daysParam = searchParams.get("days") || "30";
  const interval = searchParams.get("interval") || "daily"; // cg supported: hourly, daily

  const parsedDays = clamp(Number(daysParam), 1, 365);
  const cacheKey = `${id}:${parsedDays}:${interval}`;

  const now = Date.now();
  const cached = historyCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return NextResponse.json({ source: "cache", data: cached.value }, { status: 200 });
  }

  // Try CoinGecko market_chart
  try {
    const cg = await fetch(
      `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${parsedDays}&interval=${encodeURIComponent(interval)}`,
      { cache: "no-store" }
    );
    if (cg.ok) {
      const json = await cg.json();
      // json.prices: [ [timestamp(ms), price], ... ]
      const series = Array.isArray(json?.prices)
        ? json.prices.map((p: any[]) => ({ t: Number(p?.[0] || 0), v: Number(p?.[1] || 0) }))
        : [];
      const out = { id, currency: "usd", points: series };
      historyCache.set(cacheKey, { value: out, expiresAt: now + HISTORY_TTL_MS });
      return NextResponse.json({ source: "coingecko", data: out }, { status: 200 });
    }
  } catch {}

  // Fallback to CoinCap. Limited granularity: we fetch last N days daily candles.
  try {
    // CoinCap: /assets/:id/history?interval=d1
    const cc = await fetch(
      `https://api.coincap.io/v2/assets/${encodeURIComponent(id)}/history?interval=d1`,
      { cache: "no-store" }
    );
    if (!cc.ok) throw new Error("coincap history failed");
    const json = (await cc.json()) as { data: Array<{ time: number; priceUsd: string }> };
    const data = (json?.data || [])
      .slice(-(parsedDays + 1))
      .map((d) => ({ t: Number(d.time), v: Number(d.priceUsd || 0) }));
    const out = { id, currency: "usd", points: data };
    historyCache.set(cacheKey, { value: out, expiresAt: now + HISTORY_TTL_MS });
    return NextResponse.json({ source: "coincap", data: out }, { status: 200 });
  } catch (e) {
    const stale = historyCache.get(cacheKey);
    if (stale) {
      return NextResponse.json({ source: "cache-stale", data: stale.value }, { status: 200 });
    }
    return NextResponse.json(
      { error: "Failed to load history", detail: String((e as Error)?.message || e) },
      { status: 502 }
    );
  }
}


