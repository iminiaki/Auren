"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import useSWR from "swr";
import { ArrowRight, ArrowLeftRight, MousePointer2 } from "lucide-react";
import { CommandSearch } from "@/components/command-search";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { PriceChange } from "@/components/price-change";
import { CoinIcon } from "@/components/coin-icon";
import { apiFetcher } from "@/lib/fetcher";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Coin } from "@/lib/types";

const HeroCoin = dynamic(() => import("@/components/hero-coin"), { ssr: false });

const HEADLINE: { text: string; accent?: boolean }[] = [
  { text: "Track" },
  { text: "the" },
  { text: "crypto" },
  { text: "market" },
  { text: "with clarity", accent: true },
];

export function Hero() {
  const sectionRef = React.useRef<HTMLElement>(null);

  // Same key as the search palette's top list, so the request is shared.
  const { data: coins } = useSWR<Coin[]>("/api/markets?page=1&per_page=50", apiFetcher, {
    refreshInterval: 60_000,
    revalidateOnFocus: false,
  });

  const find = (id: string) => coins?.find((c) => c.id === id);

  // Pointer parallax: write normalised coordinates to CSS variables (no React re-renders).
  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
        el.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
      });
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", onMove);
    };
  }, []);

  return (
    <section ref={sectionRef} className="relative isolate -mt-16 flex min-h-svh flex-col overflow-hidden border-b pt-16">
      {/* Backdrop */}
      <div aria-hidden className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
      <div
        aria-hidden
        className="absolute -top-24 left-1/2 -z-10 h-96 w-[56rem] -translate-x-1/2 rounded-full bg-brand/20 blur-3xl"
      />
      <div
        aria-hidden
        className="absolute top-1/4 -right-40 -z-10 size-[36rem] rounded-full bg-[oklch(0.75_0.16_60/0.14)] blur-3xl"
      />

      <div className="mx-auto flex w-full max-w-7xl flex-1 items-center px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid w-full items-center gap-4 sm:gap-6 lg:grid-cols-[1.05fr_1fr] lg:gap-4">
          {/* Copy */}
          <div className="order-2 mx-auto max-w-2xl text-center lg:order-1 lg:mx-0 lg:text-left">
            <Badge
              variant="outline"
              className="mb-4 gap-2 rounded-full sm:mb-6 [@media(max-height:700px)]:hidden bg-background/60 px-3 py-1 font-normal backdrop-blur animate-in fade-in duration-700"
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              Live market data · updated every 30s
            </Badge>

            <h1 className="text-[2.35rem] leading-[1.02] font-semibold tracking-[-0.035em] text-balance sm:text-6xl lg:text-7xl xl:text-[5.25rem]">
              {HEADLINE.map((w, i) => (
                <React.Fragment key={w.text}>
                  <span
                    className={cn(
                      "inline-block animate-in fade-in slide-in-from-bottom-6 duration-700 ease-out",
                      w.accent &&
                        "bg-gradient-to-r from-brand via-[oklch(0.68_0.2_310)] to-[oklch(0.65_0.2_285)] bg-clip-text pb-1 text-transparent"
                    )}
                    style={{ animationDelay: `${120 + i * 90}ms`, animationFillMode: "both" }}
                  >
                    {w.text}
                  </span>{" "}
                </React.Fragment>
              ))}
            </h1>

            <p
              className="mx-auto mt-4 max-w-xl text-[0.95rem] sm:mt-6 sm:text-base text-pretty text-muted-foreground animate-in fade-in slide-in-from-bottom-3 duration-700 sm:text-lg lg:mx-0"
              style={{ animationDelay: "550ms", animationFillMode: "both" }}
            >
              Real-time prices, charts and conversions for thousands of tokens, in USD or Toman.
            </p>

            <div
              className="animate-in fade-in slide-in-from-bottom-3 duration-700"
              style={{ animationDelay: "650ms", animationFillMode: "both" }}
            >
              <CommandSearch size="lg" hotkey={false} className="mx-auto mt-5 max-w-xl sm:mt-8 lg:mx-0" />
              <div className="mt-3 flex items-center justify-center gap-3 sm:mt-4 lg:justify-start">
                <Button size="lg" asChild className="group flex-1 sm:flex-none">
                  <Link href="#markets">
                    Explore markets <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="flex-1 bg-background/40 backdrop-blur sm:flex-none">
                  <Link href="#converter">
                    <ArrowLeftRight /> Convert
                  </Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Coin stage */}
          <div className="order-1 lg:order-2">
            <div className="relative mx-auto aspect-square w-full max-w-[min(19rem,31svh)] sm:max-w-[min(26rem,42svh)] lg:max-w-[min(36rem,68svh)]">
              <div
                aria-hidden
                className="absolute inset-[18%] -z-10 rounded-full bg-[radial-gradient(circle,oklch(0.8_0.16_70/0.45),oklch(0.6_0.22_330/0.18)_55%,transparent_70%)] blur-2xl"
              />
              <OrbitRings />
              <HeroCoin className="absolute inset-0" />
              <div
                aria-hidden
                className="absolute bottom-[7%] left-1/2 -z-10 h-[6%] w-[42%] -translate-x-1/2 rounded-[50%] bg-black/30 blur-xl dark:bg-black/70"
              />

              <FloatingChip coin={find("bitcoin")} className="top-[6%] -left-[4%] sm:top-[10%] sm:left-0" depth={-22} delay={0} />
              <FloatingChip coin={find("ethereum")} className="top-[66%] -right-[4%] sm:top-[58%] sm:-right-[2%]" depth={26} delay={1.2} />
              <FloatingChip coin={find("solana")} className="bottom-[4%] left-[4%] hidden sm:flex" depth={-14} delay={2.1} />

              <p className="pointer-events-none absolute inset-x-0 -bottom-2 flex items-center justify-center gap-1.5 text-xs text-muted-foreground animate-in fade-in duration-1000 [animation-delay:1.6s] [animation-fill-mode:both] sm:bottom-0">
                <MousePointer2 className="size-3.5" />
                Drag to spin · click to flip
              </p>
            </div>
          </div>
        </div>
      </div>

      <Ticker coins={coins?.slice(0, 24)} />
    </section>
  );
}

/** Two tilted ellipses with slowly travelling dashes around the coin. */
function OrbitRings() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 400"
      className="pointer-events-none absolute inset-0 -z-10 size-full text-foreground/15"
      style={{ transform: "translate3d(calc(var(--px,0) * 8px), calc(var(--py,0) * 8px), 0)" }}
    >
      <defs>
        <linearGradient id="orbit-grad" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="var(--brand)" stopOpacity="0.9" />
          <stop offset="1" stopColor="oklch(0.8 0.16 70)" stopOpacity="0.6" />
        </linearGradient>
      </defs>
      <g transform="rotate(-18 200 200)">
        <ellipse cx="200" cy="200" rx="190" ry="70" fill="none" stroke="currentColor" strokeWidth="1" />
        <ellipse
          cx="200"
          cy="200"
          rx="190"
          ry="70"
          fill="none"
          stroke="url(#orbit-grad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="60 900"
          className="motion-safe:animate-orbit"
        />
      </g>
      <g transform="rotate(24 200 200)">
        <ellipse cx="200" cy="200" rx="175" ry="120" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 6" />
        <ellipse
          cx="200"
          cy="200"
          rx="175"
          ry="120"
          fill="none"
          stroke="url(#orbit-grad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="40 900"
          className="motion-safe:animate-orbit-slow"
        />
      </g>
    </svg>
  );
}

/** Glass price chip that floats and drifts with the pointer at its own depth. */
function FloatingChip({
  coin,
  className,
  depth,
  delay,
}: {
  coin?: Coin;
  className?: string;
  depth: number;
  delay: number;
}) {
  return (
    <div
      className={cn("absolute z-10 flex", className)}
      style={{ transform: `translate3d(calc(var(--px,0) * ${depth}px), calc(var(--py,0) * ${depth}px), 0)` }}
    >
      <div className="motion-safe:animate-float" style={{ animationDelay: `${-delay}s` }}>
        {coin ? (
          <Link
            href={`/token/${coin.id}`}
            className="flex items-center gap-2 rounded-2xl border border-border/70 bg-background/55 py-1.5 pr-3 pl-1.5 sm:gap-2.5 sm:py-2 sm:pl-2 shadow-xl shadow-black/10 backdrop-blur-md transition-colors animate-in fade-in zoom-in-95 duration-700 hover:border-brand/40 hover:bg-background/75"
          >
            <CoinIcon src={coin.image} name={coin.name} symbol={coin.symbol} className="size-6 sm:size-8" />
            <span className="leading-tight">
              <span className="block text-[11px] font-medium text-muted-foreground uppercase">{coin.symbol}</span>
              <span className="block text-sm font-semibold tabular-nums">{formatPrice(coin.current_price)}</span>
            </span>
            <PriceChange value={coin.price_change_percentage_24h} variant="pill" className="hidden text-[11px] sm:inline-flex" />
          </Link>
        ) : (
          <Skeleton className="h-12 w-36 rounded-2xl" />
        )}
      </div>
    </div>
  );
}

/** Infinite price marquee along the bottom of the hero. Pauses on hover. */
function Ticker({ coins }: { coins?: Coin[] }) {
  if (!coins?.length) return <div className="h-14 border-t border-border/60" />;
  const row = (hidden: boolean) =>
    coins.map((c) => (
      <Link
        key={`${c.id}-${hidden}`}
        href={`/token/${c.id}`}
        tabIndex={hidden ? -1 : undefined}
        className="flex shrink-0 items-center gap-2 px-5 text-sm transition-opacity hover:opacity-70"
      >
        <CoinIcon src={c.image} name={c.name} symbol={c.symbol} className="size-5" />
        <span className="font-medium uppercase">{c.symbol}</span>
        <span className="tabular-nums text-muted-foreground">{formatPrice(c.current_price)}</span>
        <PriceChange value={c.price_change_percentage_24h} className="text-xs" />
      </Link>
    ));
  return (
    <div className="group relative flex h-14 items-center overflow-hidden border-t border-border/60 bg-background/30 backdrop-blur [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)]">
      <div className="flex w-max motion-safe:animate-marquee group-hover:[animation-play-state:paused]">
        <div className="flex">{row(false)}</div>
        <div className="flex" aria-hidden>
          {row(true)}
        </div>
      </div>
    </div>
  );
}
