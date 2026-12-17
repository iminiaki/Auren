import type { SmsGateway } from "@/lib/sms/types"

/** Development only: prints the code to the server log instead of sending an SMS. */
export const consoleGateway: SmsGateway = {
  id: "console",
  label: "Server console (development)",
  isConfigured: () => process.env.NODE_ENV !== "production",
  async sendOtp({ to, code }) {
    console.info(`[sms:console] One-time code for ${to}: ${code}`)
    return { ok: true, messageId: `console-${Date.now()}` }
  },
}
