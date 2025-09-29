"use client";

import { useEffect, useMemo, useState } from "react";
import useSWR from "swr";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type PriceMap = Record<string, { usd: number }>;

const fetcher = (url: string) => fetch(url).then((r) => r.json());

const DEFAULTS = ["bitcoin", "ethereum", "tether", "ripple", "solana", "dogecoin"];

export function Converter() {
  const [amount, setAmount] = useState(1);
  const [from, setFrom] = useState("bitcoin");
  const [to, setTo] = useState("ethereum");

  const ids = useMemo(() => Array.from(new Set([...DEFAULTS, from, to])).join(","), [from, to]);
  const { data } = useSWR<PriceMap>(
    `/api/simple-price?ids=${ids}`,
    async (url) => {
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      return json.data as PriceMap;
    },
    { refreshInterval: 10000, shouldRetryOnError: true, errorRetryCount: 3 }
  );

  const result = useMemo(() => {
    if (!data || !data[from] || !data[to]) return 0;
    const fromUsd = data[from].usd;
    const toUsd = data[to].usd;
    return (amount * fromUsd) / toUsd;
  }, [data, amount, from, to]);

  useEffect(() => {
    if (from === to) setTo("ethereum");
  }, [from, to]);

  return (
    <section id="converter" className="py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader>
            <CardTitle>Converter</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4 items-end">
              <div className="md:col-span-1">
                <label className="block text-sm mb-2">Amount</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                  className="w-full h-10 rounded-md border border-border bg-background px-3"
                  min={0}
                />
              </div>
              <div className="md:col-span-1">
                <label className="block text-sm mb-2">From</label>
                <select
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="w-full h-10 rounded-md border border-border bg-background px-3"
                >
                  {DEFAULTS.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-1">
                <label className="block text-sm mb-2">To</label>
                <select
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="w-full h-10 rounded-md border border-border bg-background px-3"
                >
                  {DEFAULTS.map((id) => (
                    <option key={id} value={id}>
                      {id}
                    </option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-1">
                <label className="block text-sm mb-2">Result</label>
                <div className="h-10 rounded-md border border-border bg-muted flex items-center px-3">
                  {Number.isFinite(result) ? result.toFixed(6) : "-"}
                </div>
              </div>
            </div>
            <div className="mt-4 text-sm text-muted-foreground">
              Prices auto-refresh. Data by CoinGecko.
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}


