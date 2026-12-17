import { consoleGateway } from "@/lib/sms/gateways/console"
import { kavenegarGateway } from "@/lib/sms/gateways/kavenegar"
import { smsirGateway } from "@/lib/sms/gateways/smsir"
import type { SmsGateway } from "@/lib/sms/types"

export type { SmsGateway, SmsSendResult } from "@/lib/sms/types"

/** Every gateway Auren knows about. Register new providers here. */
export const GATEWAYS: Record<string, SmsGateway> = {
  [kavenegarGateway.id]: kavenegarGateway,
  [smsirGateway.id]: smsirGateway,
  [consoleGateway.id]: consoleGateway,
}

/**
 * Gateways to try, in order. `SMS_GATEWAYS=kavenegar,smsir` sets the order (first = primary,
 * the rest = failover). Unconfigured gateways are skipped. Outside production, the console
 * gateway is always appended so local sign-in works without an SMS account.
 */
export function activeGateways(): SmsGateway[] {
  const ids = (process.env.SMS_GATEWAYS || "")
    .split(",")
    .map((id) => id.trim().toLowerCase())
    .filter(Boolean)
  const list = ids.flatMap((id) => {
    const gateway = GATEWAYS[id]
    if (!gateway) {
      console.warn(`[sms] Unknown gateway "${id}" in SMS_GATEWAYS`)
      return []
    }
    return gateway.isConfigured() ? [gateway] : []
  })
  if (process.env.NODE_ENV !== "production" && !list.includes(consoleGateway)) list.push(consoleGateway)
  return list
}

export function smsAvailable() {
  return activeGateways().length > 0
}

/** Sends a one-time code, falling through to the next gateway when one fails. */
export async function sendOtpSms(to: string, code: string): Promise<{ ok: true; gateway: string } | { ok: false }> {
  for (const gateway of activeGateways()) {
    const result = await gateway.sendOtp({ to, code })
    if (result.ok) return { ok: true, gateway: gateway.id }
    console.error(`[sms] ${gateway.id} failed: ${result.error}`)
    if (!result.retryable) break
  }
  return { ok: false }
}
