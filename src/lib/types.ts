export type Coin = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  market_cap_rank?: number | null;
  current_price: number;
  price_change_percentage_24h: number;
  price_change_percentage_7d_in_currency?: number | null;
  market_cap: number;
  total_volume?: number;
  sparkline_in_7d?: { price: number[] } | null;
};

export type GlobalStats = {
  total_market_cap: number;
  total_volume: number;
  market_cap_change_percentage_24h: number;
  btc_dominance: number;
  eth_dominance: number;
  active_cryptocurrencies: number;
};

export type HistoryPoint = { t: number; v: number };
