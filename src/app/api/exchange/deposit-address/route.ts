import { NextResponse } from "next/server";

import { fail, requireMember } from "@/app/api/exchange/_shared";
import { getAsset, getNetwork } from "@/lib/exchange/assets";

export const dynamic = "force-dynamic";

/**
 * The address members send funds to, from DEPOSIT_ADDRESS_<NETWORK> (and DEPOSIT_MEMO_<NETWORK>
 * where the chain needs one). Networks without a configured address are reported as closed.
 */
export async function GET(req: Request) {
  const { error } = await requireMember();
  if (error) return error;
  const params = new URL(req.url).searchParams;
  const asset = getAsset(params.get("asset"));
  const network = asset ? getNetwork(asset, params.get("network")) : null;
  if (!asset || !network) return fail("invalid_asset");
  const key = network.id.toUpperCase();
  const address = process.env[`DEPOSIT_ADDRESS_${key}`]?.trim() || null;
  const memo = process.env[`DEPOSIT_MEMO_${key}`]?.trim() || null;
  return NextResponse.json({ data: { asset: asset.id, network: network.id, address, memo } });
}
