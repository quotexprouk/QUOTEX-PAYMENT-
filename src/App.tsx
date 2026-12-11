import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  MessageSquareMore,
  Minus,
  Plus,
  Trophy,
  User,
  X,
} from 'lucide-react';
import {
  MarketChartConfig,
  TRADE_PAIRS,
  TradePair,
  TradeRecord,
} from './data/tradingData';
import { DepositFlow } from './components/DepositFlow';
import { ReceivedPaymentRecord } from './components/ReceivePanel';
import { PaymentHistoryModal } from './components/PaymentHistoryModal';
import { TradingChart } from './components/TradingChart';
import { PairFlags } from './components/TradingFlags';
import {
  AccountSwitcherPopover,
  HelpView,
  MoreView,
  NotificationsView,
  SelectTradePairModal,
  TimePickerPopover,
  TournamentsView,
} from './components/TradingModals';

const STORAGE_ADDRESSES_KEY = 'paygate_receiving_addresses_v1';
const STORAGE_HISTORY_KEY = 'paygate_received_history_v1';
const STORAGE_LIVE_BAL_KEY = 'qx_live_balance_v1';
const STORAGE_DEMO_BAL_KEY = 'qx_demo_balance_v1';
const STORAGE_MARKET_OVERRIDES_KEY = 'qx_market_overrides_v1';

type MainTab = 'chart' | 'help' | 'more' | 'tournaments' | 'messages';

interface MarketOverride {
  profit1m?: number;
  chartConfig?: Partial<MarketChartConfig>;
}

function loadStoredAddresses(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_ADDRESSES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function loadStoredHistory(): ReceivedPaymentRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_HISTORY_KEY);
    return raw ? (JSON.parse(raw) as ReceivedPaymentRecord[]) : [];
  } catch {
    return [];
  }
}

function loadStoredOverrides(): Record<string, MarketOverride> {
  try {
    const raw = localStorage.getItem(STORAGE_MARKET_OVERRIDES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, MarketOverride>) : {};
  } catch {
    return {};
  }
}

function loadStoredNumber(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = Number.parseFloat(raw);
    return Number.isFinite(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

const PaperPlaneIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M21.4 3.2a1 1 0 0 0-1.05-.14L3.1 10.6a1 1 0 0 0 .06 1.86l6.72 2.45 2.45 6.72a1 1 0 0 0 1.86.06l7.54-17.25a1 1 0 0 0-.33-1.24ZM10.4 13.6l-4.5-1.64 11.7-5.12-7.2 6.76Zm1.8 5.26-1.45-3.98 6.84-6.42-5.39 10.4Z" />
  </svg>
);

export default function App() {
  const [mainTab, setMainTab] = useState<MainTab>('chart');
  const [showDeposit, setShowDeposit] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(1);
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [showPairModal, setShowPairModal] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showOpenTradesModal, setShowOpenTradesModal] = useState(false);
  const [showChartDepositModal, setShowChartDepositModal] = useState(false);

  const [accountType, setAccountType] = useState<'live' | 'demo'>('live');
  const [liveBalance, setLiveBalance] = useState<number>(() =>
    loadStoredNumber(STORAGE_LIVE_BAL_KEY, 0)
  );
  const [demoBalance, setDemoBalance] = useState<number>(() =>
    loadStoredNumber(STORAGE_DEMO_BAL_KEY, 10000)
  );
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'BDT'>('USD');
  const [hideBalances, setHideBalances] = useState(false);
  const [dailyLimit, setDailyLimit] = useState<number | null>(null);

  const [marketOverrides, setMarketOverrides] = useState<Record<string, MarketOverride>>(
    loadStoredOverrides
  );
  const [selectedPairId, setSelectedPairId] = useState<string>(TRADE_PAIRS[0].id);

  const pairs = useMemo<TradePair[]>(() => {
    return TRADE_PAIRS.map((p) => {
      const ov = marketOverrides[p.id];
      if (!ov) return p;
      return {
        ...p,
        profit1m: ov.profit1m ?? p.profit1m,
        chartConfig: {
          ...p.chartConfig,
          ...(ov.chartConfig || {}),
        },
      };
    });
  }, [marketOverrides]);

  const selectedPair = useMemo(
    () => pairs.find((p) => p.id === selectedPairId) ?? pairs[0],
    [pairs, selectedPairId]
  );

  const [timeframe, setTimeframe] = useState('1m');
  const [tradeTime, setTradeTime] = useState('17:14');
  const [pendingTrade, setPendingTrade] = useState(false);
  const [investment, setInvestment] = useState(100);
  const [investPercentMode, setInvestPercentMode] = useState(false);
  const [currentChartPrice, setCurrentChartPrice] = useState(selectedPair.basePrice);
  const [trades, setTrades] = useState<TradeRecord[]>([]);
  const [tradeNotice, setTradeNotice] = useState<string | null>(null);

  const [customAddresses, setCustomAddresses] = useState<Record<string, string>>(loadStoredAddresses);
  const [history, setHistory] = useState<ReceivedPaymentRecord[]>(loadStoredHistory);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ADDRESSES_KEY, JSON.stringify(customAddresses));
    } catch {
      // ignore
    }
  }, [customAddresses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_MARKET_OVERRIDES_KEY, JSON.stringify(marketOverrides));
    } catch {
      // ignore
    }
  }, [marketOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIVE_BAL_KEY, String(liveBalance));
      localStorage.setItem(STORAGE_DEMO_BAL_KEY, String(demoBalance));
    } catch {
      // ignore
    }
  }, [liveBalance, demoBalance]);

  const tradesRef = React.useRef(trades);
  tradesRef.current = trades;

  // Auto-settle open trades when expiry passes
  useEffect(() => {
    const checker = setInterval(() => {
      const now = Date.now();
      const due = tradesRef.current.filter((t) => t.status === 'open' && now >= t.expiresAt);
      if (due.length === 0) return;

      let liveCredit = 0;
      let demoCredit = 0;
      const results = new Map<string, 'won' | 'lost'>();

      for (const t of due) {
        const isCurrentPair = t.pairSymbol === selectedPair.symbol;
        const comparePrice = isCurrentPair ? currentChartPrice : t.entryPrice;
        const won =
          t.direction === 'buy'
            ? comparePrice >= t.entryPrice
            : comparePrice <= t.entryPrice;
        results.set(t.id, won ? 'won' : 'lost');

        if (won) {
          const payout = Number((t.amount * (1 + t.payoutPercent / 100)).toFixed(2));
          if (t.accountType === 'live') {
            liveCredit += payout;
          } else {
            demoCredit += payout;
          }
        }
      }

      setTrades((prev) =>
        prev.map((t) => (results.has(t.id) ? { ...t, status: results.get(t.id)! } : t))
      );
      if (liveCredit > 0) {
        setLiveBalance((b) => Number((b + liveCredit).toFixed(2)));
      }
      if (demoCredit > 0) {
        setDemoBalance((b) => Number((b + demoCredit).toFixed(2)));
      }
    }, 1000);
    return () => clearInterval(checker);
  }, [currentChartPrice, selectedPair.symbol]);

  // Show account activation deposit modal 3.5s after page load/refresh and persist until refresh
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowChartDepositModal(true);
    }, 3500);
    return () => clearTimeout(timer);
  }, []);

  const openDepositPage = () => {
    setShowChartDepositModal(true);
    setShowDeposit(true);
  };

  const handleUpdatePairConfig = (
    pairId: string,
    updates: { chartConfig?: Partial<MarketChartConfig>; profit1m?: number }
  ) => {
    setMarketOverrides((prev) => {
      const existing = prev[pairId] || {};
      return {
        ...prev,
        [pairId]: {
          profit1m: updates.profit1m ?? existing.profit1m,
          chartConfig: {
            ...(existing.chartConfig || {}),
            ...(updates.chartConfig || {}),
          },
        },
      };
    });
  };

  const handleResetPairConfig = (pairId: string) => {
    setMarketOverrides((prev) => {
      const copy = { ...prev };
      delete copy[pairId];
      return copy;
    });
  };

  const handleUpdateAddress = (methodId: string, newAddress: string) => {
    setCustomAddresses((prev) => ({ ...prev, [methodId]: newAddress }));
  };

  const handleConfirmPayment = (
    payload: Omit<ReceivedPaymentRecord, 'id' | 'createdAt'>
  ): ReceivedPaymentRecord => {
    const newRecord: ReceivedPaymentRecord = {
      ...payload,
      id: `rx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
    };
    setHistory((prev) => [newRecord, ...prev]);
    setLiveBalance((prev) => Number((prev + payload.amountUsd).toFixed(2)));
    return newRecord;
  };

  const activeBalance = accountType === 'live' ? liveBalance : demoBalance;

  const formatHeaderBalance = (val: number) => {
    if (hideBalances) return '••••';
    const symbol = currency === 'EUR' ? '€' : currency === 'BDT' ? '৳' : '$';
    const converted = currency === 'BDT' ? val * 122 : currency === 'EUR' ? val * 0.92 : val;
    return `${symbol}${converted.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const showToast = (msg: string) => {
    setTradeNotice(msg);
    setTimeout(() => {
      setTradeNotice((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const effectiveInvestment = investPercentMode
    ? Number(((activeBalance * Math.min(investment, 100)) / 100).toFixed(2))
    : investment;

  const handlePlaceTrade = (direction: 'buy' | 'sell') => {
    if (effectiveInvestment <= 0) {
      showToast('Enter a valid investment amount.');
      return;
    }
    if (activeBalance < effectiveInvestment) {
      showToast('Insufficient balance. Tap Deposit or switch to Demo.');
      return;
    }

    if (accountType === 'live') {
      setLiveBalance((prev) => Number((prev - effectiveInvestment).toFixed(2)));
    } else {
      setDemoBalance((prev) => Number((prev - effectiveInvestment).toFixed(2)));
    }

    const newTrade: TradeRecord = {
      id: `tr-${Date.now()}`,
      pairSymbol: selectedPair.symbol,
      direction,
      amount: effectiveInvestment,
      payoutPercent: selectedPair.profit1m,
      entryPrice: currentChartPrice,
      accountType,
      status: 'open',
      createdAt: new Date().toLocaleTimeString(),
      expiresAt: Date.now() + 30000,
    };

    setTrades((prev) => [newTrade, ...prev]);
    showToast(
      `${direction === 'buy' ? 'Buy' : 'Sell'} $${effectiveInvestment} on ${selectedPair.shortLabel}`
    );
  };

  if (showDeposit) {
    return (
      <>
        <DepositFlow
          customAddresses={customAddresses}
          onUpdateAddress={handleUpdateAddress}
          onConfirmPayment={handleConfirmPayment}
          onViewHistory={() => setShowHistory(true)}
          onCloseDeposit={() => setShowDeposit(false)}
        />
        {showHistory && (
          <PaymentHistoryModal
            records={history}
            onClose={() => setShowHistory(false)}
            onClearHistory={() => setHistory([])}
          />
        )}
      </>
    );
  }

  if (showNotifications) {
    return (
      <NotificationsView
        unreadCount={unreadNotifications}
        onMarkAllRead={() => setUnreadNotifications(0)}
        onJoinTournament={() => {
          setShowNotifications(false);
          setMainTab('tournaments');
        }}
        onClose={() => setShowNotifications(false)}
      />
    );
  }

  const payoutAmount = Math.round(effectiveInvestment * (1 + selectedPair.profit1m / 100));

  return (
    <div className="h-[100dvh] bg-[#1a1f2c] text-white flex flex-col overflow-hidden relative">
      {/* Persistent Top Bar matching IMG_0167, IMG_0168, IMG_0170, IMG_0173, IMG_0175 */}
      {(mainTab === 'chart' || mainTab === 'tournaments') && (
        <header
          className={`h-[52px] px-2.5 bg-[#1b202d] border-b border-[#262d3f] flex items-center justify-between gap-2 shrink-0 relative z-30 ${
            mainTab === 'chart' ? 'blur-[0.7px]' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={openDepositPage}
              aria-label="Balance hidden, tap to deposit"
              className="h-9 px-3 rounded-[6px] bg-[#2a3040] hover:bg-[#32394c] flex items-center gap-2 transition-colors shrink-0"
            >
              <span className="text-[15px] font-bold text-white tracking-[0.22em] leading-none pt-0.5">
                ******
              </span>
              <ChevronDown className="w-4 h-4 text-[#94a3b8] shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => setShowNotifications(true)}
              aria-label="Notifications"
              className="relative w-9 h-9 rounded-[6px] bg-[#2a3040] hover:bg-[#32394c] flex items-center justify-center text-white transition-colors shrink-0"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#ef4444] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {unreadNotifications}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={openDepositPage}
            className="h-9 px-4 rounded-[5px] bg-[#0cb559] hover:bg-[#0aa34f] text-white font-bold text-[13.5px] transition-colors shrink-0 shadow-xs"
          >
            Deposit
          </button>

          {showAccountMenu && (
            <AccountSwitcherPopover
              accountType={accountType}
              liveBalance={liveBalance}
              demoBalance={demoBalance}
              currency={currency}
              hideBalances={hideBalances}
              dailyLimit={dailyLimit}
              onToggleHideBalances={() => setHideBalances((prev) => !prev)}
              onSelectAccount={(t) => setAccountType(t)}
              onCycleCurrency={() =>
                setCurrency((prev) => (prev === 'USD' ? 'EUR' : prev === 'EUR' ? 'BDT' : 'USD'))
              }
              onSetDailyLimit={setDailyLimit}
              onResetDemoBalance={() => setDemoBalance(10000)}
              onEditDemoBalance={setDemoBalance}
              onClose={() => setShowAccountMenu(false)}
            />
          )}
        </header>
      )}

      {/* Main Content Area */}
      {mainTab === 'chart' && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="relative flex-1 flex flex-col min-h-0">
            <div className="flex-1 flex flex-col min-h-0 blur-[0.7px]">
              <TradingChart
                pair={selectedPair}
                timeframe={timeframe}
                onChangeTimeframe={setTimeframe}
                activeTrades={trades}
                onOpenTournaments={openDepositPage}
                onOpenActiveTrades={openDepositPage}
                onPriceChange={setCurrentChartPrice}
                onUpdatePairConfig={handleUpdatePairConfig}
                onResetPairConfig={handleResetPairConfig}
                onRedirectToDeposit={openDepositPage}
              />
            </div>

            {/* 3-4s Delayed Account Activation Modal over Chart Section (kept completely crisp & unblurred) */}
            {showChartDepositModal && (
              <div
                className="absolute inset-0 z-30 bg-[#0b0f17]/70 flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
                aria-label="Account activation deposit prompt"
              >
                <div className="relative w-full max-w-[315px] overflow-hidden rounded-[16px] bg-gradient-to-b from-[#242c3f] via-[#1d2333] to-[#171c29] border border-[#3a4663] p-5 text-center shadow-[0_22px_55px_rgba(0,0,0,0.7)]">
                  <div className="pointer-events-none absolute -top-12 left-1/2 -translate-x-1/2 w-44 h-24 rounded-full bg-[#0cb559]/20 blur-2xl" />

                  {/* Brand Header: Uploaded Logo + QUOTEX PRO */}
                  <div className="relative flex flex-col items-center gap-2.5 pb-3.5 border-b border-[#2e374e]">
                    <div className="w-12 h-12 rounded-[12px] bg-[#151a26] border border-[#35415c] shadow-inner flex items-center justify-center p-2">
                      <img
                        src="/assets/aistudio/quotex-white-logo-transparent_3de1cf84.png"
                        alt="Quotex Pro Logo"
                        className="w-full h-full object-contain"
                        draggable={false}
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[16px] font-extrabold tracking-[0.14em] text-white uppercase">
                        QUOTEX
                      </span>
                      <span className="px-2 py-0.5 rounded-[5px] bg-gradient-to-r from-[#0cb559] to-[#16c765] text-white text-[10px] font-extrabold tracking-widest uppercase shadow-sm">
                        PRO
                      </span>
                    </div>
                  </div>

                  {/* Activation Text + Stylish Deposit CTA */}
                  <div className="relative pt-4 space-y-4">
                    <p className="text-[14.5px] font-medium text-[#e2e8f0] leading-relaxed">
                      Please deposit now for active your quotex pro account
                    </p>
                    <button
                      type="button"
                      onClick={openDepositPage}
                      className="w-full h-11 rounded-[9px] bg-gradient-to-r from-[#0cb559] to-[#16c765] hover:brightness-110 active:scale-[0.985] text-white font-bold text-[15px] tracking-wide transition-all shadow-[0_8px_22px_rgba(12,181,89,0.35)]"
                    >
                      Deposit
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom Trade Execution Panel matching IMG_0167 & IMG_0175 */}
          <section className="bg-[#1e2331] border-t border-[#2a3142] px-3.5 pt-2.5 pb-2.5 space-y-2.5 shrink-0 relative blur-[0.7px]">
            {tradeNotice && (
              <div className="absolute -top-9 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-[#2a3144] border border-[#3c455d] text-xs font-medium text-white shadow-lg whitespace-nowrap z-30">
                {tradeNotice}
              </div>
            )}

            {/* Pair Selector + Pending Trade Toggle */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={openDepositPage}
                className="flex items-center gap-2 min-w-0 py-0.5 text-left"
              >
                <PairFlags flagA={selectedPair.flagA} flagB={selectedPair.flagB} size={20} />
                <span className="text-[14.5px] font-bold text-white truncate">
                  {selectedPair.shortLabel}
                </span>
                <span className="text-[14px] font-bold text-[#f59e0b] tabular-nums shrink-0">
                  {selectedPair.profit1m}%
                </span>
                <ChevronDown className="w-4 h-4 text-[#94a3b8] shrink-0" />
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11.5px] font-bold text-[#0088ff] uppercase tracking-wide">
                  PENDING TRADE
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pendingTrade}
                  onClick={openDepositPage}
                  className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                    pendingTrade ? 'bg-[#0088ff] justify-end' : 'bg-[#2a3142] border border-[#0088ff] justify-end'
                  }`}
                >
                  <span
                    className={`w-3.5 h-3.5 rounded-full transition-transform ${
                      pendingTrade ? 'bg-white' : 'bg-[#0088ff]'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Time + Investment Row */}
            <div className="grid grid-cols-2 gap-3 items-start pt-0.5">
              {/* Time Box */}
              <div className="relative">
                <span className="absolute -top-2 left-2.5 bg-[#1e2331] px-1 text-[11px] text-[#7c8599] z-10">
                  Time
                </span>
                <button
                  type="button"
                  onClick={openDepositPage}
                  className="w-full h-[42px] px-3 rounded-[6px] border border-[#434c63] hover:border-[#0088ff] flex items-center text-[15px] font-medium text-[#cbd5e1] tabular-nums transition-colors"
                >
                  {tradeTime}
                </button>
              </div>

              {/* Investment Box */}
              <div>
                <div className="relative h-[42px] px-2 rounded-[6px] border border-[#434c63] flex items-center justify-between gap-1">
                  <span className="absolute -top-2 left-2.5 bg-[#1e2331] px-1 text-[11px] text-[#7c8599] z-10">
                    Investment
                  </span>
                  <button
                    type="button"
                    onClick={openDepositPage}
                    aria-label="Decrease investment"
                    className="w-6 h-6 rounded-full bg-[#2e3547] hover:bg-[#3a4359] flex items-center justify-center text-white shrink-0"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-[15px] font-semibold text-white tabular-nums">
                    {investment} {investPercentMode ? '%' : '$'}
                  </span>
                  <button
                    type="button"
                    onClick={openDepositPage}
                    aria-label="Increase investment"
                    className="w-6 h-6 rounded-full bg-[#2e3547] hover:bg-[#3a4359] flex items-center justify-center text-white shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex justify-end mt-1">
                  <button
                    type="button"
                    onClick={openDepositPage}
                    className="text-[11px] font-bold text-[#0088ff] hover:underline uppercase tracking-wide"
                  >
                    SWITCH
                  </button>
                </div>
              </div>
            </div>

            {/* Payout dashed line */}
            <div className="flex items-end justify-between text-[13.5px] -mt-1">
              <span className="text-[#94a3b8]">Payout</span>
              <div className="flex-1 border-b border-dashed border-[#343c50] mx-2.5 mb-1" />
              <span className="font-bold text-white tabular-nums">{payoutAmount} $</span>
            </div>

            {/* Buy / Sell Buttons */}
            <div className="grid grid-cols-2 gap-3 pt-0.5">
              <button
                type="button"
                onClick={openDepositPage}
                className="h-12 px-4 rounded-[6px] bg-[#0cb559] hover:bg-[#0aa34f] active:scale-[0.99] text-white font-bold text-[16px] flex items-center justify-between transition-all shadow-sm"
              >
                <span>Buy</span>
                <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                  <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
              </button>

              <button
                type="button"
                onClick={openDepositPage}
                className="h-12 px-4 rounded-[6px] bg-[#ef5343] hover:bg-[#dc4435] active:scale-[0.99] text-white font-bold text-[16px] flex items-center justify-between transition-all shadow-sm"
              >
                <span>Sell</span>
                <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
                  <ArrowDown className="w-3.5 h-3.5 stroke-[2.5]" />
                </span>
              </button>
            </div>

            {showTimePicker && (
              <TimePickerPopover
                selectedTime={tradeTime}
                onSelectTime={setTradeTime}
                onClose={() => setShowTimePicker(false)}
              />
            )}
          </section>
        </div>
      )}

      {mainTab === 'help' && <HelpView onClose={() => setMainTab('chart')} />}

      {mainTab === 'tournaments' && (
        <TournamentsView onOpenDeposit={() => setShowDeposit(true)} />
      )}

      {mainTab === 'more' && (
        <MoreView
          trades={trades}
          onOpenDeposit={() => setShowDeposit(true)}
          onOpenPaymentsHistory={() => setShowHistory(true)}
          onClose={() => setMainTab('chart')}
        />
      )}

      {mainTab === 'messages' && (
        <NotificationsView
          unreadCount={unreadNotifications}
          onMarkAllRead={() => setUnreadNotifications(0)}
          onJoinTournament={() => setMainTab('tournaments')}
          onClose={() => setMainTab('chart')}
        />
      )}

      {/* Persistent Bottom 5-Tab Navigation Bar matching IMG_0167, IMG_0172, IMG_0173, IMG_0174 */}
      <nav
        aria-label="Primary navigation"
        className={`h-14 bg-[#191e29] border-t border-[#262d3f] grid grid-cols-5 items-center shrink-0 z-30 ${
          mainTab === 'chart' ? 'blur-[0.7px]' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => (mainTab === 'chart' ? openDepositPage() : setMainTab('chart'))}
          aria-label="Chart"
          className={`h-full flex items-center justify-center transition-colors ${
            mainTab === 'chart' ? 'text-white' : 'text-[#737c91] hover:text-[#cbd5e1]'
          }`}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill={mainTab === 'chart' ? 'currentColor' : 'none'}
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path
              d="M7 15l4-4 3 3 4-5"
              stroke={mainTab === 'chart' ? '#191e29' : 'currentColor'}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => setMainTab('help')}
          aria-label="Help"
          className={`h-full flex items-center justify-center transition-colors ${
            mainTab === 'help' ? 'text-white' : 'text-[#737c91] hover:text-[#cbd5e1]'
          }`}
        >
          <HelpCircle
            className={`w-5 h-5 ${mainTab === 'help' ? 'fill-white text-[#191e29]' : ''}`}
          />
        </button>

        <button
          type="button"
          onClick={openDepositPage}
          aria-label="Account and Deposit"
          className="h-full flex items-center justify-center transition-colors text-[#737c91] hover:text-[#cbd5e1]"
        >
          <User className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setMainTab('tournaments')}
          aria-label="Tournaments"
          className={`relative h-full flex items-center justify-center transition-colors ${
            mainTab === 'tournaments' ? 'text-white' : 'text-[#737c91] hover:text-[#cbd5e1]'
          }`}
        >
          <Trophy className={`w-5 h-5 ${mainTab === 'tournaments' ? 'fill-white' : ''}`} />
          <span className="absolute top-2 right-[22%] min-w-[16px] h-[16px] px-1 rounded-full bg-[#0088ff] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            5
          </span>
        </button>

        <button
          type="button"
          onClick={openDepositPage}
          aria-label="Messages and Deposit"
          className="relative h-full flex items-center justify-center transition-colors text-[#737c91] hover:text-[#cbd5e1]"
        >
          <MessageSquareMore className="w-5 h-5" />
          <span className="absolute top-2 right-[22%] min-w-[16px] h-[16px] px-1 rounded-full bg-[#0088ff] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            4
          </span>
        </button>
      </nav>

      {/* Modals */}
      {showPairModal && (
        <SelectTradePairModal
          pairs={pairs}
          selectedPairId={selectedPair.id}
          onSelectPair={(pair) => setSelectedPairId(pair.id)}
          onClose={() => setShowPairModal(false)}
        />
      )}

      {showHistory && (
        <PaymentHistoryModal
          records={history}
          onClose={() => setShowHistory(false)}
          onClearHistory={() => setHistory([])}
        />
      )}

      {showOpenTradesModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md bg-[#212633] border border-[#3a4256] rounded-t-2xl sm:rounded-xl p-5 text-white space-y-4">
            <div className="flex items-center justify-between border-b border-[#323a4f] pb-3">
              <h3 className="text-base font-bold">Active Trades ({trades.length})</h3>
              <button
                type="button"
                onClick={() => setShowOpenTradesModal(false)}
                className="w-8 h-8 flex items-center justify-center text-[#94a3b8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2 max-h-[50vh] overflow-y-auto text-xs">
              {trades.length === 0 ? (
                <p className="text-[#94a3b8]">No open trades right now. Tap Buy or Sell to start.</p>
              ) : (
                trades.map((t) => (
                  <div key={t.id} className="bg-[#293040] p-3 rounded-lg flex justify-between">
                    <div>
                      <div className="font-bold text-white">{t.pairSymbol}</div>
                      <div className="text-[#94a3b8]">
                        {t.direction.toUpperCase()} · ${t.amount} · Entry {t.entryPrice}
                      </div>
                    </div>
                    <span
                      className={`font-bold uppercase ${
                        t.status === 'won'
                          ? 'text-[#16c765]'
                          : t.status === 'lost'
                          ? 'text-[#ef5343]'
                          : 'text-[#0088ff]'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
