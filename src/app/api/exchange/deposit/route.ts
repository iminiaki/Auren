import { NextResponse } from "next/server";

import { fail, guardOrigin, parseAmount, readJson, reference, requireMember } from "@/app/api/exchange/_shared";
import { clientIp, overLimit } from "@/lib/customer-auth";
import { getAsset, getNetwork } from "@/lib/exchange/assets";
import { getPayloadClient } from "@/lib/payload";
import type { Transaction } from "@/payload-types";

export const dynamic = "force-dynamic";

/** Files a deposit for staff to confirm against the blockchain. Funds are credited once it is Completed. */
export async function POST(req: Request) {
  const blocked = await guardOrigin();
  if (blocked) return blocked;
  const { customer, error } = await requireMember();
  if (error) return error;
  if (overLimit(`deposit:${customer.id}:${await clientIp()}`, 10, 60 * 60_000)) return fail("rate_limited", 429);

  const body = await readJson<{ asset: string; network: string; amount: unknown; txHash: string }>(req);
  const asset = getAsset(body.asset);
  const network = asset ? getNetwork(asset, body.network) : null;
  if (!asset || !network) return fail("invalid_asset");
  if (!process.env[`DEPOSIT_ADDRESS_${network.id.toUpperCase()}`]) return fail("network_closed");
  const amount = parseAmount(body.amount);
  if (!amount) return fail("invalid_amount");
  const txHash = String(body.txHash || "").trim();
  if (!/^[A-Za-z0-9:_-]{16,140}$/.test(txHash)) return fail("invalid_tx_hash");

  const payload = await getPayloadClient();
  const dup = await payload.count({ collection: "transactions", where: { txHash: { equals: txHash } }, overrideAccess: true });
  if (dup.totalDocs) return fail("tx_hash_used", 409);

  const doc = await payload.create({
    collection: "transactions",
    data: {
      reference: reference("DEP"),
      customer: customer.id,
      type: "deposit",
      status: "pending",
      asset: asset.id as Transaction["asset"],
      amount,
      fee: 0,
      network: network.id,
      txHash,
    },
    overrideAccess: true,
  });
  return NextResponse.json({ data: { id: doc.id, reference: doc.reference } }, { status: 201 });
}
