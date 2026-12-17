"use client";

import useSWR from "swr";
import { apiFetcher } from "@/lib/fetcher";

/** USD → Toman rate, refreshed every 20 minutes. */
export function useRates() {
  const { data, error, isLoading } = useSWR<{ usd_to_toman: number }>("/api/rates", apiFetcher, {
    refreshInterval: 20 * 60 * 1000,
    revalidateOnFocus: false,
  });
  return { tomanRate: data?.usd_to_toman ?? null, error, isLoading };
}
