import { NextResponse } from "next/server";
import type { GlobalStats } from "@/lib/types";

export const dynamic = "force-dynamic";

type CacheEntry = { value: GlobalStats; expiresAt: number };
let cache: CacheEntry | null = null;
const TTL_MS = 60_000;

export async function GET() {
  const now = Date.now();
  if (cache && cache.expiresAt > now) {
    return NextResponse.json({ source: "cache", data: cache.value });
  }

  try {
    const res = await fetch("https://api.coingecko.com/api/v3/global", { cache: "no-store" });
    if (!res.ok) throw new Error(`coingecko ${res.status}`);
    const { data } = await res.json();
    const value: GlobalStats = {
      total_market_cap: Number(data?.total_market_cap?.usd ?? 0),
      total_volume: Number(data?.total_volume?.usd ?? 0),
      market_cap_change_percentage_24h: Number(data?.market_cap_change_percentage_24h_usd ?? 0),
      btc_dominance: Number(data?.market_cap_percentage?.btc ?? 0),
      eth_dominance: Number(data?.market_cap_percentage?.eth ?? 0),
      active_cryptocurrencies: Number(data?.active_cryptocurrencies ?? 0),
    };
    cache = { value, expiresAt: now + TTL_MS };
    return NextResponse.json({ source: "coingecko", data: value });
  } catch (e) {
    if (cache) return NextResponse.json({ source: "cache-stale", data: cache.value });
    return NextResponse.json(
      { error: "Failed to load global stats", detail: String((e as Error)?.message || e) },
      { status: 502 }
    );
  }
}
