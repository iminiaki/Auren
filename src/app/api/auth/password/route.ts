import { NextResponse } from "next/server"

import { authMeta, fail, guardOrigin, readJson } from "@/app/api/auth/_shared"
import {
  checkPassword,
  clientIp,
  endAllSessions,
  getCurrentCustomer,
  hashPassword,
  overLimit,
  startSession,
  toCustomerView,
  type CustomerDoc,
} from "@/lib/customer-auth"
import { passwordErrorCode, passwordProblem } from "@/lib/customer-identity"
import { getPayloadClient } from "@/lib/payload"

export const dynamic = "force-dynamic"

/** Sets a password (customers who joined by SMS code) or changes it (current password required). */
export async function POST(req: Request) {
  const blocked = await guardOrigin()
  if (blocked) return blocked
  const customer = await getCurrentCustomer()
  if (!customer) return fail("unauthorized", 401)
  if (overLimit(`password:${customer.id}:${await clientIp()}`, 10, 15 * 60_000)) return fail("rate_limited", 429)

  const body = await readJson<{ currentPassword: string; newPassword: string }>(req)
  const next = String(body.newPassword || "")
  const problem = passwordProblem(next)
  if (problem) return fail(passwordErrorCode(problem))
  if (customer.passwordHash) {
    const currentPassword = String(body.currentPassword || "")
    if (!(await checkPassword(customer, currentPassword))) return fail("current_password_wrong", 403)
    if (currentPassword === next) return fail("password_same")
  }

  try {
    const payload = await getPayloadClient()
    const updated = (await payload.update({
      collection: "customers",
      id: customer.id,
      data: { passwordHash: await hashPassword(next) },
      overrideAccess: true,
    })) as unknown as CustomerDoc
    // Sign out everywhere else, then keep this browser signed in.
    await endAllSessions(payload, customer.id)
    await startSession(updated, "password")
    return NextResponse.json({ customer: toCustomerView(updated), ...authMeta() })
  } catch (error) {
    console.error("customer password", error)
    return fail("server_error", 500)
  }
}
