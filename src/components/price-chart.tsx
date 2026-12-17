"use client";

import * as React from "react";
import useSWR from "swr";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { RefreshCw } from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { PriceChange } from "@/components/price-change";
import { apiFetcher } from "@/lib/fetcher";
import { formatCompact, formatPrice } from "@/lib/format";
import type { HistoryPoint } from "@/lib/types";

const DAY_MS = 24 * 60 * 60 * 1000;

function daysSinceNewYear() {
  const now = new Date();
  return Math.max(1, Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / DAY_MS));
}

/**
 * `fetchDays` is what we ask the history API for; `spanDays` is the window actually shown.
 * 1H and 4H reuse the 24H request (5-minute granularity) and are sliced client-side,
 * so they cost no extra upstream calls. The free CoinGecko tier only serves the last 365 days.
 */
const RANGES = [
  { value: "1h", label: "1H", fetchDays: 1, spanDays: 1 / 24 },
  { value: "4h", label: "4H", fetchDays: 1, spanDays: 4 / 24 },
  { value: "1d", label: "24H", fetchDays: 1, spanDays: 1 },
  { value: "7d", label: "7D", fetchDays: 7, spanDays: 7 },
  { value: "14d", label: "14D", fetchDays: 14, spanDays: 14 },
  { value: "30d", label: "30D", fetchDays: 30, spanDays: 30 },
  { value: "90d", label: "90D", fetchDays: 90, spanDays: 90 },
  { value: "180d", label: "180D", fetchDays: 180, spanDays: 180 },
  { value: "ytd", label: "YTD", fetchDays: null, spanDays: null },
  { value: "1y", label: "1Y", fetchDays: 365, spanDays: 365 },
] as const;

type Range = (typeof RANGES)[number]["value"];

export function PriceChart({ id, defaultRange = "30d" }: { id: string; defaultRange?: Range }) {
  const [range, setRange] = React.useState<Range>(defaultRange);
  const cfg = RANGES.find((r) => r.value === range)!;
  const ytd = React.useMemo(() => daysSinceNewYear(), []);
  const fetchDays = cfg.fetchDays ?? ytd;
  const days = cfg.spanDays ?? ytd; // visible span, used for axis/tooltip formatting

  const { data: rawData, error, isLoading, mutate } = useSWR<{ points: HistoryPoint[] }>(
    `/api/history?id=${encodeURIComponent(id)}&days=${fetchDays}`,
    apiFetcher,
    { keepPreviousData: true, revalidateOnFocus: false }
  );

  // keepPreviousData shows the old range while the new one loads; never show it once that load fails.
  const data = error && !isLoading ? undefined : rawData;
  const switching = isLoading && !!rawData;

  const points = React.useMemo(() => {
    const all = data?.points?.filter((p) => p.v > 0) ?? [];
    if (!all.length || days >= 1) return all;
    const cutoff = all[all.length - 1].t - days * DAY_MS;
    return all.filter((p) => p.t >= cutoff);
  }, [data, days]);
  const first = points[0]?.v;
  const last = points[points.length - 1]?.v;
  const change = first && last ? ((last - first) / first) * 100 : null;
  const up = (change ?? 0) >= 0;
  const color = up ? "var(--success)" : "var(--destructive)";

  const config = { v: { label: "Price", color } } satisfies ChartConfig;

  const tickFormatter = (t: number) =>
    new Date(t).toLocaleString("en-US", days <= 1 ? { hour: "2-digit", minute: "2-digit" } : { month: "short", day: "numeric" });

  const min = points.length ? Math.min(...points.map((p) => p.v)) : 0;
  const max = points.length ? Math.max(...points.map((p) => p.v)) : 0;
  const pad = (max - min) * 0.08;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">{cfg.label} change</span>
          {change != null && !switching ? <PriceChange value={change} variant="pill" /> : error && !isLoading ? <span className="text-muted-foreground">—</span> : <Skeleton className="h-5 w-14" />}
        </div>
        <Tabs
          value={range}
          onValueChange={(v) => setRange(v as Range)}
          className="-mx-1 max-w-full overflow-x-auto px-1 [scrollbar-width:none]"
        >
          <TabsList aria-label="Chart time range">
            {RANGES.map((r) => (
              <TabsTrigger key={r.value} value={r.value} className="px-2 text-xs sm:px-2.5">
                {r.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {error && !isLoading ? (
        <div className="flex h-72 flex-col items-center justify-center gap-3 rounded-lg border border-dashed text-center sm:h-80">
          <p className="text-sm text-muted-foreground">Couldn&apos;t load price history.</p>
          <Button variant="outline" size="sm" onClick={() => mutate()}>
            <RefreshCw /> Retry
          </Button>
        </div>
      ) : isLoading && !data ? (
        <Skeleton className="h-72 w-full sm:h-80" />
      ) : (
        <ChartContainer
          config={config}
          className={`aspect-auto h-72 w-full transition-opacity sm:h-80 ${switching ? "opacity-50" : ""}`}
          aria-busy={switching}
        >
          <AreaChart data={points} margin={{ left: 0, right: 0, top: 8, bottom: 0 }}>
            <defs>
              <linearGradient id={`fill-${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-v)" stopOpacity={0.25} />
                <stop offset="100%" stopColor="var(--color-v)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} strokeDasharray="3 3" />
            <XAxis
              dataKey="t"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              tickFormatter={tickFormatter}
              tickLine={false}
              axisLine={false}
              minTickGap={48}
              tickMargin={8}
            />
            <YAxis
              dataKey="v"
              orientation="right"
              domain={[min - pad, max + pad]}
              tickFormatter={(v: number) => (Math.abs(v) >= 10_000 ? formatCompact(v) : formatPrice(v))}
              tickLine={false}
              axisLine={false}
              width={80}
              tickMargin={4}
            />
            <ChartTooltip
              cursor={{ strokeDasharray: "4 4" }}
              content={
                <ChartTooltipContent
                  indicator="line"
                  labelFormatter={(_, payload) => {
                    const t = payload?.[0]?.payload?.t as number | undefined;
                    return t
                      ? new Date(t).toLocaleString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: days > 90 ? "numeric" : undefined,
                          hour: days <= 30 ? "2-digit" : undefined,
                          minute: days <= 1 ? "2-digit" : undefined,
                        })
                      : "";
                  }}
                  formatter={(value) => (
                    <div className="flex w-full items-center justify-between gap-4">
                      <span className="text-muted-foreground">Price</span>
                      <span className="font-mono font-medium tabular-nums">{formatPrice(Number(value))}</span>
                    </div>
                  )}
                />
              }
            />
            <Area
              dataKey="v"
              type="monotone"
              stroke="var(--color-v)"
              strokeWidth={2}
              fill={`url(#fill-${id})`}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      )}
    </div>
  );
}
