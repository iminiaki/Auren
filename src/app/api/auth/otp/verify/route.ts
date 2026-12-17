import { NextResponse } from "next/server"

import { authMeta, fail, guardOrigin, readJson } from "@/app/api/auth/_shared"
import {
  clientIp,
  findCustomerBy,
  getCurrentCustomer,
  issuePhoneTicket,
  overLimit,
  startSession,
  toCustomerView,
  verifyOtp,
  type CustomerDoc,
} from "@/lib/customer-auth"
import { OTP_LENGTH, normalizeOtpPhone } from "@/lib/customer-identity"
import { toAsciiDigits } from "@/lib/customer-identity"
import { getPayloadClient } from "@/lib/payload"

export const dynamic = "force-dynamic"

/**
 * intent "login": signs in the customer who owns this phone, or returns a sign-up ticket when the
 *                 number is new.
 * intent "attach": the signed-in customer adds or changes their verified mobile number.
 */
export async function POST(req: Request) {
  const blocked = await guardOrigin()
  if (blocked) return blocked

  const body = await readJson<{ phone: string; code: string; intent: "login" | "attach" }>(req)
  const phone = normalizeOtpPhone(String(body.phone || ""))
  const code = toAsciiDigits(String(body.code || "")).replace(/\D/g, "")
  if (!phone) return fail("invalid_phone")
  if (code.length !== OTP_LENGTH) return fail("otp_invalid")

  if (overLimit(`otp-verify:ip:${await clientIp()}`, 30, 15 * 60_000)) return fail("rate_limited", 429)

  try {
    const intent = body.intent === "attach" ? "attach" : "login"
    const current = intent === "attach" ? await getCurrentCustomer() : null
    if (intent === "attach" && !current) return fail("unauthorized", 401)

    const verified = await verifyOtp(phone, code)
    if (!verified.ok) {
      const codeName = verified.reason === "invalid" ? "otp_invalid" : verified.reason === "expired" ? "otp_expired" : "otp_too_many"
      return fail(codeName, 400)
    }

    const owner = await findCustomerBy("phone", phone)

    if (intent === "attach" && current) {
      if (owner && owner.id !== current.id) return fail("phone_taken", 409)
      const payload = await getPayloadClient()
      const updated = (await payload.update({
        collection: "customers",
        id: current.id,
        data: { phone },
        overrideAccess: true,
      })) as unknown as CustomerDoc
      return NextResponse.json({ customer: toCustomerView(updated), ...authMeta() })
    }

    if (owner) {
      if (owner.status === "blocked") return fail("blocked", 403)
      await startSession(owner, "otp")
      return NextResponse.json({ status: "signed_in", customer: toCustomerView(owner), ...authMeta() })
    }

    const ticket = await issuePhoneTicket(verified.otpId)
    return NextResponse.json({ status: "needs_profile", ticket, phone })
  } catch (error) {
    console.error("otp verify", error)
    return fail("server_error", 500)
  }
}
