"use client";

import * as React from "react";
import useSWR from "swr";
import { ArrowDownUp, Copy, Check } from "lucide-react";
import { sileo } from "sileo";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CoinIcon } from "@/components/coin-icon";
import { useRates } from "@/hooks/use-rates";
import { apiFetcher } from "@/lib/fetcher";
import type { Coin } from "@/lib/types";

type Asset = { id: string; name: string; symbol: string; image?: string; usd: number; fiat?: boolean };

function formatAmount(n: number) {
  if (!Number.isFinite(n)) return "—";
  const abs = Math.abs(n);
  const digits = abs >= 1000 ? 2 : abs >= 1 ? 4 : abs >= 0.0001 ? 6 : 10;
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

function AssetSelect({
  id,
  value,
  onChange,
  coins,
  fiats,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  coins: Asset[];
  fiats: Asset[];
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="h-11 w-full min-w-0 sm:w-48">
        <SelectValue placeholder="Select" />
      </SelectTrigger>
      <SelectContent className="max-h-80">
        <SelectGroup>
          <SelectLabel>Fiat</SelectLabel>
          {fiats.map((a) => (
            <SelectItem key={a.id} value={a.id}>
              <span className="grid size-5 place-items-center rounded-full bg-muted text-[10px] font-semibold">
                {a.symbol === "USD" ? "$" : "T"}
              </span>
              {a.name}
            </SelectItem>
          ))}
        </SelectGroup>
        <SelectSeparator />
        <SelectGroup>
          <SelectLabel>Crypto</SelectLabel>
          {coins.map((a) => (
            <SelectItem key={a.id} value={a.id}>
              <CoinIcon src={a.image} name={a.name} symbol={a.symbol} className="size-5" />
              <span>{a.name}</span>
              <span className="text-xs uppercase text-muted-foreground">{a.symbol}</span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function Converter() {
  const { data: coinsData, isLoading } = useSWR<Coin[]>("/api/markets?page=1&per_page=50", apiFetcher, {
    refreshInterval: 30_000,
    revalidateOnFocus: false,
  });
  const { tomanRate } = useRates();

  const [amount, setAmount] = React.useState("1");
  const [from, setFrom] = React.useState("bitcoin");
  const [to, setTo] = React.useState("usd");
  const [copied, setCopied] = React.useState(false);

  const coins: Asset[] = React.useMemo(
    () =>
      (coinsData ?? [])
        .filter((c) => c.current_price != null)
        .map((c) => ({
          id: c.id,
          name: c.name,
          symbol: c.symbol.toUpperCase(),
          image: c.image,
          usd: c.current_price ?? 0,
        })),
    [coinsData]
  );
  const fiats: Asset[] = React.useMemo(
    () => [
      { id: "usd", name: "US Dollar", symbol: "USD", usd: 1, fiat: true },
      ...(tomanRate ? [{ id: "toman", name: "Iranian Toman", symbol: "TOMAN", usd: 1 / tomanRate, fiat: true }] : []),
    ],
    [tomanRate]
  );
  const all = React.useMemo(() => new Map([...fiats, ...coins].map((a) => [a.id, a])), [fiats, coins]);

  const fromAsset = all.get(from);
  const toAsset = all.get(to);
  const num = parseFloat(amount.replace(/,/g, ""));
  const result = fromAsset && toAsset && Number.isFinite(num) ? (num * fromAsset.usd) / toAsset.usd : NaN;
  const unitRate = fromAsset && toAsset ? fromAsset.usd / toAsset.usd : NaN;

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const copy = async () => {
    if (!Number.isFinite(result)) return;
    try {
      await navigator.clipboard.writeText(String(result));
      sileo.success({ title: "Copied to clipboard" });
    } catch {
      sileo.error({ title: "Couldn't access the clipboard" });
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section id="converter" className="border-t bg-muted/30 py-16 md:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-5 lg:px-8">
        <div className="lg:col-span-2">
          <p className="text-sm font-medium text-brand">Converter</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance">
            Convert between crypto, dollars and toman
          </h2>
          <p className="mt-3 text-muted-foreground text-pretty">
            Live rates for the top 50 tokens, refreshed every 30 seconds. Swap direction with one click.
          </p>
        </div>

        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Quick convert</CardTitle>
            <CardDescription>Enter an amount and choose the two currencies.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="space-y-2">
              <Label htmlFor="conv-amount">You send</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  id="conv-amount"
                  inputMode="decimal"
                  autoComplete="off"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^\d.,]/g, ""))}
                  className="h-11 flex-1 text-lg font-medium tabular-nums"
                  aria-describedby="conv-rate"
                />
                {isLoading ? (
                  <Skeleton className="h-11 w-full sm:w-48" />
                ) : (
                  <AssetSelect id="conv-from" value={from} onChange={setFrom} coins={coins} fiats={fiats} />
                )}
              </div>
            </div>

            <div className="relative flex justify-center py-1">
              <div className="absolute inset-x-0 top-1/2 border-t" aria-hidden />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" className="relative rounded-full bg-background" onClick={swap} aria-label="Swap currencies">
                    <ArrowDownUp />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Swap</TooltipContent>
              </Tooltip>
            </div>

            <div className="space-y-2">
              <Label htmlFor="conv-result">You get</Label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div
                  id="conv-result"
                  role="status"
                  aria-live="polite"
                  className="flex h-11 flex-1 items-center justify-between gap-2 rounded-md border bg-muted/50 px-3 text-lg font-semibold tabular-nums"
                >
                  <span className="truncate">{isLoading ? "…" : formatAmount(result)}</span>
                  <Button variant="ghost" size="icon-sm" onClick={copy} aria-label="Copy result" disabled={!Number.isFinite(result)}>
                    {copied ? <Check className="text-success" /> : <Copy />}
                  </Button>
                </div>
                {isLoading ? (
                  <Skeleton className="h-11 w-full sm:w-48" />
                ) : (
                  <AssetSelect id="conv-to" value={to} onChange={setTo} coins={coins} fiats={fiats} />
                )}
              </div>
            </div>
          </CardContent>
          <CardFooter className="justify-between text-sm text-muted-foreground">
            <span id="conv-rate" className="tabular-nums">
              {fromAsset && toAsset ? `1 ${fromAsset.symbol} = ${formatAmount(unitRate)} ${toAsset.symbol}` : "Loading rates…"}
            </span>
            <span className="hidden sm:inline">Data by CoinGecko</span>
          </CardFooter>
        </Card>
      </div>
    </section>
  );
}
