"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { sileo } from "sileo";

import { EmptyState, SectionHeader, type Navigate } from "@/components/account/shared";
import { authErrorMessage } from "@/components/auth/auth-errors";
import { CoinIcon } from "@/components/coin-icon";
import { PriceChange } from "@/components/price-change";
import { Sparkline } from "@/components/sparkline";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useWatchlist } from "@/components/watchlist-button";
import { useMoney, useQuotes } from "@/hooks/use-exchange";
import { getListedToken } from "@/lib/listed-tokens";
import { getAsset } from "@/lib/exchange/assets";

export function WatchlistTab({ onNavigate }: { onNavigate: Navigate }) {
  const { list, toggle } = useWatchlist();
  const { data, isLoading } = useQuotes(list);
  const money = useMoney();

  if (!list.length) {
    return (
      <div className="space-y-4">
        <SectionHeader title="Watchlist" />
        <EmptyState
          icon={<Star className="size-5" />}
          title="Nothing on your watchlist"
          body="Tap Watch on any token page to follow its price here."
          action={
            <Button asChild>
              <Link href="/#markets">Browse markets</Link>
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SectionHeader title="Watchlist" description={`${list.length} ${list.length === 1 ? "coin" : "coins"} you follow.`} />
      <Card className="py-0">
        <CardContent className="divide-y p-0">
          {list.map((id) => {
            const q = data?.find((x) => x.id === id);
            // Listed tokens may have no price yet; still show their proper name and logo.
            const listed = getListedToken(id);
            const name = q?.name ?? listed?.name ?? id;
            const symbol = q?.symbol ?? listed?.symbol ?? "";
            const tradable = getAsset(id) && id !== "tether";
            return (
              <div key={id} className="flex items-center gap-3 px-5 py-3.5">
                <Link href={`/token/${id}`} className="flex min-w-0 flex-1 items-center gap-3 hover:opacity-80">
                  <CoinIcon src={q?.image ?? listed?.image} name={name} symbol={symbol} className="size-9" />
                  <div className="min-w-0">
                    <p className="truncate font-medium">{name}</p>
                    <p className="text-xs text-muted-foreground uppercase">{symbol}</p>
                  </div>
                </Link>
                <Sparkline data={q?.sparkline} width={96} height={32} className="hidden sm:block" />
                <div className="w-32 text-right">
                  {q ? (
                    <>
                      <p className="font-medium tabular-nums">{money.price(q.usd)}</p>
                      <PriceChange value={q.change24h} className="text-xs" />
                    </>
                  ) : isLoading ? (
                    <Skeleton className="ml-auto h-9 w-20" />
                  ) : (
                    <span className="text-sm text-muted-foreground">—</span>
                  )}
                </div>
                {tradable ? (
                  <Button size="sm" variant="outline" className="hidden sm:inline-flex" onClick={() => onNavigate("trade", { asset: id })}>
                    Trade
                  </Button>
                ) : null}
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Remove ${name} from watchlist`}
                  onClick={() => toggle(id).catch((err) => sileo.error({ title: authErrorMessage(err) }))}
                >
                  <Star className="size-4 fill-amber-400 text-amber-400" />
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
