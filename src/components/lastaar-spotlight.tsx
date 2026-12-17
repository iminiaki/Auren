import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ExternalLink, Sparkles } from "lucide-react";

import { ExclusiveBadge } from "@/components/exclusive-badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { DUST_MAX_USD } from "@/lib/exchange/assets";
import { formatCompact, formatPrice } from "@/lib/format";
import { getListedMarket } from "@/lib/listed-market";
import { getListedToken } from "@/lib/listed-tokens";

const TOKEN_ID = "lastaar";

/** Homepage call-to-action for Auren's exclusive token. */
export function LastaarSpotlight() {
  const token = getListedToken(TOKEN_ID);
  if (!token) return null;
  const launch = token.links[0];

  return (
    <section aria-labelledby="lst-spotlight" className="pt-16 md:pt-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative isolate overflow-hidden rounded-3xl border border-brand/30 bg-card p-6 sm:p-10">
          {/* Brand glow and grid */}
          <div aria-hidden className="absolute inset-0 -z-10 bg-grid opacity-40 [mask-image:radial-gradient(70%_80%_at_20%_40%,black,transparent)]" />
          <div aria-hidden className="absolute -top-32 -left-20 -z-10 size-96 rounded-full bg-brand/25 blur-3xl" />
          <div aria-hidden className="absolute -right-24 -bottom-40 -z-10 size-[28rem] rounded-full bg-[oklch(0.55_0.22_280/0.2)] blur-3xl" />

          <div className="grid items-center gap-10 lg:grid-cols-[auto_1fr_auto]">
            <div className="relative mx-auto size-28 sm:size-36 lg:mx-0">
              <div aria-hidden className="absolute inset-0 animate-pulse rounded-[2rem] bg-brand/40 blur-2xl" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={token.image} alt="" className="relative size-full rounded-[2rem] shadow-2xl shadow-brand/40" />
            </div>

            <div className="space-y-4 text-center lg:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-start">
                <ExclusiveBadge />
                <span className="text-sm text-muted-foreground">Only on Auren · {token.chain.name}</span>
              </div>
              <h2 id="lst-spotlight" className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
                Meet {token.name} <span className="text-brand">({token.symbol})</span>
              </h2>
              <p className="mx-auto max-w-xl text-pretty text-muted-foreground lg:mx-0">
                Auren&apos;s exclusive token, launching on PancakeSwap Springboard. Get in early, or sweep every balance
                under ${DUST_MAX_USD} in your wallet into {token.symbol} in one step.
              </p>
              <div className="flex flex-wrap justify-center gap-2 lg:justify-start">
                <Button size="lg" asChild>
                  <Link href={`/token/${token.id}`}>
                    Explore {token.symbol} <ArrowRight />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/account">
                    <Sparkles /> Convert small balances
                  </Link>
                </Button>
                {launch ? (
                  <Button size="lg" variant="ghost" asChild>
                    <a href={launch.href} target="_blank" rel="noopener noreferrer">
                      Buy on Springboard <ExternalLink />
                    </a>
                  </Button>
                ) : null}
              </div>
            </div>

            <Suspense fallback={<StatsSkeleton />}>
              <SpotlightStats />
            </Suspense>
          </div>
        </div>
      </div>
    </section>
  );
}

const panel = "w-full rounded-2xl border bg-background/60 p-5 backdrop-blur lg:w-72";

async function SpotlightStats() {
  const token = getListedToken(TOKEN_ID)!;
  const m = await getListedMarket(token);
  return (
    <dl className={`${panel} space-y-4`}>
      <div>
        <dt className="text-xs text-muted-foreground">Price</dt>
        <dd className="text-2xl font-semibold tracking-tight tabular-nums">{formatPrice(m.price)}</dd>
      </div>
      <div className="flex justify-between gap-4 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Market cap</dt>
          <dd className="font-medium tabular-nums">{formatCompact(m.marketCap)}</dd>
        </div>
        <div className="text-right">
          <dt className="text-xs text-muted-foreground">Supply</dt>
          <dd className="font-medium tabular-nums">{formatCompact(token.totalSupply).replace("$", "")}</dd>
        </div>
      </div>
      {m.curve ? (
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <dt className="text-muted-foreground">Launch curve sold</dt>
            <dd className="font-medium tabular-nums">{m.curve.progress.toFixed(2)}%</dd>
          </div>
          <Progress value={Math.max(m.curve.progress, 1)} className="h-1.5" aria-label="Launch curve progress" />
        </div>
      ) : null}
    </dl>
  );
}

function StatsSkeleton() {
  return (
    <div className={`${panel} space-y-4`}>
      <Skeleton className="h-3 w-12" />
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-1.5 w-full" />
    </div>
  );
}
