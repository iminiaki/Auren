import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export type SearchResult = {
  id: string;
  name: string;
  symbol: string;
  thumb: string;
  market_cap_rank: number | null;
};

type CacheEntry = { value: SearchResult[]; expiresAt: number };
const cache = new Map<string, CacheEntry>();
const TTL_MS = 5 * 60_000;

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  if (q.length < 2) return NextResponse.json({ data: [] });

  const now = Date.now();
  const hit = cache.get(q);
  if (hit && hit.expiresAt > now) return NextResponse.json({ source: "cache", data: hit.value });

  try {
    const res = await fetch(`https://api.coingecko.com/api/v3/search?query=${encodeURIComponent(q)}`, {
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`coingecko ${res.status}`);
    const json = (await res.json()) as { coins?: SearchResult[] };
    const value = (json.coins || []).slice(0, 12).map((c) => ({
      id: c.id,
      name: c.name,
      symbol: c.symbol,
      thumb: c.thumb,
      market_cap_rank: c.market_cap_rank ?? null,
    }));
    cache.set(q, { value, expiresAt: now + TTL_MS });
    return NextResponse.json({ source: "coingecko", data: value });
  } catch (e) {
    return NextResponse.json(
      { error: "Search failed", detail: String((e as Error)?.message || e) },
      { status: 502 }
    );
  }
}
