import { NextResponse } from "next/server"

import { isSameOrigin } from "@/lib/customer-auth"
import { smsAvailable } from "@/lib/sms"

/** Error responses carry a stable `code` the site translates. */
export function fail(code: string, status = 400, extra?: Record<string, unknown>) {
  return NextResponse.json({ error: code, code, ...extra }, { status })
}

export async function guardOrigin() {
  return (await isSameOrigin()) ? null : fail("forbidden", 403)
}

export async function readJson<T>(req: Request): Promise<Partial<T>> {
  return ((await req.json().catch(() => null)) || {}) as Partial<T>
}

export function authMeta() {
  return { otpAvailable: smsAvailable() }
}
