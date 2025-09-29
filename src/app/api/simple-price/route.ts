import { NextRequest, NextResponse } from "next/server";

export const revalidate = 45;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const ids = searchParams.get("ids") || "bitcoin,ethereum";

  // Try CoinGecko first
  try {
    const cg = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(ids)}&vs_currencies=usd`,
      { cache: "no-store" }
    );
    if (cg.ok) {
      const data = await cg.json();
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
    return NextResponse.json({ source: "coincap", data: out }, { status: 200 });
  } catch (e) {
    return NextResponse.json(
      { error: "Failed to load prices", detail: String((e as Error)?.message || e) },
      { status: 502 }
    );
  }
}


