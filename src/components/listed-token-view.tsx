import Link from "next/link";
import { ChevronRight, ExternalLink, Rocket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { CoinIcon } from "@/components/coin-icon";
import { ExclusiveBadge } from "@/components/exclusive-badge";
import { CopyButton } from "@/components/copy-button";
import { PriceChange } from "@/components/price-change";
import { WatchlistButton } from "@/components/watchlist-button";
import { formatCompact, formatDate, formatPrice, formatSupply, formatTomanNumber } from "@/lib/format";
import { explorerUrl, type LaunchCurve, type ListedMarket, type ListedToken } from "@/lib/listed-tokens";

/** Tiny prices (like 0.0000000022) are easier to read with the zeros counted: 0.0₈22. */
function formatBnb(v: number) {
  if (v >= 0.0001) return `${v.toLocaleString("en-US", { maximumSignificantDigits: 4 })} BNB`;
  const [, frac = ""] = v.toFixed(20).split(".");
  const zeros = frac.match(/^0*/)![0].length;
  const digits = frac.slice(zeros, zeros + 4).replace(/0+$/, "");
  const sub = String(zeros).replace(/\d/g, (d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]);
  return `0.0${sub}${digits} BNB`;
}

function CurveCard({ curve, symbol }: { curve: LaunchCurve; symbol: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Rocket className="size-4 text-brand" /> Launch progress
        </CardTitle>
        <CardDescription>
          {curve.completed
            ? `The launch curve is complete and ${symbol} has moved to a PancakeSwap pool.`
            : `${symbol} trades on a PancakeSwap Springboard launch curve. When the curve sells out, it moves to a PancakeSwap pool.`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-muted-foreground">Curve sold</span>
          <span className="text-lg font-semibold tabular-nums">{curve.progress.toFixed(2)}%</span>
        </div>
        <Progress value={Math.max(curve.progress, 0.5)} className="h-2" aria-label="Launch curve progress" />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 pt-1 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-muted-foreground">Sold</dt>
            <dd className="font-medium tabular-nums">
              {formatSupply(curve.sold)} / {formatSupply(curve.forSale)} {symbol}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Raised</dt>
            <dd className="font-medium tabular-nums">
              {curve.raisedBnb.toLocaleString("en-US", { maximumFractionDigits: 4 })} / {curve.targetBnb} BNB
            </dd>
          </div>
          {curve.launchedAt ? (
            <div>
              <dt className="text-xs text-muted-foreground">Launched</dt>
              <dd className="font-medium tabular-nums">{formatDate(curve.launchedAt)}</dd>
            </div>
          ) : null}
        </dl>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums">{value}</dd>
    </div>
  );
}

/** Token page for a token Auren lists itself (on-chain details plus DEX market data when it exists). */
export function ListedTokenView({
  token,
  market,
  toman,
}: {
  token: ListedToken;
  market: ListedMarket;
  toman: { rate: number; label: string } | null;
}) {
  const trading = market.price != null || market.priceBnb != null;
  const launch = token.links[0];
  const links = [
    ...token.links,
    { label: token.chain.explorerName, href: explorerUrl(token) },
    ...(market.pairUrl ? [{ label: "DexScreener", href: market.pairUrl }] : []),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-muted-foreground">
        <Link href="/#markets" className="hover:text-foreground">
          Markets
        </Link>
        <ChevronRight className="size-3.5" />
        <span className="text-foreground">{token.name}</span>
      </nav>

      {/* Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <CoinIcon src={token.image} name={token.name} symbol={token.symbol} className="size-12" />
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{token.name}</h1>
          <Badge variant="secondary" className="font-mono">{token.symbol}</Badge>
          {token.exclusive && <ExclusiveBadge />}
          <Badge variant="outline">BEP-20 · {token.chain.name}</Badge>
          <div className="flex gap-2">
            <WatchlistButton id={token.id} name={token.name} />
            {launch ? (
              <Button size="sm" asChild>
                <a href={launch.href} target="_blank" rel="noopener noreferrer">
                  Buy on {launch.label.replace(/^PancakeSwap /, "")} <ExternalLink />
                </a>
              </Button>
            ) : null}
          </div>
        </div>

        {trading ? (
          <>
            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
                {market.price != null ? formatPrice(market.price) : formatBnb(market.priceBnb!)}
              </span>
              {market.change24h != null ? (
                <>
                  <PriceChange value={market.change24h} variant="pill" className="text-base" />
                  <span className="text-sm text-muted-foreground">24h</span>
                </>
              ) : null}
              {market.price != null && market.priceBnb != null ? (
                <span className="text-sm text-muted-foreground tabular-nums">{formatBnb(market.priceBnb)}</span>
              ) : null}
            </div>
            {market.source === "springboard" ? (
              <p className="text-xs text-muted-foreground">Last trade price on PancakeSwap Springboard, read from the chain.</p>
            ) : null}
            {toman && market.price != null ? (
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-xl font-medium tabular-nums">
                  {formatTomanNumber(market.price! * toman.rate)}{" "}
                  <span className="text-base font-normal text-muted-foreground">Toman</span>
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  1 USD = {Math.round(toman.rate).toLocaleString("en-US")} Toman · {toman.label}
                </span>
              </div>
            ) : null}
          </>
        ) : (
          <div className="flex max-w-2xl items-start gap-3 rounded-xl border bg-muted/30 p-4">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
              <Rocket className="size-4.5" />
            </span>
            <div className="space-y-1">
              <p className="font-medium">Launching on PancakeSwap Springboard</p>
              <p className="text-sm text-muted-foreground">
                {token.symbol} isn&apos;t trading in a DEX pool yet, so there&apos;s no market price to show. It appears
                here automatically once {token.symbol} moves to a PancakeSwap pool.
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {market.curve ? <CurveCard curve={market.curve} symbol={token.symbol} /> : null}

          <Card>
            <CardHeader>
              <CardTitle>Contract</CardTitle>
              <CardDescription>Always check the address before you buy or send {token.symbol}.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 rounded-lg border bg-muted/30 py-1 pr-1 pl-3">
                <code className="min-w-0 flex-1 truncate font-mono text-sm">{token.address}</code>
                <CopyButton value={token.address} label="contract address" />
                <Button size="icon" variant="ghost" className="size-8 shrink-0" asChild>
                  <a href={explorerUrl(token)} target="_blank" rel="noopener noreferrer" aria-label={`View on ${token.chain.explorerName}`}>
                    <ExternalLink />
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>About {token.name}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-muted-foreground">{token.description}</p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y">
                <Stat label="Market cap" value={formatCompact(market.marketCap)} />
                <Stat label="Fully diluted valuation" value={formatCompact(market.fdv)} />
                <Stat label="24h trading volume" value={formatCompact(market.volume24h)} />
                <Stat label={market.source === "springboard" ? "Raised in curve" : "Liquidity"} value={formatCompact(market.liquidity)} />
                <Stat label="Total supply" value={formatSupply(token.totalSupply, token.symbol)} />
                <Stat label="Decimals" value={token.decimals} />
                <Stat label="Network" value={token.chain.name} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Links</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {links.map((l) => (
                <Button key={l.label} variant="outline" size="sm" asChild>
                  <a href={l.href} target="_blank" rel="noopener noreferrer">
                    <ExternalLink /> {l.label}
                  </a>
                </Button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
