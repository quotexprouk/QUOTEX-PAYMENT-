export type PairCategory = 'CURRENCIES' | 'CRYPTO' | 'COMMODITIES' | 'STOCKS';

export type MarketTrend = 'bullish' | 'sideways' | 'bearish';

export interface MarketChartConfig {
  /** Overall price direction: 'bullish' | 'sideways' | 'bearish' */
  trend: MarketTrend;
  /** Candle movement size multiplier (e.g., 0.5 = calm, 1.0 = normal, 2.0 = volatile) */
  volatility: number;
  /** Unique numeric seed so each market has its own distinct chart shape */
  seed: number;
  /** How fast price ticks in milliseconds (e.g., 800, 1000, 1500) */
  tickMs: number;
}

export interface TradePair {
  id: string;
  symbol: string;
  shortLabel: string;
  category: PairCategory;
  profit1m: number;
  profit5m: number;
  changePercent: number;
  basePrice: number;
  decimals: number;
  flagA: string;
  flagB: string;
  chartConfig: MarketChartConfig;
}

export interface TournamentItem {
  id: string;
  title: string;
  prizePool: string;
  entryFee: string;
  duration: string;
  participants: number;
  status: 'active' | 'completed';
  bannerImage?: string;
  gradientClass?: string;
}

export interface TradeRecord {
  id: string;
  pairSymbol: string;
  direction: 'buy' | 'sell';
  amount: number;
  payoutPercent: number;
  entryPrice: number;
  accountType: 'live' | 'demo';
  status: 'open' | 'won' | 'lost';
  createdAt: string;
  expiresAt: number;
}

/**
 * Editable Market List:
 * You can freely modify basePrice, profit1m, changePercent, or chartConfig
 * (trend, volatility, seed, tickMs) for any market below.
 */
export const TRADE_PAIRS: TradePair[] = [
  {
    id: 'usd-dzd',
    symbol: 'USD/DZD (OTC)',
    shortLabel: 'USD/DZD (...',
    category: 'CURRENCIES',
    profit1m: 94,
    profit5m: 94,
    changePercent: 0,
    basePrice: 255.872,
    decimals: 3,
    flagA: 'US',
    flagB: 'DZ',
    chartConfig: { trend: 'bearish', volatility: 1.0, seed: 101, tickMs: 1000 },
  },
  {
    id: 'usd-brl',
    symbol: 'USD/BRL (OTC)',
    shortLabel: 'USD/BRL (...',
    category: 'CURRENCIES',
    profit1m: 93,
    profit5m: 95,
    changePercent: 6.55,
    basePrice: 5.7421,
    decimals: 4,
    flagA: 'US',
    flagB: 'BR',
    chartConfig: { trend: 'bullish', volatility: 1.35, seed: 204, tickMs: 900 },
  },
  {
    id: 'cad-chf',
    symbol: 'CAD/CHF (OTC)',
    shortLabel: 'CAD/CHF (...',
    category: 'CURRENCIES',
    profit1m: 92,
    profit5m: 93,
    changePercent: 11.93,
    basePrice: 0.6318,
    decimals: 4,
    flagA: 'CA',
    flagB: 'CH',
    chartConfig: { trend: 'bullish', volatility: 1.15, seed: 309, tickMs: 950 },
  },
  {
    id: 'usd-mxn',
    symbol: 'USD/MXN (OTC)',
    shortLabel: 'USD/MXN (...',
    category: 'CURRENCIES',
    profit1m: 92,
    profit5m: 92,
    changePercent: -0.03,
    basePrice: 20.145,
    decimals: 3,
    flagA: 'US',
    flagB: 'MX',
    chartConfig: { trend: 'sideways', volatility: 0.9, seed: 412, tickMs: 1000 },
  },
  {
    id: 'nzd-cad',
    symbol: 'NZD/CAD (OTC)',
    shortLabel: 'NZD/CAD (...',
    category: 'CURRENCIES',
    profit1m: 91,
    profit5m: 93,
    changePercent: 2.22,
    basePrice: 0.8245,
    decimals: 4,
    flagA: 'NZ',
    flagB: 'CA',
    chartConfig: { trend: 'bullish', volatility: 0.85, seed: 518, tickMs: 1100 },
  },
  {
    id: 'eur-jpy',
    symbol: 'EUR/JPY',
    shortLabel: 'EUR/JPY',
    category: 'CURRENCIES',
    profit1m: 89,
    profit5m: 88,
    changePercent: -0.35,
    basePrice: 159.42,
    decimals: 3,
    flagA: 'EU',
    flagB: 'JP',
    chartConfig: { trend: 'bearish', volatility: 1.1, seed: 623, tickMs: 1000 },
  },
  {
    id: 'cad-jpy',
    symbol: 'CAD/JPY',
    shortLabel: 'CAD/JPY',
    category: 'CURRENCIES',
    profit1m: 87,
    profit5m: 90,
    changePercent: -0.2,
    basePrice: 108.64,
    decimals: 3,
    flagA: 'CA',
    flagB: 'JP',
    chartConfig: { trend: 'sideways', volatility: 0.95, seed: 731, tickMs: 1050 },
  },
  {
    id: 'usd-cop',
    symbol: 'USD/COP (OTC)',
    shortLabel: 'USD/COP (...',
    category: 'CURRENCIES',
    profit1m: 86,
    profit5m: 91,
    changePercent: 0.22,
    basePrice: 4328.5,
    decimals: 2,
    flagA: 'US',
    flagB: 'CO',
    chartConfig: { trend: 'bullish', volatility: 1.05, seed: 845, tickMs: 1000 },
  },
  {
    id: 'btc-usd',
    symbol: 'Bitcoin (OTC)',
    shortLabel: 'BTC/USD',
    category: 'CRYPTO',
    profit1m: 91,
    profit5m: 93,
    changePercent: 1.84,
    basePrice: 98420.5,
    decimals: 2,
    flagA: 'BTC',
    flagB: 'US',
    chartConfig: { trend: 'bullish', volatility: 1.9, seed: 952, tickMs: 750 },
  },
  {
    id: 'eth-usd',
    symbol: 'Ethereum (OTC)',
    shortLabel: 'ETH/USD',
    category: 'CRYPTO',
    profit1m: 89,
    profit5m: 90,
    changePercent: 0.92,
    basePrice: 3642.8,
    decimals: 2,
    flagA: 'ETH',
    flagB: 'US',
    chartConfig: { trend: 'sideways', volatility: 1.6, seed: 1064, tickMs: 800 },
  },
  {
    id: 'xau-usd',
    symbol: 'Gold (OTC)',
    shortLabel: 'Gold (OTC)',
    category: 'COMMODITIES',
    profit1m: 90,
    profit5m: 92,
    changePercent: 0.48,
    basePrice: 2684.15,
    decimals: 2,
    flagA: 'AU',
    flagB: 'US',
    chartConfig: { trend: 'bullish', volatility: 0.8, seed: 1173, tickMs: 1100 },
  },
  {
    id: 'ukbrent',
    symbol: 'UKBrent (OTC)',
    shortLabel: 'UKBrent',
    category: 'COMMODITIES',
    profit1m: 85,
    profit5m: 88,
    changePercent: -0.61,
    basePrice: 73.42,
    decimals: 2,
    flagA: 'OIL',
    flagB: 'US',
    chartConfig: { trend: 'bearish', volatility: 1.25, seed: 1289, tickMs: 1000 },
  },
  {
    id: 'aapl-otc',
    symbol: 'Apple (OTC)',
    shortLabel: 'AAPL (OTC)',
    category: 'STOCKS',
    profit1m: 88,
    profit5m: 90,
    changePercent: 1.14,
    basePrice: 246.3,
    decimals: 2,
    flagA: 'AAPL',
    flagB: 'US',
    chartConfig: { trend: 'bullish', volatility: 0.9, seed: 1394, tickMs: 1050 },
  },
  {
    id: 'tsla-otc',
    symbol: 'Tesla (OTC)',
    shortLabel: 'TSLA (OTC)',
    category: 'STOCKS',
    profit1m: 87,
    profit5m: 89,
    changePercent: -0.82,
    basePrice: 389.1,
    decimals: 2,
    flagA: 'TSLA',
    flagB: 'US',
    chartConfig: { trend: 'bearish', volatility: 1.7, seed: 1482, tickMs: 850 },
  },
];

export const CHART_TIMEFRAMES = [
  '5s',
  '10s',
  '15s',
  '30s',
  '1m',
  '2m',
  '3m',
  '5m',
  '10m',
  '15m',
  '30m',
  '1h',
  '4h',
  '1d',
];

export const TRADE_TIMES = [
  '17:16',
  '17:17',
  '17:18',
  '17:19',
  '17:20',
  '17:25',
  '17:30',
  '17:45',
  '18:00',
  '18:15',
  '19:15',
  '21:15',
];

export const TOURNAMENTS: TournamentItem[] = [
  {
    id: 'trader-of-the-year-2026',
    title: 'Trader of the Year 2026',
    prizePool: '300000 $',
    entryFee: '50 $',
    duration: '1 month',
    participants: 14820,
    status: 'active',
    bannerImage: '/assets/banners/tournament-trophy-2026.png',
  },
  {
    id: 'weekend-battle',
    title: 'Weekend Sprint Cup',
    prizePool: '10000 $',
    entryFee: '5 $',
    duration: '48 hours',
    participants: 4210,
    status: 'active',
    gradientClass: 'from-[#06187c] via-[#0b3ba8] to-[#0088ff]',
  },
  {
    id: 'crazy-wednesday',
    title: 'Crazy Wednesday',
    prizePool: '5000 $',
    entryFee: '1 $',
    duration: '24 hours',
    participants: 6890,
    status: 'active',
    gradientClass: 'from-[#2e1065] via-[#6d28d9] to-[#ec4899]',
  },
  {
    id: 'free-friday',
    title: 'Free Friday',
    prizePool: '600 $',
    entryFee: 'Free',
    duration: '24 hours',
    participants: 11250,
    status: 'active',
    gradientClass: 'from-[#064e3b] via-[#047857] to-[#10b981]',
  },
  {
    id: 'pro-master-series',
    title: 'Pro Master Series',
    prizePool: '25000 $',
    entryFee: '20 $',
    duration: '7 days',
    participants: 2940,
    status: 'active',
    gradientClass: 'from-[#1e293b] via-[#0f172a] to-[#0284c7]',
  },
  {
    id: 'autumn-classic',
    title: 'Autumn Classic Championship',
    prizePool: '15000 $',
    entryFee: '10 $',
    duration: '14 days',
    participants: 5120,
    status: 'completed',
    gradientClass: 'from-[#334155] via-[#1e293b] to-[#0f172a]',
  },
];
