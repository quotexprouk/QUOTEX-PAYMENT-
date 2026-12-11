import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Briefcase,
  CandlestickChart as CandleIcon,
  ChevronDown,
  ChevronUp,
  MoreHorizontal,
  Pencil,
  PencilRuler,
  X,
} from 'lucide-react';
import { ActiveTrade, Candle, TradingPair } from '../data/tradingPairs';

interface CandlestickChartProps {
  pair: TradingPair;
  candles: Candle[];
  timeframeSec: number;
  onChangeTimeframe: (sec: number) => void;
  activeTrades: ActiveTrade[];
  tradeSecondsLeft: number;
  candleSecondsLeft: number;
  currentTimeStr: string;
  onOpenTradesModal: () => void;
  onOpenTournamentModal: () => void;
}

type ChartMode = 'candles' | 'area';

const TIMEFRAME_OPTIONS: Array<{ label: string; sec: number }> = [
  { label: '5s', sec: 5 },
  { label: '10s', sec: 10 },
  { label: '15s', sec: 15 },
  { label: '30s', sec: 30 },
  { label: '1m', sec: 60 },
  { label: '2m', sec: 120 },
  { label: '3m', sec: 180 },
  { label: '5m', sec: 300 },
  { label: '10m', sec: 600 },
  { label: '15m', sec: 900 },
  { label: '30m', sec: 1800 },
  { label: '1h', sec: 3600 },
  { label: '4h', sec: 14400 },
  { label: '1d', sec: 86400 },
];

function formatAxisTime(unixSec: number): string {
  const shifted = new Date((unixSec + 6 * 3600) * 1000);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function formatCountdown(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(clamped / 60)).padStart(2, '0');
  const ss = String(clamped % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function getNicePriceStep(range: number, decimals: number): number {
  const rough = range / 3.8;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / pow;
  let niceNorm = 1;
  if (norm > 5) niceNorm = 10;
  else if (norm > 2.5) niceNorm = 5;
  else if (norm > 1.5) niceNorm = 2;
  const step = niceNorm * pow;
  const minStep = Math.pow(10, -decimals);
  return Math.max(step, minStep);
}

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  pair,
  candles,
  timeframeSec,
  onChangeTimeframe,
  activeTrades,
  tradeSecondsLeft,
  candleSecondsLeft,
  currentTimeStr,
  onOpenTradesModal,
  onOpenTournamentModal,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [chartMode, setChartMode] = useState<ChartMode>('candles');
  const [showToolbar, setShowToolbar] = useState(false);
  const [showTimeframeGrid, setShowTimeframeGrid] = useState(false);
  const [drawMode, setDrawMode] = useState(false);
  const [drawnLines, setDrawnLines] = useState<number[]>([]);
  const [showSma, setShowSma] = useState(false);
  const [showPairInfo, setShowPairInfo] = useState(false);
  const [promoCollapsed, setPromoCollapsed] = useState(false);

  const [candleWidth, setCandleWidth] = useState(15);
  const [panOffsetCandles, setPanOffsetCandles] = useState(0);
  const [crosshair, setCrosshair] = useState<{ x: number; y: number } | null>(null);

  const dragStateRef = useRef<{
    dragging: boolean;
    moved: boolean;
    startX: number;
    startPan: number;
  }>({ dragging: false, moved: false, startX: 0, startPan: 0 });

  const lastCandle = candles[candles.length - 1];
  const currentPrice = lastCandle ? lastCandle.close : pair.basePrice;

  const activeTimeframeLabel =
    TIMEFRAME_OPTIONS.find((t) => t.sec === timeframeSec)?.label || '1m';

  const visibleLowPrice = useMemo(() => {
    const recent = candles.slice(-20);
    if (!recent.length) return pair.basePrice;
    return Math.min(...recent.map((c) => c.low));
  }, [candles, pair.basePrice]);

  const visibleHighPrice = useMemo(() => {
    const recent = candles.slice(-20);
    if (!recent.length) return pair.basePrice;
    return Math.max(...recent.map((c) => c.high));
  }, [candles, pair.basePrice]);

  const openTradesCount = activeTrades.filter((t) => t.status === 'open').length;

  // Reset drawn horizontal lines when switching pairs
  useEffect(() => {
    setDrawnLines([]);
  }, [pair.id]);

  // Helper to get current Y scale for click-to-draw line
  const scaleRef = useRef<{ paddedMax: number; paddedSpan: number; topPadding: number; plotHeight: number }>({
    paddedMax: pair.basePrice,
    paddedSpan: pair.volatility * 10,
    topPadding: 32,
    plotHeight: 300,
  });

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || candles.length === 0) return;

    const draw = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dpr = window.devicePixelRatio || 1;
      const width = rect.width;
      const height = rect.height;

      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      ctx.fillStyle = '#1A1E2B';
      ctx.fillRect(0, 0, width, height);

      const rightAxisWidth = 72;
      const bottomAxisHeight = 28;
      const topPadding = 32;
      const plotWidth = width - rightAxisWidth;
      const plotHeight = height - bottomAxisHeight - topPadding;

      const step = Math.max(8, Math.min(26, candleWidth));
      const anchorX = width * 0.54;
      const lastIdx = candles.length - 1;

      const idxToX = (idx: number) => {
        const diffFromLast = idx - lastIdx + panOffsetCandles;
        return anchorX + diffFromLast * step;
      };

      let minLow = Infinity;
      let maxHigh = -Infinity;
      let minIdx = -1;
      let minCandleYVal = Infinity;

      candles.forEach((c, idx) => {
        const x = idxToX(idx);
        if (x >= -step && x <= plotWidth + step) {
          if (c.low < minLow) {
            minLow = c.low;
            minIdx = idx;
            minCandleYVal = c.low;
          }
          if (c.high > maxHigh) {
            maxHigh = c.high;
          }
        }
      });

      if (!Number.isFinite(minLow) || !Number.isFinite(maxHigh) || minLow === maxHigh) {
        minLow = currentPrice - pair.volatility * 6;
        maxHigh = currentPrice + pair.volatility * 6;
      }

      const span = maxHigh - minLow;
      const paddedMin = minLow - span * 0.14;
      const paddedMax = maxHigh + span * 0.15;
      const paddedSpan = paddedMax - paddedMin;

      scaleRef.current = { paddedMax, paddedSpan, topPadding, plotHeight };

      const priceToY = (price: number) => {
        const ratio = (paddedMax - price) / paddedSpan;
        return topPadding + ratio * plotHeight;
      };

      const yToPrice = (y: number) => {
        const ratio = (y - topPadding) / plotHeight;
        return paddedMax - ratio * paddedSpan;
      };

      // 1. Horizontal gridlines & Y-axis labels
      const priceStep = getNicePriceStep(paddedSpan, pair.decimals);
      const firstGridPrice = Math.ceil(paddedMin / priceStep) * priceStep;

      ctx.font = '500 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.textBaseline = 'middle';

      for (let p = firstGridPrice; p <= paddedMax; p += priceStep) {
        const y = Math.round(priceToY(p)) + 0.5;
        if (y < topPadding - 6 || y > height - bottomAxisHeight - 4) continue;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();

        ctx.fillStyle = '#9BA4B5';
        ctx.textAlign = 'right';
        ctx.fillText(p.toFixed(pair.decimals), width - 9, y);
      }

      // 2. Vertical gridlines & bottom X-axis labels
      const gridInterval = 8;
      const startSlot = Math.floor(-anchorX / (step * gridInterval)) - 2;
      const endSlot = Math.ceil((width - anchorX) / (step * gridInterval)) + 2;

      for (let slot = startSlot; slot <= endSlot; slot++) {
        const virtualIdx = lastIdx - panOffsetCandles + slot * gridInterval;
        const x = Math.round(idxToX(virtualIdx)) + 0.5;
        if (x < 14 || x > width - 6) continue;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height - bottomAxisHeight);
        ctx.stroke();

        const timeAtVirtual =
          candles[lastIdx].time + Math.round(virtualIdx - lastIdx) * timeframeSec;
        ctx.fillStyle = '#9BA4B5';
        ctx.font = '500 11.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(formatAxisTime(timeAtVirtual), x, height - 11);
      }

      // 3. Trade Expiration Vertical Lines
      const currentX = idxToX(lastIdx);
      const expirationX = currentX + step * 0.55;
      const beginGuideX = expirationX - step * 1.4;
      const endTradeX = expirationX + Math.max(48, width * 0.145);

      if (currentX >= 0 && currentX <= width - 30) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.round(beginGuideX) + 0.5, 6);
        ctx.lineTo(Math.round(beginGuideX) + 0.5, height - bottomAxisHeight);
        ctx.stroke();

        ctx.save();
        ctx.strokeStyle = 'rgba(241, 245, 249, 0.88)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(Math.round(expirationX) + 0.5, 6);
        ctx.lineTo(Math.round(expirationX) + 0.5, height - bottomAxisHeight);
        ctx.stroke();
        ctx.restore();

        if (endTradeX < width - 25) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(Math.round(endTradeX) + 0.5, 6);
          ctx.lineTo(Math.round(endTradeX) + 0.5, height - bottomAxisHeight);
          ctx.stroke();

          ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
          ctx.beginPath();
          ctx.moveTo(expirationX - 18, 17);
          ctx.lineTo(expirationX - 13, 20);
          ctx.lineTo(expirationX - 18, 23);
          ctx.closePath();
          ctx.fill();

          ctx.font = '500 11.5px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText('Beginning of trade', expirationX - 18, 35);

          ctx.beginPath();
          ctx.moveTo(expirationX + 26, 17);
          ctx.lineTo(expirationX + 21, 20);
          ctx.lineTo(expirationX + 26, 23);
          ctx.closePath();
          ctx.fill();

          ctx.textAlign = 'left';
          ctx.fillText('End of trade', expirationX + 22, 35);
          ctx.fillText(formatCountdown(tradeSecondsLeft), expirationX + 22, 50);
        }
      }

      // 4. Candlesticks or Area Line
      if (chartMode === 'candles') {
        const bodyW = Math.max(5, Math.floor(step * 0.75));

        candles.forEach((c, idx) => {
          const cx = Math.round(idxToX(idx));
          if (cx < -step || cx > plotWidth + step) return;

          const isBull = c.close >= c.open;
          const color = isBull ? '#13B866' : '#EA5240';

          const yOpen = priceToY(c.open);
          const yClose = priceToY(c.close);
          const yHigh = priceToY(c.high);
          const yLow = priceToY(c.low);

          ctx.strokeStyle = color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(cx + 0.5, yHigh);
          ctx.lineTo(cx + 0.5, yLow);
          ctx.stroke();

          const bodyTop = Math.min(yOpen, yClose);
          const rawHeight = Math.abs(yClose - yOpen);
          const bodyH = Math.max(2, rawHeight);

          ctx.fillStyle = color;
          ctx.fillRect(Math.round(cx - bodyW / 2), Math.round(bodyTop), bodyW, Math.round(bodyH));
        });
      } else {
        ctx.save();
        ctx.beginPath();
        let started = false;
        let firstVisibleX = 0;
        let lastVisibleX = 0;

        candles.forEach((c, idx) => {
          const cx = idxToX(idx);
          if (cx < -step * 2 || cx > plotWidth + step * 2) return;
          const cy = priceToY(c.close);
          if (!started) {
            ctx.moveTo(cx, cy);
            firstVisibleX = cx;
            started = true;
          } else {
            ctx.lineTo(cx, cy);
          }
          lastVisibleX = cx;
        });

        ctx.strokeStyle = '#0A95FF';
        ctx.lineWidth = 2;
        ctx.stroke();

        if (started) {
          ctx.lineTo(lastVisibleX, height - bottomAxisHeight);
          ctx.lineTo(firstVisibleX, height - bottomAxisHeight);
          ctx.closePath();
          const grad = ctx.createLinearGradient(0, topPadding, 0, height - bottomAxisHeight);
          grad.addColorStop(0, 'rgba(10, 149, 255, 0.28)');
          grad.addColorStop(1, 'rgba(10, 149, 255, 0.0)');
          ctx.fillStyle = grad;
          ctx.fill();
        }
        ctx.restore();
      }

      // Optional SMA(9) Indicator Overlay
      if (showSma && candles.length >= 9) {
        ctx.save();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.75;
        ctx.beginPath();
        let started = false;
        for (let i = 8; i < candles.length; i++) {
          const cx = idxToX(i);
          if (cx < -step * 2 || cx > plotWidth + step * 2) continue;
          let sum = 0;
          for (let j = i - 8; j <= i; j++) sum += candles[j].close;
          const avg = sum / 9;
          const cy = priceToY(avg);
          if (!started) {
            ctx.moveTo(cx, cy);
            started = true;
          } else {
            ctx.lineTo(cx, cy);
          }
        }
        ctx.stroke();
        ctx.restore();
      }

      // Optional User-Drawn Support/Resistance Lines
      drawnLines.forEach((linePrice) => {
        const ly = priceToY(linePrice);
        if (ly < topPadding || ly > height - bottomAxisHeight) return;
        ctx.save();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(plotWidth, ly);
        ctx.stroke();
        ctx.restore();
      });

      // 5. Lowest visible candle badge
      if (minIdx !== -1 && !crosshair) {
        const minX = idxToX(minIdx);
        const pillW = 60;
        const pillH = 21;
        const clampedX = Math.max(pillW / 2 + 8, Math.min(plotWidth - pillW / 2 - 8, minX));
        const pillY = height - bottomAxisHeight - 26;

        ctx.fillStyle = '#292F41';
        ctx.strokeStyle = '#384056';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(clampedX - pillW / 2, pillY, pillW, pillH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#9BA4B5';
        ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(minCandleYVal.toFixed(pair.decimals), clampedX, pillY + pillH / 2 + 0.5);
      }

      // 6. Active Open Trade Markers
      activeTrades
        .filter((t) => t.status === 'open' && t.pairId === pair.id)
        .forEach((trade) => {
          const ty = priceToY(trade.entryPrice);
          if (ty < topPadding || ty > height - bottomAxisHeight) return;

          const tradeColor = trade.direction === 'buy' ? '#13B866' : '#EA5240';
          ctx.save();
          ctx.strokeStyle = tradeColor;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(0, ty);
          ctx.lineTo(plotWidth, ty);
          ctx.stroke();
          ctx.restore();

          const label = `${trade.direction === 'buy' ? '▲' : '▼'} $${trade.amount}`;
          const badgeW = 62;
          const badgeH = 20;
          const badgeX = Math.max(12, currentX - badgeW - 10);
          ctx.fillStyle = tradeColor;
          ctx.beginPath();
          ctx.roundRect(badgeX, ty - badgeH / 2, badgeW, badgeH, 10);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(label, badgeX + badgeW / 2, ty + 0.5);
        });

      // 7. Horizontal Current Price Dashed Line + Countdown Pill + Blue Axis Pill
      const curY = Math.max(
        topPadding + 10,
        Math.min(height - bottomAxisHeight - 12, priceToY(currentPrice))
      );

      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.lineWidth = 1.3;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, curY);
      ctx.lineTo(width - rightAxisWidth, curY);
      ctx.stroke();
      ctx.restore();

      const timerW = 42;
      const timerH = 21;
      const timerX = width - rightAxisWidth - timerW - 38;
      if (timerX > 110) {
        ctx.fillStyle = '#2B3143';
        ctx.strokeStyle = '#394157';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(timerX, curY - timerH / 2, timerW, timerH, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#D5DCE8';
        ctx.font = '500 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(formatCountdown(candleSecondsLeft), timerX + timerW / 2, curY + 0.5);
      }

      const pricePillW = 64;
      const pricePillH = 23;
      const pricePillX = width - pricePillW - 4;
      ctx.fillStyle = '#128CFF';
      ctx.beginPath();
      ctx.roundRect(pricePillX, curY - pricePillH / 2, pricePillW, pricePillH, 11.5);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(currentPrice.toFixed(pair.decimals), pricePillX + pricePillW / 2, curY + 0.5);

      // 8. Interactive Crosshair
      if (crosshair && crosshair.x < width - rightAxisWidth && crosshair.y < height - bottomAxisHeight) {
        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(crosshair.x, 0);
        ctx.lineTo(crosshair.x, height - bottomAxisHeight);
        ctx.moveTo(0, crosshair.y);
        ctx.lineTo(width - rightAxisWidth, crosshair.y);
        ctx.stroke();
        ctx.restore();

        const hoverPrice = yToPrice(crosshair.y);
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(pricePillX, crosshair.y - 10, pricePillW, 20, 4);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '500 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(hoverPrice.toFixed(pair.decimals), pricePillX + pricePillW / 2, crosshair.y + 0.5);
      }

      ctx.restore();
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(container);
    return () => ro.disconnect();
  }, [
    candles,
    pair,
    timeframeSec,
    chartMode,
    showSma,
    drawnLines,
    candleWidth,
    panOffsetCandles,
    crosshair,
    activeTrades,
    tradeSecondsLeft,
    candleSecondsLeft,
    currentPrice,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragStateRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startPan: panOffsetCandles,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setCrosshair({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });

    if (dragStateRef.current.dragging) {
      const dx = e.clientX - dragStateRef.current.startX;
      if (Math.abs(dx) > 4) dragStateRef.current.moved = true;
      const deltaCandles = dx / candleWidth;
      const nextPan = Math.max(-8, Math.min(35, dragStateRef.current.startPan + deltaCandles));
      setPanOffsetCandles(nextPan);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (drawMode && !dragStateRef.current.moved) {
      const rect = e.currentTarget.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const { paddedMax, paddedSpan, topPadding, plotHeight } = scaleRef.current;
      const price = paddedMax - ((y - topPadding) / plotHeight) * paddedSpan;
      setDrawnLines((prev) => [...prev.slice(-3), Number(price.toFixed(pair.decimals))]);
      setDrawMode(false);
    }
    dragStateRef.current.dragging = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      const nextWidth = Math.max(8, Math.min(24, candleWidth - Math.sign(e.deltaY) * 1.2));
      setCandleWidth(nextWidth);
    } else {
      const nextPan = Math.max(-8, Math.min(35, panOffsetCandles - e.deltaX / 20));
      setPanOffsetCandles(nextPan);
    }
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-[#1A1E2B] select-none overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          dragStateRef.current.dragging = false;
          setCrosshair(null);
        }}
        onWheel={handleWheel}
        className="w-full h-full block cursor-crosshair touch-none"
      />

      {/* Top-left floating tools stack matching IMG_0167 & IMG_0170 */}
      <div className="absolute top-2.5 left-2.5 z-20 flex items-start gap-2.5">
        <div className="flex flex-col gap-2">
          {/* Top-most (...) button; turns bright blue with X badge when expanded (IMG_0170) */}
          <button
            type="button"
            onClick={() => {
              setShowToolbar((prev) => !prev);
              if (showToolbar) setShowTimeframeGrid(false);
            }}
            aria-label={showToolbar ? 'Close chart tools' : 'Open chart tools'}
            className={`relative w-[44px] h-[36px] rounded-[9px] flex items-center justify-center transition-colors shadow-sm ${
              showToolbar
                ? 'bg-[#128CFF] text-white'
                : 'bg-[#2B3143]/95 hover:bg-[#353D53] text-white'
            }`}
          >
            <MoreHorizontal className="w-5 h-5" />
            {showToolbar && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#3A4256] border border-[#1A1E2B] text-white flex items-center justify-center">
                <X className="w-2.5 h-2.5 stroke-[2.5]" />
              </span>
            )}
          </button>

          {showToolbar ? (
            /* Expanded 4-button vertical column matching IMG_0170 */
            <>
              <button
                type="button"
                onClick={() => setDrawMode((d) => !d)}
                aria-label="Draw price level"
                title="Tap chart to place price line"
                className={`w-[44px] h-[38px] rounded-[9px] flex items-center justify-center transition-colors shadow-sm ${
                  drawMode
                    ? 'bg-[#128CFF] text-white'
                    : 'bg-[#2B3143]/95 hover:bg-[#353D53] text-white'
                }`}
              >
                <Pencil className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowTimeframeGrid((g) => !g)}
                aria-label="Select candle timeframe"
                className="w-[44px] h-[38px] rounded-[9px] bg-white text-[#1A1E2B] font-extrabold text-[13px] flex items-center justify-center shadow-sm transition-transform active:scale-95"
              >
                {activeTimeframeLabel}
              </button>

              <button
                type="button"
                onClick={() => setChartMode((m) => (m === 'candles' ? 'area' : 'candles'))}
                aria-label="Switch chart type"
                className={`w-[44px] h-[38px] rounded-[9px] flex items-center justify-center transition-colors shadow-sm ${
                  chartMode === 'area'
                    ? 'bg-[#128CFF] text-white'
                    : 'bg-[#2B3143]/95 hover:bg-[#353D53] text-white'
                }`}
              >
                <CandleIcon className="w-[18px] h-[18px]" />
              </button>

              <button
                type="button"
                onClick={() => setShowSma((s) => !s)}
                aria-label="Toggle moving average indicator"
                className={`w-[44px] h-[38px] rounded-[9px] flex items-center justify-center transition-colors shadow-sm ${
                  showSma
                    ? 'bg-[#128CFF] text-white'
                    : 'bg-[#2B3143]/95 hover:bg-[#353D53] text-white'
                }`}
              >
                <PencilRuler className="w-4 h-4" />
              </button>
            </>
          ) : (
            /* Default Briefcase + TRADER OF THE YEAR 2026 stack matching IMG_0167 */
            <>
              <button
                type="button"
                onClick={onOpenTradesModal}
                aria-label="Open trades list"
                className="relative w-[44px] h-[36px] rounded-[9px] bg-[#2B3143]/95 hover:bg-[#353D53] flex items-center justify-center text-white transition-colors shadow-sm"
              >
                <Briefcase className="w-[17px] h-[17px] fill-white text-white" />
                <span className="absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#128CFF] text-white text-[10.5px] font-bold flex items-center justify-center tabular-nums shadow">
                  {openTradesCount}
                </span>
              </button>

              <div className="w-[48px] rounded-[9px] overflow-hidden border border-[#1E3B78] bg-[#061538] shadow-md">
                {!promoCollapsed && (
                  <button
                    type="button"
                    onClick={onOpenTournamentModal}
                    className="w-full pt-1.5 pb-1 px-1 flex flex-col items-start text-left bg-[#061538] hover:brightness-110 transition-all relative overflow-hidden"
                  >
                    <img
                      src="/src/assets/images/trader_trophy_banner_1796987834146.jpg"
                      alt=""
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none"
                    />
                    <span className="relative text-[8.5px] leading-[9px] font-extrabold tracking-tight text-white uppercase">
                      TRADER
                    </span>
                    <span className="relative text-[6.5px] leading-[8px] font-bold tracking-tight text-slate-200 uppercase">
                      OF THE
                    </span>
                    <span className="relative text-[8.5px] leading-[9px] font-extrabold tracking-tight text-white uppercase">
                      YEAR
                    </span>
                    <span className="relative text-[11px] leading-[12px] font-black text-[#00D8FF] mt-0.5 tabular-nums">
                      2026
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPromoCollapsed((c) => !c)}
                  aria-label={promoCollapsed ? 'Expand promo card' : 'Collapse promo card'}
                  className="w-full h-[20px] bg-[#2B3143] hover:bg-[#353D53] flex items-center justify-center text-white transition-colors"
                >
                  {promoCollapsed ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronUp className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </>
          )}
        </div>

        {/* 3-Column Timeframe Selector Grid Popover matching IMG_0170 */}
        {showToolbar && showTimeframeGrid && (
          <div className="w-[240px] rounded-[12px] bg-[#2D3343]/95 backdrop-blur-md border border-[#3C4459] shadow-2xl p-2.5 grid grid-cols-3 gap-1.5">
            {TIMEFRAME_OPTIONS.map((tf) => {
              const isSelected = tf.sec === timeframeSec;
              return (
                <button
                  key={tf.sec}
                  type="button"
                  onClick={() => {
                    onChangeTimeframe(tf.sec);
                    setShowTimeframeGrid(false);
                    setShowToolbar(false);
                  }}
                  className={`h-[38px] rounded-[7px] text-[13px] font-medium tabular-nums transition-colors ${
                    isSelected
                      ? 'bg-[#3D4559] text-[#9BA4B5] border border-[#525B73]'
                      : 'text-[#E2E8F0] hover:bg-[#384054]'
                  }`}
                >
                  {tf.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Draw mode hint */}
      {drawMode && (
        <div className="absolute top-3 right-20 z-20 px-2.5 py-1 rounded bg-[#128CFF] text-white text-[11px] font-semibold shadow">
          Tap chart to place horizontal level
        </div>
      )}

      {/* Top-left-center live timestamp + info icon */}
      {!showToolbar && (
        <div className="absolute top-2.5 left-[74px] z-10 flex flex-col pointer-events-auto">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#13B866] shrink-0" aria-hidden="true" />
            <span className="text-[12px] font-medium text-[#E2E8F0] tabular-nums tracking-tight">
              {currentTimeStr}
            </span>
            <span className="text-[12px] font-medium text-[#8C95A8] tabular-nums">
              UTC+6
            </span>
            <button
              type="button"
              onClick={() => setShowPairInfo((p) => !p)}
              aria-label="Asset information"
              className="ml-1 w-[18px] h-[18px] rounded-full bg-[#128CFF] hover:bg-[#2E9BFF] text-white text-[11px] font-bold flex items-center justify-center leading-none transition-colors"
            >
              i
            </button>
          </div>
          <div className="text-[11.5px] text-[#7D869B] tabular-nums pl-3.5 leading-tight mt-0.5">
            {visibleHighPrice.toFixed(pair.decimals)}
          </div>

          {showPairInfo && (
            <div className="mt-1.5 w-56 rounded-[8px] bg-[#262C3D] border border-[#384057] p-2.5 text-[11.5px] text-slate-200 shadow-xl">
              <div className="font-semibold text-white mb-1">{pair.symbol}</div>
              <div className="flex justify-between text-slate-400">
                <span>Payout</span>
                <span className="text-[#F59E0B] font-semibold tabular-nums">{pair.payout}%</span>
              </div>
              <div className="flex justify-between text-slate-400 mt-0.5">
                <span>Session High</span>
                <span className="text-slate-200 tabular-nums">{visibleHighPrice.toFixed(pair.decimals)}</span>
              </div>
              <div className="flex justify-between text-slate-400 mt-0.5">
                <span>Session Low</span>
                <span className="text-slate-200 tabular-nums">{visibleLowPrice.toFixed(pair.decimals)}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
