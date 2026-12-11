export interface Candle {
  time: number; // unix timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
}

export type PairCategory = 'currencies' | 'crypto' | 'commodities' | 'stocks';

export type FlagCode =
  | 'CAD'
  | 'CHF'
  | 'EUR'
  | 'USD'
  | 'GBP'
  | 'JPY'
  | 'AUD'
  | 'DZD'
  | 'BRL'
  | 'MXN'
  | 'NZD'
  | 'COP'
  | 'BTC'
  | 'ETH'
  | 'SOL'
  | 'XAU'
  | 'XAG'
  | 'OIL'
  | 'AAPL'
  | 'TSLA'
  | 'NVDA';

export interface TradingPair {
  id: string;
  symbol: string;
  shortName: string;
  category: PairCategory;
  isOtc: boolean;
  baseCurrency: FlagCode;
  quoteCurrency: FlagCode;
  payout: number;
  payout5m: number;
  changePercent: number;
  decimals: number;
  basePrice: number;
  volatility: number;
}

export interface ActiveTrade {
  id: string;
  pairId: string;
  symbol: string;
  direction: 'buy' | 'sell';
  amount: number;
  payoutPercent: number;
  entryPrice: number;
  openedAt: number; // unix seconds
  expiresAt: number; // unix seconds
  isPending?: boolean;
  status: 'open' | 'won' | 'lost';
  closePrice?: number;
  profit?: number;
}

export const TRADING_PAIRS: TradingPair[] = [
  {
    id: 'usddzd-otc',
    symbol: 'USD/DZD (OTC)',
    shortName: 'USD/DZD',
    category: 'currencies',
    isOtc: true,
    baseCurrency: 'USD',
    quoteCurrency: 'DZD',
    payout: 94,
    payout5m: 94,
    changePercent: 0,
    decimals: 3,
    basePrice: 255.872,
    volatility: 0.018,
  },
  {
    id: 'usdbrl-otc',
    symbol: 'USD/BRL (OTC)',
    shortName: 'USD/BRL',
    category: 'currencies',
    isOtc: true,
    baseCurrency: 'BRL',
    quoteCurrency: 'USD',
    payout: 93,
    payout5m: 95,
    changePercent: 6.55,
    decimals: 4,
    basePrice: 5.8421,
    volatility: 0.0024,
  },
  {
    id: 'cadchf-otc',
    symbol: 'CAD/CHF (OTC)',
    shortName: 'CAD/CHF',
    category: 'currencies',
    isOtc: true,
    baseCurrency: 'CAD',
    quoteCurrency: 'CHF',
    payout: 92,
    payout5m: 93,
    changePercent: 11.93,
    decimals: 5,
    basePrice: 0.61761,
    volatility: 0.00024,
  },
  {
    id: 'usdmxn-otc',
    symbol: 'USD/MXN (OTC)',
    shortName: 'USD/MXN',
    category: 'currencies',
    isOtc: true,
    baseCurrency: 'USD',
    quoteCurrency: 'MXN',
    payout: 92,
    payout5m: 92,
    changePercent: -0.03,
    decimals: 4,
    basePrice: 20.1845,
    volatility: 0.009,
  },
  {
    id: 'nzdcad-otc',
    symbol: 'NZD/CAD (OTC)',
    shortName: 'NZD/CAD',
    category: 'currencies',
    isOtc: true,
    baseCurrency: 'NZD',
    quoteCurrency: 'CAD',
    payout: 91,
    payout5m: 93,
    changePercent: 2.22,
    decimals: 5,
    basePrice: 0.82940,
    volatility: 0.00026,
  },
  {
    id: 'eurjpy',
    symbol: 'EUR/JPY',
    shortName: 'EUR/JPY',
    category: 'currencies',
    isOtc: false,
    baseCurrency: 'EUR',
    quoteCurrency: 'JPY',
    payout: 89,
    payout5m: 88,
    changePercent: -0.35,
    decimals: 3,
    basePrice: 162.458,
    volatility: 0.042,
  },
  {
    id: 'cadjpy',
    symbol: 'CAD/JPY',
    shortName: 'CAD/JPY',
    category: 'currencies',
    isOtc: false,
    baseCurrency: 'CAD',
    quoteCurrency: 'JPY',
    payout: 87,
    payout5m: 90,
    changePercent: -0.2,
    decimals: 3,
    basePrice: 109.215,
    volatility: 0.036,
  },
  {
    id: 'usdcop-otc',
    symbol: 'USD/COP (OTC)',
    shortName: 'USD/COP',
    category: 'currencies',
    isOtc: true,
    baseCurrency: 'USD',
    quoteCurrency: 'COP',
    payout: 86,
    payout5m: 91,
    changePercent: 0.22,
    decimals: 2,
    basePrice: 4385.4,
    volatility: 1.9,
  },
  {
    id: 'eurusd-otc',
    symbol: 'EUR/USD (OTC)',
    shortName: 'EUR/USD',
    category: 'currencies',
    isOtc: true,
    baseCurrency: 'EUR',
    quoteCurrency: 'USD',
    payout: 91,
    payout5m: 92,
    changePercent: 0.48,
    decimals: 5,
    basePrice: 1.08425,
    volatility: 0.00032,
  },
  {
    id: 'btcusd-otc',
    symbol: 'Bitcoin (OTC)',
    shortName: 'BTC/USD',
    category: 'crypto',
    isOtc: true,
    baseCurrency: 'BTC',
    quoteCurrency: 'USD',
    payout: 89,
    payout5m: 91,
    changePercent: 3.42,
    decimals: 2,
    basePrice: 96420.5,
    volatility: 48.0,
  },
  {
    id: 'ethusd-otc',
    symbol: 'Ethereum (OTC)',
    shortName: 'ETH/USD',
    category: 'crypto',
    isOtc: true,
    baseCurrency: 'ETH',
    quoteCurrency: 'USD',
    payout: 87,
    payout5m: 89,
    changePercent: 2.18,
    decimals: 2,
    basePrice: 3482.2,
    volatility: 3.4,
  },
  {
    id: 'solusd-otc',
    symbol: 'Solana (OTC)',
    shortName: 'SOL/USD',
    category: 'crypto',
    isOtc: true,
    baseCurrency: 'SOL',
    quoteCurrency: 'USD',
    payout: 85,
    payout5m: 88,
    changePercent: -1.14,
    decimals: 2,
    basePrice: 214.65,
    volatility: 0.55,
  },
  {
    id: 'xauusd-otc',
    symbol: 'Gold (OTC)',
    shortName: 'XAU/USD',
    category: 'commodities',
    isOtc: true,
    baseCurrency: 'XAU',
    quoteCurrency: 'USD',
    payout: 90,
    payout5m: 92,
    changePercent: 0.84,
    decimals: 2,
    basePrice: 2648.4,
    volatility: 1.45,
  },
  {
    id: 'xagusd-otc',
    symbol: 'Silver (OTC)',
    shortName: 'XAG/USD',
    category: 'commodities',
    isOtc: true,
    baseCurrency: 'XAG',
    quoteCurrency: 'USD',
    payout: 86,
    payout5m: 88,
    changePercent: 0.31,
    decimals: 3,
    basePrice: 31.425,
    volatility: 0.045,
  },
  {
    id: 'ukbrent-otc',
    symbol: 'UKBrent (OTC)',
    shortName: 'UKBrent',
    category: 'commodities',
    isOtc: true,
    baseCurrency: 'OIL',
    quoteCurrency: 'USD',
    payout: 84,
    payout5m: 86,
    changePercent: -0.62,
    decimals: 2,
    basePrice: 73.18,
    volatility: 0.09,
  },
  {
    id: 'aapl-otc',
    symbol: 'Apple (OTC)',
    shortName: 'AAPL',
    category: 'stocks',
    isOtc: true,
    baseCurrency: 'AAPL',
    quoteCurrency: 'USD',
    payout: 88,
    payout5m: 90,
    changePercent: 1.25,
    decimals: 2,
    basePrice: 242.85,
    volatility: 0.35,
  },
  {
    id: 'tsla-otc',
    symbol: 'Tesla (OTC)',
    shortName: 'TSLA',
    category: 'stocks',
    isOtc: true,
    baseCurrency: 'TSLA',
    quoteCurrency: 'USD',
    payout: 86,
    payout5m: 89,
    changePercent: 4.12,
    decimals: 2,
    basePrice: 389.4,
    volatility: 0.85,
  },
  {
    id: 'nvda-otc',
    symbol: 'NVIDIA (OTC)',
    shortName: 'NVDA',
    category: 'stocks',
    isOtc: true,
    baseCurrency: 'NVDA',
    quoteCurrency: 'USD',
    payout: 90,
    payout5m: 91,
    changePercent: 2.94,
    decimals: 2,
    basePrice: 141.75,
    volatility: 0.32,
  },
];

export function generateInitialCandles(
  pair: TradingPair,
  timeframeSec: number,
  nowSec: number
): Candle[] {
  const currentBucket = Math.floor(nowSec / timeframeSec) * timeframeSec;
  const totalCount = 56;

  if (pair.id === 'usddzd-otc') {
    // Exact silhouette from IMG_0167_54ef884d.png
    const recentPattern: Array<[number, number, number, number]> = [
      [255.864, 255.870, 255.852, 255.865],
      [255.865, 255.946, 255.863, 255.922],
      [255.922, 255.928, 255.918, 255.920],
      [255.920, 255.944, 255.918, 255.940],
      [255.940, 255.942, 255.910, 255.915],
      [255.915, 255.932, 255.905, 255.910],
      [255.910, 255.930, 255.892, 255.927],
      [255.927, 255.932, 255.895, 255.904],
      [255.904, 255.922, 255.898, 255.912],
      [255.912, 255.914, 255.888, 255.893],
      [255.893, 255.895, 255.861, 255.868],
      [255.868, 255.875, 255.852, 255.872],
    ];

    const candles: Candle[] = [];
    const priorCount = totalCount - recentPattern.length;
    let price = 255.864;
    const priorCandles: Candle[] = [];
    for (let i = priorCount; i >= 1; i--) {
      const t = currentBucket - (recentPattern.length - 1 + i) * timeframeSec;
      const delta = Math.sin(i * 0.65) * 0.012 + Math.cos(i * 0.3) * 0.008;
      const close = price;
      const open = Number((close - delta).toFixed(3));
      const high = Number((Math.max(open, close) + 0.007).toFixed(3));
      const low = Number((Math.min(open, close) - 0.007).toFixed(3));
      priorCandles.unshift({ time: t, open, high, low, close });
      price = open;
    }
    candles.push(...priorCandles);
    recentPattern.forEach((p, idx) => {
      const offsetFromCurrent = recentPattern.length - 1 - idx;
      candles.push({
        time: currentBucket - offsetFromCurrent * timeframeSec,
        open: p[0],
        high: p[1],
        low: p[2],
        close: p[3],
      });
    });
    return candles;
  }

  if (pair.id === 'cadchf-otc') {
    const recentPattern: Array<[number, number, number, number]> = [
      [0.61812, 0.61838, 0.61795, 0.61826],
      [0.61826, 0.61848, 0.61810, 0.61838],
      [0.61838, 0.61852, 0.61755, 0.61770],
      [0.61770, 0.61844, 0.61762, 0.61834],
      [0.61834, 0.61842, 0.61778, 0.61792],
      [0.61792, 0.61846, 0.61784, 0.61838],
      [0.61838, 0.61844, 0.61758, 0.61762],
      [0.61762, 0.61846, 0.61760, 0.61839],
      [0.61839, 0.61942, 0.61835, 0.61928],
      [0.61928, 0.62008, 0.61920, 0.61948],
      [0.61948, 0.61958, 0.61882, 0.61892],
      [0.61892, 0.61904, 0.61872, 0.61882],
      [0.61882, 0.61964, 0.61880, 0.61958],
      [0.61958, 0.61978, 0.61818, 0.61822],
      [0.61822, 0.61830, 0.61756, 0.61766],
      [0.61766, 0.61796, 0.61718, 0.61724],
      [0.61724, 0.61762, 0.61693, 0.61758],
      [0.61758, 0.61770, 0.61728, 0.61761],
    ];

    const candles: Candle[] = [];
    const priorCount = totalCount - recentPattern.length;
    let price = 0.61812;
    const priorCandles: Candle[] = [];
    for (let i = priorCount; i >= 1; i--) {
      const t = currentBucket - (recentPattern.length - 1 + i) * timeframeSec;
      const delta = Math.sin(i * 0.7) * 0.00028 + Math.cos(i * 0.35) * 0.00018;
      const close = price;
      const open = Number((close - delta).toFixed(5));
      const high = Number((Math.max(open, close) + 0.00014).toFixed(5));
      const low = Number((Math.min(open, close) - 0.00014).toFixed(5));
      priorCandles.unshift({ time: t, open, high, low, close });
      price = open;
    }

    candles.push(...priorCandles);
    recentPattern.forEach((p, idx) => {
      const offsetFromCurrent = recentPattern.length - 1 - idx;
      candles.push({
        time: currentBucket - offsetFromCurrent * timeframeSec,
        open: p[0],
        high: p[1],
        low: p[2],
        close: p[3],
      });
    });

    return candles;
  }

  const candles: Candle[] = [];
  let cursor = pair.basePrice;
  const seed = pair.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  const reversed: Candle[] = [];
  for (let i = 0; i < totalCount; i++) {
    const t = currentBucket - i * timeframeSec;
    const wave =
      Math.sin((i + seed) * 0.62) * pair.volatility * 1.1 +
      Math.cos((i + seed) * 1.18) * pair.volatility * 0.65;
    const close = Number(cursor.toFixed(pair.decimals));
    const open = Number((cursor - wave).toFixed(pair.decimals));
    const wickUp = Math.abs(Math.sin(i * 1.7 + seed)) * pair.volatility * 0.7;
    const wickDown = Math.abs(Math.cos(i * 1.3 + seed)) * pair.volatility * 0.7;
    const high = Number((Math.max(open, close) + wickUp).toFixed(pair.decimals));
    const low = Number((Math.min(open, close) - wickDown).toFixed(pair.decimals));
    reversed.unshift({ time: t, open, high, low, close });
    cursor = open;
  }
  candles.push(...reversed);
  return candles;
}
