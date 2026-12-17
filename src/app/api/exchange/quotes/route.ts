import { NextResponse } from "next/server";

import { EXCHANGE_ASSETS } from "@/lib/exchange/assets";
import { getQuotes } from "@/lib/exchange/prices";

export const dynamic = "force-dynamic";

/** Live quotes for supported assets, or for `?ids=` (watchlist, up to 100). */
export async function GET(req: Request) {
  const param = new URL(req.url).searchParams.get("ids");
  const ids = param
    ? param.split(",").map((s) => s.trim()).filter((s) => /^[a-z0-9-]{1,80}$/.test(s)).slice(0, 100)
    : EXCHANGE_ASSETS.map((a) => a.id);
  const quotes = await getQuotes(ids);
  return NextResponse.json({ data: ids.map((id) => quotes.get(id)).filter(Boolean) });
}
