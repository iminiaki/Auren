import { NextResponse } from "next/server"

import { fail, guardOrigin, readJson } from "@/app/api/auth/_shared"
import { clientIp, overLimit, requestOtp } from "@/lib/customer-auth"
import { normalizeOtpPhone } from "@/lib/customer-identity"
import { smsAvailable } from "@/lib/sms"

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
  const blocked = await guardOrigin()
  if (blocked) return blocked
  if (!smsAvailable()) return fail("otp_unavailable", 503)

  const body = await readJson<{ phone: string }>(req)
  const phone = normalizeOtpPhone(String(body.phone || ""))
  if (!phone) return fail("invalid_phone")

  if (overLimit(`otp:ip:${await clientIp()}`, 10, 60 * 60_000)) return fail("rate_limited", 429)

  try {
    const result = await requestOtp(phone)
    if (!result.ok) {
      if (result.reason === "cooldown") return fail("otp_cooldown", 429, { retryIn: result.retryIn })
      if (result.reason === "too_many") return fail("rate_limited", 429)
      return fail("otp_send_failed", 502)
    }
    return NextResponse.json({ ok: true, phone, resendIn: result.resendIn })
  } catch (error) {
    console.error("otp request", error)
    return fail("server_error", 500)
  }
}
