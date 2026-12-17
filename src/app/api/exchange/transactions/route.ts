import { NextResponse } from "next/server";

import { requireMember } from "@/app/api/exchange/_shared";
import { getPayloadClient } from "@/lib/payload";

export const dynamic = "force-dynamic";

/** The member's deposits, withdrawals and adjustments, newest first. */
export async function GET(req: Request) {
  const { customer, error } = await requireMember();
  if (error) return error;
  const params = new URL(req.url).searchParams;
  const limit = Math.min(100, Math.max(1, Number(params.get("limit")) || 50));
  const payload = await getPayloadClient();
  const found = await payload.find({
    collection: "transactions",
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
      type: d.type,
      status: d.status,
      asset: d.asset,
      amount: d.amount,
      fee: d.fee ?? 0,
      network: d.network ?? null,
      address: d.address ?? null,
      txHash: d.txHash ?? null,
      note: d.note ?? null,
      createdAt: d.createdAt,
    })),
  });
}
