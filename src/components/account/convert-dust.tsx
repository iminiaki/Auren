"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { sileo } from "sileo";

import { AssetIcon, type Navigate } from "@/components/account/shared";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { ExclusiveBadge } from "@/components/exclusive-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useMoney, usePortfolio, useQuotes, useRefreshWallet } from "@/hooks/use-exchange";
import { call } from "@/lib/api-client";
import { DUST_MAX_USD, DUST_TARGET, floorTo, formatAmount, getAsset, TRADE_FEE_RATE } from "@/lib/exchange/assets";
import { getListedToken } from "@/lib/listed-tokens";
import { cn } from "@/lib/utils";

const LST = getAsset(DUST_TARGET)!;
const LST_INFO = getListedToken(DUST_TARGET);

/** Dashboard call-to-action: sweep every balance worth less than DUST_MAX_USD into LST. */
export function ConvertDustCard({ onNavigate }: { onNavigate: Navigate }) {
  const { data } = usePortfolio();
  const [open, setOpen] = useState(false);

  const dust = useMemo(
    () =>
      (data?.holdings ?? []).filter(
        (h) => h.asset !== DUST_TARGET && h.value != null && h.value > 0 && h.value < DUST_MAX_USD,
      ),
    [data],
  );
  const dustUsd = dust.reduce((s, h) => s + (h.value ?? 0), 0);
  const money = useMoney();

  return (
    <section className="relative overflow-hidden rounded-3xl border border-brand/30 bg-card p-6 sm:p-7">
      <div aria-hidden className="absolute -top-20 -left-10 size-60 rounded-full bg-brand/20 blur-3xl" />
      <div aria-hidden className="absolute -right-10 -bottom-24 size-64 rounded-full bg-[oklch(0.55_0.22_280/0.18)] blur-3xl" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LST_INFO?.image} alt="" className="size-14 shrink-0 rounded-2xl shadow-lg shadow-brand/30" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold tracking-tight">Turn small balances into LST</h3>
            <ExclusiveBadge size="sm" />
          </div>
          <p className="text-sm text-muted-foreground">
            {dust.length ? (
              <>
                You have <span className="font-medium text-foreground">{dust.length}</span>{" "}
                {dust.length === 1 ? "balance" : "balances"} under ${DUST_MAX_USD} worth{" "}
                <span className="font-medium text-foreground tabular-nums">{money.price(dustUsd)}</span>. Convert them to
                Lastaar, Auren&apos;s exclusive token, in one step.
              </>
            ) : (
              <>
                Any balance worth less than ${DUST_MAX_USD} can be swept into Lastaar (LST), Auren&apos;s exclusive token,
                in one step. You have none right now.
              </>
            )}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          {dust.length ? (
            <Button onClick={() => setOpen(true)}>
              <Sparkles /> Convert to LST
            </Button>
          ) : (
            <Button variant="outline" onClick={() => onNavigate("trade", { asset: DUST_TARGET })}>
              Buy LST <ArrowRight />
            </Button>
          )}
        </div>
      </div>
      {open ? <ConvertDialog dust={dust} onClose={() => setOpen(false)} /> : null}
    </section>
  );
}

type DustHolding = { asset: string; symbol: string; amount: number; value: number | null };

function ConvertDialog({ dust, onClose }: { dust: DustHolding[]; onClose: () => void }) {
  const [selected, setSelected] = useState(() => new Set(dust.map((d) => d.asset)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: quotes } = useQuotes();
  const refresh = useRefreshWallet();
  const money = useMoney();

  const lstPrice = quotes?.find((q) => q.id === DUST_TARGET)?.usd ?? null;
  const picked = dust.filter((d) => selected.has(d.asset));
  const totalUsd = picked.reduce((s, d) => s + (d.value ?? 0), 0);
  const receive = lstPrice ? floorTo((totalUsd / lstPrice) * (1 - TRADE_FEE_RATE), LST.decimals) : null;

  const toggle = (asset: string) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(asset)) next.delete(asset);
      else next.add(asset);
      return next;
    });

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await call<{ data: { receive: number } }>("/api/exchange/convert-dust", {
        body: { assets: picked.map((d) => d.asset) },
      });
      sileo.success({ title: `Converted to ${formatAmount(res.data.receive, LST)} LST` });
      await refresh();
      onClose();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Convert small balances to LST</DialogTitle>
          <DialogDescription>
            Each balance you pick is converted in full at the live price. Fee {TRADE_FEE_RATE * 100}%.
          </DialogDescription>
        </DialogHeader>

        <ul className="max-h-72 divide-y overflow-y-auto rounded-xl border">
          {dust.map((d) => {
            const on = selected.has(d.asset);
            return (
              <li key={d.asset}>
                <label className={cn("flex cursor-pointer items-center gap-3 px-4 py-3", !on && "opacity-60")}>
                  <input
                    type="checkbox"
                    checked={on}
                    onChange={() => toggle(d.asset)}
                    className="size-4 accent-[var(--brand)]"
                  />
                  <AssetIcon asset={d.asset} className="size-8" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{d.symbol}</span>
                    <span className="block text-xs text-muted-foreground tabular-nums">
                      {formatAmount(d.amount, getAsset(d.asset))} {d.symbol}
                    </span>
                  </span>
                  <span className="text-sm tabular-nums">{money.price(d.value)}</span>
                </label>
              </li>
            );
          })}
        </ul>

        <div className="space-y-2 rounded-xl bg-muted/40 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total value</span>
            <span className="tabular-nums">{money.price(totalUsd)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">LST price</span>
            <span className="tabular-nums">
              {lstPrice ? `$${lstPrice.toLocaleString("en-US", { maximumSignificantDigits: 4 })}` : "—"}
            </span>
          </div>
          <div className="flex justify-between font-medium">
            <span>You&apos;ll receive ≈</span>
            <span className="tabular-nums">{receive ? `${formatAmount(receive, LST)} LST` : "—"}</span>
          </div>
        </div>

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy || !picked.length || !lstPrice}>
            {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
            Convert {picked.length ? `${picked.length} ${picked.length === 1 ? "balance" : "balances"}` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
