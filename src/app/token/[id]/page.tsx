import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, ExternalLink, FileText, TrendingUp, TrendingDown } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { PriceChart } from "@/components/price-chart";

type TokenData = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  price_change_percentage_24h: number;
  market_cap: number;
  total_volume: number;
  high_24h: number;
  low_24h: number;
  circulating_supply: number;
  total_supply: number;
  max_supply: number;
  ath: number;
  ath_change_percentage: number;
  atl: number;
  atl_change_percentage: number;
  description: string;
  whitepaper_url?: string;
  website_url?: string;
  github_url?: string;
  twitter_url?: string;
  telegram_url?: string;
};

async function getTokenData(id: string): Promise<TokenData | null> {
  try {
    // Try to get detailed token data from CoinGecko
    const response = await fetch(
      `https://api.coingecko.com/api/v3/coins/${id}?localization=false&tickers=false&market_data=true&community_data=true&developer_data=true&sparkline=false`,
      { next: { revalidate: 300 } } // Cache for 5 minutes
    );
    
    if (!response.ok) return null;
    
    const data = await response.json();
    
    return {
      id: data.id,
      symbol: data.symbol?.toUpperCase() || "",
      name: data.name || "",
      image: data.image?.large || data.image?.small || "",
      current_price: data.market_data?.current_price?.usd || 0,
      price_change_percentage_24h: data.market_data?.price_change_percentage_24h || 0,
      market_cap: data.market_data?.market_cap?.usd || 0,
      total_volume: data.market_data?.total_volume?.usd || 0,
      high_24h: data.market_data?.high_24h?.usd || 0,
      low_24h: data.market_data?.low_24h?.usd || 0,
      circulating_supply: data.market_data?.circulating_supply || 0,
      total_supply: data.market_data?.total_supply || 0,
      max_supply: data.market_data?.max_supply || 0,
      ath: data.market_data?.ath?.usd || 0,
      ath_change_percentage: data.market_data?.ath_change_percentage?.usd || 0,
      atl: data.market_data?.atl?.usd || 0,
      atl_change_percentage: data.market_data?.atl_change_percentage?.usd || 0,
      description: data.description?.en || "",
      whitepaper_url: data.links?.whitepaper || "",
      website_url: data.links?.homepage?.[0] || "",
      github_url: data.links?.repos_url?.github?.[0] || "",
      twitter_url: data.links?.twitter_screen_name ? `https://twitter.com/${data.links.twitter_screen_name}` : "",
      telegram_url: data.links?.telegram_channel_identifier ? `https://t.me/${data.links.telegram_channel_identifier}` : "",
    };
  } catch (error) {
    console.error("Error fetching token data:", error);
    return null;
  }
}

export default async function TokenPage({ params }: { params: { id: string } }) {
  const token = await getTokenData(params.id);
  
  if (!token) {
    notFound();
  }

  const formatNumber = (num: number) => {
    if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
    return `$${num.toFixed(2)}`;
  };

  const formatPercentage = (num: number) => {
    const sign = num >= 0 ? "+" : "";
    return `${sign}${num.toFixed(2)}%`;
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <Link href="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-4">
            <ArrowLeft className="w-4 h-4" />
            Back to Markets
          </Link>
          
          <div className="flex items-center gap-4">
            <div className="relative">
              <Image
                src={token.image}
                alt={token.name}
                width={64}
                height={64}
                className="rounded-full ring-2 ring-border/20"
              />
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-background"></div>
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">{token.name}</h1>
              <p className="text-xl text-muted-foreground">{token.symbol}</p>
            </div>
            <Badge 
              variant={token.price_change_percentage_24h >= 0 ? "default" : "destructive"}
              className="text-sm px-3 py-1"
            >
              {token.price_change_percentage_24h >= 0 ? <TrendingUp className="w-4 h-4 mr-1" /> : <TrendingDown className="w-4 h-4 mr-1" />}
              {formatPercentage(token.price_change_percentage_24h)}
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Price Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Price Chart
                </CardTitle>
              </CardHeader>
              <CardContent>
                <PriceChart id={token.id} days={90} />
              </CardContent>
            </Card>

            {/* Token Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5" />
                  Token Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {token.description && (
                  <div>
                    <h3 className="font-semibold text-foreground mb-2">Description</h3>
                    <p className="text-muted-foreground leading-relaxed">
                      {token.description}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-foreground">Market Data</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Market Cap</span>
                        <span className="font-medium">{formatNumber(token.market_cap)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">24h Volume</span>
                        <span className="font-medium">{formatNumber(token.total_volume)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">24h High</span>
                        <span className="font-medium">{formatNumber(token.high_24h)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">24h Low</span>
                        <span className="font-medium">{formatNumber(token.low_24h)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold text-foreground">Supply</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Circulating Supply</span>
                        <span className="font-medium">{token.circulating_supply.toLocaleString()}</span>
                      </div>
                      {token.total_supply > 0 && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Supply</span>
                          <span className="font-medium">{token.total_supply.toLocaleString()}</span>
                        </div>
                      )}
                      {token.max_supply > 0 && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Max Supply</span>
                          <span className="font-medium">{token.max_supply.toLocaleString()}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <h3 className="font-semibold text-foreground">All-Time High</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Price</span>
                        <span className="font-medium">{formatNumber(token.ath)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Change from ATH</span>
                        <span className="font-medium text-rose-500">{formatPercentage(token.ath_change_percentage)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <h3 className="font-semibold text-foreground">All-Time Low</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Price</span>
                        <span className="font-medium">{formatNumber(token.atl)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Change from ATL</span>
                        <span className="font-medium text-emerald-500">{formatPercentage(token.atl_change_percentage)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Stats */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-foreground mb-1">
                    {formatNumber(token.current_price)}
                  </div>
                  <div className="text-sm text-muted-foreground">Current Price</div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-muted/20 rounded-lg">
                    <div className="text-lg font-semibold text-foreground">
                      {formatNumber(token.market_cap)}
                    </div>
                    <div className="text-xs text-muted-foreground">Market Cap</div>
                  </div>
                  <div className="text-center p-3 bg-muted/20 rounded-lg">
                    <div className="text-lg font-semibold text-foreground">
                      {formatNumber(token.total_volume)}
                    </div>
                    <div className="text-xs text-muted-foreground">24h Volume</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Links */}
            <Card>
              <CardHeader>
                <CardTitle>Links</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {token.website_url && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={token.website_url} target="_blank" rel="noopener noreferrer" className="flex items-center">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Website
                    </a>
                  </Button>
                )}
                {token.whitepaper_url && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={token.whitepaper_url} target="_blank" rel="noopener noreferrer" className="flex items-center">
                      <FileText className="w-4 h-4 mr-2" />
                      Whitepaper
                    </a>
                  </Button>
                )}
                {token.github_url && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={token.github_url} target="_blank" rel="noopener noreferrer" className="flex items-center">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      GitHub
                    </a>
                  </Button>
                )}
                {token.twitter_url && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={token.twitter_url} target="_blank" rel="noopener noreferrer" className="flex items-center">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Twitter
                    </a>
                  </Button>
                )}
                {token.telegram_url && (
                  <Button variant="outline" className="w-full justify-start" asChild>
                    <a href={token.telegram_url} target="_blank" rel="noopener noreferrer" className="flex items-center">
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Telegram
                    </a>
                  </Button>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
