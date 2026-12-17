import { NextRequest, NextResponse } from "next/server";

export const revalidate = 45;

// Simple in-memory TTL cache scoped to this server instance
type CacheEntry = { value: unknown; expiresAt: number };
const simplePriceCache: Map<string, CacheEntry> = new Map();
const SIMPLE_PRICE_TTL_MS = 30_000; // 30s TTL to smooth transient failures

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ids = searchParams.get("ids") || "bitcoin,ethereum";

  // Serve from cache if fresh
  const now = Date.now();
  const cacheKey = ids;
  const cached = simplePriceCache.get(cacheKey);
  if (cached && cached.expiresAt > now) {
    return NextResponse.json({ source: "cache", data: cached.value }, { status: 200 });
  }

  // Try CoinGecko first
  try {
    const cg = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=usd`,
      { cache: "no-store" }
    );
    if (cg.ok) {
      const data = (await cg.json()) as unknown;
      simplePriceCache.set(cacheKey, { value: data, expiresAt: now + SIMPLE_PRICE_TTL_MS });
      return NextResponse.json({ source: "coingecko", data }, { status: 200 });
    }
  } catch {}

  // Fallback to CoinCap by mapping ids to symbols
  try {
    const list = ids.split(",").map((s) => s.trim()).filter(Boolean);
    const resp = await fetch("https://api.coincap.io/v2/assets?limit=2000", { cache: "no-store" });
    if (!resp.ok) throw new Error("coincap list failed");
    const json = (await resp.json()) as { data: Array<{ id: string; priceUsd: string }> };
    const map: Record<string, { id: string; priceUsd: string }> = {};
    for (const a of json?.data || []) {
      map[a.id?.toLowerCase?.()] = a;
    }
    const out: Record<string, { usd: number }> = {};
    for (const id of list) {
      const a = map[id.toLowerCase()];
      if (a) out[id] = { usd: Number(a.priceUsd || 0) };
    }
    simplePriceCache.set(cacheKey, { value: out, expiresAt: now + SIMPLE_PRICE_TTL_MS });
    return NextResponse.json({ source: "coincap", data: out }, { status: 200 });
  } catch (e) {
    // If we have stale cache, serve it as a graceful degradation
    const stale = simplePriceCache.get(cacheKey);
    if (stale) {
      return NextResponse.json({ source: "cache-stale", data: stale.value }, { status: 200 });
    }
    return NextResponse.json(
      { error: "Failed to load prices", detail: String((e as Error)?.message || e) },
      { status: 502 }
    );
  }
}


