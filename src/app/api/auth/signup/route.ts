import { NextResponse } from "next/server"

import { authMeta, fail, guardOrigin, readJson } from "@/app/api/auth/_shared"
import {
  clientIp,
  consumePhoneTicket,
  findCustomerBy,
  hashPassword,
  overLimit,
  peekPhoneTicket,
  startSession,
  toCustomerView,
  type CustomerDoc,
} from "@/lib/customer-auth"
import { isValidEmail, normalizeCustomerEmail, passwordErrorCode, passwordProblem } from "@/lib/customer-identity"
import { getPayloadClient } from "@/lib/payload"

export const dynamic = "force-dynamic"

/**
 * Two ways in:
 *  - email + password (no phone yet; the customer can verify one later from the profile)
 *  - a phone ticket from /otp/verify (the mobile is already proven); password optional
 */
export async function POST(req: Request) {
  const blocked = await guardOrigin()
  if (blocked) return blocked

  const body = await readJson<{
    firstName: string
    lastName: string
    email: string
    password: string
    ticket: string
  }>(req)

  if (overLimit(`signup:ip:${await clientIp()}`, 10, 60 * 60_000)) return fail("rate_limited", 429)

  const firstName = String(body.firstName || "").trim().slice(0, 80)
  const lastName = String(body.lastName || "").trim().slice(0, 80)
  const email = normalizeCustomerEmail(String(body.email || ""))
  const password = String(body.password || "")
  const ticket = String(body.ticket || "")

  if (!firstName) return fail("first_name_required")
  if (!lastName) return fail("last_name_required")
  if (!isValidEmail(email)) return fail("invalid_email")
  if (!ticket && !password) return fail("password_required")
  if (password) {
    const problem = passwordProblem(password)
    if (problem) return fail(passwordErrorCode(problem))
  }

  try {
    if (await findCustomerBy("email", email)) return fail("email_taken", 409)

    let phone: string | null = null
    if (ticket) {
      phone = await peekPhoneTicket(ticket)
      if (!phone) return fail("ticket_invalid", 400)
      if (await findCustomerBy("phone", phone)) return fail("phone_taken", 409)
    }

    const payload = await getPayloadClient()
    // Burn the ticket only once everything else checked out.
    if (ticket && (await consumePhoneTicket(ticket)) !== phone) return fail("ticket_invalid", 400)

    const customer = (await payload.create({
      collection: "customers",
      data: {
        firstName,
        lastName,
        email,
        phone,
        status: "active",
        emailVerified: false,
        passwordHash: password ? await hashPassword(password) : null,
        verificationLevel: "0",
        watchlist: [],
        settings: {},
      },
      overrideAccess: true,
    })) as unknown as CustomerDoc

    await startSession(customer, "signup")
    return NextResponse.json({ customer: toCustomerView(customer), ...authMeta() }, { status: 201 })
  } catch (error) {
    // A race on the unique email/phone index lands here.
    const message = String(error)
    if (/unique|duplicate/i.test(message)) return fail("email_taken", 409)
    console.error("customer signup", error)
    return fail("server_error", 500)
  }
}
