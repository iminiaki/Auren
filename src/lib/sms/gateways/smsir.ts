import type { SmsGateway } from "@/lib/sms/types"

/**
 * SMS.ir "Verify" (template) API.
 * Env: SMSIR_API_KEY, SMSIR_OTP_TEMPLATE_ID, optional SMSIR_OTP_PARAM (template variable, default "CODE").
 * Docs: https://app.sms.ir/developer/help/verify
 */
export const smsirGateway: SmsGateway = {
  id: "smsir",
  label: "SMS.ir",
  isConfigured: () => Boolean(process.env.SMSIR_API_KEY && process.env.SMSIR_OTP_TEMPLATE_ID),
  async sendOtp({ to, code }) {
    try {
      const response = await fetch("https://api.sms.ir/v1/send/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/plain",
          "x-api-key": process.env.SMSIR_API_KEY!,
        },
        body: JSON.stringify({
          mobile: to,
          templateId: Number(process.env.SMSIR_OTP_TEMPLATE_ID),
          parameters: [{ name: process.env.SMSIR_OTP_PARAM || "CODE", value: code }],
        }),
        signal: AbortSignal.timeout(8000),
      })
      const body = (await response.json().catch(() => null)) as {
        status?: number
        message?: string
        data?: { messageId?: number | string }
      } | null
      if (response.ok && body?.status === 1) {
        return { ok: true, messageId: String(body.data?.messageId ?? "") }
      }
      return {
        ok: false,
        error: `SMS.ir ${body?.status ?? response.status}: ${body?.message || "send failed"}`,
        retryable: true,
      }
    } catch (error) {
      return { ok: false, error: `SMS.ir request failed: ${String(error)}`, retryable: true }
    }
  },
}
