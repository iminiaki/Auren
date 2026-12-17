import { NextResponse } from "next/server";

import { fail, guardOrigin, parseAmount, readJson, reference, requireMember } from "@/app/api/exchange/_shared";
import { clientIp, overLimit } from "@/lib/customer-auth";
import { floorTo, getAsset, MIN_TRADE_USD, QUOTE_ASSET, TRADE_FEE_RATE } from "@/lib/exchange/assets";
import { adjustBalance, db, InsufficientFunds } from "@/lib/exchange/ledger";
import { getQuotes } from "@/lib/exchange/prices";
import { getPayloadClient } from "@/lib/payload";
import type { Trade } from "@/payload-types";

export const dynamic = "force-dynamic";

/**
 * Market order against USDT at the live price (quotes no older than 30 seconds).
 *  - buy:  `amount` is the USDT to spend; the fee is taken from the coins received
 *  - sell: `amount` is the coins to sell; the fee is taken from the USDT received
 * Both balance changes run in one database transaction.
 */
export async function POST(req: Request) {
  const blocked = await guardOrigin();
  if (blocked) return blocked;
  const { customer, error } = await requireMember();
  if (error) return error;
  if (overLimit(`trade:${customer.id}:${await clientIp()}`, 30, 60_000)) return fail("rate_limited", 429);

  const body = await readJson<{ side: "buy" | "sell"; asset: string; amount: unknown }>(req);
  const side = body.side === "sell" ? "sell" : body.side === "buy" ? "buy" : null;
  const asset = getAsset(body.asset);
  const quote = getAsset(QUOTE_ASSET)!;
  if (!side || !asset || asset.id === QUOTE_ASSET) return fail("invalid_asset");
  const amount = parseAmount(body.amount);
  if (!amount) return fail("invalid_amount");

  const quotes = await getQuotes([asset.id], { fresh: true });
  const price = quotes.get(asset.id)?.usd;
  if (!price) return fail("price_unavailable", 503);

  let spendAsset: string, spend: number, receiveAsset: string, receive: number, fee: number, baseAmount: number, quoteAmount: number;
  if (side === "buy") {
    quoteAmount = floorTo(amount, quote.decimals);
    const gross = quoteAmount / price;
    fee = gross * TRADE_FEE_RATE;
    baseAmount = floorTo(gross - fee, asset.decimals);
    spendAsset = QUOTE_ASSET;
    spend = quoteAmount;
    receiveAsset = asset.id;
    receive = baseAmount;
  } else {
    baseAmount = floorTo(amount, asset.decimals);
    const gross = baseAmount * price;
    fee = gross * TRADE_FEE_RATE;
    quoteAmount = floorTo(gross - fee, quote.decimals);
    spendAsset = asset.id;
    spend = baseAmount;
    receiveAsset = QUOTE_ASSET;
    receive = quoteAmount;
  }
  if (spend * (side === "buy" ? 1 : price) < MIN_TRADE_USD) return fail("below_minimum", 400, { min: MIN_TRADE_USD });
  if (!(receive > 0)) return fail("invalid_amount");

  const payload = await getPayloadClient();
  try {
    await db(payload).transaction(async (tx) => {
      await adjustBalance(tx, customer.id, spendAsset, -spend);
      await adjustBalance(tx, customer.id, receiveAsset, receive);
    });
  } catch (err) {
    if (err instanceof InsufficientFunds) return fail("insufficient_funds");
    console.error("trade", err);
    return fail("server_error", 500);
  }

  const doc = await payload
    .create({
      collection: "trades",
      data: {
        reference: reference("TR"),
        customer: customer.id,
        side,
        asset: asset.id as Trade["asset"],
        baseAmount,
        price,
        quoteAmount,
        fee: floorTo(fee, side === "buy" ? asset.decimals : quote.decimals),
        feeAsset: side === "buy" ? asset.symbol : quote.symbol,
      },
      overrideAccess: true,
    })
    .catch((err) => {
      console.error("trade record", err);
      return null;
    });

  return NextResponse.json(
    { data: { reference: doc?.reference ?? null, side, asset: asset.id, baseAmount, price, quoteAmount } },
    { status: 201 },
  );
}
