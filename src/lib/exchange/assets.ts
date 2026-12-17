/**
 * Assets the exchange supports, shared by the browser and the server. `id` is the CoinGecko id and is
 * what balances, transactions and trades store. USDT is the quote currency for every trade.
 */

export type Network = {
  id: string;
  label: string;
  /** Flat fee taken from a withdrawal on this network, in the asset itself. */
  withdrawFee: number;
  minWithdraw: number;
  /** Loose address check so obvious typos are caught before a request is filed. */
  addressPattern: RegExp;
};

export type ExchangeAsset = {
  id: string;
  symbol: string;
  name: string;
  /** Decimal places shown and stored for amounts. */
  decimals: number;
  networks: Network[];
};

const EVM = /^0x[a-fA-F0-9]{40}$/;
const TRON = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;

export const QUOTE_ASSET = "tether";
export const TRADE_FEE_RATE = 0.001; // 0.1% per trade, taken in the asset received
export const MIN_TRADE_USD = 5;

/** Small balances: worth less than this (in USD) can be converted to LST in one step. */
export const DUST_MAX_USD = 10;
/** The asset small balances are converted into: Auren's exclusive Lastaar token. */
export const DUST_TARGET = "lastaar";

export const EXCHANGE_ASSETS: ExchangeAsset[] = [
  {
    id: "tether",
    symbol: "USDT",
    name: "Tether",
    decimals: 2,
    networks: [
      { id: "trc20", label: "Tron (TRC20)", withdrawFee: 1, minWithdraw: 10, addressPattern: TRON },
      { id: "erc20", label: "Ethereum (ERC20)", withdrawFee: 5, minWithdraw: 20, addressPattern: EVM },
      { id: "bep20", label: "BNB Smart Chain (BEP20)", withdrawFee: 0.5, minWithdraw: 10, addressPattern: EVM },
    ],
  },
  {
    id: "bitcoin",
    symbol: "BTC",
    name: "Bitcoin",
    decimals: 8,
    networks: [
      {
        id: "btc",
        label: "Bitcoin",
        withdrawFee: 0.0002,
        minWithdraw: 0.001,
        addressPattern: /^(bc1[a-z0-9]{25,62}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})$/,
      },
    ],
  },
  {
    id: "ethereum",
    symbol: "ETH",
    name: "Ethereum",
    decimals: 6,
    networks: [
      { id: "erc20", label: "Ethereum (ERC20)", withdrawFee: 0.002, minWithdraw: 0.01, addressPattern: EVM },
      { id: "arbitrum", label: "Arbitrum One", withdrawFee: 0.0003, minWithdraw: 0.005, addressPattern: EVM },
    ],
  },
  {
    id: "binancecoin",
    symbol: "BNB",
    name: "BNB",
    decimals: 6,
    networks: [{ id: "bep20", label: "BNB Smart Chain (BEP20)", withdrawFee: 0.0005, minWithdraw: 0.01, addressPattern: EVM }],
  },
  {
    id: "solana",
    symbol: "SOL",
    name: "Solana",
    decimals: 6,
    networks: [
      { id: "sol", label: "Solana", withdrawFee: 0.01, minWithdraw: 0.1, addressPattern: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/ },
    ],
  },
  {
    id: "ripple",
    symbol: "XRP",
    name: "XRP",
    decimals: 4,
    networks: [{ id: "xrp", label: "XRP Ledger", withdrawFee: 0.2, minWithdraw: 10, addressPattern: /^r[1-9A-HJ-NP-Za-km-z]{24,34}$/ }],
  },
  {
    id: "tron",
    symbol: "TRX",
    name: "TRON",
    decimals: 4,
    networks: [{ id: "trc20", label: "Tron (TRC20)", withdrawFee: 1, minWithdraw: 20, addressPattern: TRON }],
  },
  {
    id: "the-open-network",
    symbol: "TON",
    name: "Toncoin",
    decimals: 4,
    networks: [
      { id: "ton", label: "TON", withdrawFee: 0.02, minWithdraw: 1, addressPattern: /^(EQ|UQ)[A-Za-z0-9_-]{46}$/ },
    ],
  },
  {
    id: "dogecoin",
    symbol: "DOGE",
    name: "Dogecoin",
    decimals: 2,
    networks: [{ id: "doge", label: "Dogecoin", withdrawFee: 4, minWithdraw: 50, addressPattern: /^D[1-9A-HJ-NP-Za-km-z]{25,34}$/ }],
  },
  {
    id: "litecoin",
    symbol: "LTC",
    name: "Litecoin",
    decimals: 6,
    networks: [
      { id: "ltc", label: "Litecoin", withdrawFee: 0.001, minWithdraw: 0.05, addressPattern: /^(ltc1[a-z0-9]{25,62}|[LM3][a-km-zA-HJ-NP-Z1-9]{26,33})$/ },
    ],
  },
  {
    // Listed by Auren (see lib/listed-tokens.ts). Priced from its PancakeSwap Springboard
    // launch curve until it has a DEX pool. Fees are in LST, so revisit them if the price moves a lot.
    id: "lastaar",
    symbol: "LST",
    name: "Lastaar",
    decimals: 2,
    networks: [
      { id: "bep20", label: "BNB Smart Chain (BEP20)", withdrawFee: 100_000, minWithdraw: 1_000_000, addressPattern: EVM },
    ],
  },
];

const BY_ID = new Map(EXCHANGE_ASSETS.map((a) => [a.id, a]));

export function getAsset(id: string | null | undefined) {
  return id ? BY_ID.get(id) ?? null : null;
}

export function getNetwork(asset: ExchangeAsset, networkId: string | null | undefined) {
  return asset.networks.find((n) => n.id === networkId) ?? null;
}

/** Rounds down to the asset's precision so we never credit or debit more than exists. */
export function floorTo(value: number, decimals: number) {
  const f = 10 ** decimals;
  return Math.floor(value * f + 1e-9) / f;
}

export function formatAmount(value: number, asset: ExchangeAsset | null) {
  const decimals = asset?.decimals ?? 8;
  return value.toLocaleString("en-US", { maximumFractionDigits: decimals, minimumFractionDigits: 0 });
}

export const VERIFICATION_LEVELS = [
  { value: "0", label: "Unverified", withdrawDailyUsd: 0, hint: "Deposits and trading only. Withdrawals unlock after verification." },
  { value: "1", label: "Basic", withdrawDailyUsd: 1_000, hint: "Mobile and identity checked." },
  { value: "2", label: "Advanced", withdrawDailyUsd: 50_000, hint: "Identity and address checked." },
] as const;

export type VerificationLevel = (typeof VERIFICATION_LEVELS)[number]["value"];
