import { NextResponse } from "next/server";
import { getListedCoins } from "@/lib/listed-market";

export const dynamic = "force-dynamic";

/** Tokens Auren lists itself, shaped like /api/markets rows. */
export async function GET() {
  return NextResponse.json({ data: await getListedCoins() });
}
