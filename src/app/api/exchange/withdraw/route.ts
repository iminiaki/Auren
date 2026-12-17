import { NextResponse } from "next/server";

import { fail, guardOrigin, parseAmount, readJson, reference, requireMember } from "@/app/api/exchange/_shared";
import { checkPassword, clientIp, overLimit } from "@/lib/customer-auth";
import { floorTo, getAsset, getNetwork, VERIFICATION_LEVELS } from "@/lib/exchange/assets";
import { adjustBalance, db, InsufficientFunds } from "@/lib/exchange/ledger";
import { getQuotes } from "@/lib/exchange/prices";
import { getPayloadClient } from "@/lib/payload";
import type { Transaction } from "@/payload-types";

export const dynamic = "force-dynamic";

/**
 * Files a withdrawal. The full amount (including the network fee) is held from the balance now;
 * staff send it and mark it Completed, or Reject it and the hold is refunded.
 */
export async function POST(req: Request) {
  const blocked = await guardOrigin();
  if (blocked) return blocked;
  const { customer, error } = await requireMember();
  if (error) return error;
  if (overLimit(`withdraw:${customer.id}:${await clientIp()}`, 10, 60 * 60_000)) return fail("rate_limited", 429);

  const body = await readJson<{ asset: string; network: string; amount: unknown; address: string; password: string }>(req);
  const asset = getAsset(body.asset);
  const network = asset ? getNetwork(asset, body.network) : null;
  if (!asset || !network) return fail("invalid_asset");
  const amount = parseAmount(body.amount);
  if (!amount) return fail("invalid_amount");
  const total = floorTo(amount, asset.decimals);
  if (total < network.minWithdraw) return fail("below_minimum", 400, { min: network.minWithdraw });
  if (total <= network.withdrawFee) return fail("below_fee");
  const address = String(body.address || "").trim();
  if (!network.addressPattern.test(address)) return fail("invalid_address");

  // Re-confirm with the password for members who have one.
  if (customer.passwordHash && !(await checkPassword(customer, String(body.password || "")))) {
    return fail("current_password_wrong", 403);
  }

  const level = VERIFICATION_LEVELS.find((l) => l.value === String(customer.verificationLevel ?? "0")) ?? VERIFICATION_LEVELS[0];
  if (level.withdrawDailyUsd <= 0) return fail("verification_required", 403);

  const payload = await getPayloadClient();
  const quotes = await getQuotes([asset.id]);
  const price = quotes.get(asset.id)?.usd ?? (asset.id === "tether" ? 1 : null);
  if (price == null) return fail("price_unavailable", 503);
  const since = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
  const recent = await payload.find({
    collection: "transactions",
    where: {
      and: [
        { customer: { equals: customer.id } },
        { type: { equals: "withdrawal" } },
        { status: { in: ["pending", "completed"] } },
        { createdAt: { greater_than: since } },
      ],
    },
    limit: 200,
    depth: 0,
    overrideAccess: true,
  });
  const recentQuotes = await getQuotes(recent.docs.map((d) => d.asset));
  const usedUsd = recent.docs.reduce((sum, d) => sum + Number(d.amount) * (recentQuotes.get(d.asset)?.usd ?? 0), 0);
  if (usedUsd + total * price > level.withdrawDailyUsd) {
    return fail("daily_limit", 403, { limitUsd: level.withdrawDailyUsd, usedUsd: Math.round(usedUsd) });
  }

  try {
    await adjustBalance(db(payload), customer.id, asset.id, -total);
  } catch (err) {
    if (err instanceof InsufficientFunds) return fail("insufficient_funds");
    throw err;
  }
  try {
    const doc = await payload.create({
      collection: "transactions",
      data: {
        reference: reference("WD"),
        customer: customer.id,
        type: "withdrawal",
        status: "pending",
        asset: asset.id as Transaction["asset"],
        amount: total,
        fee: network.withdrawFee,
        network: network.id,
        address,
      },
      context: { fromLedger: true },
      overrideAccess: true,
    });
    return NextResponse.json({ data: { id: doc.id, reference: doc.reference } }, { status: 201 });
  } catch (err) {
    // Put the hold back if the record could not be written.
    await adjustBalance(db(payload), customer.id, asset.id, total).catch(() => {});
    console.error("withdraw", err);
    return fail("server_error", 500);
  }
}
