"use client";

import * as React from "react";
import useSWR, { useSWRConfig } from "swr";
import useSWRInfinite from "swr/infinite";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { twMerge } from "tailwind-merge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";

type Coin = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
};

type Rates = {
  usd_to_toman: number;
};

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export function Markets({ className }: { className?: string }) {
  const getKey = (pageIndex: number, previousPageData: Coin[] | null) => {
    if (previousPageData && previousPageData.length === 0) return null;
    const page = pageIndex + 1;
    const perPage = 25;
    return `/api/markets?page=${page}&per_page=${perPage}`;
  };
  const { data: pages, error, isLoading, size, setSize, isValidating } = useSWRInfinite<Coin[]>(
    getKey,
    async (url) => {
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      return json.data as Coin[];
    },
    { revalidateOnFocus: false }
  );
  const data = React.useMemo(() => (pages ? ([] as Coin[]).concat(...pages) : undefined), [pages]);

  const { data: rates } = useSWR<Rates>(
    "/api/rates",
    async (url) => {
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();
      return json.data as Rates;
    },
    { refreshInterval: 20 * 60 * 1000 } // Refetch every 20 minutes
  );

  const [quote, setQuote] = React.useState<"USDT" | "TOMAN">("USDT");
  const [search, setSearch] = React.useState("");
  const [sortField, setSortField] = React.useState<"name" | "price" | "change" | "market_cap">("market_cap");
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">("desc");
  const [isLoadingMore, setIsLoadingMore] = React.useState(false);

  const handleSort = (field: "name" | "price" | "change" | "market_cap") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const getSortIcon = (field: "name" | "price" | "change" | "market_cap") => {
    if (sortField !== field) return <ChevronsUpDown className="h-4 w-4" />;
    return sortDirection === "asc" ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />;
  };

  // Infinite scroll observer
  const loadMoreRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isValidating && !isLoadingMore) {
          setIsLoadingMore(true);
          setSize(size + 1).finally(() => setIsLoadingMore(false));
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [isValidating, isLoadingMore, setSize, size]);

  return (
    <section id="markets" className={twMerge("py-12 md:py-16", className)}>
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Card>
          <CardHeader className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <CardTitle className="text-xl">Top Markets</CardTitle>
            <div className="flex items-center gap-2 w-full md:w-auto">
              <Input
                placeholder="Search token..."
                className="md:w-56 flex-shrink-0"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5 flex-shrink-0">
                <button
                  type="button"
                  aria-pressed={quote === "USDT"}
                  onClick={() => setQuote("USDT")}
                  className={twMerge(
                    "px-3 py-1.5 text-sm rounded-md transition-all",
                    quote === "USDT"
                      ? "bg-primary text-primary-foreground shadow-lg font-semibold ring-2 ring-primary ring-offset-1"
                      : "text-muted-foreground hover:bg-muted/50"
                  )}
                >
                  Tether
                </button>
                <button
                  type="button"
                  aria-pressed={quote === "TOMAN"}
                  onClick={() => setQuote("TOMAN")}
                  disabled={!rates?.usd_to_toman}
                  className={twMerge(
                    "px-3 py-1.5 text-sm rounded-md transition-all",
                    quote === "TOMAN"
                      ? "bg-primary text-primary-foreground shadow-lg font-semibold ring-2 ring-primary ring-offset-1"
                      : "text-muted-foreground hover:bg-muted/50",
                    !rates?.usd_to_toman ? "opacity-60 cursor-not-allowed" : ""
                  )}
                >
                  Toman
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {error && <p className="text-red-500">Failed to load markets.</p>}
            {isLoading && (
              <div className="py-8 text-center text-muted-foreground">Loading prices…</div>
            )}
            {!isLoading && data && (
              <div className="overflow-hidden rounded-xl border border-border/20 bg-gradient-to-br from-card/50 to-card shadow-xl backdrop-blur-sm">
              <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border/30 bg-gradient-to-r from-muted/30 to-muted/10">
                        <TableHead 
                          className="w-[45%] md:w-[40%] cursor-pointer hover:bg-muted/40 transition-all duration-200 py-4"
                          onClick={() => handleSort("name")}
                        >
                          <div className="flex items-center gap-2 font-semibold text-foreground/90">
                            <span className="text-sm uppercase tracking-wider">Pair</span>
                            {getSortIcon("name")}
                          </div>
                        </TableHead>
                        <TableHead 
                          className="min-w-[160px] cursor-pointer hover:bg-muted/40 transition-all duration-200 py-4"
                          onClick={() => handleSort("price")}
                        >
                          <div className="flex items-center gap-2 font-semibold text-foreground/90">
                            <span className="text-sm uppercase tracking-wider">Price</span>
                            {getSortIcon("price")}
                          </div>
                        </TableHead>
                        <TableHead 
                          className="min-w-[100px] cursor-pointer hover:bg-muted/40 transition-all duration-200 py-4"
                          onClick={() => handleSort("change")}
                        >
                          <div className="flex items-center gap-2 font-semibold text-foreground/90">
                            <span className="text-sm uppercase tracking-wider">24h</span>
                            {getSortIcon("change")}
                          </div>
                        </TableHead>
                        <TableHead 
                          className="min-w-[180px] cursor-pointer hover:bg-muted/40 transition-all duration-200 py-4"
                          onClick={() => handleSort("market_cap")}
                        >
                          <div className="flex items-center gap-2 font-semibold text-foreground/90">
                            <span className="text-sm uppercase tracking-wider">Market Cap</span>
                            {getSortIcon("market_cap")}
                          </div>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data
                        .filter((c) =>
                          search.trim()
                            ? c.name.toLowerCase().includes(search.toLowerCase()) ||
                              c.symbol.toLowerCase().includes(search.toLowerCase())
                            : true
                        )
                        .sort((a, b) => {
                          let aVal: string | number;
                          let bVal: string | number;
                          
                          switch (sortField) {
                            case "name":
                              aVal = a.name.toLowerCase();
                              bVal = b.name.toLowerCase();
                              break;
                            case "price":
                              aVal = a.current_price;
                              bVal = b.current_price;
                              break;
                            case "change":
                              aVal = a.price_change_percentage_24h;
                              bVal = b.price_change_percentage_24h;
                              break;
                            case "market_cap":
                              aVal = a.market_cap;
                              bVal = b.market_cap;
                              break;
                            default:
                              return 0;
                          }
                          
                          if (typeof aVal === "string" && typeof bVal === "string") {
                            return sortDirection === "asc" 
                              ? aVal.localeCompare(bVal)
                              : bVal.localeCompare(aVal);
                          }
                          
                          if (typeof aVal === "number" && typeof bVal === "number") {
                            return sortDirection === "asc" 
                              ? aVal - bVal
                              : bVal - aVal;
                          }
                          
                          return 0;
                        })
                        .map((coin, index) => (
                        <TableRow 
                          key={coin.id} 
                          className="group hover:bg-gradient-to-r hover:from-muted/20 hover:to-muted/5 transition-all duration-300 border-b border-border/10 hover:border-border/20 hover:shadow-sm cursor-pointer"
                          onClick={() => window.location.href = `/token/${coin.id}`}
                        >
                          <TableCell className="py-4">
                            <div className="flex items-center gap-4">
                              <div className="relative">
                                <Image 
                                  src={coin.image || "/placeholder-token.png"} 
                                  alt={coin.name || "Token"} 
                                  width={36} 
                                  height={36} 
                                  className="rounded-full ring-2 ring-border/20 group-hover:ring-primary/30 transition-all duration-300 shadow-sm" 
                                  onError={(e) => {
                                    e.currentTarget.src = "/placeholder-token.png";
                                  }}
                                />
                                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-background shadow-sm"></div>
                              </div>
                              {quote === "USDT" ? (
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-foreground group-hover:text-primary transition-colors duration-200">{coin.name || "Unknown"}</span>
                                  <span className="text-muted-foreground/60">/</span>
                                  <span className="uppercase text-muted-foreground/80 text-sm font-medium">Tether</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-foreground group-hover:text-primary transition-colors duration-200">{coin.name || "Unknown"}</span>
                                  <span className="text-muted-foreground/60">/</span>
                                  <span className="text-muted-foreground/80 text-sm font-medium">Toman</span>
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="font-semibold text-foreground group-hover:text-primary transition-colors duration-200">
                              {quote === "USDT"
                                ? `$${coin.current_price.toLocaleString()}`
                                : rates?.usd_to_toman
                                  ? `${Math.round(coin.current_price * rates.usd_to_toman).toLocaleString()} Toman`
                                  : "—"}
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className={twMerge(
                              "font-semibold px-3 py-1.5 rounded-full text-sm inline-flex items-center gap-1 transition-all duration-200",
                              coin.price_change_percentage_24h >= 0 
                                ? "text-emerald-600 bg-emerald-50 group-hover:bg-emerald-100 dark:text-emerald-400 dark:bg-emerald-950/30" 
                                : "text-rose-600 bg-rose-50 group-hover:bg-rose-100 dark:text-rose-400 dark:bg-rose-950/30"
                            )}>
                              {coin.price_change_percentage_24h >= 0 ? "↗" : "↘"}
                          {coin.price_change_percentage_24h?.toFixed(2)}%
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="text-muted-foreground group-hover:text-foreground transition-colors duration-200 font-medium">
                              {quote === "USDT"
                                ? `$${coin.market_cap.toLocaleString()}`
                                : rates?.usd_to_toman
                                  ? `${Math.round(coin.market_cap * rates.usd_to_toman).toLocaleString()} Toman`
                                  : "—"}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div ref={loadMoreRef} className="flex items-center justify-center p-6 bg-gradient-to-r from-muted/10 to-muted/5 border-t border-border/20">
                  {isValidating || isLoadingMore ? (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin"></div>
                      Loading more tokens...
                    </div>
                  ) : (
                    <div className="text-muted-foreground/70 text-sm">Scroll for more tokens</div>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}


