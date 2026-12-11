import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Check,
  ChevronDown,
  ChevronRight,
  Coins,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  Info,
  LayoutGrid,
  Link2,
  LogOut,
  MessageCircleQuestion,
  MessageSquare,
  Pencil,
  PieChart,
  Radio,
  RefreshCw,
  Rocket,
  Search,
  Send,
  Settings,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import {
  PairCategory,
  TOURNAMENTS,
  TRADE_PAIRS,
  TRADE_TIMES,
  TournamentItem,
  TradePair,
  TradeRecord,
} from '../data/tradingData';
import { PairFlags } from './TradingFlags';

/* 1. Account Switcher Dropdown (IMG_0168) */
interface AccountSwitcherPopoverProps {
  accountType: 'live' | 'demo';
  liveBalance: number;
  demoBalance: number;
  currency: 'USD' | 'EUR' | 'BDT';
  hideBalances: boolean;
  dailyLimit: number | null;
  onToggleHideBalances: () => void;
  onSelectAccount: (type: 'live' | 'demo') => void;
  onCycleCurrency: () => void;
  onSetDailyLimit: (limit: number | null) => void;
  onResetDemoBalance: () => void;
  onEditDemoBalance: (val: number) => void;
  onClose: () => void;
}

export const AccountSwitcherPopover: React.FC<AccountSwitcherPopoverProps> = ({
  accountType,
  liveBalance,
  demoBalance,
  currency,
  hideBalances,
  dailyLimit,
  onToggleHideBalances,
  onSelectAccount,
  onCycleCurrency,
  onSetDailyLimit,
  onResetDemoBalance,
  onEditDemoBalance,
  onClose,
}) => {
  const [editingLimit, setEditingLimit] = useState(false);
  const [limitDraft, setLimitDraft] = useState(dailyLimit ? String(dailyLimit) : '500');
  const [editingDemo, setEditingDemo] = useState(false);
  const [demoDraft, setDemoDraft] = useState(String(demoBalance));

  const formatMoney = (val: number) => {
    if (hideBalances) return '••••••';
    const symbol = currency === 'EUR' ? '€' : currency === 'BDT' ? '৳' : '$';
    const converted = currency === 'BDT' ? val * 122 : currency === 'EUR' ? val * 0.92 : val;
    return `${symbol}${converted.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
      <div className="absolute top-[52px] left-2.5 z-50 w-[290px] bg-[#1e2331] border border-[#2f374b] rounded-[8px] p-3.5 text-white shadow-2xl space-y-3.5">
        {/* STANDARD +0% profit + Eye icon */}
        <div className="flex items-stretch gap-2">
          <div className="flex-1 bg-[#282e3e] rounded-[6px] px-3 py-2 flex items-center gap-2.5">
            <Send className="w-4 h-4 text-[#10b981] -rotate-12 shrink-0" />
            <div>
              <div className="text-[10.5px] font-semibold text-[#94a3b8] uppercase tracking-wider leading-tight">
                STANDARD:
              </div>
              <div className="text-[13.5px] font-bold text-white leading-tight">+0% profit</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleHideBalances}
            aria-label={hideBalances ? 'Show balances' : 'Hide balances'}
            className="w-12 bg-[#282e3e] hover:bg-[#31384c] rounded-[6px] flex items-center justify-center text-white transition-colors"
          >
            {hideBalances ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        {/* Email & ID */}
        <div className="space-y-0.5">
          <div className="text-[14.5px] font-medium underline underline-offset-4 text-white">
            securityallmail@gmail.com
          </div>
          <div className="text-[12.5px] text-[#6e778d] tabular-nums">ID: 97270836</div>
        </div>

        {/* Currency: USD CHANGE */}
        <div className="flex items-center gap-2.5 pb-1">
          <span className="text-[14px] text-[#94a3b8]">
            Currency: <strong className="text-white font-semibold">{currency}</strong>
          </span>
          <button
            type="button"
            onClick={onCycleCurrency}
            className="bg-[#0088ff] hover:bg-[#0077e6] text-white text-[11px] font-bold uppercase px-2.5 py-1 rounded-[4px] transition-colors"
          >
            CHANGE
          </button>
        </div>

        <div className="border-t border-[#2c3346] pt-3 space-y-3.5">
          {/* Live Account Radio */}
          <div className="space-y-1.5">
            <button
              type="button"
              onClick={() => {
                onSelectAccount('live');
                onClose();
              }}
              className="w-full flex items-start gap-3 text-left"
            >
              <span
                className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  accountType === 'live' ? 'border-white' : 'border-[#64748b]'
                }`}
              >
                {accountType === 'live' && <span className="w-2.5 h-2.5 rounded-full bg-white" />}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[14.5px] font-medium text-white">Live Account</div>
                <div className="text-[15.5px] font-bold text-white tabular-nums mt-0.5">
                  {formatMoney(liveBalance)}
                </div>
              </div>
            </button>

            <div className="pl-8 space-y-1">
              <div className="text-[12.5px] text-[#6e778d]">
                {dailyLimit
                  ? `Daily loss limit: $${dailyLimit.toFixed(2)}`
                  : 'The daily limit is not set'}
              </div>
              {editingLimit ? (
                <div className="flex items-center gap-1.5 pt-1">
                  <input
                    type="number"
                    value={limitDraft}
                    onChange={(e) => setLimitDraft(e.target.value)}
                    className="w-24 px-2 py-1 rounded bg-[#151a26] border border-[#3a4358] text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = Number.parseFloat(limitDraft);
                      onSetDailyLimit(Number.isFinite(val) && val > 0 ? val : null);
                      setEditingLimit(false);
                    }}
                    className="px-2 py-1 rounded bg-[#0cb559] text-white text-[11px] font-semibold"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingLimit(true)}
                  className="text-[11px] font-bold text-[#0088ff] hover:underline uppercase tracking-wide"
                >
                  SET LIMIT
                </button>
              )}
            </div>
          </div>

          <div className="border-t border-[#2c3346] pt-3">
            {/* Demo Account Radio */}
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onSelectAccount('demo');
                  onClose();
                }}
                className="flex items-start gap-3 text-left flex-1 min-w-0"
              >
                <span
                  className={`mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    accountType === 'demo' ? 'border-white' : 'border-[#64748b]'
                  }`}
                >
                  {accountType === 'demo' && <span className="w-2.5 h-2.5 rounded-full bg-white" />}
                </span>
                <div>
                  <div className="text-[14.5px] font-medium text-white">Demo Account</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[15.5px] font-bold text-white tabular-nums">
                      {formatMoney(demoBalance)}
                    </span>
                  </div>
                </div>
              </button>

              <div className="flex items-center gap-2 pt-1 shrink-0">
                <button
                  type="button"
                  onClick={onResetDemoBalance}
                  aria-label="Reset demo balance to $10,000"
                  className="text-[#cbd5e1] hover:text-white p-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoDraft(String(demoBalance));
                    setEditingDemo((prev) => !prev);
                  }}
                  aria-label="Edit demo balance"
                  className="text-[#6e778d] hover:text-white p-1"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {editingDemo && (
              <div className="pl-8 flex items-center gap-1.5 mt-2">
                <input
                  type="number"
                  value={demoDraft}
                  onChange={(e) => setDemoDraft(e.target.value)}
                  className="w-28 px-2 py-1 rounded bg-[#151a26] border border-[#3a4358] text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const val = Number.parseFloat(demoDraft);
                    if (Number.isFinite(val) && val >= 0) onEditDemoBalance(val);
                    setEditingDemo(false);
                  }}
                  className="px-2 py-1 rounded bg-[#0cb559] text-white text-[11px] font-semibold"
                >
                  Update
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

/* 2. Notifications Screen (IMG_0169) */
export const NotificationsView: React.FC<{
  unreadCount: number;
  onMarkAllRead: () => void;
  onJoinTournament: () => void;
  onClose: () => void;
}> = ({ unreadCount, onMarkAllRead, onJoinTournament, onClose }) => {
  return (
    <div className="min-h-screen bg-[#1c212e] text-white">
      <div className="max-w-xl mx-auto px-4 py-4">
        <header className="flex items-center justify-between pb-4">
          <h1 className="text-[20px] font-bold tracking-tight">Notifications</h1>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onMarkAllRead}
              className="text-[12px] font-bold text-[#0088ff] hover:underline uppercase tracking-wide"
            >
              MARK ALL AS READ
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="w-8 h-8 flex items-center justify-center text-[#94a3b8] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        <div className="relative pl-12 pt-2 space-y-6">
          <div className="absolute left-4 top-6 bottom-6 w-px bg-[#2c3447]" />

          {/* Notification Item 1 */}
          <div className="relative space-y-3">
            <span className="absolute -left-12 top-0 w-8 h-8 rounded-full bg-[#382e26] border border-[#544028] flex items-center justify-center text-[#f59e0b]">
              <AlertTriangle className="w-4 h-4" />
            </span>

            <div className="flex items-center justify-between">
              <span className="text-[13px] text-[#7c8599]">an hour ago</span>
              {unreadCount > 0 && <span className="w-2 h-2 rounded-full bg-[#ef4444]" />}
            </div>

            <div className="rounded-[10px] overflow-hidden border border-[#2d364a]">
              <img
                src="/assets/banners/notif-trader-2026.png"
                alt="Trader of the Year 2026"
                className="w-full h-auto block"
                draggable={false}
              />
            </div>

            <div className="space-y-2.5 text-[15px] leading-relaxed">
              <p className="font-bold text-white flex items-center gap-1.5">
                <span>🏆 Trader of the Year 2026 is still on!</span>
              </p>
              <p className="text-[#cbd5e1]">
                There&apos;s still time to join and compete for a share of the{' '}
                <strong className="text-white">$300,000 prize pool.</strong>
              </p>
              <button
                type="button"
                onClick={onJoinTournament}
                className="text-left block text-[#e2e8f0] hover:underline"
              >
                <span className="inline-flex items-center gap-1 text-[#0088ff] font-medium">
                  <Link2 className="w-4 h-4 inline shrink-0" />
                  <span>Join Trader of the Year</span>
                </span>{' '}
                — tournament ends January 2.
              </button>
              <div className="text-[12.5px] text-[#7c8599] tabular-nums">10/12/2026 15:44</div>
            </div>
          </div>

          {/* Empty end marker */}
          <div className="relative pt-2 pb-4">
            <span className="absolute -left-12 top-1 w-8 h-8 rounded-full bg-[#1e3150] border border-[#29436d] flex items-center justify-center text-[#0088ff]">
              <Sparkles className="w-4 h-4" />
            </span>
            <p className="text-center text-[13.5px] text-[#7c8599] pt-2">No more notifications</p>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 3. Select Trade Pair Modal (IMG_0171) */
export const SelectTradePairModal: React.FC<{
  pairs?: TradePair[];
  selectedPairId: string;
  onSelectPair: (pair: TradePair) => void;
  onClose: () => void;
}> = ({ pairs = TRADE_PAIRS, selectedPairId, onSelectPair, onClose }) => {
  const [category, setCategory] = useState<PairCategory>('CURRENCIES');
  const [search, setSearch] = useState('');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortBy, setSortBy] = useState<'Name' | 'Profit'>('Name');

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pairs.filter((p) => {
      if (onlyFavorites && !favorites.includes(p.id)) return false;
      if (!onlyFavorites && p.category !== category) return false;
      if (q && !p.symbol.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => (sortBy === 'Profit' ? b.profit1m - a.profit1m : 0));
  }, [pairs, category, search, onlyFavorites, favorites, sortBy]);

  const categories: PairCategory[] = ['CURRENCIES', 'CRYPTO', 'COMMODITIES', 'STOCKS'];

  return (
    <div className="fixed inset-0 z-50 bg-[#1a1e29] text-white flex flex-col">
      <div className="max-w-xl w-full mx-auto flex-1 flex flex-col overflow-hidden px-4 pt-4">
        <header className="flex items-center justify-between pb-3.5">
          <h2 className="text-[20px] font-bold tracking-tight">Select trade pair</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close select trade pair"
            className="w-8 h-8 flex items-center justify-center text-[#94a3b8] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-3 no-scrollbar">
          {categories.map((cat) => {
            const active = !onlyFavorites && category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setOnlyFavorites(false);
                  setCategory(cat);
                }}
                className={`px-3 py-1.5 rounded-[5px] text-[12px] font-bold uppercase whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0088ff] text-white'
                    : 'text-[#e2e8f0] hover:bg-[#252b3b]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Favorites + Search */}
        <div className="flex items-center gap-2.5 pb-3.5">
          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={`h-10 px-3 rounded-[6px] border flex items-center gap-2 text-[13px] font-semibold shrink-0 transition-colors ${
              onlyFavorites
                ? 'bg-[#2a3142] border-[#f59e0b] text-[#f59e0b]'
                : 'bg-[#212633] border-[#323a4f] text-[#94a3b8]'
            }`}
          >
            <Star className="w-4 h-4 fill-current" />
            <span className="tabular-nums">{favorites.length}</span>
          </button>

          <div className="flex-1 h-10 bg-[#212633] border border-[#323a4f] rounded-[6px] px-3 flex items-center gap-2">
            <Search className="w-4 h-4 text-[#94a3b8] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent text-[14px] text-white placeholder:text-[#6e778d] focus:outline-none"
            />
          </div>
        </div>

        {/* Sort row */}
        <div className="pb-2">
          <button
            type="button"
            onClick={() => setSortBy((prev) => (prev === 'Name' ? 'Profit' : 'Name'))}
            className="text-[13px] text-[#94a3b8] inline-flex items-center gap-1"
          >
            <span>Sort by:</span>
            <span className="text-white border-b border-dashed border-[#64748b] pb-0.5">
              {sortBy}
            </span>
            <span className="text-[10px]">▾</span>
          </button>
        </div>

        {/* Pair Rows */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#232938] pb-6">
          {filtered.map((pair) => {
            const isSelected = pair.id === selectedPairId;
            const isFav = favorites.includes(pair.id);
            const isDown = pair.changePercent < 0;

            return (
              <div
                key={pair.id}
                className="py-3 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => toggleFavorite(pair.id)}
                    aria-label={`Favorite ${pair.symbol}`}
                    className={`p-1 shrink-0 ${isFav ? 'text-[#f59e0b]' : 'text-[#d97706]'}`}
                  >
                    <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onSelectPair(pair);
                      onClose();
                    }}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                  >
                    <PairFlags flagA={pair.flagA} flagB={pair.flagB} size={22} />
                    <div className="min-w-0">
                      <div
                        className={`text-[15px] font-bold truncate ${
                          isSelected ? 'text-[#7b8498]' : 'text-white'
                        }`}
                      >
                        {pair.symbol}
                      </div>
                      <div className="text-[12px] text-[#7b8498] tabular-nums mt-0.5">
                        Profit 1+ min <span className="text-[#f59e0b] font-semibold">{pair.profit1m}%</span>
                        <span className="ml-2">
                          5+ min <span className="text-[#f59e0b] font-semibold">{pair.profit5m}%</span>
                        </span>
                      </div>
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onSelectPair(pair);
                    onClose();
                  }}
                  className="flex items-center gap-3 shrink-0"
                >
                  {isSelected && (
                    <span className="w-6 h-6 rounded-full bg-[#2e3547] flex items-center justify-center text-[#94a3b8]">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <span
                    className={`inline-flex items-center gap-1.5 text-[14px] font-semibold tabular-nums ${
                      isDown ? 'text-[#ef5343]' : 'text-[#16c765]'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[#1a1e29] ${
                        isDown ? 'bg-[#ef5343]' : 'bg-[#16c765]'
                      }`}
                    >
                      {isDown ? <ArrowDown className="w-2.5 h-2.5 stroke-[3]" /> : <ArrowUp className="w-2.5 h-2.5 stroke-[3]" />}
                    </span>
                    <span>
                      {pair.changePercent > 0 ? `+${pair.changePercent}%` : `${pair.changePercent}%`}
                    </span>
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* 4. Time Picker Popover (IMG_0175) */
export const TimePickerPopover: React.FC<{
  selectedTime: string;
  onSelectTime: (time: string) => void;
  onClose: () => void;
}> = ({ selectedTime, onSelectTime, onClose }) => {
  const [tab, setTab] = useState<'TIMER' | 'TIME'>('TIME');
  const [manualInput, setManualInput] = useState(selectedTime);
  const [isManual, setIsManual] = useState(false);

  const timerPresets = ['00:01', '00:02', '00:03', '00:05', '00:10', '00:15', '00:30', '01:00', '02:00'];
  const items = tab === 'TIME' ? TRADE_TIMES : timerPresets;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} aria-hidden="true" />
      <div className="absolute bottom-[198px] left-3 z-50 w-[238px] bg-[#282e3d] border border-[#3a4256] rounded-[10px] p-3 text-white shadow-2xl space-y-2.5">
        <div className="grid grid-cols-2 bg-[#343b4d] rounded-[6px] p-0.5">
          <button
            type="button"
            onClick={() => setTab('TIMER')}
            className={`py-1.5 rounded-[5px] text-[12px] font-bold uppercase transition-colors ${
              tab === 'TIMER' ? 'bg-[#0088ff] text-white' : 'text-[#cbd5e1]'
            }`}
          >
            TIMER
          </button>
          <button
            type="button"
            onClick={() => setTab('TIME')}
            className={`py-1.5 rounded-[5px] text-[12px] font-bold uppercase transition-colors ${
              tab === 'TIME' ? 'bg-[#0088ff] text-white' : 'text-[#cbd5e1]'
            }`}
          >
            TIME
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {items.map((item) => {
            const active = item === selectedTime;
            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  onSelectTime(item);
                  onClose();
                }}
                className={`h-9 rounded-[6px] text-[13px] font-medium tabular-nums transition-colors ${
                  active
                    ? 'bg-[#0088ff] text-white font-semibold'
                    : 'bg-[#363d4f] hover:bg-[#414a60] text-[#e2e8f0]'
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>

        {isManual ? (
          <div className="flex gap-1.5">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="HH:MM"
              className="flex-1 h-9 px-2.5 rounded-[6px] bg-[#1e2331] border border-[#434d66] text-xs text-white tabular-nums focus:outline-none focus:border-[#0088ff]"
            />
            <button
              type="button"
              onClick={() => {
                if (manualInput.trim()) onSelectTime(manualInput.trim());
                onClose();
              }}
              className="px-3 h-9 rounded-[6px] bg-[#0088ff] text-white text-xs font-semibold"
            >
              OK
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setIsManual(true)}
            className="w-full h-9 rounded-[6px] bg-[#363d4f] hover:bg-[#414a60] text-[13px] font-medium text-white transition-colors"
          >
            Set manually
          </button>
        )}
      </div>
    </>
  );
};

/* 5. Help View (IMG_0172) */
export const HelpView: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [section, setSection] = useState<'main' | 'faq' | 'tutorials' | 'support'>('main');
  const [supportMsg, setSupportMsg] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <div className="flex-1 bg-[#1e2331] text-white overflow-y-auto px-5 py-4 pb-20">
      <div className="max-w-md mx-auto">
        <header className="flex items-center justify-between pb-6">
          <h1 className="text-[20px] font-bold tracking-tight">Help</h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Help"
            className="w-8 h-8 flex items-center justify-center text-[#94a3b8] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {section === 'main' && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setSection('faq')}
              className="w-full py-7 flex flex-col items-center text-center border-b border-[#2e3547] hover:bg-[#232939] rounded-lg transition-colors"
            >
              <LayoutGrid className="w-7 h-7 text-[#0088ff] fill-[#0088ff] mb-3" />
              <div className="text-[17px] font-bold text-white">FAQ</div>
              <div className="text-[14px] text-[#6e778d] mt-1">Open the database</div>
            </button>

            <button
              type="button"
              onClick={() => setSection('tutorials')}
              className="w-full py-7 flex flex-col items-center text-center border-b border-[#2e3547] hover:bg-[#232939] rounded-lg transition-colors"
            >
              <GraduationCap className="w-8 h-8 text-[#0088ff] fill-[#0088ff] mb-3" />
              <div className="text-[17px] font-bold text-white">Tutorials</div>
              <div className="text-[14px] text-[#6e778d] mt-1">Use the hints</div>
            </button>

            <div className="pt-8">
              <div className="bg-[#232939] border border-[#2c3346] rounded-[10px] px-6 py-8 flex flex-col items-center text-center">
                <div className="w-9 h-9 rounded-full bg-[#b91c4a]/20 flex items-center justify-center text-[#e11d48] mb-3">
                  <MessageCircleQuestion className="w-6 h-6" />
                </div>
                <p className="text-[15.5px] text-white leading-snug max-w-[230px]">
                  Didn&apos;t find an answer to your question?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setSection('support');
                  }}
                  className="mt-2 text-[15.5px] font-semibold text-[#0088ff] hover:underline"
                >
                  Contact support
                </button>
              </div>
            </div>
          </div>
        )}

        {section === 'faq' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setSection('main')}
              className="text-xs font-semibold text-[#0088ff] hover:underline"
            >
              ← Back to Help
            </button>
            <div className="bg-[#262c3d] rounded-[10px] p-4 space-y-3 text-sm">
              <div>
                <h3 className="font-semibold text-white">How do deposits work?</h3>
                <p className="text-xs text-[#94a3b8] mt-1">
                  Tap the green Deposit button, choose Binance Pay, Bybit Pay, KuCoin Pay, or USDT/USDC, enter your amount, and complete checkout.
                </p>
              </div>
              <div className="border-t border-[#323a4f] pt-3">
                <h3 className="font-semibold text-white">How do I switch between Live and Demo?</h3>
                <p className="text-xs text-[#94a3b8] mt-1">
                  Tap your balance pill in the top-left bar to toggle between Live Account and Demo Account ($10,000.00).
                </p>
              </div>
            </div>
          </div>
        )}

        {section === 'tutorials' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setSection('main')}
              className="text-xs font-semibold text-[#0088ff] hover:underline"
            >
              ← Back to Help
            </button>
            <div className="bg-[#262c3d] rounded-[10px] p-4 space-y-2.5 text-xs text-[#cbd5e1]">
              <p>1. Choose an asset pair (e.g. USD/DZD OTC) and expiration time.</p>
              <p>2. Set your investment amount using the - / + controls.</p>
              <p>3. Tap Buy (higher) or Sell (lower) to open a live position.</p>
            </div>
          </div>
        )}

        {section === 'support' && (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setSection('main')}
              className="text-xs font-semibold text-[#0088ff] hover:underline"
            >
              ← Back to Help
            </button>
            {sent ? (
              <div className="bg-[#18382e] border border-[#235243] rounded-[10px] p-4 text-sm text-white">
                Support ticket submitted. Our team will reply shortly.
              </div>
            ) : (
              <div className="bg-[#262c3d] rounded-[10px] p-4 space-y-3">
                <textarea
                  rows={4}
                  value={supportMsg}
                  onChange={(e) => setSupportMsg(e.target.value)}
                  placeholder="Describe your question or deposit ID..."
                  className="w-full p-3 rounded-lg bg-[#1b202d] border border-[#363e54] text-sm text-white focus:outline-none focus:border-[#0088ff]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (supportMsg.trim()) setSent(true);
                  }}
                  className="w-full h-11 rounded-lg bg-[#0088ff] text-white text-sm font-semibold"
                >
                  Send Message
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

/* 6. Tournaments View (IMG_0173) */
export const TournamentsView: React.FC<{
  onOpenDeposit: () => void;
}> = ({ onOpenDeposit }) => {
  const [tab, setTab] = useState<'active' | 'completed'>('active');
  const [showPromoBanner, setShowPromoBanner] = useState(true);
  const [selectedTournament, setSelectedTournament] = useState<TournamentItem | null>(null);
  const [joinedIds, setJoinedIds] = useState<string[]>([]);

  const visibleTournaments = TOURNAMENTS.filter((t) => t.status === tab);

  return (
    <div className="flex-1 bg-[#1b202d] text-white overflow-y-auto px-4 pt-3 pb-20">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Top Green 50% Bonus Promo Pill Strip matching IMG_0173 */}
        {showPromoBanner && (
          <div className="bg-gradient-to-r from-[#0ea657] via-[#13bc65] to-[#0ca154] rounded-full px-3 py-1.5 flex items-center justify-between gap-2 shadow-sm">
            <button
              type="button"
              onClick={onOpenDeposit}
              className="flex items-center gap-2 min-w-0 flex-1 text-left"
            >
              <Rocket className="w-4 h-4 text-white shrink-0" />
              <span className="text-[12.5px] font-medium text-white truncate">
                Get a <strong className="font-bold">50% bonus</strong> on your deposit!
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#1e293b]/80 text-white text-[11px] font-bold shrink-0">
                50%
              </span>
            </button>
            <button
              type="button"
              onClick={() => setShowPromoBanner(false)}
              aria-label="Dismiss promo banner"
              className="text-white/90 hover:text-white p-0.5 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <h1 className="text-[20px] font-bold tracking-tight">Tournaments</h1>

        {/* Tabs: ACTIVE 5 | COMPLETED */}
        <div className="grid grid-cols-2 border-b border-[#2c3346]">
          <button
            type="button"
            onClick={() => setTab('active')}
            className={`pb-2.5 flex items-center justify-center gap-2 text-[13.5px] font-bold uppercase tracking-wide border-b-2 transition-colors ${
              tab === 'active'
                ? 'border-[#0088ff] text-[#0088ff]'
                : 'border-transparent text-[#6e778d]'
            }`}
          >
            <span>ACTIVE</span>
            <span className="px-1.5 py-0.5 rounded-full bg-[#0088ff] text-white text-[11px] font-bold tabular-nums">
              5
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab('completed')}
            className={`pb-2.5 flex items-center justify-center text-[13.5px] font-bold uppercase tracking-wide border-b-2 transition-colors ${
              tab === 'completed'
                ? 'border-[#0088ff] text-[#0088ff]'
                : 'border-transparent text-[#6e778d]'
            }`}
          >
            COMPLETED
          </button>
        </div>

        {/* Section divider header */}
        <div className="flex items-center gap-3 pt-1">
          <div className="flex-1 h-px bg-[#2b3245]" />
          <span className="text-[15.5px] font-semibold text-white whitespace-nowrap">
            {tab === 'active'
              ? `Available for participation (${visibleTournaments.length})`
              : `Completed (${visibleTournaments.length})`}
          </span>
          <div className="flex-1 h-px bg-[#2b3245]" />
        </div>

        {/* Tournament Cards */}
        <div className="space-y-4">
          {visibleTournaments.map((item) => {
            const isJoined = joinedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="bg-[#2c3344] rounded-[10px] overflow-hidden border border-[#353d52] shadow-md"
              >
                {item.bannerImage ? (
                  <img
                    src={item.bannerImage}
                    alt={item.title}
                    className="w-full h-auto block"
                    draggable={false}
                  />
                ) : (
                  <div
                    className={`bg-gradient-to-br ${item.gradientClass} px-4 py-5 flex flex-col justify-between min-h-[132px]`}
                  >
                    <div>
                      <span className="inline-block px-2.5 py-1 rounded-[5px] bg-[#0088ff] text-white text-[11px] font-bold uppercase">
                        {item.status === 'active' ? 'ACTIVE NOW' : 'FINISHED'}
                      </span>
                    </div>
                    <div className="flex items-end justify-between gap-2 pt-6">
                      <h2 className="text-[18px] font-bold text-white">{item.title}</h2>
                      <div className="text-right shrink-0">
                        <div className="text-[10px] font-semibold text-[#cbd5e1] uppercase">
                          PRIZE POOL
                        </div>
                        <div className="text-[18px] font-bold text-[#16c765] tabular-nums">
                          {item.prizePool}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="p-4 space-y-3.5">
                  <div className="grid grid-cols-2 divide-x divide-[#3f485e] text-center">
                    <div>
                      <div className="text-[17px] font-bold text-white tabular-nums">
                        {item.entryFee}
                      </div>
                      <div className="text-[12.5px] text-[#8d96ab] mt-0.5">Entry fee</div>
                    </div>
                    <div>
                      <div className="text-[17px] font-bold text-white">{item.duration}</div>
                      <div className="text-[12.5px] text-[#8d96ab] mt-0.5">Duration</div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedTournament(item)}
                    className="w-full h-11 rounded-[8px] bg-[#454c5e] hover:bg-[#51596e] text-white font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>{isJoined ? 'Joined' : 'Details'}</span>
                    <Info className="w-4 h-4 fill-white text-[#454c5e]" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Tournament Details Modal */}
      {selectedTournament && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md bg-[#212633] border border-[#3a4256] rounded-t-2xl sm:rounded-xl p-5 text-white space-y-4">
            <div className="flex items-center justify-between border-b border-[#323a4f] pb-3">
              <h3 className="text-lg font-bold">{selectedTournament.title}</h3>
              <button
                type="button"
                onClick={() => setSelectedTournament(null)}
                className="w-8 h-8 flex items-center justify-center text-[#94a3b8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-[#282e3d] p-3 rounded-lg">
                <div className="text-xs text-[#94a3b8]">Prize Pool</div>
                <div className="text-base font-bold text-[#16c765]">{selectedTournament.prizePool}</div>
              </div>
              <div className="bg-[#282e3d] p-3 rounded-lg">
                <div className="text-xs text-[#94a3b8]">Entry Fee</div>
                <div className="text-base font-bold text-white">{selectedTournament.entryFee}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setJoinedIds((prev) =>
                  prev.includes(selectedTournament.id) ? prev : [...prev, selectedTournament.id]
                );
                setSelectedTournament(null);
              }}
              className="w-full h-11 rounded-lg bg-[#0cb559] hover:bg-[#0aa34f] text-white font-semibold text-sm"
            >
              {joinedIds.includes(selectedTournament.id) ? 'Already Participating' : 'Participate Now'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* 7. More View (IMG_0174) */
export const MoreView: React.FC<{
  trades: TradeRecord[];
  onOpenDeposit: () => void;
  onOpenPaymentsHistory: () => void;
  onClose: () => void;
}> = ({ trades, onOpenDeposit, onOpenPaymentsHistory, onClose }) => {
  const [subModal, setSubModal] = useState<
    null | 'market' | 'analytics' | 'top' | 'signals' | 'withdrawal' | 'trades' | 'settings'
  >(null);
  const [withdrawAmount, setWithdrawAmount] = useState('50');
  const [withdrawDone, setWithdrawDone] = useState(false);

  return (
    <div className="flex-1 bg-[#1e2331] text-white overflow-y-auto px-4 pt-4 pb-20">
      <div className="max-w-xl mx-auto space-y-5">
        <header className="flex items-center justify-between">
          <h1 className="text-[20px] font-bold tracking-tight">More</h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close More menu"
            className="w-8 h-8 flex items-center justify-center text-[#94a3b8] hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* 4 Rounded Feature Cards matching IMG_0174 */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => setSubModal('market')}
            className="w-full bg-[#293040] hover:bg-[#31394c] rounded-[8px] px-4 py-3.5 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-3">
              <Coins className="w-5 h-5 text-white" />
              <span className="text-[15.5px] font-semibold">Market</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-5 h-5 rounded-full bg-[#0088ff] text-white text-[11px] font-bold flex items-center justify-center">
                4
              </span>
              <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => setSubModal('analytics')}
            className="w-full bg-[#293040] hover:bg-[#31394c] rounded-[8px] px-4 py-3.5 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-3">
              <PieChart className="w-5 h-5 text-white" />
              <span className="text-[15.5px] font-semibold">Analytics</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
          </button>

          <button
            type="button"
            onClick={() => setSubModal('top')}
            className="w-full bg-[#293040] hover:bg-[#31394c] rounded-[8px] px-4 py-3.5 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-3">
              <BarChart3 className="w-5 h-5 text-white" />
              <span className="text-[15.5px] font-semibold">TOP</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
          </button>

          <button
            type="button"
            onClick={() => setSubModal('signals')}
            className="w-full bg-[#293040] hover:bg-[#31394c] rounded-[8px] px-4 py-3.5 flex items-center justify-between transition-colors"
          >
            <div className="flex items-center gap-3">
              <Radio className="w-5 h-5 text-white" />
              <span className="text-[15.5px] font-semibold">Signals</span>
            </div>
            <ChevronRight className="w-4 h-4 text-[#94a3b8]" />
          </button>
        </div>

        {/* Text Action Links */}
        <div className="pl-3 space-y-4 pt-1 text-[16px]">
          <button
            type="button"
            onClick={onOpenDeposit}
            className="block w-full text-left text-white hover:text-[#22c55e] transition-colors"
          >
            Deposit
          </button>
          <button
            type="button"
            onClick={() => {
              setWithdrawDone(false);
              setSubModal('withdrawal');
            }}
            className="block w-full text-left text-white hover:text-[#cbd5e1] transition-colors"
          >
            Withdrawal
          </button>
          <button
            type="button"
            onClick={onOpenPaymentsHistory}
            className="block w-full text-left text-white hover:text-[#cbd5e1] transition-colors"
          >
            Payments
          </button>
          <button
            type="button"
            onClick={() => setSubModal('trades')}
            className="block w-full text-left text-white hover:text-[#cbd5e1] transition-colors"
          >
            Trades
          </button>
        </div>

        <div className="border-t border-[#2c3346] pt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSubModal('settings')}
            className="inline-flex items-center gap-2.5 text-[#0088ff] text-[15.5px] font-medium"
          >
            <Settings className="w-5 h-5" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-[#ef5343] text-[15.5px] font-medium"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>

        {/* Bottom Install App + Join Us Buttons */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={() => setSubModal('market')}
            className="h-11 rounded-[6px] bg-[#21314a] hover:bg-[#283c5c] text-[#93c5fd] text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.46 11.46 0 0 0-8.94 0L5.65 5.67c-.19-.29-.55-.38-.84-.22-.3.16-.42.54-.26.85l1.84 3.18C4.83 10.65 3.63 12.66 3.5 15h17c-.13-2.34-1.33-4.35-2.9-5.52zM9 13c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm6 0c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z" />
            </svg>
            <span>Install App</span>
          </button>

          <button
            type="button"
            onClick={() => setSubModal('signals')}
            className="h-11 rounded-[6px] bg-[#21314a] hover:bg-[#283c5c] text-[#93c5fd] text-[14px] font-semibold flex items-center justify-center gap-2 transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Join Us</span>
          </button>
        </div>
      </div>

      {/* Sub-Modals for More Actions */}
      {subModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-md bg-[#212633] border border-[#3a4256] rounded-t-2xl sm:rounded-xl p-5 text-white space-y-4">
            <div className="flex items-center justify-between border-b border-[#323a4f] pb-3">
              <h3 className="text-base font-bold capitalize">{subModal}</h3>
              <button
                type="button"
                onClick={() => setSubModal(null)}
                className="w-8 h-8 flex items-center justify-center text-[#94a3b8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {subModal === 'market' && (
              <div className="space-y-2.5 text-sm">
                <div className="bg-[#293040] p-3 rounded-lg flex items-center justify-between">
                  <span>Cashback 10%</span>
                  <span className="text-[#0cb559] font-bold">Active</span>
                </div>
                <div className="bg-[#293040] p-3 rounded-lg flex items-center justify-between">
                  <span>Risk-Free Trade $10</span>
                  <span className="text-[#0088ff] font-bold">Available</span>
                </div>
              </div>
            )}

            {subModal === 'analytics' && (
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-[#293040] p-3 rounded-lg">
                  <div className="text-xs text-[#94a3b8]">Total Trades</div>
                  <div className="text-lg font-bold tabular-nums">{trades.length}</div>
                </div>
                <div className="bg-[#293040] p-3 rounded-lg">
                  <div className="text-xs text-[#94a3b8]">Win Rate</div>
                  <div className="text-lg font-bold text-[#16c765] tabular-nums">
                    {trades.length === 0
                      ? '0%'
                      : `${Math.round(
                          (trades.filter((t) => t.status === 'won').length / trades.length) * 100
                        )}%`}
                  </div>
                </div>
              </div>
            )}

            {subModal === 'top' && (
              <div className="space-y-2 text-sm">
                {[
                  { rank: 1, name: 'Trader #88412', profit: '+$42,180.00' },
                  { rank: 2, name: 'Trader #39104', profit: '+$31,640.00' },
                  { rank: 3, name: 'Trader #71029', profit: '+$24,910.00' },
                ].map((r) => (
                  <div key={r.rank} className="bg-[#293040] p-3 rounded-lg flex justify-between">
                    <span>
                      #{r.rank} · {r.name}
                    </span>
                    <span className="text-[#16c765] font-bold tabular-nums">{r.profit}</span>
                  </div>
                ))}
              </div>
            )}

            {subModal === 'signals' && (
              <div className="space-y-2 text-sm">
                <div className="bg-[#293040] p-3 rounded-lg flex justify-between">
                  <span>USD/DZD (OTC)</span>
                  <span className="text-[#16c765] font-bold">BUY · 1m</span>
                </div>
                <div className="bg-[#293040] p-3 rounded-lg flex justify-between">
                  <span>EUR/JPY</span>
                  <span className="text-[#ef5343] font-bold">SELL · 5m</span>
                </div>
              </div>
            )}

            {subModal === 'withdrawal' && (
              <div className="space-y-3 text-sm">
                {withdrawDone ? (
                  <p className="text-[#16c765]">
                    Withdrawal request for ${withdrawAmount} submitted.
                  </p>
                ) : (
                  <>
                    <input
                      type="number"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      className="w-full h-11 px-3 rounded-lg bg-[#181d29] border border-[#363e54] text-white"
                      placeholder="Amount USD"
                    />
                    <button
                      type="button"
                      onClick={() => setWithdrawDone(true)}
                      className="w-full h-11 rounded-lg bg-[#0088ff] font-semibold"
                    >
                      Request Withdrawal
                    </button>
                  </>
                )}
              </div>
            )}

            {subModal === 'trades' && (
              <div className="space-y-2 max-h-[50vh] overflow-y-auto text-xs">
                {trades.length === 0 ? (
                  <p className="text-[#94a3b8]">No trades placed yet. Use Buy or Sell on the chart.</p>
                ) : (
                  trades.map((t) => (
                    <div key={t.id} className="bg-[#293040] p-3 rounded-lg flex justify-between">
                      <div>
                        <div className="font-bold text-white">{t.pairSymbol}</div>
                        <div className="text-[#94a3b8]">
                          {t.direction.toUpperCase()} · ${t.amount} ({t.accountType.toUpperCase()})
                        </div>
                      </div>
                      <span
                        className={`font-bold ${
                          t.direction === 'buy' ? 'text-[#16c765]' : 'text-[#ef5343]'
                        }`}
                      >
                        {t.status.toUpperCase()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {subModal === 'settings' && (
              <div className="space-y-2 text-sm text-[#cbd5e1]">
                <p>Account ID: 97270836</p>
                <p>Email: securityallmail@gmail.com</p>
                <p>Timezone: UTC+6</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
