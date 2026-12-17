/**
 * Tokens Auren lists itself, on top of the CoinGecko market list. These are
 * usually new launches that CoinGecko doesn't track yet. Their live numbers
 * come from lib/listed-market.ts (server only): the DEX pool once one exists,
 * or the PancakeSwap Springboard launch curve before that.
 *
 * This file is safe to import in the browser.
 */
export type ListedToken = {
  /** Used in URLs (/token/<id>) and the watchlist. Must not clash with a CoinGecko id. */
  id: string;
  name: string;
  symbol: string;
  image: string;
  chain: { id: "bsc"; name: string; short: string; explorer: string; explorerName: string };
  address: string;
  decimals: number;
  totalSupply: number;
  description: string;
  links: { label: string; href: string }[];
  /** Listed only on Auren: shows an "Exclusive" badge in the list and on the token page. */
  exclusive: boolean;
  /** Launch-curve contract while the token is on PancakeSwap Springboard. */
  springboard?: { manager: string };
};

const BSC = { id: "bsc", name: "BNB Smart Chain", short: "BSC", explorer: "https://bscscan.com", explorerName: "BscScan" } as const;

export const LISTED_TOKENS: ListedToken[] = [
  {
    id: "lastaar",
    name: "Lastaar",
    symbol: "LST",
    image: "/tokens/lastaar.png",
    chain: BSC,
    address: "0xdbbad09875413ef4c0d9b6c1e4db9e2030450356",
    decimals: 18,
    totalSupply: 1_000_000_000,
    exclusive: true,
    springboard: { manager: "0x5c952063c7fc8610ffdb798152d69f0b9550762b" },
    description: "Lastaar (LST) is a BEP-20 token on BNB Smart Chain, launched on PancakeSwap Springboard.",
    links: [
      {
        label: "PancakeSwap Springboard",
        href: "https://springboard.pancakeswap.finance/bsc/token/0xdbbad09875413ef4c0d9b6c1e4db9e2030450356",
      },
    ],
  },
];

export function getListedToken(id: string) {
  return LISTED_TOKENS.find((t) => t.id === id) ?? null;
}

export function explorerUrl(t: ListedToken) {
  return `${t.chain.explorer}/token/${t.address}`;
}

/** State of a token's Springboard launch curve. */
export type LaunchCurve = {
  /** Share of the curve sold, 0–100. At 100 the token moves to a PancakeSwap pool. */
  progress: number;
  sold: number;
  forSale: number;
  raisedBnb: number;
  targetBnb: number;
  launchedAt: number | null;
  completed: boolean;
};

/** Live market data for a listed token. Fields are null when no source has them. */
export type ListedMarket = {
  /** Where the numbers came from: a DEX pool, the launch curve, or nowhere yet. */
  source: "dex" | "springboard" | null;
  price: number | null;
  priceBnb: number | null;
  change24h: number | null;
  marketCap: number | null;
  fdv: number | null;
  volume24h: number | null;
  liquidity: number | null;
  dex: string | null;
  pairUrl: string | null;
  curve: LaunchCurve | null;
};

export const EMPTY_MARKET: ListedMarket = {
  source: null,
  price: null,
  priceBnb: null,
  change24h: null,
  marketCap: null,
  fdv: null,
  volume24h: null,
  liquidity: null,
  dex: null,
  pairUrl: null,
  curve: null,
};
