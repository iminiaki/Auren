import { NextResponse } from "next/server";

import { fail, guardOrigin, readJson, reference, requireMember } from "@/app/api/exchange/_shared";
import { clientIp, overLimit } from "@/lib/customer-auth";
import { DUST_MAX_USD, DUST_TARGET, floorTo, getAsset, QUOTE_ASSET, TRADE_FEE_RATE } from "@/lib/exchange/assets";
import { adjustBalance, db, InsufficientFunds, readBalances } from "@/lib/exchange/ledger";
import { getQuotes } from "@/lib/exchange/prices";
import { getPayloadClient } from "@/lib/payload";
import type { Trade } from "@/payload-types";

export const dynamic = "force-dynamic";

const round6 = (v: number) => Math.round(v * 1e6) / 1e6;

/**
 * Converts small balances (each worth less than DUST_MAX_USD) into LST in one step.
 * Body: `{ assets: string[] }`, the balances to convert; each is converted in full.
 * Prices must be fresh (under 30 seconds). Every debit and the LST credit run in one
 * database transaction. It's recorded as a sell to USDT for each asset plus one LST buy,
 * all under the same CV- reference.
 */
export async function POST(req: Request) {
  const blocked = await guardOrigin();
  if (blocked) return blocked;
  const { customer, error } = await requireMember();
  if (error) return error;
  if (overLimit(`dust:${customer.id}:${await clientIp()}`, 10, 60_000)) return fail("rate_limited", 429);

  const body = await readJson<{ assets?: unknown }>(req);
  const requested = Array.isArray(body.assets) ? [...new Set(body.assets.map(String))] : [];
  const target = getAsset(DUST_TARGET)!;
  if (!requested.length || requested.some((id) => !getAsset(id) || id === DUST_TARGET)) return fail("invalid_asset");

  const payload = await getPayloadClient();
  const balances = new Map((await readBalances(payload, customer.id)).map((b) => [b.asset, b.amount]));
  const quotes = await getQuotes([...requested, DUST_TARGET], { fresh: true });
  const targetPrice = quotes.get(DUST_TARGET)?.usd;
  if (!targetPrice) return fail("price_unavailable", 503);

  const legs: { asset: string; amount: number; price: number; usd: number }[] = [];
  for (const id of requested) {
    const amount = balances.get(id) ?? 0;
    if (!(amount > 0)) continue;
    const price = id === QUOTE_ASSET ? quotes.get(id)?.usd ?? 1 : quotes.get(id)?.usd;
    if (!price) return fail("price_unavailable", 503);
    const usd = amount * price;
    if (usd >= DUST_MAX_USD) return fail("not_small_balance", 400, { max: DUST_MAX_USD });
    legs.push({ asset: id, amount, price, usd });
  }
  const totalUsd = legs.reduce((sum, l) => sum + l.usd, 0);
  const gross = totalUsd / targetPrice;
  const fee = gross * TRADE_FEE_RATE;
  const receive = floorTo(gross - fee, target.decimals);
  if (!legs.length || !(receive > 0)) return fail("nothing_to_convert");

  try {
    await db(payload).transaction(async (tx) => {
      for (const l of legs) await adjustBalance(tx, customer.id, l.asset, -l.amount);
      await adjustBalance(tx, customer.id, DUST_TARGET, receive);
    });
  } catch (err) {
    if (err instanceof InsufficientFunds) return fail("insufficient_funds");
    console.error("convert-dust", err);
    return fail("server_error", 500);
  }

  const ref = reference("CV");
  const record = (data: Omit<Trade, "id" | "createdAt" | "updatedAt" | "customer" | "reference">) =>
    payload
      .create({ collection: "trades", data: { ...data, reference: ref, customer: customer.id }, overrideAccess: true })
      .catch((err) => console.error("convert-dust record", err));
  await Promise.all([
    ...legs
      .filter((l) => l.asset !== QUOTE_ASSET)
      .map((l) =>
        record({
          side: "sell",
          asset: l.asset as Trade["asset"],
          baseAmount: l.amount,
          price: l.price,
          quoteAmount: round6(l.usd),
          fee: 0,
          feeAsset: "USDT",
        }),
      ),
    record({
      side: "buy",
      asset: DUST_TARGET as Trade["asset"],
      baseAmount: receive,
      price: targetPrice,
      quoteAmount: round6(totalUsd),
      fee: floorTo(fee, target.decimals),
      feeAsset: target.symbol,
    }),
  ]);

  return NextResponse.json(
    {
      data: {
        reference: ref,
        converted: legs.map((l) => ({ asset: l.asset, amount: l.amount, usd: l.usd })),
        totalUsd,
        receive,
        price: targetPrice,
      },
    },
    { status: 201 },
  );
}
