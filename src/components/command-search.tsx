"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { CoinIcon } from "@/components/coin-icon";
import { apiFetcher } from "@/lib/fetcher";
import { formatPrice } from "@/lib/format";
import type { Coin } from "@/lib/types";
import type { SearchResult } from "@/app/api/search/route";
import { cn } from "@/lib/utils";

function useDebounced<T>(value: T, delay = 250) {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const id = setTimeout(() => setV(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return v;
}

export function CommandSearch({
  className,
  hotkey = true,
  size = "default",
}: {
  className?: string;
  hotkey?: boolean;
  size?: "default" | "lg";
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const q = useDebounced(query.trim());

  React.useEffect(() => {
    if (!hotkey) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target?.closest("input, textarea, [contenteditable=true]");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [hotkey]);

  // Top coins shown before the user types.
  const { data: top } = useSWR<Coin[]>(open ? "/api/markets?page=1&per_page=50" : null, apiFetcher, {
    revalidateOnFocus: false,
  });
  const { data: results, isLoading } = useSWR<SearchResult[]>(
    open && q.length >= 2 ? `/api/search?q=${encodeURIComponent(q)}` : null,
    apiFetcher,
    { keepPreviousData: true }
  );

  const go = (id: string) => {
    setOpen(false);
    setQuery("");
    router.push(`/token/${id}`);
  };

  const showingSearch = q.length >= 2;

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className={cn(
          "relative h-9 w-full justify-start gap-2 rounded-lg bg-muted/40 px-3 font-normal text-muted-foreground shadow-none sm:w-56 lg:w-64",
          size === "lg" &&
            "h-12 rounded-xl bg-background/60 px-4 text-base shadow-sm backdrop-blur sm:w-full lg:w-full [&_svg]:size-5",
          className
        )}
      >
        <Search className="size-4" />
        <span className="truncate">{size === "lg" ? "Search any token by name or symbol…" : "Search tokens…"}</span>
        <kbd className={cn("pointer-events-none absolute hidden", size === "lg" ? "right-3" : "right-2", "h-5 items-center gap-0.5 rounded border bg-background px-1.5 font-mono text-[10px] font-medium sm:flex")}>
          <span className="text-xs">⌘</span>K
        </kbd>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogHeader className="sr-only">
          <DialogTitle>Search tokens</DialogTitle>
          <DialogDescription>Search any cryptocurrency by name or symbol.</DialogDescription>
        </DialogHeader>
        <DialogContent className="overflow-hidden p-0 sm:max-w-lg" showCloseButton={false}>
          <Command shouldFilter={false} className="[&_[cmdk-group-heading]]:text-muted-foreground">
            <CommandInput placeholder="Search by name or symbol…" value={query} onValueChange={setQuery} />
            <CommandList className="max-h-[min(420px,60vh)]">
              {showingSearch && isLoading && !results ? (
                <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" /> Searching…
                </div>
              ) : (
                <CommandEmpty>No tokens found.</CommandEmpty>
              )}
              {showingSearch ? (
                <CommandGroup heading="Results">
                  {results?.map((c) => (
                    <CommandItem key={c.id} value={c.id} onSelect={() => go(c.id)} className="gap-3">
                      <CoinIcon src={c.thumb} name={c.name} symbol={c.symbol} className="size-6" />
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs uppercase text-muted-foreground">{c.symbol}</span>
                      {c.market_cap_rank ? (
                        <span className="ml-auto text-xs text-muted-foreground tabular-nums">#{c.market_cap_rank}</span>
                      ) : null}
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : (
                <CommandGroup heading="Top by market cap">
                  {top?.slice(0, 10).map((c) => (
                    <CommandItem key={c.id} value={c.id} onSelect={() => go(c.id)} className="gap-3">
                      <CoinIcon src={c.image} name={c.name} symbol={c.symbol} className="size-6" />
                      <span className="font-medium">{c.name}</span>
                      <span className="text-xs uppercase text-muted-foreground">{c.symbol}</span>
                      <span className="ml-auto text-xs tabular-nums text-muted-foreground">
                        {formatPrice(c.current_price)}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
