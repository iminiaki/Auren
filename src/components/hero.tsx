"use client";

import Link from "next/link";
import useSWR from "swr";
import { ArrowRight, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PriceChange } from "@/components/price-change";
import { apiFetcher } from "@/lib/fetcher";
import { formatCompact } from "@/lib/format";
import type { GlobalStats } from "@/lib/types";

export function Hero() {
  const { data, error } = useSWR<GlobalStats>("/api/global", apiFetcher, {
    refreshInterval: 60_000,
    revalidateOnFocus: false,
  });

  const stats = [
    {
      label: "Market cap",
      value: data ? formatCompact(data.total_market_cap) : null,
      extra: data ? <PriceChange value={data.market_cap_change_percentage_24h} className="text-xs" /> : null,
    },
    { label: "24h volume", value: data ? formatCompact(data.total_volume) : null },
    { label: "BTC dominance", value: data ? `${data.btc_dominance.toFixed(1)}%` : null },
    { label: "ETH dominance", value: data ? `${data.eth_dominance.toFixed(1)}%` : null },
  ];

  return (
    <section className="relative isolate -mt-16 overflow-hidden border-b pt-16">
      <div aria-hidden className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
      <div
        aria-hidden
        className="absolute inset-x-0 -top-24 -z-10 mx-auto h-80 max-w-3xl rounded-full bg-brand/20 blur-3xl"
      />

      <div className="mx-auto max-w-7xl px-4 pt-16 pb-12 sm:px-6 md:pt-24 lg:px-8">
        <div className="mx-auto max-w-3xl text-center animate-in fade-in slide-in-from-bottom-3 duration-700">
          <Badge variant="outline" className="mb-6 gap-2 rounded-full bg-background/60 px-3 py-1 font-normal backdrop-blur">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-success" />
            </span>
            Live market data · updated every 30s
          </Badge>
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl md:text-6xl">
            Track the crypto market{" "}
            <span className="bg-gradient-to-r from-brand to-[oklch(0.65_0.2_290)] bg-clip-text text-transparent">
              with clarity
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-pretty text-muted-foreground sm:text-lg">
            Real-time prices, charts and conversions for thousands of tokens, in USD or Toman.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" asChild className="w-full sm:w-auto">
              <Link href="#markets">
                Explore markets <ArrowRight />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild className="w-full sm:w-auto">
              <Link href="#converter">
                <ArrowLeftRight /> Convert
              </Link>
            </Button>
          </div>
        </div>

        <div className="mx-auto mt-14 grid max-w-5xl grid-cols-2 gap-3 md:grid-cols-4 animate-in fade-in duration-1000">
          {stats.map((s) => (
            <Card key={s.label} className="gap-0 bg-card/70 py-4 shadow-none backdrop-blur">
              <CardContent className="px-4">
                <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  {s.value ? (
                    <span className="text-lg font-semibold tabular-nums sm:text-xl">{s.value}</span>
                  ) : error ? (
                    <span className="text-lg font-semibold text-muted-foreground">—</span>
                  ) : (
                    <Skeleton className="h-7 w-24" />
                  )}
                  {s.extra}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
