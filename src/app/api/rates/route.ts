import { NextResponse } from "next/server";
import { getTomanRate } from "@/lib/rates";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await getTomanRate();
  if (!result) {
    return NextResponse.json({ error: "Failed to load rates" }, { status: 502 });
  }
  return NextResponse.json({
    source: result.stale ? "cache-stale" : result.rate.source,
    data: result.rate,
  });
}
