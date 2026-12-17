import { NextResponse } from "next/server";

import { requireMember } from "@/app/api/exchange/_shared";
import { EXCHANGE_ASSETS, getAsset } from "@/lib/exchange/assets";
import { readBalances } from "@/lib/exchange/ledger";
import { getQuotes } from "@/lib/exchange/prices";
import { getPayloadClient } from "@/lib/payload";

export const dynamic = "force-dynamic";

/** Balances valued in USD, plus a 24h change weighted by holding size. */
export async function GET() {
  const { customer, error } = await requireMember();
  if (error) return error;
  try {
    const payload = await getPayloadClient();
    const balances = await readBalances(payload, customer.id);
    const quotes = await getQuotes(EXCHANGE_ASSETS.map((a) => a.id));
    let total = 0;
    let previous = 0;
    const holdings = balances
      .map((b) => {
        const asset = getAsset(b.asset);
        const q = quotes.get(b.asset);
        const price = b.asset === "tether" ? q?.usd ?? 1 : q?.usd ?? null;
        const value = price != null ? b.amount * price : null;
        if (value != null) {
          total += value;
          const change = q?.change24h ?? 0;
          previous += value / (1 + change / 100);
        }
        return {
          asset: b.asset,
          symbol: asset?.symbol ?? b.asset.toUpperCase(),
          name: asset?.name ?? b.asset,
          image: q?.image ?? null,
          amount: b.amount,
          price,
          value,
          change24h: q?.change24h ?? null,
        };
      })
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    return NextResponse.json({
      data: {
        totalUsd: total,
        change24hUsd: total - previous,
        change24hPct: previous > 0 ? ((total - previous) / previous) * 100 : 0,
        holdings,
        pricesAvailable: quotes.size > 0,
      },
    });
  } catch (err) {
    console.error("portfolio", err);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
