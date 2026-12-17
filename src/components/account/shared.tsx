"use client";

import type { ReactNode } from "react";

import { CoinIcon } from "@/components/coin-icon";
import { useQuotes } from "@/hooks/use-exchange";
import { getAsset } from "@/lib/exchange/assets";
import { getListedToken } from "@/lib/listed-tokens";
import { cn } from "@/lib/utils";

export type AccountTab = "overview" | "wallet" | "trade" | "watchlist" | "profile" | "settings";
export type Navigate = (tab: AccountTab, params?: Record<string, string>) => void;

/** Coin icon for a supported asset, using the live quote's image. */
export function AssetIcon({ asset, className }: { asset: string; className?: string }) {
  const { data } = useQuotes();
  const a = getAsset(asset);
  const image = data?.find((q) => q.id === asset)?.image ?? getListedToken(asset)?.image ?? null;
  return <CoinIcon src={image} name={a?.name ?? asset} symbol={a?.symbol ?? asset} className={className} />;
}

export function SectionHeader({ title, description, action }: { title: string; description?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

const STATUS: Record<string, string> = {
  pending: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  completed: "bg-success/10 text-success",
  rejected: "bg-destructive/10 text-destructive",
  cancelled: "bg-muted text-muted-foreground",
  buy: "bg-success/10 text-success",
  sell: "bg-destructive/10 text-destructive",
};

export function StatusPill({ value, className }: { value: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium capitalize",
        STATUS[value] ?? "bg-muted text-muted-foreground",
        className,
      )}
    >
      {value}
    </span>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-12 text-center">
      <div className="mb-4 grid size-12 place-items-center rounded-full bg-muted text-muted-foreground">{icon}</div>
      <p className="font-medium">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{body}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function formatWhen(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
