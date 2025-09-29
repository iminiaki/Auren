import { NextResponse } from "next/server";

export const revalidate = 30;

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

export async function GET() {
  try {
    // Try CoinGecko first
    const cg = await fetchWithTimeout(
      "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=25&page=1&sparkline=false&price_change_percentage=24h",
      { timeoutMs: 7000 }
    );
    if (cg.ok) {
      const data = await cg.json();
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
    const cc = await fetchWithTimeout("https://api.coincap.io/v2/assets?limit=25", { timeoutMs: 7000 });
    if (!cc.ok) throw new Error("coincap failed");
    const json = (await cc.json()) as { data: Array<{ id: string; symbol: string; name: string; priceUsd: string; changePercent24Hr: string; marketCapUsd: string }> };
    const mapped = (json?.data || []).map((a) => ({
      id: a.id,
      symbol: a.symbol?.toLowerCase?.() || a.symbol,
      name: a.name,
      image: `https://assets.coincap.io/assets/icons/${a.symbol?.toLowerCase?.()}@2x.png`,
      current_price: Number(a.priceUsd || 0),
      price_change_percentage_24h: Number(a.changePercent24Hr || 0),
      market_cap: Number(a.marketCapUsd || 0),
    }));
    return NextResponse.json({ source: "coincap", data: mapped }, { status: 200 });
  } catch (e) {
    return NextResponse.json(
      { error: "Failed to load markets", detail: String((e as Error)?.message || e) },
      { status: 502 }
    );
  }
}


