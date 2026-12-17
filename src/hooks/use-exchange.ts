"use client";

import useSWR, { useSWRConfig } from "swr";

import { useAuth } from "@/components/auth-context";
import { useRates } from "@/hooks/use-rates";
import { dataFetcher } from "@/lib/api-client";
import { formatCompact, formatPrice } from "@/lib/format";

export type Holding = {
  asset: string;
  symbol: string;
  name: string;
  image: string | null;
  amount: number;
  price: number | null;
  value: number | null;
  change24h: number | null;
};

export type Portfolio = {
  totalUsd: number;
  change24hUsd: number;
  change24hPct: number;
  holdings: Holding[];
  pricesAvailable: boolean;
};

export type WalletTx = {
  id: number;
  reference: string | null;
  type: "deposit" | "withdrawal" | "adjustment";
  status: "pending" | "completed" | "rejected" | "cancelled";
  asset: string;
  amount: number;
  fee: number;
  network: string | null;
  address: string | null;
  txHash: string | null;
  note: string | null;
  createdAt: string;
};

export type TradeRow = {
  id: number;
  reference: string | null;
  side: "buy" | "sell";
  asset: string;
  baseAmount: number;
  price: number;
  quoteAmount: number;
  fee: number;
  feeAsset: string | null;
  createdAt: string;
};

export type LiveQuote = {
  id: string;
  symbol: string;
  name: string;
  image: string | null;
  usd: number;
  change24h: number | null;
  sparkline: number[] | null;
};

const opts = { revalidateOnFocus: true, refreshInterval: 30_000 };

export function usePortfolio() {
  const { isAuthenticated } = useAuth();
  return useSWR<Portfolio>(isAuthenticated ? "/api/exchange/portfolio" : null, dataFetcher, opts);
}

export function useTransactions() {
  const { isAuthenticated } = useAuth();
  return useSWR<WalletTx[]>(isAuthenticated ? "/api/exchange/transactions" : null, dataFetcher, opts);
}

export function useTrades() {
  const { isAuthenticated } = useAuth();
  return useSWR<TradeRow[]>(isAuthenticated ? "/api/exchange/trades" : null, dataFetcher, opts);
}

/** Quotes for supported assets (no ids) or for specific CoinGecko ids. */
export function useQuotes(ids?: string[]) {
  const key = ids ? (ids.length ? `/api/exchange/quotes?ids=${ids.join(",")}` : null) : "/api/exchange/quotes";
  return useSWR<LiveQuote[]>(key, dataFetcher, { refreshInterval: 30_000, revalidateOnFocus: false });
}

/** Refreshes everything that depends on balances after a trade or wallet request. */
export function useRefreshWallet() {
  const { mutate } = useSWRConfig();
  return () =>
    Promise.all(["/api/exchange/portfolio", "/api/exchange/transactions", "/api/exchange/trades"].map((k) => mutate(k)));
}

/** Formats USD amounts in the member's display currency (USD or Toman). */
export function useMoney() {
  const { user } = useAuth();
  const { tomanRate } = useRates();
  const toman = user?.settings.displayCurrency === "toman" && tomanRate != null;
  return {
    toman,
    unit: toman ? "Toman" : "USD",
    price: (usd: number | null | undefined) => (toman ? `${formatPrice(usd, "TOMAN", tomanRate!)} T` : formatPrice(usd)),
    compact: (usd: number | null | undefined) => (toman ? `${formatCompact(usd, "TOMAN", tomanRate!)} T` : formatCompact(usd)),
  };
}
