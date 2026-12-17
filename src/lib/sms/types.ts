export type SmsSendResult =
  | { ok: true; messageId?: string }
  /** `retryable` lets the dispatcher fall through to the next gateway. */
  | { ok: false; error: string; retryable: boolean }

/**
 * One SMS provider. To add a provider: implement this interface in `gateways/`, then register it
 * in `GATEWAYS` (src/lib/sms/index.ts). Which gateways run, and in what order, comes from the
 * `SMS_GATEWAYS` env var, e.g. `SMS_GATEWAYS=kavenegar,smsir`.
 */
export interface SmsGateway {
  /** Stable id used in SMS_GATEWAYS and stored on each code for auditing. */
  id: string
  label: string
  /** True when the env vars this gateway needs are present. */
  isConfigured(): boolean
  /** Sends a one-time login code using the provider's verification/template API. */
  sendOtp(input: { to: string; code: string }): Promise<SmsSendResult>
}
