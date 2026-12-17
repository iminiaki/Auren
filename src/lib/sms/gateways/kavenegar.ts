import type { SmsGateway } from "@/lib/sms/types"

/**
 * Kavenegar "Verify Lookup" (template) API.
 * Env: KAVENEGAR_API_KEY, KAVENEGAR_OTP_TEMPLATE (a template whose %token% is the code).
 * Docs: https://kavenegar.com/rest.html#sms-lookup
 */
export const kavenegarGateway: SmsGateway = {
  id: "kavenegar",
  label: "Kavenegar",
  isConfigured: () => Boolean(process.env.KAVENEGAR_API_KEY && process.env.KAVENEGAR_OTP_TEMPLATE),
  async sendOtp({ to, code }) {
    const key = process.env.KAVENEGAR_API_KEY!
    const params = new URLSearchParams({
      receptor: to,
      token: code,
      template: process.env.KAVENEGAR_OTP_TEMPLATE!,
    })
    try {
      const response = await fetch(
        `https://api.kavenegar.com/v1/${encodeURIComponent(key)}/verify/lookup.json?${params}`,
        { method: "GET", signal: AbortSignal.timeout(8000) },
      )
      const body = (await response.json().catch(() => null)) as {
        return?: { status?: number; message?: string }
        entries?: { messageid?: number | string }[]
      } | null
      const status = body?.return?.status ?? response.status
      if (status === 200) {
        return { ok: true, messageId: String(body?.entries?.[0]?.messageid ?? "") }
      }
      // 4xx statuses (bad receptor, template, credit) will not succeed on retry with this provider,
      // but another provider may still deliver — so they stay retryable for failover.
      return { ok: false, error: `Kavenegar ${status}: ${body?.return?.message || "send failed"}`, retryable: true }
    } catch (error) {
      return { ok: false, error: `Kavenegar request failed: ${String(error)}`, retryable: true }
    }
  },
}
