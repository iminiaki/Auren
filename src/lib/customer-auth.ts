import { createHash, randomBytes, randomInt, scrypt as scryptCb, timingSafeEqual } from "node:crypto"
import { promisify } from "node:util"
import { cookies, headers } from "next/headers"
import type { Payload, Where } from "payload"

import { OTP_LENGTH, OTP_RESEND_SECONDS } from "@/lib/customer-identity"
import type { VerificationLevel } from "@/lib/exchange/assets"
import { readSettings, readWatchlist, type MemberSettings } from "@/lib/exchange/preferences"
import { getPayloadClient } from "@/lib/payload"
import { sendOtpSms } from "@/lib/sms"

const scrypt = promisify(scryptCb) as (password: string, salt: Buffer, keylen: number) => Promise<Buffer>

export const SESSION_COOKIE = "auren_session"
const SESSION_DAYS = 30
const OTP_TTL_MS = 2 * 60 * 1000
const OTP_MAX_ATTEMPTS = 5
const OTP_MAX_PER_HOUR = 5
const TICKET_TTL_MS = 15 * 60 * 1000
const LOGIN_MAX_FAILS = 5
const LOCK_MS = 15 * 60 * 1000

/* ---------------------------------- types --------------------------------- */

export type CustomerDoc = {
  id: number
  firstName?: string | null
  lastName?: string | null
  email: string
  phone?: string | null
  status?: "active" | "blocked" | null
  emailVerified?: boolean | null
  passwordHash?: string | null
  failedLogins?: number | null
  lockedUntil?: string | null
  verificationLevel?: string | null
  watchlist?: unknown
  settings?: unknown
  createdAt?: string
}

/** What the site is allowed to see about the signed-in member. */
export type CustomerView = {
  id: number
  firstName: string
  lastName: string
  email: string
  phone: string
  emailVerified: boolean
  hasPassword: boolean
  verificationLevel: VerificationLevel
  watchlist: string[]
  settings: MemberSettings
  createdAt: string | null
}

export function toCustomerView(doc: CustomerDoc): CustomerView {
  return {
    id: doc.id,
    firstName: doc.firstName || "",
    lastName: doc.lastName || "",
    email: doc.email,
    phone: doc.phone || "",
    emailVerified: Boolean(doc.emailVerified),
    hasPassword: Boolean(doc.passwordHash),
    verificationLevel: (["0", "1", "2"].includes(String(doc.verificationLevel)) ? String(doc.verificationLevel) : "0") as VerificationLevel,
    watchlist: readWatchlist(doc.watchlist),
    settings: readSettings(doc.settings),
    createdAt: doc.createdAt ?? null,
  }
}

/* --------------------------------- crypto --------------------------------- */

export function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex")
}

function randomToken() {
  return randomBytes(32).toString("base64url")
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16)
  const key = await scrypt(password, salt, 64)
  return `scrypt$${salt.toString("base64")}$${key.toString("base64")}`
}

async function passwordMatches(password: string, stored: string | null | undefined) {
  if (!stored) return false
  const [scheme, saltB64, keyB64] = stored.split("$")
  if (scheme !== "scrypt" || !saltB64 || !keyB64) return false
  const expected = Buffer.from(keyB64, "base64")
  const actual = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length)
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

/* ------------------------------ request helpers ----------------------------- */

export async function clientIp() {
  const h = await headers()
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown"
}

/**
 * Rejects cross-site state-changing requests. The session cookie is SameSite=Lax already;
 * this is a second line of defence for browsers that send an Origin header.
 */
export async function isSameOrigin() {
  const h = await headers()
  const origin = h.get("origin")
  if (!origin) return true
  const host = h.get("x-forwarded-host") || h.get("host")
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

const buckets = new Map<string, { count: number; resetAt: number }>()

/** Small in-memory limiter (per server instance). Returns true when the caller is over the limit. */
export function overLimit(key: string, max: number, windowMs: number) {
  const now = Date.now()
  const row = buckets.get(key)
  if (!row || row.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return false
  }
  row.count += 1
  return row.count > max
}

/* --------------------------------- sessions -------------------------------- */

export type SessionEndReason = "logout" | "password_change" | "blocked" | "expired" | "staff"

/**
 * Soft-deletes sessions: they move to the trash with the time and reason, stay visible to staff as
 * sign-in history, and are skipped by every normal lookup — so the token can never be used again.
 */
export async function revokeSessions(payload: Payload, where: Where, reason: SessionEndReason) {
  await payload
    .update({
      collection: "customer-sessions",
      where,
      data: { deletedAt: new Date().toISOString(), endedReason: reason },
      overrideAccess: true,
    })
    .catch((error) => console.error("revoke sessions", error))
}

async function sessionCustomer(payload: Payload, token: string) {
  const found = await payload.find({
    collection: "customer-sessions",
    where: { tokenHash: { equals: sha256(token) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const session = found.docs[0] as { id: number; customer: number | { id: number }; expiresAt: string } | undefined
  if (!session) return null
  if (new Date(session.expiresAt).getTime() < Date.now()) {
    await revokeSessions(payload, { id: { equals: session.id } }, "expired")
    return null
  }
  const customerId = typeof session.customer === "object" ? session.customer.id : session.customer
  const customer = (await payload
    .findByID({ collection: "customers", id: customerId, depth: 0, overrideAccess: true })
    .catch(() => null)) as CustomerDoc | null
  if (!customer || customer.status === "blocked") return null
  return customer
}

/** The signed-in customer for this request, or null. Safe to call from route handlers and server components. */
export async function getCurrentCustomer(): Promise<CustomerDoc | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token) return null
  const payload = await getPayloadClient()
  return sessionCustomer(payload, token)
}

export async function startSession(customer: CustomerDoc, method: "password" | "otp" | "signup") {
  const payload = await getPayloadClient()
  const token = randomToken()
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  const h = await headers()
  await payload.create({
    collection: "customer-sessions",
    data: {
      tokenHash: sha256(token),
      customer: customer.id,
      expiresAt: expiresAt.toISOString(),
      method,
      userAgent: (h.get("user-agent") || "").slice(0, 300),
      ip: await clientIp(),
    },
    overrideAccess: true,
  })
  await payload.update({
    collection: "customers",
    id: customer.id,
    data: { lastLoginAt: new Date().toISOString(), failedLogins: 0, lockedUntil: null },
    overrideAccess: true,
  })
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  })
}

export async function endSession() {
  const store = await cookies()
  const token = store.get(SESSION_COOKIE)?.value
  store.delete(SESSION_COOKIE)
  if (!token) return
  const payload = await getPayloadClient()
  await revokeSessions(payload, { tokenHash: { equals: sha256(token) } }, "logout")
}

/** Ends every active session of a customer (password change). */
export async function endAllSessions(payload: Payload, customerId: number, reason: SessionEndReason = "password_change") {
  await revokeSessions(payload, { customer: { equals: customerId } }, reason)
}

/* ------------------------------ lookups / login ----------------------------- */

export async function findCustomerBy(field: "email" | "phone", value: string): Promise<CustomerDoc | null> {
  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: "customers",
    where: { [field]: { equals: value } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return (found.docs[0] as CustomerDoc | undefined) ?? null
}

export type PasswordLoginResult =
  | { ok: true; customer: CustomerDoc }
  | { ok: false; reason: "invalid" | "locked" | "blocked" | "no_password" }

export async function loginWithPassword(
  identifier: { kind: "email" | "phone"; value: string },
  password: string,
): Promise<PasswordLoginResult> {
  const customer = await findCustomerBy(identifier.kind, identifier.value)
  if (!customer) {
    // Spend comparable time so response timing does not reveal whether the account exists.
    await hashPassword(password)
    return { ok: false, reason: "invalid" }
  }
  if (customer.status === "blocked") return { ok: false, reason: "blocked" }
  if (customer.lockedUntil && new Date(customer.lockedUntil).getTime() > Date.now()) {
    return { ok: false, reason: "locked" }
  }
  if (!customer.passwordHash) return { ok: false, reason: "no_password" }
  if (await passwordMatches(password, customer.passwordHash)) return { ok: true, customer }

  const payload = await getPayloadClient()
  const fails = Number(customer.failedLogins || 0) + 1
  await payload.update({
    collection: "customers",
    id: customer.id,
    data: {
      failedLogins: fails >= LOGIN_MAX_FAILS ? 0 : fails,
      lockedUntil: fails >= LOGIN_MAX_FAILS ? new Date(Date.now() + LOCK_MS).toISOString() : null,
    },
    overrideAccess: true,
  })
  return { ok: false, reason: fails >= LOGIN_MAX_FAILS ? "locked" : "invalid" }
}

export async function checkPassword(customer: CustomerDoc, password: string) {
  return passwordMatches(password, customer.passwordHash)
}

/* ----------------------------------- OTP ----------------------------------- */

type OtpDoc = {
  id: number
  phone: string
  codeHash: string
  expiresAt: string
  attempts?: number | null
  verifiedAt?: string | null
  ticketHash?: string | null
  ticketUsedAt?: string | null
  createdAt: string
}

function otpHash(phone: string, code: string) {
  // Bind the code to the phone and the app secret so a leaked table row is useless on its own.
  return sha256(`${process.env.PAYLOAD_SECRET || ""}:${phone}:${code}`)
}

export type OtpRequestResult =
  | { ok: true; resendIn: number }
  | { ok: false; reason: "cooldown"; retryIn: number }
  | { ok: false; reason: "too_many" | "send_failed" }

export async function requestOtp(phone: string): Promise<OtpRequestResult> {
  const payload = await getPayloadClient()
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const recent = await payload.find({
    collection: "otp-codes",
    where: { and: [{ phone: { equals: phone } }, { createdAt: { greater_than: hourAgo } }] },
    sort: "-createdAt",
    limit: OTP_MAX_PER_HOUR + 1,
    depth: 0,
    overrideAccess: true,
  })
  const latest = recent.docs[0] as OtpDoc | undefined
  if (latest) {
    const elapsed = (Date.now() - new Date(latest.createdAt).getTime()) / 1000
    if (elapsed < OTP_RESEND_SECONDS) {
      return { ok: false, reason: "cooldown", retryIn: Math.ceil(OTP_RESEND_SECONDS - elapsed) }
    }
  }
  if (recent.docs.length >= OTP_MAX_PER_HOUR) return { ok: false, reason: "too_many" }

  const code = String(randomInt(0, 10 ** OTP_LENGTH)).padStart(OTP_LENGTH, "0")
  const sent = await sendOtpSms(phone, code)
  if (!sent.ok) return { ok: false, reason: "send_failed" }

  await payload.create({
    collection: "otp-codes",
    data: {
      phone,
      codeHash: otpHash(phone, code),
      expiresAt: new Date(Date.now() + OTP_TTL_MS).toISOString(),
      attempts: 0,
      gateway: sent.gateway,
      ip: await clientIp(),
    },
    overrideAccess: true,
  })
  return { ok: true, resendIn: OTP_RESEND_SECONDS }
}

export type OtpVerifyResult = { ok: true; otpId: number } | { ok: false; reason: "invalid" | "expired" | "too_many" }

/** Checks the latest unverified code for this phone. Each wrong guess counts toward a small limit. */
export async function verifyOtp(phone: string, code: string): Promise<OtpVerifyResult> {
  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: "otp-codes",
    where: { and: [{ phone: { equals: phone } }, { verifiedAt: { exists: false } }] },
    sort: "-createdAt",
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const otp = found.docs[0] as OtpDoc | undefined
  if (!otp) return { ok: false, reason: "expired" }
  if (new Date(otp.expiresAt).getTime() < Date.now()) return { ok: false, reason: "expired" }
  const attempts = Number(otp.attempts || 0)
  if (attempts >= OTP_MAX_ATTEMPTS) return { ok: false, reason: "too_many" }

  const expected = Buffer.from(otp.codeHash, "hex")
  const actual = Buffer.from(otpHash(phone, code), "hex")
  const matches = expected.length === actual.length && timingSafeEqual(expected, actual)
  if (!matches) {
    await payload.update({
      collection: "otp-codes",
      id: otp.id,
      data: { attempts: attempts + 1 },
      overrideAccess: true,
    })
    return { ok: false, reason: attempts + 1 >= OTP_MAX_ATTEMPTS ? "too_many" : "invalid" }
  }
  await payload.update({
    collection: "otp-codes",
    id: otp.id,
    data: { verifiedAt: new Date().toISOString() },
    overrideAccess: true,
  })
  return { ok: true, otpId: otp.id }
}

/** A verified code becomes a single-use ticket proving the caller owns `phone` (to finish sign-up). */
export async function issuePhoneTicket(otpId: number) {
  const payload = await getPayloadClient()
  const ticket = randomToken()
  await payload.update({
    collection: "otp-codes",
    id: otpId,
    data: { ticketHash: sha256(ticket) },
    overrideAccess: true,
  })
  return ticket
}

/** Returns the verified phone for a ticket and burns it, or null if invalid/expired/used. */
export async function consumePhoneTicket(ticket: string): Promise<string | null> {
  if (!ticket) return null
  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: "otp-codes",
    where: { ticketHash: { equals: sha256(ticket) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const otp = found.docs[0] as OtpDoc | undefined
  if (!otp || otp.ticketUsedAt || !otp.verifiedAt) return null
  if (Date.now() - new Date(otp.verifiedAt).getTime() > TICKET_TTL_MS) return null
  await payload.update({
    collection: "otp-codes",
    id: otp.id,
    data: { ticketUsedAt: new Date().toISOString() },
    overrideAccess: true,
  })
  return otp.phone
}

/** Peeks at a ticket without burning it (to validate a sign-up form before creating the account). */
export async function peekPhoneTicket(ticket: string): Promise<string | null> {
  if (!ticket) return null
  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: "otp-codes",
    where: { ticketHash: { equals: sha256(ticket) } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const otp = found.docs[0] as OtpDoc | undefined
  if (!otp || otp.ticketUsedAt || !otp.verifiedAt) return null
  if (Date.now() - new Date(otp.verifiedAt).getTime() > TICKET_TTL_MS) return null
  return otp.phone
}
