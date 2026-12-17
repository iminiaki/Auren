import { NextRequest, NextResponse } from "next/server";
import { LISTED_TOKENS } from "@/lib/listed-tokens";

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

  // Tokens Auren lists itself come first; they match by name, symbol or contract address.
  const listed: SearchResult[] = LISTED_TOKENS.filter(
    (t) => t.name.toLowerCase().includes(q) || t.symbol.toLowerCase().includes(q) || t.address.toLowerCase() === q,
  ).map((t) => ({ id: t.id, name: t.name, symbol: t.symbol, thumb: t.image, market_cap_rank: null }));
  const withListed = (rows: SearchResult[]) => [...listed, ...rows.filter((r) => !listed.some((l) => l.id === r.id))];

  const now = Date.now();
  const hit = cache.get(q);
  if (hit && hit.expiresAt > now) return NextResponse.json({ source: "cache", data: withListed(hit.value) });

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
    return NextResponse.json({ source: "coingecko", data: withListed(value) });
  } catch (e) {
    if (listed.length) return NextResponse.json({ source: "listed", data: listed });
    return NextResponse.json(
      { error: "Search failed", detail: String((e as Error)?.message || e) },
      { status: 502 }
    );
  }
}
