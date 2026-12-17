/** Member preferences stored in `customers.settings` (shared by browser and server). */

export const NOTIFICATION_KEYS = ["tradeConfirmations", "walletUpdates", "priceAlerts", "securityAlerts", "newsletter"] as const;
export type NotificationKey = (typeof NOTIFICATION_KEYS)[number];

export type MemberSettings = Record<NotificationKey, boolean> & { displayCurrency: "usd" | "toman" };

export const DEFAULT_SETTINGS: MemberSettings = {
  tradeConfirmations: true,
  walletUpdates: true,
  priceAlerts: true,
  securityAlerts: true,
  newsletter: false,
  displayCurrency: "usd",
};

/** Keeps only known keys with the right types, falling back to defaults. */
export function readSettings(value: unknown): MemberSettings {
  const raw = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const out: MemberSettings = { ...DEFAULT_SETTINGS };
  for (const key of NOTIFICATION_KEYS) if (typeof raw[key] === "boolean") out[key] = raw[key] as boolean;
  if (raw.displayCurrency === "usd" || raw.displayCurrency === "toman") out.displayCurrency = raw.displayCurrency;
  return out;
}

const COIN_ID = /^[a-z0-9][a-z0-9-]{0,79}$/;
export const WATCHLIST_MAX = 100;

export function readWatchlist(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((v): v is string => typeof v === "string" && COIN_ID.test(v)))].slice(0, WATCHLIST_MAX);
}
