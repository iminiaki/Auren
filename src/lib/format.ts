export type Quote = "USD" | "TOMAN";

/** Price with precision adapted to magnitude (e.g. $64,210.12, $0.4821, $0.00001234). */
export function formatPrice(value: number | null | undefined, quote: Quote = "USD", rate = 1) {
  if (value == null || !Number.isFinite(value)) return "—";
  const v = value * (quote === "TOMAN" ? rate : 1);
  if (quote === "TOMAN") {
    return `${Math.round(v).toLocaleString("en-US")} T`;
  }
  const abs = Math.abs(v);
  const digits = abs >= 1 ? 2 : abs >= 0.01 ? 4 : abs >= 0.0001 ? 6 : 8;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: abs >= 1 ? 2 : 2,
    maximumFractionDigits: digits,
  }).format(v);
}

/** Large amounts in compact form: $1.23T, $456.7B. */
export function formatCompact(value: number | null | undefined, quote: Quote = "USD", rate = 1) {
  if (value == null || !Number.isFinite(value) || value === 0) return "—";
  const v = value * (quote === "TOMAN" ? rate : 1);
  const n = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(v);
  return quote === "TOMAN" ? `${n} T` : `$${n}`;
}

export function formatPercent(value: number | null | undefined, withSign = true) {
  if (value == null || !Number.isFinite(value)) return "—";
  const sign = withSign && value > 0 ? "+" : "";
  return `${sign}${value.toFixed(2)}%`;
}

export function formatSupply(value: number | null | undefined, symbol?: string) {
  if (value == null || !Number.isFinite(value) || value === 0) return "—";
  const n = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(value);
  return symbol ? `${n} ${symbol.toUpperCase()}` : n;
}

export function formatDate(ts: number, withTime = false) {
  return new Date(ts).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: withTime ? undefined : "numeric",
    hour: withTime ? "2-digit" : undefined,
    minute: withTime ? "2-digit" : undefined,
  });
}
