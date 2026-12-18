"use client";

import { useState } from "react";
import { ArrowDownToLine, ArrowUpFromLine, Check, Copy, History, Loader2, ShieldAlert } from "lucide-react";
import { sileo } from "sileo";

import { useAuth } from "@/components/auth-context";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { PasswordInput } from "@/components/auth/password-input";
import { AssetIcon, EmptyState, formatWhen, SectionHeader, StatusPill, type Navigate } from "@/components/account/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useMoney, usePortfolio, useRefreshWallet, useTransactions } from "@/hooks/use-exchange";
import { call } from "@/lib/api-client";
import { dataFetcher } from "@/lib/api-client";
import {
  EXCHANGE_ASSETS,
  floorTo,
  formatAmount,
  getAsset,
  getNetwork,
  VERIFICATION_LEVELS,
} from "@/lib/exchange/assets";
import useSWR from "swr";

type Mode = "deposit" | "withdraw";

export function WalletTab({ action, onNavigate }: { action?: string | null; onNavigate: Navigate }) {
  const { data: portfolio, isLoading } = usePortfolio();
  const { data: txs, isLoading: txLoading } = useTransactions();
  const refresh = useRefreshWallet();
  const money = useMoney();
  const [dialog, setDialog] = useState<{ mode: Mode; asset: string } | null>(
    action === "deposit" || action === "withdraw" ? { mode: action, asset: "tether" } : null,
  );
  const [cancelling, setCancelling] = useState<number | null>(null);

  const balanceOf = (id: string) => portfolio?.holdings.find((h) => h.asset === id)?.amount ?? 0;
  const rows = [...EXCHANGE_ASSETS].sort((a, b) => {
    const va = portfolio?.holdings.find((h) => h.asset === a.id)?.value ?? 0;
    const vb = portfolio?.holdings.find((h) => h.asset === b.id)?.value ?? 0;
    return vb - va;
  });

  const cancel = async (id: number) => {
    setCancelling(id);
    try {
      await call(`/api/exchange/transactions/${id}/cancel`, { body: {} });
      sileo.success({ title: "Request cancelled" });
      await refresh();
    } catch (err) {
      sileo.error({ title: authErrorMessage(err) });
    } finally {
      setCancelling(null);
    }
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <SectionHeader
          title="Wallet"
          description="Balances for every supported asset."
          action={
            <div className="flex gap-2">
              <Button size="sm" onClick={() => setDialog({ mode: "deposit", asset: "tether" })}>
                <ArrowDownToLine /> Deposit
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDialog({ mode: "withdraw", asset: "tether" })}>
                <ArrowUpFromLine /> Withdraw
              </Button>
            </div>
          }
        />
        <Card className="py-0">
          <CardContent className="divide-y p-0">
            {rows.map((a) => {
              const h = portfolio?.holdings.find((x) => x.asset === a.id);
              const amount = h?.amount ?? 0;
              return (
                <div key={a.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                  <AssetIcon asset={a.id} className="size-9" />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{a.symbol}</p>
                    <p className="truncate text-xs text-muted-foreground">{a.name}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    {isLoading ? (
                      <Skeleton className="h-5 w-20" />
                    ) : (
                      <>
                        <p className={amount ? "font-medium tabular-nums" : "tabular-nums text-muted-foreground"}>
                          {formatAmount(amount, a)}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">{amount ? money.price(h?.value) : "—"}</p>
                      </>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1 sm:ml-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Deposit ${a.symbol}`}
                      title="Deposit"
                      className="max-sm:size-8 max-sm:p-0!"
                      onClick={() => setDialog({ mode: "deposit", asset: a.id })}
                    >
                      <ArrowDownToLine />
                      <span className="hidden sm:inline">Deposit</span>
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Withdraw ${a.symbol}`}
                      title="Withdraw"
                      className="max-sm:size-8 max-sm:p-0!"
                      disabled={!amount}
                      onClick={() => setDialog({ mode: "withdraw", asset: a.id })}
                    >
                      <ArrowUpFromLine />
                      <span className="hidden sm:inline">Withdraw</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Deposits & withdrawals" description="Requests are reviewed by our team, usually within an hour." />
        {txLoading ? (
          <Skeleton className="h-32 w-full rounded-2xl" />
        ) : txs?.length ? (
          <Card className="py-0">
            <CardContent className="divide-y p-0">
              {txs.map((t) => {
                const a = getAsset(t.asset);
                return (
                  <div key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 text-sm">
                    <AssetIcon asset={t.asset} className="size-8" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium capitalize">
                        {t.type} · {a?.symbol}
                        {t.network ? <span className="font-normal text-muted-foreground"> · {t.network.toUpperCase()}</span> : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatWhen(t.createdAt)} · {t.reference}
                      </p>
                      {t.note ? <p className="mt-1 text-xs text-muted-foreground">{t.note}</p> : null}
                    </div>
                    <div className="text-right">
                      <p className="font-medium tabular-nums">
                        {t.type === "withdrawal" || t.amount < 0 ? "−" : "+"}
                        {formatAmount(Math.abs(t.amount), a)} {a?.symbol}
                      </p>
                      {t.type === "withdrawal" && t.fee ? (
                        <p className="text-xs text-muted-foreground tabular-nums">
                          fee {formatAmount(t.fee, a)} {a?.symbol}
                        </p>
                      ) : null}
                    </div>
                    <StatusPill value={t.status} />
                    {t.status === "pending" && t.type !== "adjustment" ? (
                      <Button size="sm" variant="ghost" disabled={cancelling === t.id} onClick={() => void cancel(t.id)}>
                        {cancelling === t.id ? <Loader2 className="animate-spin" /> : null}
                        Cancel
                      </Button>
                    ) : null}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ) : (
          <EmptyState
            icon={<History className="size-5" />}
            title="No deposits or withdrawals yet"
            body="Your requests and their status will show up here."
          />
        )}
      </section>

      <Dialog open={Boolean(dialog)} onOpenChange={(open) => !open && setDialog(null)}>
        <DialogContent className="sm:max-w-md">
          {dialog?.mode === "deposit" ? (
            <DepositForm
              initialAsset={dialog.asset}
              onDone={async () => {
                setDialog(null);
                await refresh();
              }}
            />
          ) : dialog?.mode === "withdraw" ? (
            <WithdrawForm
              initialAsset={dialog.asset}
              balanceOf={balanceOf}
              onVerify={() => {
                setDialog(null);
                onNavigate("profile");
              }}
              onDone={async () => {
                setDialog(null);
                await refresh();
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AssetNetworkPicker({
  asset,
  network,
  onAsset,
  onNetwork,
}: {
  asset: string;
  network: string;
  onAsset: (id: string) => void;
  onNetwork: (id: string) => void;
}) {
  const a = getAsset(asset)!;
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="grid gap-2">
        <Label>Asset</Label>
        <Select value={asset} onValueChange={onAsset}>
          <SelectTrigger className="h-10 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EXCHANGE_ASSETS.map((x) => (
              <SelectItem key={x.id} value={x.id}>
                <AssetIcon asset={x.id} className="size-5" /> {x.symbol}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-2">
        <Label>Network</Label>
        <Select value={network} onValueChange={onNetwork}>
          <SelectTrigger className="h-10 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {a.networks.map((n) => (
              <SelectItem key={n.id} value={n.id}>
                {n.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="grid gap-1.5">
      <Label>{label}</Label>
      <div className="flex items-center gap-2 rounded-lg border bg-muted/40 p-2 pl-3">
        <code className="min-w-0 flex-1 break-all font-mono text-xs">{value}</code>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={`Copy ${label.toLowerCase()}`}
          onClick={() => {
            void navigator.clipboard.writeText(value).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            });
          }}
        >
          {copied ? <Check /> : <Copy />}
        </Button>
      </div>
    </div>
  );
}

function DepositForm({ initialAsset, onDone }: { initialAsset: string; onDone: () => void }) {
  const [asset, setAsset] = useState(initialAsset);
  const [network, setNetwork] = useState(getAsset(initialAsset)!.networks[0].id);
  const [amount, setAmount] = useState("");
  const [txHash, setTxHash] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { data: addr, isLoading } = useSWR<{ address: string | null; memo: string | null }>(
    `/api/exchange/deposit-address?asset=${asset}&network=${network}`,
    dataFetcher,
  );
  const a = getAsset(asset)!;
  const n = getNetwork(a, network)!;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await call<{ data: { reference: string } }>("/api/exchange/deposit", { body: { asset, network, amount, txHash } });
      sileo.success({ title: `Deposit submitted · ${res.data.reference}`, description: "We'll credit it once it's confirmed on-chain." });
      onDone();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Deposit {a.symbol}</DialogTitle>
        <DialogDescription>Send {a.symbol} on {n.label} only. Other networks will be lost.</DialogDescription>
      </DialogHeader>
      <AssetNetworkPicker
        asset={asset}
        network={network}
        onAsset={(id) => {
          setAsset(id);
          setNetwork(getAsset(id)!.networks[0].id);
          setError(null);
        }}
        onNetwork={setNetwork}
      />
      {isLoading ? (
        <Skeleton className="h-16 w-full" />
      ) : addr?.address ? (
        <>
          <CopyField label="Deposit address" value={addr.address} />
          {addr.memo ? <CopyField label="Memo / tag (required)" value={addr.memo} /> : null}
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="dep-amount">Amount sent</Label>
              <Input
                id="dep-amount"
                inputMode="decimal"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-10"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="dep-hash">Transaction hash</Label>
              <Input
                id="dep-hash"
                placeholder="0x… / tx id"
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                className="h-10 font-mono text-xs"
              />
            </div>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : null}
            I&apos;ve sent it
          </Button>
        </>
      ) : (
        <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
          Deposits of {a.symbol} on {n.label} aren&apos;t open yet. Choose another network or check back later.
        </p>
      )}
    </form>
  );
}

function WithdrawForm({
  initialAsset,
  balanceOf,
  onDone,
  onVerify,
}: {
  initialAsset: string;
  balanceOf: (id: string) => number;
  onDone: () => void;
  onVerify: () => void;
}) {
  const { user } = useAuth();
  const [asset, setAsset] = useState(initialAsset);
  const [network, setNetwork] = useState(getAsset(initialAsset)!.networks[0].id);
  const [amount, setAmount] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const a = getAsset(asset)!;
  const n = getNetwork(a, network)!;
  const available = balanceOf(asset);
  const value = Number(amount) || 0;
  const receive = Math.max(0, floorTo(value - n.withdrawFee, a.decimals));
  const level = VERIFICATION_LEVELS.find((l) => l.value === user?.verificationLevel) ?? VERIFICATION_LEVELS[0];

  if (level.withdrawDailyUsd <= 0) {
    return (
      <div className="grid gap-4">
        <DialogHeader>
          <span className="mb-1 grid size-11 place-items-center rounded-full bg-amber-500/10 text-amber-600">
            <ShieldAlert className="size-5" />
          </span>
          <DialogTitle>Verify to withdraw</DialogTitle>
          <DialogDescription>
            Your account is unverified. You can deposit and trade now; withdrawals unlock once your identity is verified.
          </DialogDescription>
        </DialogHeader>
        <Button onClick={onVerify}>See verification</Button>
      </div>
    );
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await call<{ data: { reference: string } }>("/api/exchange/withdraw", {
        body: { asset, network, amount, address, password },
      });
      sileo.success({ title: `Withdrawal requested · ${res.data.reference}`, description: "The amount is on hold until it's sent." });
      onDone();
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Withdraw {a.symbol}</DialogTitle>
        <DialogDescription>
          Daily limit ${level.withdrawDailyUsd.toLocaleString("en-US")} ({level.label} verification).
        </DialogDescription>
      </DialogHeader>
      <AssetNetworkPicker
        asset={asset}
        network={network}
        onAsset={(id) => {
          setAsset(id);
          setNetwork(getAsset(id)!.networks[0].id);
          setAmount("");
          setError(null);
        }}
        onNetwork={setNetwork}
      />
      <div className="grid gap-2">
        <Label htmlFor="wd-address">Destination address</Label>
        <Input
          id="wd-address"
          value={address}
          onChange={(e) => setAddress(e.target.value.trim())}
          placeholder={`${n.label} address`}
          className="h-10 font-mono text-xs"
          autoComplete="off"
        />
      </div>
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="wd-amount">Amount</Label>
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground"
            onClick={() => setAmount(String(available))}
          >
            Available: <span className="font-medium tabular-nums">{formatAmount(available, a)}</span> · Max
          </button>
        </div>
        <Input id="wd-amount" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} className="h-10" />
      </div>
      <dl className="grid gap-1.5 rounded-lg bg-muted/50 p-3 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Network fee</dt>
          <dd className="tabular-nums">
            {formatAmount(n.withdrawFee, a)} {a.symbol}
          </dd>
        </div>
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Minimum</dt>
          <dd className="tabular-nums">
            {formatAmount(n.minWithdraw, a)} {a.symbol}
          </dd>
        </div>
        <div className="flex justify-between font-medium">
          <dt>You&apos;ll receive</dt>
          <dd className="tabular-nums">
            {formatAmount(receive, a)} {a.symbol}
          </dd>
        </div>
      </dl>
      {user?.hasPassword ? (
        <div className="grid gap-2">
          <Label htmlFor="wd-password">Confirm with your password</Label>
          <PasswordInput id="wd-password" autoComplete="current-password" value={password} onChange={setPassword} />
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={busy || !value || value > available}>
        {busy ? <Loader2 className="animate-spin" /> : null}
        Request withdrawal
      </Button>
    </form>
  );
}
