"use client";

import useSWR from "swr";
import { apiFetcher } from "@/lib/fetcher";
import type { TomanRate } from "@/lib/rates";

/** USD → Toman free-market rate, refreshed every 10 minutes. */
export function useRates() {
  const { data, error, isLoading } = useSWR<TomanRate>("/api/rates", apiFetcher, {
    refreshInterval: 10 * 60 * 1000,
    revalidateOnFocus: false,
  });
  return { tomanRate: data?.usd_to_toman ?? null, rateLabel: data?.label ?? null, error, isLoading };
}
