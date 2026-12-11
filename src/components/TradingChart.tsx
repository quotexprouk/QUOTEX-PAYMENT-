import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  CandlestickChart,
  ChevronDown,
  ChevronUp,
  Info,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CHART_TIMEFRAMES,
  MarketChartConfig,
  MarketTrend,
  TradePair,
  TradeRecord,
} from '../data/tradingData';

export interface Candle {
  open: number;
  high: number;
  low: number;
  close: number;
  timestampMs: number;
  timeLabel: string;
}

interface TradingChartProps {
  pair: TradePair;
  timeframe: string;
  onChangeTimeframe: (tf: string) => void;
  activeTrades: TradeRecord[];
  onOpenTournaments: () => void;
  onOpenActiveTrades: () => void;
  onPriceChange?: (price: number) => void;
  onUpdatePairConfig: (
    pairId: string,
    updates: { chartConfig?: Partial<MarketChartConfig>; profit1m?: number }
  ) => void;
  onResetPairConfig: (pairId: string) => void;
  onRedirectToDeposit?: () => void;
}

function timeframeToMs(tf: string): number {
  const value = Number.parseInt(tf, 10) || 1;
  if (tf.endsWith('s')) return value * 1000;
  if (tf.endsWith('m')) return value * 60_000;
  if (tf.endsWith('h')) return value * 3_600_000;
  if (tf.endsWith('d')) return value * 86_400_000;
  return 60_000;
}

function formatTimeLabel(ms: number, tf: string): string {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  if (tf.endsWith('s')) {
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${mm}:${ss}`;
  }
  return `${hh}:${mm}`;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function generateMarketCandles(
  pair: TradePair,
  tf: string,
  count = 80
): Candle[] {
  const { seed, trend, volatility } = pair.chartConfig;
  const tfMs = timeframeToMs(tf);
  const rand = seededRandom(seed + tf.charCodeAt(0) * 97);
  const tfScale = Math.sqrt(Math.max(tfMs / 60_000, 0.15));
  const stepSize = pair.basePrice * 0.00022 * volatility * tfScale;
  const bias = trend === 'bullish' ? 0.16 : trend === 'bearish' ? -0.16 : 0;

  const nowMs = Date.now();
  const raw: { open: number; high: number; low: number; close: number }[] = [];
  let cursor = pair.basePrice * (1 - bias * 0.008);

  for (let i = 0; i < count; i++) {
    const open = cursor;
    const wave = Math.sin((i + seed) * 0.35) * 0.35;
    const shock = (rand() - 0.5 + bias + wave * 0.25) * stepSize * 2.2;
    const close = Math.max(pair.basePrice * 0.5, open + shock);
    const wickUp = rand() * stepSize * 0.9;
    const wickDown = rand() * stepSize * 0.9;
    const high = Math.max(open, close) + wickUp;
    const low = Math.max(pair.basePrice * 0.4, Math.min(open, close) - wickDown);
    raw.push({ open, high, low, close });
    cursor = close;
  }

  // Normalize final close near pair.basePrice so each market stays true to its quote
  const lastClose = raw[raw.length - 1].close || pair.basePrice;
  const ratio = pair.basePrice / lastClose;

  return raw.map((c, i) => {
    const ts = nowMs - (count - 1 - i) * tfMs;
    return {
      open: Number((c.open * ratio).toFixed(pair.decimals)),
      high: Number((c.high * ratio).toFixed(pair.decimals)),
      low: Number((c.low * ratio).toFixed(pair.decimals)),
      close: Number((c.close * ratio).toFixed(pair.decimals)),
      timestampMs: ts,
      timeLabel: formatTimeLabel(ts, tf),
    };
  });
}

export const TradingChart: React.FC<TradingChartProps> = ({
  pair,
  timeframe,
  onChangeTimeframe,
  activeTrades,
  onOpenTournaments,
  onOpenActiveTrades,
  onPriceChange,
  onUpdatePairConfig,
  onResetPairConfig,
  onRedirectToDeposit,
}) => {
  const cacheKey = `${pair.id}::${timeframe}`;
  const candlesCacheRef = useRef<Record<string, Candle[]>>({});

  const [candles, setCandles] = useState<Candle[]>(() => {
    const initial = generateMarketCandles(pair, timeframe, 80);
    candlesCacheRef.current[cacheKey] = initial;
    return initial;
  });

  const [secondsTick, setSecondsTick] = useState(() => {
    const tfSec = Math.max(5, Math.round(timeframeToMs(timeframe) / 1000));
    return Math.min(tfSec, 59);
  });

  // Movable chart pan & zoom state
  const [viewOffset, setViewOffset] = useState(0); // candles back from live edge
  const [visibleCount, setVisibleCount] = useState(20); // zoom window
  const [verticalShiftRatio, setVerticalShiftRatio] = useState(0); // pan up/down
  const [isDragging, setIsDragging] = useState(false);

  // Toolbar popovers
  const [showToolsMenu, setShowToolsMenu] = useState(false);
  const [activeToolTab, setActiveToolTab] = useState<
    'timeframe' | 'draw' | 'style' | 'indicator' | 'market'
  >('timeframe');
  const [showMA, setShowMA] = useState(false);
  const [showSupportLine, setShowSupportLine] = useState(false);
  const [chartStyle, setChartStyle] = useState<'candles' | 'area'>('candles');
  const [showPromoMini, setShowPromoMini] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startOffset: number;
    startVertical: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startOffset: 0,
    startVertical: 0,
  });

  // Switch candle series when market or timeframe changes
  useEffect(() => {
    const key = `${pair.id}::${timeframe}`;
    const cached = candlesCacheRef.current[key];
    if (cached && cached.length > 0) {
      setCandles(cached);
    } else {
      const generated = generateMarketCandles(pair, timeframe, 80);
      candlesCacheRef.current[key] = generated;
      setCandles(generated);
    }
    setViewOffset(0);
    setVerticalShiftRatio(0);
    const tfSec = Math.max(5, Math.round(timeframeToMs(timeframe) / 1000));
    setSecondsTick(Math.min(tfSec, 59));
  }, [pair.id, timeframe]);

  // Regenerate candles cleanly if user explicitly changes market trend/volatility
  const configSig = `${pair.chartConfig.trend}-${pair.chartConfig.volatility}-${pair.chartConfig.seed}`;
  const prevConfigSigRef = useRef(configSig);
  useEffect(() => {
    if (prevConfigSigRef.current !== configSig) {
      prevConfigSigRef.current = configSig;
      const key = `${pair.id}::${timeframe}`;
      const regenerated = generateMarketCandles(pair, timeframe, 80);
      candlesCacheRef.current[key] = regenerated;
      setCandles(regenerated);
    }
  }, [configSig, pair, timeframe]);

  const secondsTickRef = useRef(secondsTick);
  secondsTickRef.current = secondsTick;

  // Live price ticking & new candle rollover per market tickMs
  useEffect(() => {
    const tickMs = Math.max(300, pair.chartConfig.tickMs || 1000);
    const key = `${pair.id}::${timeframe}`;
    const tfMs = timeframeToMs(timeframe);
    const tfResetSec = Math.min(59, Math.max(5, Math.round(tfMs / 1000)));

    const interval = setInterval(() => {
      const prevSec = secondsTickRef.current;
      const shouldOpenNewCandle = prevSec <= 1;
      const nextSec = shouldOpenNewCandle ? tfResetSec : prevSec - 1;
      secondsTickRef.current = nextSec;
      setSecondsTick(nextSec);

      setCandles((prev) => {
        if (prev.length === 0) return prev;
        const copy = [...prev];
        const trendBias =
          pair.chartConfig.trend === 'bullish'
            ? 0.08
            : pair.chartConfig.trend === 'bearish'
            ? -0.08
            : 0;
        const amp = pair.basePrice * 0.00009 * pair.chartConfig.volatility;

        if (shouldOpenNewCandle) {
          const last = copy[copy.length - 1];
          const nextTs = last.timestampMs + tfMs;
          const open = last.close;
          const delta = (Math.random() - 0.5 + trendBias) * amp;
          const close = Number(Math.max(pair.basePrice * 0.4, open + delta).toFixed(pair.decimals));
          const newCandle: Candle = {
            open,
            close,
            high: Number(Math.max(open, close).toFixed(pair.decimals)),
            low: Number(Math.min(open, close).toFixed(pair.decimals)),
            timestampMs: nextTs,
            timeLabel: formatTimeLabel(nextTs, timeframe),
          };
          const updated = [...copy.slice(-119), newCandle];
          candlesCacheRef.current[key] = updated;
          return updated;
        }

        const last = { ...copy[copy.length - 1] };
        const jitter = (Math.random() - 0.5 + trendBias) * amp;
        const nextClose = Number(
          Math.max(pair.basePrice * 0.4, last.close + jitter).toFixed(pair.decimals)
        );
        last.close = nextClose;
        last.high = Number(Math.max(last.high, nextClose).toFixed(pair.decimals));
        last.low = Number(Math.min(last.low, nextClose).toFixed(pair.decimals));
        copy[copy.length - 1] = last;
        candlesCacheRef.current[key] = copy;
        return copy;
      });
    }, tickMs);

    return () => clearInterval(interval);
  }, [
    pair.id,
    pair.basePrice,
    pair.decimals,
    pair.chartConfig.trend,
    pair.chartConfig.volatility,
    pair.chartConfig.tickMs,
    timeframe,
  ]);

  const currentPrice = candles[candles.length - 1]?.close ?? pair.basePrice;

  useEffect(() => {
    onPriceChange?.(currentPrice);
  }, [currentPrice, onPriceChange]);

  // Visible slice of candles based on pan & zoom
  const maxOffset = Math.max(0, candles.length - Math.min(visibleCount, candles.length));
  const clampedOffset = Math.min(Math.max(0, Math.round(viewOffset)), maxOffset);
  const endIndex = candles.length - clampedOffset;
  const startIndex = Math.max(0, endIndex - visibleCount);
  const visibleCandles = candles.slice(startIndex, endIndex);

  const { minPrice, maxPrice, priceTicks } = useMemo(() => {
    const source = visibleCandles.length > 0 ? visibleCandles : candles;
    const highs = source.map((c) => c.high);
    const lows = source.map((c) => c.low);
    const rawMin = Math.min(...lows);
    const rawMax = Math.max(...highs);
    const span = Math.max(rawMax - rawMin, pair.basePrice * 0.00025);
    const pad = span * 0.24;
    const shift = verticalShiftRatio * span;
    const min = rawMin - pad + shift;
    const max = rawMax + pad + shift;
    const ticks: number[] = [];
    for (let i = 0; i < 5; i++) {
      ticks.push(max - ((max - min) / 4) * i);
    }
    return { minPrice: min, maxPrice: max, priceTicks: ticks };
  }, [visibleCandles, candles, pair.basePrice, verticalShiftRatio]);

  const priceToY = (price: number): number => {
    if (maxPrice === minPrice) return 50;
    return ((maxPrice - price) / (maxPrice - minPrice)) * 100;
  };

  // Pointer drag handlers so user can move the chart freely on touch & mouse
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, select')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      startOffset: viewOffset,
      startVertical: verticalShiftRatio,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.active) return;
    const width = containerRef.current?.clientWidth || 360;
    const height = containerRef.current?.clientHeight || 300;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;

    const pxPerCandle = (width * 0.68) / Math.max(visibleCount, 8);
    const candleDelta = dx / pxPerCandle;
    const nextOffset = Math.min(Math.max(0, dragStateRef.current.startOffset + candleDelta), maxOffset);

    const nextVertical = Math.min(
      1.8,
      Math.max(-1.8, dragStateRef.current.startVertical + (dy / height) * 1.4)
    );

    setViewOffset(nextOffset);
    setVerticalShiftRatio(nextVertical);
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const delta = e.deltaY > 0 ? 2 : -2;
      setVisibleCount((prev) => Math.min(48, Math.max(10, prev + delta)));
    } else if (Math.abs(e.deltaX) > 2) {
      setViewOffset((prev) =>
        Math.min(maxOffset, Math.max(0, prev - Math.sign(e.deltaX) * 2))
      );
    }
  };

  // Compute frequent random BUY / SELL signals every 2-3 candles anchored to candle timestamps
  const candleSignals = useMemo(() => {
    const map = new Map<number, 'buy' | 'sell'>();
    const rand = seededRandom(
      pair.chartConfig.seed * 31 + timeframe.charCodeAt(0) * 17 + candles.length
    );

    let nextIdx = 1 + (rand() > 0.5 ? 1 : 0);
    while (nextIdx < candles.length) {
      const c = candles[nextIdx];
      const candleRand = seededRandom(Math.floor(c.timestampMs / 1000) ^ (nextIdx * 7919));
      const r = candleRand();
      // Mix candle direction with randomness so signals feel organic & frequent
      const signal: 'buy' | 'sell' =
        r > 0.32 ? (c.close >= c.open ? 'buy' : 'sell') : r > 0.16 ? 'buy' : 'sell';
      map.set(nextIdx, signal);

      const gap = candleRand() > 0.48 ? 2 : 3;
      nextIdx += gap;
    }

    return map;
  }, [candles, pair.chartConfig.seed, timeframe]);

  const nowDate = new Date();
  const clockStr = `${String(nowDate.getHours()).padStart(2, '0')}:${String(
    nowDate.getMinutes()
  ).padStart(2, '0')}:${String(59 - (secondsTick % 60)).padStart(2, '0')}`;

  const currentPriceY = priceToY(currentPrice);
  const isAtLiveEdge = clampedOffset === 0;
  // Leave room on the right when at the live edge, matching IMG_0167
  const candlePlotWidthPercent = isAtLiveEdge ? 60 : 84;
  const stepX = candlePlotWidthPercent / Math.max(visibleCandles.length, 1);

  // Pick 6 evenly spaced bottom timestamps from visible candles
  const xLabels = useMemo(() => {
    if (visibleCandles.length === 0) return [];
    const count = 6;
    const labels: string[] = [];
    for (let i = 0; i < count; i++) {
      const idx = Math.min(
        visibleCandles.length - 1,
        Math.round((i / (count - 1)) * (visibleCandles.length - 1))
      );
      labels.push(visibleCandles[idx].timeLabel);
    }
    return labels;
  }, [visibleCandles]);

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      className={`relative flex-1 min-h-[290px] w-full bg-[#1a202c] overflow-hidden select-none touch-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Full Chart Plot Layer */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Background Chart SVG */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
          aria-label={`Live candlestick chart for ${pair.symbol}`}
        >
          {/* Horizontal Grid Lines */}
          {[15, 33, 51, 69, 87].map((y) => (
            <line key={`h-${y}`} x1="0" y1={y} x2="100" y2={y} stroke="#262e3f" strokeWidth="0.25" />
          ))}
          {/* Vertical Grid Lines */}
          {[18, 36, 54, 72, 90].map((x) => (
            <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="92" stroke="#262e3f" strokeWidth="0.25" />
          ))}

          {/* Beginning & End of Trade Vertical Dashed Lines (visible near live edge) */}
          {isAtLiveEdge && (
            <>
              <line
                x1="61"
                y1="0"
                x2="61"
                y2="92"
                stroke="#cbd5e1"
                strokeWidth="0.35"
                strokeDasharray="1.4 1.4"
              />
              <line
                x1="70"
                y1="0"
                x2="70"
                y2="92"
                stroke="#64748b"
                strokeWidth="0.28"
                strokeDasharray="1.4 1.4"
              />
            </>
          )}

          {/* Candlesticks or Area Line */}
          {chartStyle === 'area' ? (
            <polyline
              fill="none"
              stroke="#22c55e"
              strokeWidth="0.55"
              points={visibleCandles
                .map((c, idx) => `${3 + idx * stepX},${priceToY(c.close)}`)
                .join(' ')}
            />
          ) : (
            visibleCandles.map((c, idx) => {
              const xCenter = 3 + idx * stepX;
              const isGreen = c.close >= c.open;
              const color = isGreen ? '#0cb559' : '#e64d3d';
              const yHigh = priceToY(c.high);
              const yLow = priceToY(c.low);
              const yOpen = priceToY(c.open);
              const yClose = priceToY(c.close);
              const bodyTop = Math.min(yOpen, yClose);
              const bodyHeight = Math.max(Math.abs(yClose - yOpen), 0.7);
              const bodyWidth = Math.max(stepX * 0.62, 1.1);

              return (
                <g key={`${c.timestampMs}-${idx}`}>
                  <line x1={xCenter} y1={yHigh} x2={xCenter} y2={yLow} stroke={color} strokeWidth="0.32" />
                  <rect
                    x={xCenter - bodyWidth / 2}
                    y={bodyTop}
                    width={bodyWidth}
                    height={bodyHeight}
                    fill={color}
                  />
                </g>
              );
            })
          )}

          {/* Moving Average Indicator */}
          {showMA && (
            <polyline
              fill="none"
              stroke="#f59e0b"
              strokeWidth="0.45"
              points={visibleCandles
                .map((_, idx) => {
                  const slice = visibleCandles.slice(Math.max(0, idx - 3), idx + 1);
                  const avg = slice.reduce((acc, s) => acc + s.close, 0) / slice.length;
                  return `${3 + idx * stepX},${priceToY(avg)}`;
                })
                .join(' ')}
            />
          )}

          {/* Optional Support/Resistance Drawing Line */}
          {showSupportLine && (
            <line
              x1="0"
              y1={priceToY(pair.basePrice)}
              x2="86"
              y2={priceToY(pair.basePrice)}
              stroke="#38bdf8"
              strokeWidth="0.4"
              strokeDasharray="2 1"
            />
          )}

          {/* Active Trade Entry Lines */}
          {activeTrades
            .filter((t) => t.status === 'open' && t.pairSymbol === pair.symbol)
            .map((t) => {
              const y = priceToY(t.entryPrice);
              const stroke = t.direction === 'buy' ? '#0cb559' : '#ef5343';
              return (
                <line
                  key={t.id}
                  x1="0"
                  y1={y}
                  x2="100"
                  y2={y}
                  stroke={stroke}
                  strokeWidth="0.38"
                  strokeDasharray="1.2 1.2"
                />
              );
            })}

          {/* Current Price Dashed Line */}
          <line
            x1="0"
            y1={currentPriceY}
            x2="86"
            y2={currentPriceY}
            stroke="rgba(255,255,255,0.72)"
            strokeWidth="0.3"
            strokeDasharray="1.2 1.2"
          />
        </svg>

        {/* Per-Candle Buy / Sell Signal Badges */}
        {visibleCandles.map((c, idx) => {
          const globalIdx = startIndex + idx;
          const signal = candleSignals.get(globalIdx);
          if (!signal) return null;

          const xPct = 3 + idx * stepX;
          const yLow = priceToY(c.low);
          const yHigh = priceToY(c.high);
          const isBuy = signal === 'buy';
          const yPos = isBuy
            ? Math.min(86, Math.max(12, yLow + 2.5))
            : Math.min(82, Math.max(8, yHigh - 6.5));

          return (
            <div
              key={`sig-${c.timestampMs}-${globalIdx}`}
              style={{ left: `${xPct}%`, top: `${yPos}%` }}
              className={`absolute -translate-x-1/2 px-1.5 py-[1px] rounded-[4px] border text-[9px] font-bold tracking-wide leading-tight flex items-center gap-0.5 shadow-sm ${
                isBuy
                  ? 'bg-[#0b2e1d]/90 border-[#16c765]/70 text-[#22c55e]'
                  : 'bg-[#331418]/90 border-[#ef5343]/70 text-[#f87171]'
              }`}
            >
              <span>{isBuy ? '▲' : '▼'}</span>
              <span>{isBuy ? 'BUY' : 'SELL'}</span>
            </div>
          );
        })}

        {/* Top Chart Overlay Info ("Beginning of trade" + "End of trade") */}
        {isAtLiveEdge && (
          <div className="absolute top-2.5 left-[18%] right-[16%] flex items-start justify-between text-[11px] leading-tight">
            <div className="flex items-start gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#10b981] mt-1 shrink-0" />
              <div>
                <div className="text-[#94a3b8] tabular-nums">{clockStr}</div>
                <div className="text-[#64748b]">UTC+6</div>
              </div>
              <div className="ml-1 text-[#94a3b8]">Beginning of trade</div>
              <Info className="w-4 h-4 text-[#0088ff] fill-[#0088ff]/20 shrink-0 -mt-0.5" />
            </div>

            <div className="text-right text-[#64748b] hidden xs:block sm:block">
              <div>End of trade</div>
              <div className="tabular-nums">01:02</div>
            </div>
          </div>
        )}

        {/* Candle Countdown Badge */}
        {isAtLiveEdge && (
          <div
            style={{ top: `${Math.min(Math.max(currentPriceY - 3, 12), 80)}%` }}
            className="absolute left-[64%] px-1.5 py-0.5 rounded-[4px] bg-[#2c3345]/95 border border-[#3e475e] text-[#cbd5e1] text-[10.5px] font-medium tabular-nums"
          >
            00:{String(secondsTick).padStart(2, '0')}
          </div>
        )}

        {/* Right Y-Axis Price Labels */}
        <div className="absolute top-6 bottom-7 right-2 flex flex-col justify-between items-end text-[11px] text-[#8a94a6] tabular-nums">
          {priceTicks.map((t, i) => (
            <span key={i}>{t.toFixed(pair.decimals)}</span>
          ))}
        </div>

        {/* Live Price Blue Pill on Right Axis */}
        {currentPriceY >= 4 && currentPriceY <= 90 && (
          <div
            style={{ top: `calc(${currentPriceY}% - 11px)` }}
            className="absolute right-1.5 px-2.5 py-0.5 rounded-full bg-[#1890ff] text-white text-[11.5px] font-bold tabular-nums shadow-sm"
          >
            {currentPrice.toFixed(pair.decimals)}
          </div>
        )}

        {/* Bottom X-Axis Time Labels */}
        <div className="absolute bottom-1.5 left-0 right-14 flex items-center justify-between px-2 text-[11px] text-[#8a94a6] tabular-nums">
          {xLabels.map((lbl, idx) => (
            <span key={idx}>{lbl}</span>
          ))}
        </div>
      </div>

      {/* Zoom Controls (bottom-left of plot) */}
      <div className="absolute bottom-8 left-2.5 z-10 flex items-center gap-1 opacity-80 hover:opacity-100">
        <button
          type="button"
          onClick={() =>
            onRedirectToDeposit
              ? onRedirectToDeposit()
              : setVisibleCount((prev) => Math.max(10, prev - 4))
          }
          aria-label="Zoom in chart"
          className="w-7 h-7 rounded-[6px] bg-[#252c3c]/90 border border-[#364057] text-[#cbd5e1] hover:text-white flex items-center justify-center"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() =>
            onRedirectToDeposit
              ? onRedirectToDeposit()
              : setVisibleCount((prev) => Math.min(48, prev + 4))
          }
          aria-label="Zoom out chart"
          className="w-7 h-7 rounded-[6px] bg-[#252c3c]/90 border border-[#364057] text-[#cbd5e1] hover:text-white flex items-center justify-center"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Left Floating Chart Tools (IMG_0167 & IMG_0170) */}
      <div className="absolute top-3 left-2.5 z-20 flex items-start gap-2">
        <div className="flex flex-col items-start gap-2">
          {/* Top `...` button */}
          <button
            type="button"
            onClick={() =>
              onRedirectToDeposit ? onRedirectToDeposit() : setShowToolsMenu((prev) => !prev)
            }
            aria-label="Chart tools and market settings"
            className={`relative w-10 h-10 rounded-[8px] flex items-center justify-center transition-colors shadow-md ${
              showToolsMenu
                ? 'bg-[#0088ff] text-white'
                : 'bg-[#2a3142]/95 hover:bg-[#353d52] text-white border border-[#394257]'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
            {showToolsMenu && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#1a202c] border border-[#3b455e] flex items-center justify-center text-white">
                <X className="w-2.5 h-2.5" />
              </span>
            )}
          </button>

          {showToolsMenu ? (
            /* Expanded vertical toolbar strip matching IMG_0170 + editable Market Control */
            <>
              <button
                type="button"
                onClick={() => {
                  setShowSupportLine((prev) => !prev);
                  setActiveToolTab('draw');
                }}
                aria-label="Toggle support level line"
                className={`w-10 h-10 rounded-[8px] flex items-center justify-center transition-colors shadow-md ${
                  showSupportLine
                    ? 'bg-white text-[#1e2430]'
                    : 'bg-[#2a3142]/95 text-white border border-[#394257]'
                }`}
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setActiveToolTab('timeframe')}
                aria-label="Select timeframe"
                className={`w-10 h-10 rounded-[8px] flex items-center justify-center text-[13px] font-bold transition-colors shadow-md ${
                  activeToolTab === 'timeframe'
                    ? 'bg-white text-[#1e2430]'
                    : 'bg-[#2a3142]/95 text-white border border-[#394257]'
                }`}
              >
                {timeframe}
              </button>
              <button
                type="button"
                onClick={() => {
                  setChartStyle((prev) => (prev === 'candles' ? 'area' : 'candles'));
                  setActiveToolTab('style');
                }}
                aria-label="Toggle candlestick or area chart"
                className={`w-10 h-10 rounded-[8px] flex items-center justify-center transition-colors shadow-md ${
                  chartStyle === 'area'
                    ? 'bg-white text-[#1e2430]'
                    : 'bg-[#2a3142]/95 text-white border border-[#394257]'
                }`}
              >
                <CandlestickChart className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowMA((prev) => !prev);
                  setActiveToolTab('indicator');
                }}
                aria-label="Toggle Moving Average indicator"
                className={`w-10 h-10 rounded-[8px] flex items-center justify-center transition-colors shadow-md ${
                  showMA
                    ? 'bg-white text-[#1e2430]'
                    : 'bg-[#2a3142]/95 text-white border border-[#394257]'
                }`}
              >
                <Ruler className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveToolTab((prev) => (prev === 'market' ? 'timeframe' : 'market'))
                }
                aria-label="Customize market movement"
                className={`w-10 h-10 rounded-[8px] flex items-center justify-center transition-colors shadow-md ${
                  activeToolTab === 'market'
                    ? 'bg-white text-[#1e2430]'
                    : 'bg-[#2a3142]/95 text-white border border-[#394257]'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </>
          ) : (
            /* Default compact floating stack matching IMG_0167 */
            <>
              <button
                type="button"
                onClick={() =>
                  onRedirectToDeposit ? onRedirectToDeposit() : onOpenActiveTrades()
                }
                aria-label="Open trades"
                className="relative w-10 h-10 rounded-[8px] bg-[#2a3142]/95 hover:bg-[#353d52] border border-[#394257] text-white flex items-center justify-center shadow-md"
              >
                <Briefcase className="w-4 h-4" />
                <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#0088ff] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {activeTrades.filter((t) => t.status === 'open').length}
                </span>
              </button>

              {/* TRADER OF THE YEAR 2026 Mini Card matching IMG_0167 */}
              <div className="w-[54px] rounded-[8px] bg-[#2a3142]/95 border border-[#3c4559] overflow-hidden shadow-md">
                {showPromoMini && (
                  <button
                    type="button"
                    onClick={() =>
                      onRedirectToDeposit ? onRedirectToDeposit() : onOpenTournaments()
                    }
                    className="block w-full focus:outline-none"
                    aria-label="Trader of the Year 2026 tournament"
                  >
                    <img
                      src="/assets/banners/mini-trader-2026.png"
                      alt="Trader of the Year 2026"
                      className="w-full h-auto block"
                      draggable={false}
                    />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onRedirectToDeposit
                      ? onRedirectToDeposit()
                      : setShowPromoMini((prev) => !prev)
                  }
                  aria-label={showPromoMini ? 'Collapse tournament badge' : 'Expand tournament badge'}
                  className="w-full h-5 flex items-center justify-center text-[#cbd5e1] hover:text-white bg-[#2c3346]"
                >
                  {showPromoMini ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </>
          )}
        </div>

        {/* Timeframe Popover Grid matching IMG_0170 */}
        {showToolsMenu && activeToolTab === 'timeframe' && (
          <div className="bg-[#272d3d]/95 border border-[#384157] rounded-[10px] p-2.5 shadow-2xl grid grid-cols-3 gap-1.5 w-[210px]">
            {CHART_TIMEFRAMES.map((tf) => {
              const isSelected = tf === timeframe;
              return (
                <button
                  key={tf}
                  type="button"
                  onClick={() => {
                    onChangeTimeframe(tf);
                    setShowToolsMenu(false);
                  }}
                  className={`h-9 rounded-[6px] text-[13px] font-medium transition-colors ${
                    isSelected
                      ? 'bg-[#3e465b] text-white font-semibold'
                      : 'text-[#e2e8f0] hover:bg-[#32394c]'
                  }`}
                >
                  {tf}
                </button>
              );
            })}
          </div>
        )}

        {/* Live Editable Market Movement Popover */}
        {showToolsMenu && activeToolTab === 'market' && (
          <div className="bg-[#232938]/98 border border-[#3a4358] rounded-[10px] p-3 shadow-2xl w-[238px] space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[#343c50] pb-2">
              <span className="font-bold text-white truncate">{pair.symbol}</span>
              <button
                type="button"
                onClick={() => onResetPairConfig(pair.id)}
                title="Reset market defaults"
                className="text-[#94a3b8] hover:text-white inline-flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] text-[#94a3b8] font-medium">Market Trend</label>
              <div className="grid grid-cols-3 gap-1">
                {(['bullish', 'sideways', 'bearish'] as MarketTrend[]).map((tr) => (
                  <button
                    key={tr}
                    type="button"
                    onClick={() =>
                      onUpdatePairConfig(pair.id, { chartConfig: { trend: tr } })
                    }
                    className={`py-1.5 rounded-[5px] capitalize font-semibold transition-colors ${
                      pair.chartConfig.trend === tr
                        ? 'bg-[#0088ff] text-white'
                        : 'bg-[#31384a] text-[#cbd5e1] hover:bg-[#3b4459]'
                    }`}
                  >
                    {tr}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94a3b8]">Volatility</span>
                <span className="font-bold text-white tabular-nums">
                  {pair.chartConfig.volatility.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min="0.4"
                max="2.5"
                step="0.1"
                value={pair.chartConfig.volatility}
                onChange={(e) =>
                  onUpdatePairConfig(pair.id, {
                    chartConfig: { volatility: Number.parseFloat(e.target.value) },
                  })
                }
                className="w-full accent-[#0088ff]"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94a3b8]">Speed (ms)</span>
                <span className="font-bold text-white tabular-nums">{pair.chartConfig.tickMs}ms</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[
                  { label: 'Fast', ms: 600 },
                  { label: 'Normal', ms: 1000 },
                  { label: 'Slow', ms: 1600 },
                ].map((opt) => (
                  <button
                    key={opt.ms}
                    type="button"
                    onClick={() =>
                      onUpdatePairConfig(pair.id, { chartConfig: { tickMs: opt.ms } })
                    }
                    className={`py-1.5 rounded-[5px] font-semibold transition-colors ${
                      pair.chartConfig.tickMs === opt.ms
                        ? 'bg-[#0cb559] text-white'
                        : 'bg-[#31384a] text-[#cbd5e1]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94a3b8]">Payout %</span>
                <span className="font-bold text-[#f59e0b] tabular-nums">{pair.profit1m}%</span>
              </div>
              <input
                type="range"
                min="70"
                max="98"
                step="1"
                value={pair.profit1m}
                onChange={(e) =>
                  onUpdatePairConfig(pair.id, {
                    profit1m: Number.parseInt(e.target.value, 10),
                  })
                }
                className="w-full accent-[#f59e0b]"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
