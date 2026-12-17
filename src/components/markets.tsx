"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import { ArrowDown, ArrowUp, ChevronsUpDown, Loader2, RefreshCw, Rocket, Search, SearchX, X } from "lucide-react";
import { Card, CardAction, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { CoinIcon } from "@/components/coin-icon";
import { ExclusiveBadge } from "@/components/exclusive-badge";
import { PriceChange } from "@/components/price-change";
import { Sparkline } from "@/components/sparkline";
import { useRates } from "@/hooks/use-rates";
import { apiFetcher } from "@/lib/fetcher";
import { formatCompact, formatPrice, type Quote } from "@/lib/format";
import type { Coin } from "@/lib/types";
import { cn } from "@/lib/utils";

const PER_PAGE = 50;
type SortField = "rank" | "name" | "price" | "change" | "change7d" | "market_cap" | "volume";
type View = "all" | "gainers" | "losers";

const sortValue: Record<SortField, (c: Coin) => number | string> = {
  rank: (c) => c.market_cap_rank ?? Number.MAX_SAFE_INTEGER,
  name: (c) => c.name?.toLowerCase() ?? "",
  price: (c) => c.current_price ?? 0,
  change: (c) => c.price_change_percentage_24h ?? 0,
  change7d: (c) => c.price_change_percentage_7d_in_currency ?? 0,
  market_cap: (c) => c.market_cap ?? 0,
  volume: (c) => c.total_volume ?? 0,
};

function SortHead({
  sort,
  onSort,
  field,
  children,
  className,
  align = "right",
}: {
  sort: { field: SortField; dir: "asc" | "desc" };
  onSort: (f: SortField) => void;
  field: SortField;
  children: React.ReactNode;
  className?: string;
  align?: "left" | "right";
}) {
  const active = sort.field === field;
  const Icon = !active ? ChevronsUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <TableHead
      className={cn(align === "right" && "text-right", className)}
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(field)}
        className={cn(
          "inline-flex items-center gap-1 rounded-sm text-xs font-medium uppercase tracking-wide transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          active ? "text-foreground" : "text-muted-foreground",
          align === "right" && "flex-row-reverse"
        )}
      >
        {children}
        <Icon className={cn("size-3.5", !active && "opacity-50")} />
      </button>
    </TableHead>
  );
}

export function Markets() {
  const router = useRouter();
  const { tomanRate, rateLabel } = useRates();

  const { data: pages, error, isLoading, size, setSize, isValidating, mutate } = useSWRInfinite<Coin[]>(
    (i, prev) => (prev && prev.length === 0 ? null : `/api/markets?page=${i + 1}&per_page=${PER_PAGE}`),
    apiFetcher,
    { revalidateOnFocus: false, refreshInterval: 60_000, revalidateFirstPage: false }
  );

  // Tokens Auren lists itself (new launches CoinGecko doesn't track yet).
  const { data: listed } = useSWR<Coin[]>("/api/listed", apiFetcher, { refreshInterval: 60_000, revalidateOnFocus: false });

  const coins = React.useMemo(() => {
    const seen = new Set<string>();
    return [...(listed ?? []), ...(pages ?? []).flat()].filter((c) => c && !seen.has(c.id) && seen.add(c.id));
  }, [listed, pages]);

  const [quote, setQuote] = React.useState<Quote>("USD");
  const [view, setView] = React.useState<View>("all");
  const [search, setSearch] = React.useState("");
  const [sort, setSort] = React.useState<{ field: SortField; dir: "asc" | "desc" }>({ field: "rank", dir: "asc" });

  const rate = tomanRate ?? 1;
  const effectiveQuote: Quote = quote === "TOMAN" && tomanRate ? "TOMAN" : "USD";
  const unit = effectiveQuote === "TOMAN" ? " (Toman)" : "";

  const rows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = coins.filter((c) => !q || c.name?.toLowerCase().includes(q) || c.symbol?.toLowerCase().includes(q));
    if (view === "gainers") list = list.filter((c) => (c.price_change_percentage_24h ?? 0) > 0);
    if (view === "losers") list = list.filter((c) => (c.price_change_percentage_24h ?? 0) < 0);

    // Gainers/losers default to ordering by 24h change unless the user picked a column.
    const field = view !== "all" && sort.field === "rank" ? "change" : sort.field;
    const dir = view !== "all" && sort.field === "rank" ? (view === "gainers" ? "desc" : "asc") : sort.dir;
    const get = sortValue[field];
    // In the default ranking, listed tokens stay pinned at the top.
    const pinListed = view === "all" && field === "rank";
    return [...list].sort((a, b) => {
      if (pinListed && !!a.listed !== !!b.listed) return a.listed ? -1 : 1;
      const av = get(a);
      const bv = get(b);
      const cmp = typeof av === "string" ? av.localeCompare(bv as string) : (av as number) - (bv as number);
      return dir === "asc" ? cmp : -cmp;
    });
  }, [coins, search, view, sort]);

  const toggleSort = (field: SortField) =>
    setSort((s) =>
      s.field === field
        ? { field, dir: s.dir === "asc" ? "desc" : "asc" }
        : { field, dir: field === "name" || field === "rank" ? "asc" : "desc" }
    );

  const lastPage = pages?.[pages.length - 1];
  const reachedEnd = !!lastPage && lastPage.length < PER_PAGE;
  const loadingMore = isValidating && !!pages && size > pages.length;

  return (
    <section id="markets" className="py-16 md:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card className="gap-0 overflow-hidden py-0">
          <CardHeader className="border-b py-5 [.border-b]:pb-5">
            <CardTitle className="text-xl">Markets</CardTitle>
            <CardDescription>Cryptocurrency prices ranked by market capitalization.</CardDescription>
            <CardAction>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span>
                    <ToggleGroup
                      type="single"
                      variant="outline"
                      size="sm"
                      value={effectiveQuote}
                      onValueChange={(v) => v && setQuote(v as Quote)}
                      aria-label="Quote currency"
                    >
                      <ToggleGroupItem value="USD" className="px-3">USD</ToggleGroupItem>
                      <ToggleGroupItem value="TOMAN" disabled={!tomanRate} className="px-3">Toman</ToggleGroupItem>
                    </ToggleGroup>
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  {tomanRate ? `1 USD ≈ ${Math.round(tomanRate).toLocaleString()} Toman · ${rateLabel}` : "Toman rate unavailable"}
                </TooltipContent>
              </Tooltip>
            </CardAction>
          </CardHeader>

          <div className="flex flex-col gap-3 border-b px-6 py-3 sm:flex-row sm:items-center sm:justify-between">
            <Tabs value={view} onValueChange={(v) => setView(v as View)}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="gainers">Gainers</TabsTrigger>
                <TabsTrigger value="losers">Losers</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter loaded tokens…"
                aria-label="Filter tokens"
                className="h-9 pr-8 pl-9"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear filter"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>

          {error && !pages ? (
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <p className="font-medium">Couldn&apos;t load market data</p>
              <p className="text-sm text-muted-foreground">The price provider may be rate-limiting requests.</p>
              <Button variant="outline" size="sm" onClick={() => mutate()}>
                <RefreshCw /> Try again
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow className="hover:bg-transparent">
                  <SortHead sort={sort} onSort={toggleSort} field="rank" align="left" className="hidden w-12 pl-6 sm:table-cell">#</SortHead>
                  <SortHead sort={sort} onSort={toggleSort} field="name" align="left" className="pl-6 sm:pl-2">Name</SortHead>
                  <SortHead sort={sort} onSort={toggleSort} field="price" className="pr-6 sm:pr-2">Price{unit}</SortHead>
                  <SortHead sort={sort} onSort={toggleSort} field="change" className="hidden sm:table-cell">24h</SortHead>
                  <SortHead sort={sort} onSort={toggleSort} field="change7d" className="hidden md:table-cell">7d</SortHead>
                  <SortHead sort={sort} onSort={toggleSort} field="market_cap" className="hidden lg:table-cell">Market cap{unit}</SortHead>
                  <SortHead sort={sort} onSort={toggleSort} field="volume" className="hidden xl:table-cell">Volume 24h{unit}</SortHead>
                  <TableHead className="hidden pr-6 text-right text-xs font-medium uppercase tracking-wide lg:table-cell">
                    Last 7 days
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading &&
                  Array.from({ length: 10 }).map((_, i) => (
                    <TableRow key={i} className="hover:bg-transparent">
                      <TableCell className="hidden pl-6 sm:table-cell"><Skeleton className="h-4 w-5" /></TableCell>
                      <TableCell className="pl-6 sm:pl-2">
                        <div className="flex items-center gap-3">
                          <Skeleton className="size-8 rounded-full" />
                          <Skeleton className="h-4 w-28" />
                        </div>
                      </TableCell>
                      <TableCell><Skeleton className="ml-auto h-4 w-20" /></TableCell>
                      <TableCell className="hidden sm:table-cell"><Skeleton className="ml-auto h-4 w-14" /></TableCell>
                      <TableCell className="hidden md:table-cell"><Skeleton className="ml-auto h-4 w-14" /></TableCell>
                      <TableCell className="hidden lg:table-cell"><Skeleton className="ml-auto h-4 w-20" /></TableCell>
                      <TableCell className="hidden xl:table-cell"><Skeleton className="ml-auto h-4 w-20" /></TableCell>
                      <TableCell className="hidden pr-6 lg:table-cell"><Skeleton className="ml-auto h-8 w-28" /></TableCell>
                    </TableRow>
                  ))}

                {!isLoading && rows.length === 0 && (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={8} className="py-16 text-center">
                      <SearchX className="mx-auto mb-3 size-8 text-muted-foreground" />
                      <p className="font-medium">No tokens match “{search}”</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Try a different name, or press <kbd className="rounded border px-1 font-mono text-xs">⌘K</kbd> to
                        search every token.
                      </p>
                    </TableCell>
                  </TableRow>
                )}

                {rows.map((coin) => (
                  <TableRow
                    key={coin.id}
                    className="group cursor-pointer"
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest("a")) return;
                      router.push(`/token/${coin.id}`);
                    }}
                  >
                    <TableCell className="hidden pl-6 text-muted-foreground tabular-nums sm:table-cell">
                      {coin.listed ? <Rocket className="size-3.5 text-brand" aria-label="New listing" /> : (coin.market_cap_rank ?? "—")}
                    </TableCell>
                    <TableCell className="pl-6 sm:pl-2">
                      <Link
                        href={`/token/${coin.id}`}
                        className="flex items-center gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <CoinIcon src={coin.image} name={coin.name} symbol={coin.symbol} />
                        <span className="flex max-w-[9.5rem] min-w-0 flex-col sm:max-w-[14rem] sm:flex-row sm:items-baseline sm:gap-2 xl:max-w-[18rem]">
                          <span className="truncate font-medium group-hover:text-brand">{coin.name}</span>
                          <span className="flex items-center gap-1.5 text-xs uppercase text-muted-foreground">
                            {coin.symbol}
                            {coin.listed && (
                              <Badge variant="outline" className="h-4 px-1.5 text-[10px] font-medium normal-case">
                                {coin.listed.chain}
                              </Badge>
                            )}
                            {coin.listed?.exclusive && <ExclusiveBadge size="sm" className="normal-case" />}
                          </span>
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell className="pr-6 text-right font-medium tabular-nums sm:pr-2">
                      {formatPrice(coin.current_price, effectiveQuote, rate)}
                      <PriceChange value={coin.price_change_percentage_24h} className="flex justify-end text-xs sm:hidden" />
                    </TableCell>
                    <TableCell className="hidden text-right sm:table-cell">
                      <PriceChange value={coin.price_change_percentage_24h} />
                    </TableCell>
                    <TableCell className="hidden text-right md:table-cell">
                      <PriceChange value={coin.price_change_percentage_7d_in_currency} />
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums lg:table-cell">
                      {formatCompact(coin.market_cap, effectiveQuote, rate)}
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums text-muted-foreground xl:table-cell">
                      {formatCompact(coin.total_volume, effectiveQuote, rate)}
                    </TableCell>
                    <TableCell className="hidden pr-6 lg:table-cell">
                      <Sparkline data={coin.sparkline_in_7d?.price} className="ml-auto" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {!!pages && !error && (
            <div className="flex flex-col items-center justify-between gap-3 border-t bg-muted/20 px-6 py-4 sm:flex-row">
              <p className="text-sm text-muted-foreground">
                Showing <span className="font-medium text-foreground tabular-nums">{rows.length}</span> of{" "}
                <span className="tabular-nums">{coins.length}</span> loaded tokens
              </p>
              {!reachedEnd && (
                <Button variant="outline" size="sm" onClick={() => setSize(size + 1)} disabled={loadingMore}>
                  {loadingMore ? <Loader2 className="animate-spin" /> : null}
                  {loadingMore ? "Loading…" : `Load ${PER_PAGE} more`}
                </Button>
              )}
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}
