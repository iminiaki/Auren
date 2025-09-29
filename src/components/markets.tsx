"use client";

import useSWR from "swr";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { twMerge } from "tailwind-merge";

type Coin = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function Markets({ className }: { className?: string }) {
  const { data, error, isLoading } = useSWR<Coin[]>(
    "/api/markets",
    async (url) => {
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      return json.data as Coin[];
    },
    { refreshInterval: 10000, shouldRetryOnError: true, errorRetryCount: 3 }
  );

  return (
    <section id="markets" className={twMerge("py-12 md:py-16", className)}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader>
            <CardTitle>Top Markets</CardTitle>
          </CardHeader>
          <CardContent>
            {error && <p className="text-red-500">Failed to load markets.</p>}
            {isLoading && <p>Loading prices…</p>}
            {!isLoading && data && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Name</th>
                      <th className="py-2 pr-3">Price</th>
                      <th className="py-2 pr-3">24h</th>
                      <th className="py-2 pr-3">Market Cap</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((coin) => (
                      <tr key={coin.id} className="border-t border-border">
                        <td className="py-3 pr-3 flex items-center gap-2">
                          <Image src={coin.image} alt="" width={20} height={20} className="rounded-full" />
                          <span className="font-medium">{coin.name}</span>
                          <span className="uppercase text-muted-foreground">{coin.symbol}</span>
                        </td>
                        <td className="py-3 pr-3">${coin.current_price.toLocaleString()}</td>
                        <td className={twMerge("py-3 pr-3", coin.price_change_percentage_24h >= 0 ? "text-green-500" : "text-red-500")}
                        >
                          {coin.price_change_percentage_24h?.toFixed(2)}%
                        </td>
                        <td className="py-3 pr-3">${coin.market_cap.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}


