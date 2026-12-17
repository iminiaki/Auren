export type Quote = "USD" | "TOMAN";

/** Price with precision adapted to magnitude (e.g. $64,210.12, $0.4821, $0.00001234). */
export function formatPrice(value: number | null | undefined, quote: Quote = "USD", rate = 1) {
  if (value == null || !Number.isFinite(value)) return "—";
  const v = value * (quote === "TOMAN" ? rate : 1);
  if (quote === "TOMAN") {
    // Unit is shown by the caller (column header or "Toman" label), not as a suffix.
    return formatTomanNumber(v);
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
  if (quote === "TOMAN") return formatTomanCompact(value * rate);
  const n = new Intl.NumberFormat("en-US", {
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
  return `$${n}`;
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

/** Toman amount: whole numbers for normal prices, decimals only for very cheap tokens. */
export function formatTomanNumber(value: number) {
  const abs = Math.abs(value);
  const digits = abs >= 100 ? 0 : abs >= 1 ? 2 : abs >= 0.01 ? 4 : 6;
  return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

const TOMAN_UNITS: [number, string][] = [
  [1e15, "Q"],
  [1e12, "T"],
  [1e9, "B"],
  [1e6, "M"],
  [1e3, "K"],
];

/** Compact Toman amount without a currency suffix: 263.34Q, 9.75Q, 12.4B. Q = quadrillion. */
export function formatTomanCompact(value: number) {
  const abs = Math.abs(value);
  for (const [size, unit] of TOMAN_UNITS) {
    if (abs >= size) {
      return `${(value / size).toLocaleString("en-US", { maximumFractionDigits: 2 })}${unit}`;
    }
  }
  return formatTomanNumber(value);
}
