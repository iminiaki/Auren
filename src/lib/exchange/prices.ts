/** Server-side USD quotes from CoinGecko, cached briefly so trades and portfolio views share requests. */

export type Quote = {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  usd: number;
  change24h: number | null;
  sparkline: number[] | null;
};

type Entry = { quote: Quote; at: number };

const TTL_MS = 30_000;
/** Older quotes are only used for display when CoinGecko is unavailable, never to price a trade. */
const STALE_MS = 15 * 60_000;
const cache = new Map<string, Entry>();
let inflight: Promise<void> | null = null;
let pending = new Set<string>();

async function fetchQuotes(ids: string[]) {
  const url =
    "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&sparkline=true&price_change_percentage=24h" +
    `&per_page=250&ids=${encodeURIComponent(ids.join(","))}`;
  const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`CoinGecko ${res.status}`);
  const rows = (await res.json()) as {
    id: string;
    symbol: string;
    name: string;
    image?: string;
    current_price: number | null;
    price_change_percentage_24h: number | null;
    sparkline_in_7d?: { price: number[] } | null;
  }[];
  const now = Date.now();
  for (const r of rows) {
    if (typeof r.current_price !== "number" || !(r.current_price > 0)) continue;
    cache.set(r.id, {
      at: now,
      quote: {
        id: r.id,
        symbol: r.symbol.toUpperCase(),
        name: r.name,
        image: r.image ?? null,
        usd: r.current_price,
        change24h: r.price_change_percentage_24h ?? null,
        sparkline: r.sparkline_in_7d?.price ?? null,
      },
    });
  }
}

/**
 * Quotes for the given CoinGecko ids. `fresh: true` (used to price trades) only returns quotes newer
 * than 30 seconds; otherwise up to 15-minute-old quotes are returned when the provider is failing.
 */
export async function getQuotes(ids: string[], { fresh = false } = {}): Promise<Map<string, Quote>> {
  const all = [...new Set(ids.filter(Boolean))];
  // Tokens Auren lists itself (LST) aren't on CoinGecko: they're priced from their DEX pool or launch curve.
  // Imported lazily because listed-market itself asks this module for the BNB price.
  const { getListedQuotes, isListedId } = await import("@/lib/listed-market");
  const listedIds = all.filter(isListedId);
  const wanted = all.filter((id) => !isListedId(id));
  const listed = listedIds.length ? getListedQuotes(listedIds, { fresh }) : Promise.resolve(new Map<string, Quote>());
  const now = Date.now();
  const missing = wanted.filter((id) => {
    const hit = cache.get(id);
    return !hit || now - hit.at > TTL_MS;
  });
  if (missing.length) {
    missing.forEach((id) => pending.add(id));
    if (!inflight) {
      inflight = (async () => {
        // Let concurrent callers add their ids to the same request.
        await new Promise((r) => setTimeout(r, 15));
        const batch = [...pending];
        pending = new Set();
        try {
          await fetchQuotes(batch);
        } catch (error) {
          console.error("[quotes]", String(error));
        }
      })().finally(() => {
        inflight = null;
      });
    }
    await inflight;
  }
  const out = new Map<string, Quote>();
  const limit = fresh ? TTL_MS : STALE_MS;
  for (const id of wanted) {
    const hit = cache.get(id);
    if (hit && Date.now() - hit.at <= limit) out.set(id, hit.quote);
  }
  for (const [id, q] of await listed) out.set(id, q);
  return out;
}
