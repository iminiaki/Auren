import { NextResponse } from "next/server"

import { authMeta, fail, guardOrigin, readJson } from "@/app/api/auth/_shared"
import { clientIp, loginWithPassword, overLimit, startSession, toCustomerView } from "@/lib/customer-auth"
import { parseIdentifier } from "@/lib/customer-identity"

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const blocked = await guardOrigin()
  if (blocked) return blocked

  const body = await readJson<{ identifier: string; password: string }>(req)
  const identifier = parseIdentifier(String(body.identifier || ""))
  const password = String(body.password || "")
  if (!identifier) return fail("invalid_identifier")
  if (!password) return fail("password_required")

  const ip = await clientIp()
  if (overLimit(`login:ip:${ip}`, 20, 15 * 60_000) || overLimit(`login:id:${identifier.value}`, 10, 15 * 60_000)) {
    return fail("rate_limited", 429)
  }

  try {
    const result = await loginWithPassword(identifier, password)
    if (!result.ok) {
      const status = result.reason === "invalid" ? 401 : 403
      return fail(result.reason === "invalid" ? "invalid_credentials" : result.reason, status)
    }
    await startSession(result.customer, "password")
    return NextResponse.json({ customer: toCustomerView(result.customer), ...authMeta() })
  } catch (error) {
    console.error("customer login", error)
    return fail("server_error", 500)
  }
}
