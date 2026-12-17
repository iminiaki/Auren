import { NextResponse } from "next/server";

import { requireMember } from "@/app/api/exchange/_shared";
import { getPayloadClient } from "@/lib/payload";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { customer, error } = await requireMember();
  if (error) return error;
  const limit = Math.min(100, Math.max(1, Number(new URL(req.url).searchParams.get("limit")) || 50));
  const payload = await getPayloadClient();
  const found = await payload.find({
    collection: "trades",
    where: { customer: { equals: customer.id } },
    sort: "-createdAt",
    limit,
    depth: 0,
    overrideAccess: true,
  });
  return NextResponse.json({
    data: found.docs.map((d) => ({
      id: d.id,
      reference: d.reference,
      side: d.side,
      asset: d.asset,
      baseAmount: d.baseAmount,
      price: d.price,
      quoteAmount: d.quoteAmount,
      fee: d.fee,
      feeAsset: d.feeAsset,
      createdAt: d.createdAt,
    })),
  });
}
