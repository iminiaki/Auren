"use client";

import { useState } from "react";
import { ArrowLeftRight, Loader2 } from "lucide-react";
import { sileo } from "sileo";

import { authErrorMessage } from "@/components/auth/auth-errors";
import { AssetIcon, EmptyState, formatWhen, SectionHeader, StatusPill, type Navigate } from "@/components/account/shared";
import { PriceChange } from "@/components/price-change";
import { Sparkline } from "@/components/sparkline";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { usePortfolio, useQuotes, useRefreshWallet, useTrades } from "@/hooks/use-exchange";
import { call } from "@/lib/api-client";
import { EXCHANGE_ASSETS, floorTo, formatAmount, getAsset, MIN_TRADE_USD, QUOTE_ASSET, TRADE_FEE_RATE } from "@/lib/exchange/assets";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const TRADABLE = EXCHANGE_ASSETS.filter((a) => a.id !== QUOTE_ASSET);
const usdt = getAsset(QUOTE_ASSET)!;

export function TradeTab({ initialAsset, onNavigate }: { initialAsset?: string | null; onNavigate: Navigate }) {
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [asset, setAsset] = useState(TRADABLE.some((a) => a.id === initialAsset) ? initialAsset! : "bitcoin");
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: quotes } = useQuotes();
  const { data: portfolio } = usePortfolio();
  const { data: trades, isLoading: tradesLoading } = useTrades();
  const refresh = useRefreshWallet();

  const a = getAsset(asset)!;
  const q = quotes?.find((x) => x.id === asset);
  const price = q?.usd ?? null;
  const balanceOf = (id: string) => portfolio?.holdings.find((h) => h.asset === id)?.amount ?? 0;
  const spendAsset = side === "buy" ? usdt : a;
  const available = balanceOf(spendAsset.id);
  const value = Number(amount) || 0;

  let receive = 0;
  let fee = 0;
  if (price && value > 0) {
    if (side === "buy") {
      const gross = value / price;
      fee = gross * TRADE_FEE_RATE;
      receive = floorTo(gross - fee, a.decimals);
    } else {
      const gross = value * price;
      fee = gross * TRADE_FEE_RATE;
      receive = floorTo(gross - fee, usdt.decimals);
    }
  }
  const usdValue = side === "buy" ? value : value * (price ?? 0);
  const tooSmall = value > 0 && usdValue < MIN_TRADE_USD;
  const tooBig = value > available;

  const setPct = (pct: number) => {
    const raw = available * pct;
    setAmount(String(floorTo(raw, spendAsset.decimals)));
    setError(null);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await call<{ data: { baseAmount: number; price: number; quoteAmount: number } }>("/api/exchange/trade", {
        body: { side, asset, amount },
      });
      const d = res.data;
      sileo.success({
        title:
          side === "buy"
            ? `Bought ${formatAmount(d.baseAmount, a)} ${a.symbol}`
            : `Sold for ${formatAmount(d.quoteAmount, usdt)} USDT`,
        description: `Filled at ${formatPrice(d.price)}`,
      });
      setAmount("");
      await refresh();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-8">
      <SectionHeader title="Trade" description={`Market orders against USDT at the live price. Fee ${TRADE_FEE_RATE * 100}%.`} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <Card>
          <CardContent>
            <form onSubmit={submit} noValidate className="grid gap-5">
              <div role="tablist" aria-label="Order side" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
                {(["buy", "sell"] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="tab"
                    aria-selected={side === s}
                    onClick={() => {
                      setSide(s);
                      setAmount("");
                      setError(null);
                    }}
                    className={cn(
                      "h-9 rounded-lg text-sm font-semibold capitalize transition-colors",
                      side === s
                        ? s === "buy"
                          ? "bg-success text-white shadow-sm"
                          : "bg-destructive text-white shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="grid gap-2">
                <Label>Asset</Label>
                <Select
                  value={asset}
                  onValueChange={(v) => {
                    setAsset(v);
                    setAmount("");
                    setError(null);
                  }}
                >
                  <SelectTrigger className="h-11 w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TRADABLE.map((x) => (
                      <SelectItem key={x.id} value={x.id}>
                        <AssetIcon asset={x.id} className="size-5" /> {x.symbol}
                        <span className="text-muted-foreground">{x.name}</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="trade-amount">{side === "buy" ? "Spend (USDT)" : `Sell (${a.symbol})`}</Label>
                  <span className="text-xs text-muted-foreground">
                    Available:{" "}
                    <span className="font-medium tabular-nums text-foreground">
                      {formatAmount(available, spendAsset)} {spendAsset.symbol}
                    </span>
                  </span>
                </div>
                <Input
                  id="trade-amount"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setError(null);
                  }}
                  className="h-12 text-lg tabular-nums"
                />
                <div className="grid grid-cols-4 gap-2">
                  {[0.25, 0.5, 0.75, 1].map((p) => (
                    <Button key={p} type="button" variant="outline" size="sm" disabled={!available} onClick={() => setPct(p)}>
                      {p === 1 ? "Max" : `${p * 100}%`}
                    </Button>
                  ))}
                </div>
              </div>

              <dl className="grid gap-1.5 rounded-lg bg-muted/50 p-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Price</dt>
                  <dd className="tabular-nums">{price ? formatPrice(price) : "—"}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Fee</dt>
                  <dd className="tabular-nums">
                    {fee ? `${formatAmount(fee, side === "buy" ? a : usdt)} ${side === "buy" ? a.symbol : "USDT"}` : "—"}
                  </dd>
                </div>
                <div className="flex justify-between font-medium">
                  <dt>You&apos;ll receive ≈</dt>
                  <dd className="tabular-nums">
                    {receive ? `${formatAmount(receive, side === "buy" ? a : usdt)} ${side === "buy" ? a.symbol : "USDT"}` : "—"}
                  </dd>
                </div>
              </dl>

              {tooSmall ? <p className="text-sm text-muted-foreground">Minimum order is ${MIN_TRADE_USD}.</p> : null}
              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}

              {available ? (
                <Button
                  type="submit"
                  size="lg"
                  disabled={busy || !value || tooSmall || tooBig || !price}
                  className={cn("text-white", side === "buy" ? "bg-success hover:bg-success/90" : "bg-destructive hover:bg-destructive/90")}
                >
                  {busy ? <Loader2 className="animate-spin" /> : null}
                  {tooBig ? "Not enough balance" : `${side === "buy" ? "Buy" : "Sell"} ${a.symbol}`}
                </Button>
              ) : (
                <Button type="button" size="lg" onClick={() => onNavigate("wallet", { action: "deposit" })}>
                  Deposit {spendAsset.symbol} to {side}
                </Button>
              )}
            </form>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardContent className="flex h-full flex-col gap-4">
            <div className="flex items-center gap-3">
              <AssetIcon asset={asset} className="size-10" />
              <div>
                <p className="font-semibold">
                  {a.name} <span className="font-normal text-muted-foreground">{a.symbol}/USDT</span>
                </p>
                {price ? (
                  <p className="flex items-center gap-2 text-2xl font-semibold tabular-nums">
                    {formatPrice(price)}
                    <PriceChange value={q?.change24h} variant="pill" className="text-xs" />
                  </p>
                ) : (
                  <Skeleton className="mt-1 h-7 w-32" />
                )}
              </div>
            </div>
            <div className="relative min-h-48 flex-1">
              {q?.sparkline ? (
                <Sparkline data={q.sparkline} width={600} height={180} stretch className="absolute inset-0 h-full w-full" />
              ) : q ? (
                <div className="absolute inset-0 grid place-items-center rounded-xl border border-dashed text-sm text-muted-foreground">
                  No price history yet
                </div>
              ) : (
                <Skeleton className="h-full min-h-32 w-full" />
              )}
            </div>
            <p className="text-xs text-muted-foreground">Last 7 days. Prices refresh every 30 seconds.</p>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-4">
        <SectionHeader title="Order history" />
        {tradesLoading ? (
          <Skeleton className="h-32 w-full rounded-2xl" />
        ) : trades?.length ? (
          <Card className="py-0">
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[36rem] text-sm">
                <thead className="border-b text-left text-xs text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3 font-medium">Date</th>
                    <th className="px-3 py-3 font-medium">Pair</th>
                    <th className="px-3 py-3 font-medium">Side</th>
                    <th className="px-3 py-3 text-right font-medium">Price</th>
                    <th className="px-3 py-3 text-right font-medium">Amount</th>
                    <th className="px-5 py-3 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {trades.map((t) => {
                    const ta = getAsset(t.asset);
                    return (
                      <tr key={t.id}>
                        <td className="px-5 py-3 whitespace-nowrap text-muted-foreground">{formatWhen(t.createdAt)}</td>
                        <td className="px-3 py-3 font-medium whitespace-nowrap">{ta?.symbol}/USDT</td>
                        <td className="px-3 py-3">
                          <StatusPill value={t.side} />
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">{formatPrice(t.price)}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{formatAmount(t.baseAmount, ta)}</td>
                        <td className="px-5 py-3 text-right tabular-nums">{formatAmount(t.quoteAmount, usdt)} USDT</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </CardContent>
          </Card>
        ) : (
          <EmptyState
            icon={<ArrowLeftRight className="size-5" />}
            title="No trades yet"
            body="Your filled orders will appear here."
          />
        )}
      </section>
    </div>
  );
}
