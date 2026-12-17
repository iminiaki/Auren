import { NextRequest, NextResponse } from "next/server";

export const revalidate = 30;

// Simple in-memory TTL cache for markets list
type CacheEntry = { value: unknown; expiresAt: number };
const marketsCacheMap: Map<string, CacheEntry> = new Map();
const MARKETS_TTL_MS = 30_000; // 30s

async function fetchWithTimeout(url: string, init?: RequestInit & { timeoutMs?: number }) {
  const { timeoutMs = 8000, ...rest } = init || {};
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...rest, signal: controller.signal, cache: "no-store" });
    return res;
  } finally {
    clearTimeout(id);
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const perPage = Math.min(100, Math.max(1, Number(searchParams.get("per_page") || 25)));
  const cacheKey = `${page}:${perPage}`;
  const now = Date.now();
  const existing = marketsCacheMap.get(cacheKey);
  if (existing && existing.expiresAt > now) {
    return NextResponse.json({ source: "cache", data: existing.value }, { status: 200 });
  }
  try {
    // Try CoinGecko first
    const cg = await fetchWithTimeout(
      `https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=${perPage}&page=${page}&sparkline=true&price_change_percentage=24h,7d`,
      { timeoutMs: 7000 }
    );
    if (cg.ok) {
      const data = await cg.json();
      marketsCacheMap.set(cacheKey, { value: data, expiresAt: now + MARKETS_TTL_MS });
      return NextResponse.json({ source: "coingecko", data }, { status: 200 });
    }
    if (cg.status !== 429) {
      // non-rate-limit error, fall through to fallback
      // but include status text for debugging
      // no-op
    }
  } catch {}

  // Fallback to CoinCap
  try {
    const cc = await fetchWithTimeout(`https://api.coincap.io/v2/assets?limit=${perPage}&offset=${(page - 1) * perPage}`, { timeoutMs: 7000 });
    if (!cc.ok) throw new Error("coincap failed");
    const json = (await cc.json()) as { data: Array<{ id: string; rank: string; symbol: string; name: string; priceUsd: string; changePercent24Hr: string; marketCapUsd: string; volumeUsd24Hr: string }> };
    const mapped = (json?.data || []).map((a) => ({
      id: a.id,
      symbol: a.symbol?.toLowerCase?.() || a.symbol,
      name: a.name,
      image: `https://assets.coincap.io/assets/icons/${a.symbol?.toLowerCase?.()}@2x.png`,
      current_price: Number(a.priceUsd || 0),
      price_change_percentage_24h: Number(a.changePercent24Hr || 0),
      market_cap: Number(a.marketCapUsd || 0),
      market_cap_rank: Number(a.rank || 0) || null,
      total_volume: Number(a.volumeUsd24Hr || 0),
      sparkline_in_7d: null,
    }));
    marketsCacheMap.set(cacheKey, { value: mapped, expiresAt: now + MARKETS_TTL_MS });
    return NextResponse.json({ source: "coincap", data: mapped }, { status: 200 });
  } catch (e) {
    // Serve stale cache if available
    const stale = marketsCacheMap.get(cacheKey);
    if (stale) {
      return NextResponse.json({ source: "cache-stale", data: stale.value }, { status: 200 });
    }
    return NextResponse.json(
      { error: "Failed to load markets", detail: String((e as Error)?.message || e) },
      { status: 502 }
    );
  }
}


