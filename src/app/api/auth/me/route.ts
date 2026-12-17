import { NextResponse } from "next/server"

import { authMeta, fail, guardOrigin, readJson } from "@/app/api/auth/_shared"
import { getCurrentCustomer, toCustomerView, type CustomerDoc } from "@/lib/customer-auth"
import { readSettings, readWatchlist } from "@/lib/exchange/preferences"
import { getPayloadClient } from "@/lib/payload"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const customer = await getCurrentCustomer()
    return NextResponse.json({ customer: customer ? toCustomerView(customer) : null, ...authMeta() })
  } catch (error) {
    console.error("member me", error)
    return NextResponse.json({ customer: null, ...authMeta() })
  }
}

function text(value: unknown, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : ""
}

/** Updates name, watchlist and preferences. Email and phone change through their own flows. */
export async function PATCH(req: Request) {
  const blocked = await guardOrigin()
  if (blocked) return blocked
  const customer = await getCurrentCustomer()
  if (!customer) return fail("unauthorized", 401)

  const body = await readJson<{ firstName: string; lastName: string; watchlist: unknown; settings: unknown }>(req)
  const data: Record<string, unknown> = {}
  if (body.firstName !== undefined || body.lastName !== undefined) {
    const firstName = body.firstName !== undefined ? text(body.firstName, 80) : customer.firstName || ""
    const lastName = body.lastName !== undefined ? text(body.lastName, 80) : customer.lastName || ""
    if (!firstName) return fail("first_name_required")
    data.firstName = firstName
    data.lastName = lastName
  }
  if (body.watchlist !== undefined) {
    if (!Array.isArray(body.watchlist)) return fail("invalid_watchlist")
    data.watchlist = readWatchlist(body.watchlist)
  }
  if (body.settings !== undefined) {
    // Merge over what is stored, then keep only known keys.
    data.settings = readSettings({ ...readSettings(customer.settings), ...(body.settings as object) })
  }
  if (!Object.keys(data).length) return NextResponse.json({ customer: toCustomerView(customer), ...authMeta() })

  try {
    const payload = await getPayloadClient()
    const updated = (await payload.update({
      collection: "customers",
      id: customer.id,
      data,
      overrideAccess: true,
    })) as unknown as CustomerDoc
    return NextResponse.json({ customer: toCustomerView(updated), ...authMeta() })
  } catch (error) {
    console.error("member update", error)
    return fail("server_error", 500)
  }
}
