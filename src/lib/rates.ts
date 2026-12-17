/**
 * USD → Toman (free-market) exchange rate, shared by /api/rates and server pages. Server-side only.
 *
 * Providers, in order:
 *   1. TOMAN_OVERRIDE_RATE env var (manual hotfix)
 *   2. TGJU      – free-market US dollar (price_dollar_rl, in rial)
 *   3. Wallex    – USDT/TMN last trade (USDT tracks the free-market dollar closely)
 *   4. Navasan   – usd_sell, only when NAVASAN_API_KEY is set
 * The last good value is kept and served stale if every provider fails.
 * 1 Toman = 10 Rial.
 */

export type TomanRate = {
  usd_to_toman: number;
  source: "override" | "tgju" | "wallex" | "navasan";
  /** Human-readable label for the UI. */
  label: string;
  fetchedAt: number;
};

const TTL_MS = 10 * 60 * 1000;
// Sanity bounds so a malformed response can never produce absurd prices.
const MIN_TOMAN = 10_000;
const MAX_TOMAN = 10_000_000;

let cache: { value: TomanRate; expiresAt: number } | null = null;
let inflight: Promise<TomanRate | null> | null = null;

function parseNumber(v: unknown): number {
  return Number(String(v ?? "").replace(/,/g, "").trim());
}

function valid(n: number) {
  return Number.isFinite(n) && n >= MIN_TOMAN && n <= MAX_TOMAN;
}

async function getJson<T>(url: string, timeoutMs = 6000): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs),
    headers: { "User-Agent": "Mozilla/5.0 (compatible; Tokena/1.0)", Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`${url} → ${res.status}`);
  return (await res.json()) as T;
}

type Provider = () => Promise<Omit<TomanRate, "fetchedAt">>;

const providers: Provider[] = [
  async () => {
    const json = await getJson<{ current?: Record<string, { p?: string }> }>("https://call1.tgju.org/ajax.json");
    const toman = parseNumber(json.current?.price_dollar_rl?.p) / 10;
    if (!valid(toman)) throw new Error("tgju: bad value");
    return { usd_to_toman: toman, source: "tgju", label: "Free-market USD (TGJU)" };
  },
  async () => {
    const json = await getJson<{ result?: { symbols?: Record<string, { stats?: { lastPrice?: string } }> } }>(
      "https://api.wallex.ir/v1/markets"
    );
    const toman = parseNumber(json.result?.symbols?.USDTTMN?.stats?.lastPrice);
    if (!valid(toman)) throw new Error("wallex: bad value");
    return { usd_to_toman: toman, source: "wallex", label: "USDT/Toman (Wallex)" };
  },
  async () => {
    const key = process.env.NAVASAN_API_KEY;
    if (!key) throw new Error("navasan: no key");
    const json = await getJson<{ usd_sell?: { value?: string | number } }>(
      `https://api.navasan.tech/latest/?api_key=${encodeURIComponent(key)}&item=usd_sell`
    );
    const toman = parseNumber(json.usd_sell?.value);
    if (!valid(toman)) throw new Error("navasan: bad value");
    return { usd_to_toman: toman, source: "navasan", label: "Free-market USD (Navasan)" };
  },
];

async function fetchFresh(): Promise<TomanRate | null> {
  const override = parseNumber(process.env.TOMAN_OVERRIDE_RATE);
  if (valid(override)) {
    return { usd_to_toman: override, source: "override", label: "Manual rate", fetchedAt: Date.now() };
  }
  for (const p of providers) {
    try {
      return { ...(await p()), fetchedAt: Date.now() };
    } catch (e) {
      console.warn("[rates]", (e as Error).message);
    }
  }
  return null;
}

/** Returns the current rate (possibly stale), or null if no provider has ever succeeded. */
export async function getTomanRate(): Promise<{ rate: TomanRate; stale: boolean } | null> {
  const now = Date.now();
  if (cache && cache.expiresAt > now) return { rate: cache.value, stale: false };

  inflight ??= fetchFresh().finally(() => {
    inflight = null;
  });
  const fresh = await inflight;
  if (fresh) {
    cache = { value: fresh, expiresAt: Date.now() + TTL_MS };
    return { rate: fresh, stale: false };
  }
  return cache ? { rate: cache.value, stale: true } : null;
}
