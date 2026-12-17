import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";

import { getAsset } from "@/lib/exchange/assets";

/**
 * Balance changes go through here, never through Payload's update API: each change is a single
 * conditional SQL statement, so two requests at once can't spend the same funds and a balance can
 * never go below zero.
 */

export class InsufficientFunds extends Error {
  constructor(public asset: string) {
    super(`insufficient ${asset}`);
  }
}

// Any drizzle database or transaction handle (`payload.db.drizzle` or the `tx` inside `.transaction()`).
type Db = { execute: (query: ReturnType<typeof sql>) => Promise<{ rows: Record<string, unknown>[] }> };

export function db(payload: Payload): Db & { transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> } {
  return (payload.db as unknown as { drizzle: Db & { transaction: <T>(fn: (tx: Db) => Promise<T>) => Promise<T> } }).drizzle;
}

function toNumeric(assetId: string, value: number) {
  const decimals = getAsset(assetId)?.decimals ?? 8;
  return value.toFixed(decimals);
}

/** Adds `delta` (negative to debit) to a member's balance. Throws InsufficientFunds if it would go negative. */
export async function adjustBalance(tx: Db, customerId: number, assetId: string, delta: number): Promise<number> {
  if (!Number.isFinite(delta) || delta === 0) throw new Error("invalid amount");
  const amount = toNumeric(assetId, Math.abs(delta));
  if (Number(amount) === 0) throw new Error("amount below precision");
  if (delta > 0) {
    const res = await tx.execute(sql`
      INSERT INTO balances (customer_id, asset, amount, updated_at, created_at)
      VALUES (${customerId}, ${assetId}, ${amount}::numeric, now(), now())
      ON CONFLICT (customer_id, asset)
      DO UPDATE SET amount = balances.amount + EXCLUDED.amount, updated_at = now()
      RETURNING amount
    `);
    return Number(res.rows[0]?.amount ?? 0);
  }
  const res = await tx.execute(sql`
    UPDATE balances SET amount = amount - ${amount}::numeric, updated_at = now()
    WHERE customer_id = ${customerId} AND asset = ${assetId} AND amount >= ${amount}::numeric
    RETURNING amount
  `);
  if (!res.rows.length) throw new InsufficientFunds(assetId);
  return Number(res.rows[0].amount);
}

export async function readBalances(payload: Payload, customerId: number) {
  const res = await db(payload).execute(sql`
    SELECT asset, amount FROM balances WHERE customer_id = ${customerId} AND amount > 0 ORDER BY asset
  `);
  return res.rows.map((r) => ({ asset: String(r.asset), amount: Number(r.amount) }));
}
