import { NextResponse } from "next/server";

import { fail, guardOrigin, requireMember } from "@/app/api/exchange/_shared";
import { getPayloadClient } from "@/lib/payload";

export const dynamic = "force-dynamic";

/** Members can cancel their own pending requests; a cancelled withdrawal is refunded by the collection hook. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const blocked = await guardOrigin();
  if (blocked) return blocked;
  const { customer, error } = await requireMember();
  if (error) return error;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) return fail("not_found", 404);

  const payload = await getPayloadClient();
  const doc = await payload.findByID({ collection: "transactions", id, depth: 0, overrideAccess: true }).catch(() => null);
  const owner = doc ? (typeof doc.customer === "object" ? doc.customer.id : doc.customer) : null;
  if (!doc || owner !== customer.id) return fail("not_found", 404);
  if (doc.status !== "pending" || doc.type === "adjustment") return fail("not_cancellable", 409);

  await payload.update({
    collection: "transactions",
    id,
    data: { status: "cancelled", note: "Cancelled by member" },
    overrideAccess: true,
  });
  return NextResponse.json({ ok: true });
}
