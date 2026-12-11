import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, Minus, Plus } from 'lucide-react';
import { TradingPair } from '../data/tradingPairs';
import { CurrencyPairFlags } from './CurrencyFlags';

interface TradingControlsProps {
  pair: TradingPair;
  onOpenPairPicker: () => void;
  pendingTrade: boolean;
  onTogglePendingTrade: () => void;
  expirationMinutes: number;
  onChangeExpirationMinutes: (mins: number) => void;
  expirationClockLabel: string;
  nowSec: number;
  investment: number;
  onChangeInvestment: (amount: number) => void;
  investmentMode: 'usd' | 'percent';
  onToggleInvestmentMode: () => void;
  balance: number;
  onPlaceTrade: (direction: 'buy' | 'sell') => void;
  activeTradesPanel?: React.ReactNode;
}

function formatClockUtc6(unixSec: number): string {
  const shifted = new Date((unixSec + 6 * 3600) * 1000);
  const hh = String(shifted.getUTCHours()).padStart(2, '0');
  const mm = String(shifted.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

const TIMER_PRESETS: Array<{ label: string; minutes: number }> = [
  { label: '00:05', minutes: 1 },
  { label: '00:10', minutes: 1 },
  { label: '00:15', minutes: 1 },
  { label: '00:30', minutes: 1 },
  { label: '01:00', minutes: 1 },
  { label: '02:00', minutes: 2 },
  { label: '05:00', minutes: 5 },
  { label: '10:00', minutes: 10 },
  { label: '15:00', minutes: 15 },
  { label: '30:00', minutes: 30 },
  { label: '01:00:00', minutes: 60 },
  { label: '04:00:00', minutes: 240 },
];

export const TradingControls: React.FC<TradingControlsProps> = ({
  pair,
  onOpenPairPicker,
  pendingTrade,
  onTogglePendingTrade,
  expirationMinutes,
  onChangeExpirationMinutes,
  expirationClockLabel,
  nowSec,
  investment,
  onChangeInvestment,
  investmentMode,
  onToggleInvestmentMode,
  balance,
  onPlaceTrade,
  activeTradesPanel,
}) => {
  const [showTimeMenu, setShowTimeMenu] = useState(false);
  const [timePickerTab, setTimePickerTab] = useState<'timer' | 'time'>('time');
  const [manualInputOpen, setManualInputOpen] = useState(false);
  const [manualMinutes, setManualMinutes] = useState(String(expirationMinutes));

  const timeSlotMinutes = useMemo(() => [1, 2, 3, 4, 5, 10, 15, 30, 45, 60, 120, 240], []);

  const effectiveDollarAmount =
    investmentMode === 'usd'
      ? investment
      : Math.max(1, Math.round((balance * investment) / 100));

  const payoutAmount = Math.round(effectiveDollarAmount * (1 + pair.payout / 100));
  const stepAmount = investmentMode === 'usd' ? (investment >= 100 ? 10 : 5) : 1;

  const handleDecrement = () => {
    onChangeInvestment(Math.max(1, investment - stepAmount));
  };

  const handleIncrement = () => {
    const maxVal = investmentMode === 'usd' ? 50000 : 100;
    onChangeInvestment(Math.min(maxVal, investment + stepAmount));
  };

  return (
    <section
      aria-label="Trade execution controls"
      className="bg-[#222737] px-3.5 pt-2.5 pb-3 border-t border-white/[0.06] lg:border-t-0 lg:border-l lg:border-white/[0.06] lg:w-[320px] xl:w-[340px] lg:flex lg:flex-col lg:justify-between shrink-0"
    >
      <div>
        {/* Row 1: Asset Selector & PENDING TRADE switch */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onOpenPairPicker}
            className="flex items-center gap-2 min-w-0 py-1 pr-1 rounded-md hover:bg-white/[0.04] transition-colors text-left"
          >
            <CurrencyPairFlags
              base={pair.baseCurrency}
              quote={pair.quoteCurrency}
              size={20}
            />
            <span className="text-[14.5px] font-bold text-white truncate max-w-[110px] sm:max-w-[145px]">
              {pair.symbol}
            </span>
            <span className="text-[13.5px] font-bold text-[#F59E0B] tabular-nums shrink-0">
              {pair.payout}%
            </span>
            <ChevronDown className="w-4 h-4 text-[#CBD5E1] shrink-0" />
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-bold tracking-wide text-[#0A95FF] uppercase whitespace-nowrap">
              PENDING TRADE
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={pendingTrade}
              aria-label="Toggle pending trade"
              onClick={onTogglePendingTrade}
              className={`w-[42px] h-[22px] rounded-full border-[1.5px] border-[#0A95FF] p-[2px] flex items-center transition-colors ${
                pendingTrade ? 'bg-[#17263D] justify-end' : 'bg-[#1A1E2B] justify-start'
              }`}
            >
              <span
                className={`w-[14px] h-[14px] rounded-full transition-colors ${
                  pendingTrade ? 'bg-[#0A95FF]' : 'bg-[#64748B]'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Row 2: Time & Investment floating-label inputs */}
        <div className="grid grid-cols-2 gap-3 mt-3.5 mb-2">
          {/* Time Box with IMG_0175 TIMER / TIME Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTimeMenu((prev) => !prev)}
              className="w-full h-[46px] rounded-[7px] border border-[#3E465B] hover:border-[#525D78] bg-[#222737] px-3.5 flex items-center justify-between text-left transition-colors"
            >
              <span className="absolute -top-2.5 left-2.5 px-1.5 bg-[#222737] text-[12px] font-medium text-[#7D869B]">
                Time
              </span>
              <span className="text-[15.5px] font-medium text-[#8C95A8] tabular-nums">
                {expirationClockLabel}
              </span>
            </button>

            {showTimeMenu && (
              <div className="absolute left-0 bottom-[54px] w-[264px] rounded-[12px] bg-[#262C3D] border border-[#3B4358] shadow-2xl p-3 z-40">
                {/* Segmented TIMER | TIME Header matching IMG_0175 */}
                <div className="grid grid-cols-2 bg-[#1D2230] rounded-[7px] p-0.5 mb-3">
                  <button
                    type="button"
                    onClick={() => setTimePickerTab('timer')}
                    className={`py-1.5 text-[11.5px] font-bold uppercase rounded-[5px] transition-colors ${
                      timePickerTab === 'timer'
                        ? 'bg-[#128CFF] text-white'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    TIMER
                  </button>
                  <button
                    type="button"
                    onClick={() => setTimePickerTab('time')}
                    className={`py-1.5 text-[11.5px] font-bold uppercase rounded-[5px] transition-colors ${
                      timePickerTab === 'time'
                        ? 'bg-[#128CFF] text-white'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    TIME
                  </button>
                </div>

                {timePickerTab === 'time' ? (
                  <div className="grid grid-cols-3 gap-1.5 mb-2.5">
                    {timeSlotMinutes.map((mins) => {
                      const slotSec = Math.ceil(nowSec / 60) * 60 + mins * 60;
                      const label = formatClockUtc6(slotSec);
                      const isSelected = expirationMinutes === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => {
                            onChangeExpirationMinutes(mins);
                            setShowTimeMenu(false);
                          }}
                          className={`h-[38px] rounded-[6px] text-[13px] font-semibold tabular-nums transition-colors ${
                            isSelected
                              ? 'bg-[#128CFF] text-white'
                              : 'bg-[#363E52] text-[#E2E8F0] hover:bg-[#434D66]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-1.5 mb-2.5">
                    {TIMER_PRESETS.map((preset) => {
                      const isSelected = expirationMinutes === preset.minutes;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            onChangeExpirationMinutes(preset.minutes);
                            setShowTimeMenu(false);
                          }}
                          className={`h-[38px] rounded-[6px] text-[12px] font-semibold tabular-nums transition-colors ${
                            isSelected
                              ? 'bg-[#128CFF] text-white'
                              : 'bg-[#363E52] text-[#E2E8F0] hover:bg-[#434D66]'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {manualInputOpen ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={360}
                      value={manualMinutes}
                      onChange={(e) => setManualMinutes(e.target.value)}
                      className="flex-1 h-[36px] rounded-[6px] bg-[#1A1E2B] border border-[#3E465B] px-2.5 text-sm text-white tabular-nums outline-none"
                      placeholder="Minutes"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = Math.max(1, Math.min(360, Number(manualMinutes) || 1));
                        onChangeExpirationMinutes(val);
                        setManualInputOpen(false);
                        setShowTimeMenu(false);
                      }}
                      className="h-[36px] px-3 rounded-[6px] bg-[#128CFF] text-white text-xs font-semibold"
                    >
                      Apply
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setManualInputOpen(true)}
                    className="w-full h-[38px] rounded-[6px] bg-[#363E52] hover:bg-[#434D66] text-white text-[13px] font-medium transition-colors"
                  >
                    Set manually
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Investment Box with SWITCH straddling the bottom border */}
          <div className="relative">
            <div className="w-full h-[46px] rounded-[7px] border border-[#3E465B] bg-[#222737] px-2.5 flex items-center justify-between gap-1">
              <span className="absolute -top-2.5 left-2.5 px-1.5 bg-[#222737] text-[12px] font-medium text-[#7D869B]">
                Investment
              </span>
              <button
                type="button"
                onClick={handleDecrement}
                aria-label="Decrease investment"
                className="w-[26px] h-[26px] rounded-full bg-[#373E52] hover:bg-[#464F68] active:scale-95 text-white flex items-center justify-center shrink-0 transition-all"
              >
                <Minus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>

              <div className="flex items-center justify-center min-w-0">
                <input
                  type="number"
                  min={1}
                  max={investmentMode === 'usd' ? 50000 : 100}
                  value={investment}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    if (Number.isFinite(parsed) && parsed >= 0) {
                      onChangeInvestment(Math.max(1, Math.round(parsed)));
                    }
                  }}
                  aria-label="Investment amount"
                  className="w-11 bg-transparent text-right text-[15.5px] font-medium text-white tabular-nums outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="text-[15px] font-medium text-white ml-1 shrink-0">
                  {investmentMode === 'usd' ? '$' : '%'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleIncrement}
                aria-label="Increase investment"
                className="w-[26px] h-[26px] rounded-full bg-[#373E52] hover:bg-[#464F68] active:scale-95 text-white flex items-center justify-center shrink-0 transition-all"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
            </div>

            <button
              type="button"
              onClick={onToggleInvestmentMode}
              className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 bg-[#222737] text-[11px] font-bold tracking-wide text-[#0A95FF] hover:text-[#3CA2FF] uppercase transition-colors whitespace-nowrap"
            >
              SWITCH
            </button>
          </div>
        </div>

        {/* Row 3: Payout dotted line */}
        <div className="flex items-center gap-2 mt-3 mb-2.5">
          <span className="text-[13px] text-[#8C95A8] shrink-0">Payout</span>
          <div className="flex-1 border-b border-dotted border-[#3E475D] translate-y-[2px]" />
          <span className="text-[14px] font-bold text-white tabular-nums shrink-0">
            {payoutAmount} $
          </span>
        </div>

        {/* Row 4: Buy & Sell CTA buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onPlaceTrade('buy')}
            className="h-[46px] rounded-[7px] bg-[#0FAE58] hover:bg-[#12C063] active:scale-[0.985] px-4 flex items-center justify-between text-white font-semibold text-[15.5px] transition-all shadow-sm"
          >
            <span>Buy</span>
            <span className="w-[22px] h-[22px] rounded-full bg-white/25 flex items-center justify-center">
              <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onPlaceTrade('sell')}
            className="h-[46px] rounded-[7px] bg-[#EE5340] hover:bg-[#F55F4D] active:scale-[0.985] px-4 flex items-center justify-between text-white font-semibold text-[15.5px] transition-all shadow-sm"
          >
            <span>Sell</span>
            <span className="w-[22px] h-[22px] rounded-full bg-white/25 flex items-center justify-center">
              <ArrowDown className="w-3.5 h-3.5 stroke-[2.5]" />
            </span>
          </button>
        </div>
      </div>

      {activeTradesPanel && (
        <div className="hidden lg:flex lg:flex-col lg:flex-1 lg:mt-4 lg:pt-4 lg:border-t lg:border-white/[0.06] lg:min-h-0 overflow-hidden">
          {activeTradesPanel}
        </div>
      )}
    </section>
  );
};
