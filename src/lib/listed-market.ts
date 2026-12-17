import { getQuotes, type Quote } from "@/lib/exchange/prices";
import {
  EMPTY_MARKET,
  getListedToken,
  LISTED_TOKENS,
  type LaunchCurve,
  type ListedMarket,
  type ListedToken,
} from "@/lib/listed-tokens";
import type { Coin } from "@/lib/types";

/**
 * Server only. Live numbers for tokens Auren lists itself. A DEX pool (via DexScreener) wins
 * when one exists; before that, a token on PancakeSwap Springboard is priced
 * from its launch curve, read straight from the chain. The Springboard site
 * blocks automated requests, but its contract is public.
 */

const TTL_MS = 30_000;
const cache = new Map<string, { value: ListedMarket; at: number }>();

const BSC_RPCS = ["https://bsc-dataseed.binance.org/", "https://bsc-rpc.publicnode.com", "https://bsc-dataseed1.defibit.io/"];

/** `_tokenInfos(address)` on the Springboard launch contract. */
const TOKEN_INFOS = "0xe684626b";
const ZERO = BigInt(0);
const STATUS_TRADING = ZERO;
const WEI = BigInt("1000000000000000000");

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** 18-decimal fixed point to a JS number, without losing precision on large values. */
const fromWei = (v: bigint) => Number(v / WEI) + Number(v % WEI) / 1e18;

async function ethCall(to: string, data: string): Promise<string> {
  let lastError: unknown;
  for (const url of BSC_RPCS) {
    try {
      const res = await fetch(url, {
        method: "POST",
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to, data }, "latest"] }),
      });
      const json = (await res.json()) as { result?: string; error?: { message: string } };
      if (json.result && json.result !== "0x") return json.result;
      lastError = json.error?.message ?? `empty result from ${url}`;
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`eth_call failed: ${String(lastError)}`);
}

let lastBnb: { usd: number; at: number } | null = null;

/** BNB in USD: CoinGecko first, then exchange tickers, then the last known price (up to 15 minutes old). */
async function bnbUsd(): Promise<number | null> {
  const sources: [string, (j: unknown) => unknown][] = [
    ["https://api.binance.com/api/v3/ticker/price?symbol=BNBUSDT", (j) => (j as { price?: string }).price],
    ["https://www.okx.com/api/v5/market/ticker?instId=BNB-USDT", (j) => (j as { data?: { last?: string }[] }).data?.[0]?.last],
  ];
  let usd = (await getQuotes(["binancecoin"]).catch(() => null))?.get("binancecoin")?.usd ?? null;
  for (const [url, pick] of sources) {
    if (usd) break;
    try {
      const res = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(4000) });
      if (res.ok) usd = num(pick(await res.json()));
    } catch {}
  }
  if (usd) lastBnb = { usd, at: Date.now() };
  else if (lastBnb && Date.now() - lastBnb.at < 15 * 60_000) usd = lastBnb.usd;
  return usd;
}

/** Price and progress from the Springboard launch curve. */
async function fetchCurve(t: ListedToken): Promise<ListedMarket | null> {
  if (!t.springboard) return null;
  const raw = await ethCall(t.springboard.manager, TOKEN_INFOS + t.address.slice(2).toLowerCase().padStart(64, "0"));
  const w = Array.from({ length: (raw.length - 2) / 64 }, (_, i) => BigInt("0x" + raw.slice(2 + i * 64, 66 + i * 64)));
  if (w.length < 13 || w[3] === ZERO) return null; // not a Springboard token

  // TokenInfo: base, quote, template, totalSupply, maxOffers, maxRaising, launchTime,
  // offers (left to sell), funds (raised), lastPrice, K, T, status.
  const forSale = fromWei(w[4]);
  const left = fromWei(w[7]);
  const sold = Math.max(0, forSale - left);
  const curve: LaunchCurve = {
    progress: forSale ? Math.min(100, (sold / forSale) * 100) : 0,
    sold,
    forSale,
    raisedBnb: fromWei(w[8]),
    targetBnb: fromWei(w[5]),
    launchedAt: w[6] > ZERO ? Number(w[6]) * 1000 : null,
    completed: w[12] !== STATUS_TRADING,
  };
  const priceBnb = fromWei(w[9]) || null;
  const bnb = await bnbUsd();
  const price = priceBnb != null && bnb ? priceBnb * bnb : null;
  const cap = price != null ? price * t.totalSupply : null;
  return {
    ...EMPTY_MARKET,
    source: "springboard",
    price,
    priceBnb,
    // Launch tokens count their whole supply, as Springboard does.
    marketCap: cap,
    fdv: cap,
    liquidity: bnb ? curve.raisedBnb * bnb : null,
    curve,
  };
}

type Pair = {
  chainId: string;
  dexId?: string;
  url?: string;
  priceUsd?: string;
  priceNative?: string;
  priceChange?: { h24?: number };
  volume?: { h24?: number };
  liquidity?: { usd?: number };
  marketCap?: number;
  fdv?: number;
  baseToken?: { address?: string };
};

/** Market data from the deepest DEX pool, if the token has one. */
async function fetchDex(t: ListedToken): Promise<ListedMarket | null> {
  const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${t.address}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(6000),
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`DexScreener ${res.status}`);
  const json = (await res.json()) as { pairs?: Pair[] | null };
  const pair = (json.pairs ?? [])
    .filter((p) => p.chainId === t.chain.id && p.baseToken?.address?.toLowerCase() === t.address.toLowerCase())
    .sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))[0];
  const price = num(pair?.priceUsd);
  if (!pair || price == null) return null;
  return {
    ...EMPTY_MARKET,
    source: "dex",
    price,
    priceBnb: num(pair.priceNative),
    change24h: Number.isFinite(pair.priceChange?.h24) ? pair.priceChange!.h24! : null,
    marketCap: num(pair.marketCap),
    fdv: num(pair.fdv) ?? price * t.totalSupply,
    volume24h: num(pair.volume?.h24),
    liquidity: num(pair.liquidity?.usd),
    dex: pair.dexId ?? null,
    pairUrl: pair.url ?? null,
  };
}

async function fetchMarket(t: ListedToken): Promise<ListedMarket> {
  const [dex, curve] = await Promise.allSettled([fetchDex(t), fetchCurve(t)]);
  if (dex.status === "rejected") console.error("[listed-market] dex", t.id, String(dex.reason));
  if (curve.status === "rejected") console.error("[listed-market] curve", t.id, String(curve.reason));
  const fromDex = dex.status === "fulfilled" ? dex.value : null;
  const fromCurve = curve.status === "fulfilled" ? curve.value : null;
  if (fromDex) return { ...fromDex, curve: fromCurve?.curve ?? null };
  if (fromCurve) return fromCurve;
  if (dex.status === "rejected" && curve.status === "rejected") throw new Error("all sources failed");
  return EMPTY_MARKET;
}

/** Market data plus when it was fetched, so trades can insist on a fresh price. */
async function loadMarket(t: ListedToken): Promise<{ value: ListedMarket; at: number }> {
  const hit = cache.get(t.id);
  if (hit && Date.now() - hit.at < TTL_MS) return hit;
  try {
    const value = await fetchMarket(t);
    // A result without a USD price is retried soon instead of being kept for the full TTL.
    const entry = { value, at: Date.now() };
    cache.set(t.id, value.price == null ? { value, at: Date.now() - TTL_MS + 5_000 } : entry);
    return entry;
  } catch (error) {
    console.error("[listed-market]", t.id, String(error));
    // Keep showing the last known numbers rather than blanking them.
    return hit ?? { value: EMPTY_MARKET, at: 0 };
  }
}

export async function getListedMarket(t: ListedToken): Promise<ListedMarket> {
  return (await loadMarket(t)).value;
}

export function isListedId(id: string) {
  return getListedToken(id) != null;
}

/**
 * Quotes for listed tokens, in the same shape as CoinGecko quotes. With `fresh`, only prices
 * fetched in the last 30 seconds count (used to fill trades); otherwise up to 15 minutes old.
 */
export async function getListedQuotes(ids: string[], { fresh = false } = {}): Promise<Map<string, Quote>> {
  const out = new Map<string, Quote>();
  await Promise.all(
    ids.map(async (id) => {
      const t = getListedToken(id);
      if (!t) return;
      const { value: m, at } = await loadMarket(t);
      const age = Date.now() - at;
      if (m.price == null || age > (fresh ? TTL_MS : 15 * 60_000)) return;
      out.set(id, {
        id,
        symbol: t.symbol,
        name: t.name,
        image: t.image,
        usd: m.price,
        change24h: m.change24h,
        sparkline: null,
      });
    }),
  );
  return out;
}

/** Listed tokens shaped like rows of the markets table. */
export async function getListedCoins(): Promise<Coin[]> {
  return Promise.all(
    LISTED_TOKENS.map(async (t) => {
      const m = await getListedMarket(t);
      return {
        id: t.id,
        symbol: t.symbol.toLowerCase(),
        name: t.name,
        image: t.image,
        market_cap_rank: null,
        current_price: m.price,
        price_change_percentage_24h: m.change24h,
        price_change_percentage_7d_in_currency: null,
        market_cap: m.marketCap ?? 0,
        total_volume: m.volume24h ?? 0,
        sparkline_in_7d: null,
        listed: { chain: t.chain.short, exclusive: t.exclusive },
      } satisfies Coin;
    }),
  );
}
