"use client";

import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Eye, EyeOff, Wallet } from "lucide-react";
import { useState } from "react";

import { ConvertDustCard } from "@/components/account/convert-dust";
import { HiddenAmount } from "@/components/account/hidden-amount";
import { AssetIcon, EmptyState, formatWhen, SectionHeader, StatusPill, type Navigate } from "@/components/account/shared";
import { PriceChange } from "@/components/price-change";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMoney, usePortfolio, useTrades, useTransactions } from "@/hooks/use-exchange";
import { formatAmount, getAsset } from "@/lib/exchange/assets";
import { cn } from "@/lib/utils";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--muted-foreground)"];

export function Overview({ onNavigate }: { onNavigate: Navigate }) {
  const { data, isLoading } = usePortfolio();
  const { data: txs } = useTransactions();
  const { data: trades } = useTrades();
  const money = useMoney();
  const [hidden, setHidden] = useState(false);

  const holdings = data?.holdings.filter((h) => (h.value ?? 0) > 0) ?? [];
  const top = holdings.slice(0, 5);
  const rest = holdings.slice(5).reduce((s, h) => s + (h.value ?? 0), 0);
  const slices = [...top.map((h) => ({ label: h.symbol, value: h.value ?? 0 })), ...(rest > 0 ? [{ label: "Other", value: rest }] : [])];
  const total = data?.totalUsd ?? 0;

  const activity = [
    ...(txs ?? []).map((t) => ({
      key: `t${t.id}`,
      at: t.createdAt,
      asset: t.asset,
      label: t.type === "adjustment" ? "Adjustment" : t.type === "deposit" ? "Deposit" : "Withdrawal",
      amount: `${t.type === "withdrawal" ? "−" : "+"}${formatAmount(Math.abs(t.amount), getAsset(t.asset))} ${getAsset(t.asset)?.symbol ?? ""}`,
      status: t.status,
    })),
    ...(trades ?? []).map((t) => ({
      key: `r${t.id}`,
      at: t.createdAt,
      asset: t.asset,
      label: `${t.side === "buy" ? "Bought" : "Sold"} ${getAsset(t.asset)?.symbol ?? t.asset}`,
      amount: `${formatAmount(t.baseAmount, getAsset(t.asset))} @ $${t.price.toLocaleString("en-US", t.price >= 1 ? { maximumFractionDigits: 2 } : { maximumSignificantDigits: 4 })}`,
      status: t.side,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 6);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border bg-card p-6 sm:p-8">
        <div aria-hidden className="absolute -top-24 -right-16 size-72 rounded-full bg-brand/15 blur-3xl" />
        <div aria-hidden className="absolute -bottom-28 left-10 size-64 rounded-full bg-[oklch(0.78_0.16_70/0.12)] blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              Estimated balance · {money.unit}
              <button
                type="button"
                onClick={() => setHidden((h) => !h)}
                aria-label={hidden ? "Show balance" : "Hide balance"}
                className="rounded p-0.5 hover:text-foreground"
              >
                {hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </p>
            {isLoading ? (
              <Skeleton className="mt-2 h-11 w-56" />
            ) : (
              <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
                {hidden ? <HiddenAmount className="h-[1.1em]" /> : money.price(total)}
              </p>
            )}
            {data && total > 0 ? (
              <p className="mt-2 flex items-center gap-2 text-sm">
                <PriceChange value={data.change24hPct} variant="pill" />
                <span className="text-muted-foreground tabular-nums">
                  {hidden ? <HiddenAmount count={4} /> : `${data.change24hUsd >= 0 ? "+" : "−"}${money.price(Math.abs(data.change24hUsd))}`} today
                </span>
              </p>
            ) : null}
          </div>
          <div className="grid w-full grid-cols-3 gap-2 sm:flex sm:w-auto">
            <Button onClick={() => onNavigate("wallet", { action: "deposit" })}>
              <ArrowDownToLine /> Deposit
            </Button>
            <Button variant="outline" onClick={() => onNavigate("wallet", { action: "withdraw" })}>
              <ArrowUpFromLine /> Withdraw
            </Button>
            <Button variant="outline" onClick={() => onNavigate("trade")}>
              <ArrowLeftRight /> Trade
            </Button>
          </div>
        </div>

        {slices.length ? (
          <div className="relative mt-8 space-y-3">
            <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
              {slices.map((s, i) => (
                <div
                  key={s.label}
                  title={`${s.label} ${((s.value / total) * 100).toFixed(1)}%`}
                  style={{ width: `${(s.value / total) * 100}%`, background: COLORS[i] }}
                  className="h-full transition-[width] duration-700 first:rounded-l-full last:rounded-r-full"
                />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              {slices.map((s, i) => (
                <span key={s.label} className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ background: COLORS[i] }} />
                  <span className="font-medium text-foreground">{s.label}</span>
                  {((s.value / total) * 100).toFixed(1)}%
                </span>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      <ConvertDustCard onNavigate={onNavigate} />

      <section className="space-y-4">
        <SectionHeader title="Holdings" description="Your assets at live market prices." />
        {isLoading ? (
          <Skeleton className="h-40 w-full rounded-2xl" />
        ) : holdings.length ? (
          <Card className="py-0">
            <CardContent className="divide-y p-0">
              {holdings.map((h) => (
                <div key={h.asset} className="flex items-center gap-3 px-5 py-4">
                  <AssetIcon asset={h.asset} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{h.symbol}</p>
                    <p className="truncate text-xs text-muted-foreground">{h.name}</p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="text-sm tabular-nums">{money.price(h.price)}</p>
                    <PriceChange value={h.change24h} className="text-xs" />
                  </div>
                  <div className="w-36 text-right">
                    <p className="font-medium tabular-nums">{hidden ? <HiddenAmount count={4} /> : money.price(h.value)}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {hidden ? <HiddenAmount count={3} /> : `${formatAmount(h.amount, getAsset(h.asset))} ${h.symbol}`}
                    </p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ) : (
          <EmptyState
            icon={<Wallet className="size-5" />}
            title="Your wallet is empty"
            body="Deposit crypto to start trading. Deposits are credited once they're confirmed."
            action={<Button onClick={() => onNavigate("wallet", { action: "deposit" })}>Make a deposit</Button>}
          />
        )}
      </section>

      <section className="space-y-4">
        <SectionHeader
          title="Recent activity"
          action={
            activity.length ? (
              <Button variant="ghost" size="sm" onClick={() => onNavigate("wallet")}>
                View all
              </Button>
            ) : undefined
          }
        />
        {activity.length ? (
          <Card className="py-0">
            <CardContent className="divide-y p-0">
              {activity.map((a) => (
                <div key={a.key} className="flex items-center gap-3 px-5 py-3.5 text-sm">
                  <AssetIcon asset={a.asset} className="size-7" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{a.label}</p>
                    <p className="text-xs text-muted-foreground">{formatWhen(a.at)}</p>
                  </div>
                  <span className={cn("hidden tabular-nums sm:inline", hidden && "blur-sm")}>{a.amount}</span>
                  <StatusPill value={a.status} />
                </div>
              ))}
            </CardContent>
          </Card>
        ) : (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        )}
      </section>
    </div>
  );
}
