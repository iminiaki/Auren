import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AtSign, ChevronRight, Code, ExternalLink, FileText, Globe, Send } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { PriceChart } from "@/components/price-chart";
import { PriceChange } from "@/components/price-change";
import { CoinIcon } from "@/components/coin-icon";
import { WatchlistButton } from "@/components/watchlist-button";
import { getAsset } from "@/lib/exchange/assets";
import { ExpandableText } from "@/components/expandable-text";
import { formatCompact, formatDate, formatPercent, formatPrice, formatSupply, formatTomanNumber } from "@/lib/format";
import { getTomanRate } from "@/lib/rates";
import { getListedMarket } from "@/lib/listed-market";
import { getListedToken } from "@/lib/listed-tokens";
import { ListedTokenView } from "@/components/listed-token-view";

type TokenData = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  rank: number | null;
  categories: string[];
  current_price: number;
  change: { h1?: number; h24?: number; d7?: number; d30?: number; y1?: number };
  market_cap: number;
  fdv: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  ath: number;
  ath_change_percentage: number;
  ath_date?: string;
  atl: number;
  atl_change_percentage: number;
  atl_date?: string;
  description: string;
  links: { label: string; href: string; icon: "web" | "paper" | "github" | "x" | "telegram" | "explorer" }[];
};

const getTokenData = cache(async (id: string): Promise<TokenData | null> => {
  const res = await fetch(
    `https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}?localization=false&tickers=false&market_data=true&community_data=false&developer_data=false&sparkline=false`,
    { next: { revalidate: 120 } }
  );
  // Only a real 404 means "no such token"; rate limits (429) or outages go to error.tsx with a retry.
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`CoinGecko responded with ${res.status}`);
  const d = await res.json();
  const m = d.market_data ?? {};
  const usd = (o: Record<string, number> | undefined) => Number(o?.usd ?? 0);

  const links: TokenData["links"] = [];
  const home = d.links?.homepage?.find((u: string) => u);
  if (home) links.push({ label: "Website", href: home, icon: "web" });
  if (d.links?.whitepaper) links.push({ label: "Whitepaper", href: d.links.whitepaper, icon: "paper" });
  const explorer = d.links?.blockchain_site?.find((u: string) => u);
  if (explorer) links.push({ label: "Explorer", href: explorer, icon: "explorer" });
  const gh = d.links?.repos_url?.github?.find((u: string) => u);
  if (gh) links.push({ label: "GitHub", href: gh, icon: "github" });
  if (d.links?.twitter_screen_name)
    links.push({ label: "X (Twitter)", href: `https://x.com/${d.links.twitter_screen_name}`, icon: "x" });
  if (d.links?.telegram_channel_identifier)
    links.push({ label: "Telegram", href: `https://t.me/${d.links.telegram_channel_identifier}`, icon: "telegram" });

  return {
    id: d.id,
    symbol: (d.symbol ?? "").toUpperCase(),
    name: d.name ?? "",
    image: d.image?.large || d.image?.small || "",
    rank: d.market_cap_rank ?? null,
    categories: (d.categories ?? []).filter(Boolean).slice(0, 3),
    current_price: usd(m.current_price),
    change: {
      h1: m.price_change_percentage_1h_in_currency?.usd,
      h24: m.price_change_percentage_24h,
      d7: m.price_change_percentage_7d,
      d30: m.price_change_percentage_30d,
      y1: m.price_change_percentage_1y,
    },
    market_cap: usd(m.market_cap),
    fdv: usd(m.fully_diluted_valuation),
    total_volume: usd(m.total_volume),
    high_24h: usd(m.high_24h),
    low_24h: usd(m.low_24h),
    circulating_supply: Number(m.circulating_supply ?? 0),
    total_supply: Number(m.total_supply ?? 0),
    max_supply: Number(m.max_supply ?? 0),
    ath: usd(m.ath),
    ath_change_percentage: usd(m.ath_change_percentage),
    ath_date: m.ath_date?.usd,
    atl: usd(m.atl),
    atl_change_percentage: usd(m.atl_change_percentage),
    atl_date: m.atl_date?.usd,
    description: stripHtml(d.description?.en ?? ""),
    links,
  };
});

/** CoinGecko descriptions contain raw <a> tags and entities. */
function stripHtml(html: string) {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

const LINK_ICONS = {
  web: Globe,
  paper: FileText,
  explorer: ExternalLink,
  github: Code,
  x: AtSign,
  telegram: Send,
};

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listed = getListedToken(id);
  if (listed) {
    return {
      title: `${listed.name} (${listed.symbol}) price`,
      description: `${listed.name} (${listed.symbol}) on ${listed.chain.name}: price, contract address and links.`,
    };
  }
  const t = await getTokenData(id);
  if (!t) return { title: "Token not found" };
  return {
    title: `${t.name} (${t.symbol}) price`,
    description: `Live ${t.name} price, market cap, chart and statistics.`,
  };
}

function Stat({ label, value, hint }: { label: string; value: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium tabular-nums">
        {value}
        {hint ? <div className="text-xs font-normal text-muted-foreground">{hint}</div> : null}
      </dd>
    </div>
  );
}

export default async function TokenPage({ params }: Props) {
  const { id } = await params;

  // Tokens Auren lists itself aren't on CoinGecko; they get their own view.
  const listed = getListedToken(id);
  if (listed) {
    const [market, rate] = await Promise.all([getListedMarket(listed), getTomanRate().catch(() => null)]);
    const usdToToman = rate?.rate.usd_to_toman;
    return (
      <ListedTokenView
        token={listed}
        market={market}
        toman={usdToToman ? { rate: usdToToman, label: rate.rate.label } : null}
      />
    );
  }

  // The Toman rate is optional: if every provider is down the page still renders in USD.
  const [token, toman] = await Promise.all([getTokenData(id), getTomanRate().catch(() => null)]);
  if (!token) notFound();
  const tomanRate = toman?.rate.usd_to_toman ?? null;
  const inToman = (usd: number) => (tomanRate ? usd * tomanRate : null);

  const rangePct =
    token.high_24h > token.low_24h
      ? ((token.current_price - token.low_24h) / (token.high_24h - token.low_24h)) * 100
      : 50;
  const supplyCap = token.max_supply || token.total_supply;
  const supplyPct = supplyCap ? (token.circulating_supply / supplyCap) * 100 : null;

  const perf = [
    { label: "1h", value: token.change.h1 },
    { label: "24h", value: token.change.h24 },
    { label: "7d", value: token.change.d7 },
    { label: "30d", value: token.change.d30 },
    { label: "1y", value: token.change.y1 },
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
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <CoinIcon src={token.image} name={token.name} symbol={token.symbol} className="size-12" />
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{token.name}</h1>
            <Badge variant="secondary" className="font-mono">{token.symbol}</Badge>
            {token.rank ? <Badge variant="outline">Rank #{token.rank}</Badge> : null}
            <div className="flex gap-2">
              <WatchlistButton id={token.id} name={token.name} />
              {getAsset(token.id) && token.id !== "tether" ? (
                <Button size="sm" asChild>
                  <Link href={`/account?tab=trade&asset=${token.id}`}>Trade {token.symbol.toUpperCase()}</Link>
                </Button>
              ) : null}
            </div>
          </div>
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">
              {formatPrice(token.current_price)}
            </span>
            <PriceChange value={token.change.h24} variant="pill" className="text-base" />
            <span className="text-sm text-muted-foreground">24h</span>
          </div>
          {tomanRate && toman ? (
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-xl font-medium tabular-nums">
                {formatTomanNumber(inToman(token.current_price)!)}{" "}
                <span className="text-base font-normal text-muted-foreground">Toman</span>
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                1 USD = {Math.round(tomanRate).toLocaleString("en-US")} Toman · {toman.rate.label}
                {toman.stale ? " · last known rate" : ""}
              </span>
            </div>
          ) : null}
          {token.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {token.categories.map((c) => (
                <Badge key={c} variant="outline" className="font-normal text-muted-foreground">
                  {c}
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="w-full max-w-sm space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>24h low</span>
            <span>24h high</span>
          </div>
          <Progress value={Math.max(0, Math.min(100, rangePct))} className="h-1.5" aria-label="Current price within 24h range" />
          <div className="flex justify-between text-sm font-medium tabular-nums">
            <span>{formatPrice(token.low_24h)}</span>
            <span>{formatPrice(token.high_24h)}</span>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>{token.symbol} to USD chart</CardTitle>
              <CardDescription>Historical price in US dollars</CardDescription>
            </CardHeader>
            <CardContent>
              <PriceChart id={token.id} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Performance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 divide-x overflow-hidden rounded-lg border sm:grid-cols-5">
                {perf.map((p, i) => (
                  <div
                    key={p.label}
                    className={`flex flex-col items-center gap-1 p-3 ${i >= 3 ? "border-t sm:border-t-0" : ""}`}
                  >
                    <span className="text-xs text-muted-foreground uppercase">{p.label}</span>
                    <PriceChange value={p.value} className="text-sm" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {token.description && (
            <Card>
              <CardHeader>
                <CardTitle>About {token.name}</CardTitle>
              </CardHeader>
              <CardContent>
                <ExpandableText text={token.description} />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y">
                <Stat
                  label="Market cap"
                  value={formatCompact(token.market_cap)}
                  hint={tomanRate ? `≈ ${formatCompact(token.market_cap, "TOMAN", tomanRate)} Toman` : undefined}
                />
                <Stat label="Fully diluted valuation" value={formatCompact(token.fdv)} />
                <Stat
                  label="24h trading volume"
                  value={formatCompact(token.total_volume)}
                  hint={tomanRate ? `≈ ${formatCompact(token.total_volume, "TOMAN", tomanRate)} Toman` : undefined}
                />
                <Stat
                  label="Volume / market cap"
                  value={token.market_cap ? (token.total_volume / token.market_cap).toFixed(4) : "—"}
                />
              </dl>
              <Separator className="my-3" />
              <div className="space-y-2 py-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Circulating supply</span>
                  <span className="font-medium tabular-nums">{formatSupply(token.circulating_supply, token.symbol)}</span>
                </div>
                {supplyPct != null && (
                  <>
                    <Progress value={Math.min(100, supplyPct)} className="h-1.5" aria-label="Circulating supply share" />
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {supplyPct.toFixed(1)}% of {token.max_supply ? "max" : "total"} supply
                    </p>
                  </>
                )}
              </div>
              <dl className="divide-y">
                <Stat label="Total supply" value={formatSupply(token.total_supply)} />
                <Stat label="Max supply" value={token.max_supply ? formatSupply(token.max_supply) : "∞"} />
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Price history</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y">
                <Stat
                  label="All-time high"
                  value={formatPrice(token.ath)}
                  hint={token.ath_date ? formatDate(Date.parse(token.ath_date)) : undefined}
                />
                <Stat label="From ATH" value={<PriceChange value={token.ath_change_percentage} />} />
                <Stat
                  label="All-time low"
                  value={formatPrice(token.atl)}
                  hint={token.atl_date ? formatDate(Date.parse(token.atl_date)) : undefined}
                />
                <Stat label="From ATL" value={<span className="text-success">{formatPercent(token.atl_change_percentage)}</span>} />
              </dl>
            </CardContent>
          </Card>

          {token.links.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Links</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {token.links.map((l) => {
                  const Icon = LINK_ICONS[l.icon];
                  return (
                    <Button key={l.label} variant="outline" size="sm" asChild>
                      <a href={l.href} target="_blank" rel="noopener noreferrer">
                        <Icon /> {l.label}
                      </a>
                    </Button>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
