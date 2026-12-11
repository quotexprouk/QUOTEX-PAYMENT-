import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronLeft,
  Copy,
  ExternalLink,
  HelpCircle,
  Loader2,
  Moon,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { PaymentMethod } from '../data/paymentMethods';
import { QrCodeMatrix } from './QrCodeMatrix';
import { ReceivedPaymentRecord } from './ReceivePanel';

interface CompletePaymentPageProps {
  method: PaymentMethod;
  amountUsd: number;
  bonusPercent?: number;
  bonusCode?: string;
  receivingAddress: string;
  orderId: string;
  onBack: () => void;
  onUpdateAddress: (methodId: string, newAddress: string) => void;
  onConfirmPayment: (record: Omit<ReceivedPaymentRecord, 'id' | 'createdAt'>) => ReceivedPaymentRecord;
  onFinishToHome: () => void;
}

type BinanceMode = 'binance_pay' | 'binance_account' | 'unconfigured';

interface ServerBinanceOrder {
  orderId: string;
  merchantTradeNo: string;
  methodId: string;
  currency: 'USDT' | 'USDC';
  amountUsd: number;
  receivingAddress: string;
  mode: BinanceMode;
  status: 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED';
  checkoutUrl?: string;
  qrContent?: string;
  binanceTxId?: string;
  receivedAmount?: number;
  payerInfo?: string;
  verificationSource?: string;
  verifiedAt?: number;
}

function formatTimer(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

function getShortPayLabel(method: PaymentMethod): string {
  if (method.id === 'binance-pay') return 'Binance';
  if (method.id === 'bybit-pay') return 'Bybit';
  if (method.id === 'kucoin-pay') return 'KuCoin';
  return method.name;
}

function getCurrencyUnit(method: PaymentMethod): string {
  if (method.name.startsWith('USDC')) return 'USDC';
  return 'USDT';
}

function isBinanceSupportedMethod(methodId: string): boolean {
  return (
    methodId === 'binance-pay' ||
    methodId.startsWith('usdt-') ||
    methodId.startsWith('usdc-')
  );
}

export const CompletePaymentPage: React.FC<CompletePaymentPageProps> = ({
  method,
  amountUsd,
  bonusPercent,
  bonusCode,
  receivingAddress,
  orderId,
  onBack,
  onUpdateAddress,
  onConfirmPayment,
  onFinishToHome,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(2 * 3600 + 58 * 60 + 58);
  const [isLightMode, setIsLightMode] = useState(false);
  const [lang, setLang] = useState<'EN' | 'BN'>('EN');

  const [showHowToPay, setShowHowToPay] = useState(false);
  const [showConfirmSheet, setShowConfirmSheet] = useState(false);
  const [showSetupGuide, setShowSetupGuide] = useState(false);
  const [infoModal, setInfoModal] = useState<'about' | 'privacy' | null>(null);

  const [copied, setCopied] = useState(false);
  const [isEditingAddr, setIsEditingAddr] = useState(false);
  const [draftAddress, setDraftAddress] = useState(receivingAddress);
  const [senderAccount, setSenderAccount] = useState('');
  const [trxId, setTrxId] = useState('');
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [confirmedRecord, setConfirmedRecord] = useState<ReceivedPaymentRecord | null>(null);

  // Live Binance API Integration State
  const [serverOrder, setServerOrder] = useState<ServerBinanceOrder | null>(null);
  const [binanceMode, setBinanceMode] = useState<BinanceMode>('unconfigured');
  const [isCheckingBinance, setIsCheckingBinance] = useState(false);
  const [lastCheckMessage, setLastCheckMessage] = useState<string | null>(null);

  const creditedOnceRef = useRef(false);
  const binanceCapable = isBinanceSupportedMethod(method.id);

  const liveReceivingAddress = serverOrder?.receivingAddress || receivingAddress;

  useEffect(() => {
    setDraftAddress(liveReceivingAddress);
  }, [liveReceivingAddress]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const creditVerifiedOrder = useCallback(
    (order: ServerBinanceOrder, customSender?: string) => {
      if (creditedOnceRef.current) return;
      creditedOnceRef.current = true;

      const baseReceived = order.receivedAmount ?? amountUsd;
      const totalCredit = bonusPercent
        ? baseReceived + (baseReceived * bonusPercent) / 100
        : baseReceived;

      const created = onConfirmPayment({
        methodId: method.id,
        methodName: method.name,
        logoId: method.logoId,
        amountUsd: totalCredit,
        bonusCode,
        senderAccount: customSender?.trim() || order.payerInfo || 'Binance Auto-Verified',
        trxId: order.binanceTxId || order.merchantTradeNo || orderId,
        receivedAddress: order.receivingAddress || liveReceivingAddress,
      });

      setConfirmedRecord(created);
      setLastCheckMessage(null);
    },
    [amountUsd, bonusCode, bonusPercent, liveReceivingAddress, method, onConfirmPayment, orderId]
  );

  // Create tracked payment order on server on mount for Binance-supported methods
  useEffect(() => {
    if (!binanceCapable) return;
    let cancelled = false;

    const initOrder = async () => {
      try {
        const res = await fetch('/api/payments/binance/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            amountUsd,
            methodId: method.id,
            receivingAddress,
          }),
        });
        if (!res.ok) {
          const errJson = (await res.json().catch(() => ({}))) as { error?: string };
          if (!cancelled && errJson.error) {
            setLastCheckMessage(errJson.error);
          }
          return;
        }
        const data = (await res.json()) as {
          ok: boolean;
          mode: BinanceMode;
          order: ServerBinanceOrder;
        };
        if (cancelled) return;
        setBinanceMode(data.mode);
        setServerOrder(data.order);
        if (data.order.status === 'PAID') {
          creditVerifiedOrder(data.order);
        }
      } catch {
        if (!cancelled) {
          setLastCheckMessage('Could not connect to verification server.');
        }
      }
    };

    initOrder();
    return () => {
      cancelled = true;
    };
  }, [amountUsd, binanceCapable, creditVerifiedOrder, method.id, orderId, receivingAddress]);

  const checkBinanceVerification = useCallback(
    async (manualTrxId?: string) => {
      if (!binanceCapable || creditedOnceRef.current) return;
      setIsCheckingBinance(true);
      setConfirmError(null);

      try {
        const res = await fetch('/api/payments/binance/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            orderId,
            trxId: manualTrxId?.trim() || undefined,
          }),
        });

        const data = (await res.json()) as {
          verified: boolean;
          status: string;
          mode?: BinanceMode;
          message?: string;
          error?: string;
          order?: ServerBinanceOrder;
        };

        if (data.mode) {
          setBinanceMode(data.mode);
        }
        if (data.order) {
          setServerOrder(data.order);
        }

        if (data.verified && data.order) {
          creditVerifiedOrder(data.order, senderAccount);
          return;
        }

        if (data.status === 'UNCONFIGURED') {
          setLastCheckMessage('Add BINANCE_API_KEY & BINANCE_SECRET_KEY in Secrets for live auto-verify.');
        } else if (manualTrxId?.trim()) {
          setConfirmError(
            data.error ||
              'Payment not matched on Binance yet. Wait 10–20 seconds after sending and tap Verify again.'
          );
        } else if (data.error) {
          setLastCheckMessage(data.error);
        }
      } catch {
        if (manualTrxId?.trim()) {
          setConfirmError('Network error while checking Binance. Please try again.');
        }
      } finally {
        setIsCheckingBinance(false);
      }
    },
    [binanceCapable, creditVerifiedOrder, orderId, senderAccount]
  );

  // Automatic 4-second live polling whenever Binance API is configured & order is pending
  useEffect(() => {
    if (!binanceCapable || binanceMode === 'unconfigured' || confirmedRecord) {
      return;
    }

    const poller = setInterval(() => {
      checkBinanceVerification();
    }, 4000);

    return () => clearInterval(poller);
  }, [binanceCapable, binanceMode, checkBinanceVerification, confirmedRecord]);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(liveReceivingAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleSaveAddress = () => {
    const trimmed = draftAddress.trim();
    if (!trimmed) return;
    onUpdateAddress(method.id, trimmed);
    setIsEditingAddr(false);
  };

  const handleConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConfirmError(null);

    // If live Binance API is configured, verify directly against Binance API!
    if (binanceCapable && binanceMode !== 'unconfigured') {
      await checkBinanceVerification(trxId);
      return;
    }

    if (!trxId.trim()) {
      setConfirmError('Please enter your Order / Transaction ID.');
      return;
    }

    if (creditedOnceRef.current) return;
    creditedOnceRef.current = true;

    const totalCredit = bonusPercent ? amountUsd + (amountUsd * bonusPercent) / 100 : amountUsd;
    const created = onConfirmPayment({
      methodId: method.id,
      methodName: method.name,
      logoId: method.logoId,
      amountUsd: totalCredit,
      bonusCode,
      senderAccount: senderAccount.trim() || 'Not specified',
      trxId: trxId.trim(),
      receivedAddress: liveReceivingAddress,
    });
    setConfirmedRecord(created);
  };

  const shortName = getShortPayLabel(method);
  const currencyUnit = getCurrencyUnit(method);
  const displayAmount = Number.isInteger(amountUsd) ? String(amountUsd) : amountUsd.toFixed(2);
  const qrPayload =
    serverOrder?.qrContent ||
    `bitnbox:${method.id}:${liveReceivingAddress}:${orderId}:${displayAmount}`;

  const bgMain = isLightMode ? 'bg-[#f4f6fa] text-[#111827]' : 'bg-[#0e131d] text-white';
  const bgCard = isLightMode
    ? 'bg-white border border-[#e2e8f0] text-[#111827]'
    : 'bg-[#181f2c] border border-[#232b3b] text-white';
  const textMuted = isLightMode ? 'text-[#64748b]' : 'text-[#8a95a8]';

  const isBinance = method.id === 'binance-pay';
  const isBybit = method.id === 'bybit-pay';
  const isKucoin = method.id === 'kucoin-pay';

  const ctaLabel =
    lang === 'BN'
      ? isBinance
        ? 'Binance অ্যাপ ওপেন করুন'
        : isBybit
        ? 'Bybit অ্যাপ ওপেন করুন'
        : isKucoin
        ? 'KuCoin অ্যাপ ওপেন করুন'
        : `${method.name} দিয়ে পেমেন্ট করুন`
      : isBinance
      ? 'Open Binance App'
      : isBybit
      ? 'Open Bybit App'
      : isKucoin
      ? 'Open KuCoin App'
      : `Pay with ${method.name}`;

  return (
    <div className={`min-h-screen ${bgMain} transition-colors duration-200`}>
      <div className="max-w-md mx-auto px-4 pt-4 pb-6 space-y-3.5">
        {/* Top Header Bar: Quotex | EN + Sun */}
        <header className="flex items-center justify-between py-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to Deposit"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                isLightMode
                  ? 'hover:bg-[#e2e8f0] text-[#334155]'
                  : 'hover:bg-[#1e2636] text-[#cbd5e1]'
              }`}
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-[17px] font-semibold tracking-tight">Quotex</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'EN' ? 'BN' : 'EN'))}
              className={`text-[14px] font-medium px-2 py-1 rounded transition-colors ${
                isLightMode ? 'hover:bg-[#e2e8f0]' : 'hover:bg-[#1e2636]'
              }`}
            >
              {lang}
            </button>
            <button
              type="button"
              onClick={() => setIsLightMode((prev) => !prev)}
              aria-label="Toggle theme"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                isLightMode ? 'hover:bg-[#e2e8f0]' : 'hover:bg-[#1e2636]'
              }`}
            >
              {isLightMode ? <Moon className="w-[18px] h-[18px]" /> : <Sun className="w-[18px] h-[18px]" />}
            </button>
          </div>
        </header>

        {/* Card 1: Complete payment + timer OR Live Verified Response Banner */}
        {confirmedRecord ? (
          <section className="rounded-[14px] bg-[#122e24] border border-[#16c765]/50 px-4 py-4.5 text-center space-y-2.5 shadow-md">
            <div className="w-11 h-11 rounded-full bg-[#16c765]/20 text-[#22c55e] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h1 className="text-[20px] font-bold text-white leading-tight">
              {lang === 'BN' ? 'Binance পেমেন্ট ভেরিফাই সম্পন্ন!' : 'Binance Payment Verified!'}
            </h1>
            <p className="text-[13.5px] text-[#bbf7d0] tabular-nums">
              +${confirmedRecord.amountUsd.toFixed(2)} {currencyUnit} credited · TxID:{' '}
              <span className="font-mono">{confirmedRecord.trxId}</span>
            </p>
            <button
              type="button"
              onClick={onFinishToHome}
              className="w-full h-11 rounded-full bg-[#16c765] hover:bg-[#14b35a] text-[#081510] font-bold text-[14.5px] transition-colors mt-1"
            >
              {lang === 'BN' ? 'সম্পন্ন · একাউন্টে ফিরুন' : 'Done · Back to Quotex Pro'}
            </button>
          </section>
        ) : (
          <section className={`${bgCard} rounded-[14px] px-4 py-4.5 text-center`}>
            <h1 className="text-[22px] font-semibold tracking-tight leading-tight">
              {lang === 'BN' ? 'পেমেন্ট সম্পন্ন করুন' : 'Complete payment'}
            </h1>
            <p className={`text-[14px] mt-1.5 tabular-nums ${textMuted}`}>
              {lang === 'BN' ? 'সময় বাকি ' : 'Payment expires in '}
              <span className={isLightMode ? 'text-[#334155] font-medium' : 'text-[#cbd5e1] font-medium'}>
                {formatTimer(secondsLeft)}
              </span>
            </p>
          </section>
        )}

        {/* Card 2: QR Code with Center Logo + How to pay */}
        <section className={`${bgCard} rounded-[14px] px-4 py-5 flex flex-col items-center`}>
          <QrCodeMatrix
            value={qrPayload}
            size={176}
            centerLogoId={method.logoId}
          />
          <button
            type="button"
            onClick={() => setShowHowToPay(true)}
            className={`mt-4 inline-flex items-center gap-1.5 text-[14px] transition-colors ${textMuted} hover:underline`}
          >
            <span>
              {lang === 'BN'
                ? `${shortName} দিয়ে কীভাবে পে করবেন`
                : `How to pay with ${shortName}`}
            </span>
            <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </section>

        {/* Card 3: Total amount, Merchant, Order ID */}
        <section className={`${bgCard} rounded-[14px] px-5 py-4 space-y-3 text-[15px]`}>
          <div className="flex items-center justify-between gap-4">
            <span className={textMuted}>{lang === 'BN' ? 'মোট পরিমাণ' : 'Total amount'}</span>
            <span className="font-medium tabular-nums">
              {displayAmount} {currencyUnit}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className={textMuted}>{lang === 'BN' ? 'মার্চেন্ট' : 'Merchant'}</span>
            <span className="font-medium">Quotex</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className={textMuted}>{lang === 'BN' ? 'অর্ডার আইডি' : 'Order ID'}</span>
            <span className="font-medium tabular-nums">{orderId}</span>
          </div>
        </section>

        {/* Card 4: Description */}
        <section className={`${bgCard} rounded-[14px] px-5 py-4`}>
          <div className={`text-[14px] ${textMuted}`}>
            {lang === 'BN' ? 'বিবরণ' : 'Description'}
          </div>
          <div className="text-[15px] mt-1 tabular-nums">
            Quotex Deposit ID: {orderId}
          </div>
        </section>

        {/* Live Binance Verification Status Card */}
        {binanceCapable && !confirmedRecord && (
          <section className={`${bgCard} rounded-[14px] px-4 py-3.5 space-y-2.5`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {binanceMode !== 'unconfigured' ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-[#16c765] animate-pulse shrink-0" />
                    <span className="text-[13px] font-semibold truncate">
                      {lang === 'BN'
                        ? 'Binance অটো-ভেরিফিকেশন চালু'
                        : 'Binance Auto-Verify Active'}
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-[#f59e0b] shrink-0" />
                    <span className="text-[13px] font-semibold truncate">
                      {lang === 'BN'
                        ? 'Binance API সেটআপ প্রয়োজন'
                        : 'Binance Auto-Verify Setup'}
                    </span>
                  </>
                )}
              </div>

              {binanceMode !== 'unconfigured' ? (
                <button
                  type="button"
                  disabled={isCheckingBinance}
                  onClick={() => checkBinanceVerification()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#232b3b] hover:bg-[#2d374b] text-[#f3ba2f] text-[11.5px] font-semibold shrink-0 disabled:opacity-60"
                >
                  {isCheckingBinance ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>{lang === 'BN' ? 'চেক করুন' : 'Check Now'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowSetupGuide((prev) => !prev)}
                  className="text-[11.5px] font-semibold text-[#0088ff] hover:underline shrink-0"
                >
                  {showSetupGuide ? 'Hide' : 'How to Connect'}
                </button>
              )}
            </div>

            {binanceMode !== 'unconfigured' ? (
              <p className={`text-[12px] leading-snug ${textMuted}`}>
                {lang === 'BN'
                  ? 'পেমেন্ট পাঠানোর সাথে সাথে প্রতি ৪ সেকেন্ড পরপর স্বয়ংক্রিয়ভাবে Binance থেকে ভেরিফাই হয়ে রেসপন্স দেখাবে।'
                  : 'Checking Binance automatically every 4s. Once received, your account updates right on this page.'}
              </p>
            ) : (
              showSetupGuide && (
                <div className="rounded-lg bg-[#111622] border border-[#2a3346] p-3 text-[11.5px] text-[#cbd5e1] space-y-1.5">
                  <p className="font-semibold text-white">
                    Add your Binance keys in AI Studio Secrets:
                  </p>
                  <p>
                    • Standard Binance account:{' '}
                    <code className="text-[#f3ba2f]">BINANCE_API_KEY</code> &amp;{' '}
                    <code className="text-[#f3ba2f]">BINANCE_SECRET_KEY</code>
                  </p>
                  <p>
                    • Or Binance Pay Merchant:{' '}
                    <code className="text-[#f3ba2f]">BINANCE_PAY_API_KEY</code> &amp;{' '}
                    <code className="text-[#f3ba2f]">BINANCE_PAY_SECRET_KEY</code>
                  </p>
                </div>
              )
            )}

            {lastCheckMessage && (
              <p className="text-[11.5px] text-[#f59e0b] leading-snug">{lastCheckMessage}</p>
            )}
          </section>
        )}

        {/* Footer Attribution */}
        <div className="pt-1 text-center space-y-1.5">
          <p className={`text-[13px] ${textMuted}`}>
            Payment experience powered by{' '}
            <span className={isLightMode ? 'font-semibold text-[#1e293b]' : 'font-semibold text-[#cbd5e1]'}>
              Bitnbox
            </span>
          </p>
          <div className={`flex items-center justify-center gap-4 text-[13px] ${textMuted}`}>
            <button
              type="button"
              onClick={() => setInfoModal('about')}
              className="underline underline-offset-4 hover:opacity-80"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setInfoModal('privacy')}
              className="underline underline-offset-4 hover:opacity-80"
            >
              Privacy Policy
            </button>
          </div>
        </div>

        {/* Bottom Yellow/Brand Pill CTA Button */}
        <div className="pt-2 space-y-2.5">
          {serverOrder?.checkoutUrl ? (
            <a
              href={serverOrder.checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setShowConfirmSheet(true)}
              className={`w-full min-h-[52px] px-5 py-3.5 rounded-full font-semibold text-[16px] flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] shadow-sm ${
                isKucoin
                  ? 'bg-[#00a878] hover:bg-[#00946a] text-white'
                  : 'bg-[#f3ba2f] hover:bg-[#e5ad24] text-[#0b0e11]'
              }`}
            >
              {isBinance && (
                <svg width="20" height="20" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                  <path
                    d="M11.67 14.95L18 8.62l6.34 6.34 3.68-3.68L18 1.25 7.99 11.27l3.68 3.68zm-10.42 3.05l3.68-3.68L8.61 18l-3.68 3.68L1.25 18zm10.42 3.05L18 27.38l6.34-6.34 3.68 3.67L18 34.75 7.99 24.73l-.01-.01 3.69-3.67zm15.72-3.05l3.68-3.68L34.75 18l-3.68 3.68L27.39 18zM21.74 18L18 14.26 15.23 17.03l-.32.32-.65.65 3.74 3.74L21.74 18z"
                    fill="#0B0E11"
                  />
                </svg>
              )}
              <span>{ctaLabel}</span>
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setShowConfirmSheet(true)}
              className={`w-full min-h-[52px] px-5 py-3.5 rounded-full font-semibold text-[16px] flex items-center justify-center gap-2.5 transition-all active:scale-[0.99] shadow-sm ${
                isKucoin
                  ? 'bg-[#00a878] hover:bg-[#00946a] text-white'
                  : 'bg-[#f3ba2f] hover:bg-[#e5ad24] text-[#0b0e11]'
              }`}
            >
              {isBinance && (
                <svg width="20" height="20" viewBox="0 0 36 36" fill="none" aria-hidden="true">
                  <path
                    d="M11.67 14.95L18 8.62l6.34 6.34 3.68-3.68L18 1.25 7.99 11.27l3.68 3.68zm-10.42 3.05l3.68-3.68L8.61 18l-3.68 3.68L1.25 18zm10.42 3.05L18 27.38l6.34-6.34 3.68 3.67L18 34.75 7.99 24.73l-.01-.01 3.69-3.67zm15.72-3.05l3.68-3.68L34.75 18l-3.68 3.68L27.39 18zM21.74 18L18 14.26 15.23 17.03l-.32.32-.65.65 3.74 3.74L21.74 18z"
                    fill="#0B0E11"
                  />
                </svg>
              )}
              <span>{ctaLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* How to Pay Instructions Modal */}
      {showHowToPay && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`How to pay with ${shortName}`}
        >
          <div className="w-full sm:max-w-md bg-[#181f2c] border border-[#2a3346] rounded-t-2xl sm:rounded-2xl p-5 text-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#263042]">
              <h3 className="text-base font-semibold">How to pay with {shortName}</h3>
              <button
                type="button"
                onClick={() => setShowHowToPay(false)}
                aria-label="Close instructions"
                className="w-9 h-9 rounded-full hover:bg-[#232c3e] flex items-center justify-center text-[#9aa3b8]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm text-[#cbd5e1]">
              {method.instructions.map((step, i) => (
                <p key={i} className="leading-relaxed">
                  <span className="font-semibold text-white">{i + 1}.</span> {step}
                </p>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowHowToPay(false)}
              className="w-full min-h-[44px] rounded-full bg-[#f3ba2f] hover:bg-[#e5ad24] text-[#0b0e11] font-semibold text-sm"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Payment Details / Live Binance Verify Sheet */}
      {showConfirmSheet && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Payment Receiving Details"
        >
          <div className="w-full sm:max-w-md bg-[#181f2c] border border-[#2a3346] rounded-t-2xl sm:rounded-2xl p-5 text-white space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#263042]">
              <h3 className="text-base font-semibold">
                {confirmedRecord ? 'Payment Verified & Received' : `${method.name} Details`}
              </h3>
              <button
                type="button"
                onClick={() => setShowConfirmSheet(false)}
                aria-label="Close payment sheet"
                className="w-9 h-9 rounded-full hover:bg-[#232c3e] flex items-center justify-center text-[#9aa3b8]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {confirmedRecord ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#16c765]/15 flex items-center justify-center text-[#16c765]">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="font-semibold text-white">Deposit Verified &amp; Credited</p>
                    <p className="text-xs text-[#8a95a8] tabular-nums">
                      Order #{orderId} · +${confirmedRecord.amountUsd.toFixed(2)}
                    </p>
                  </div>
                </div>
                <div className="bg-[#111622] border border-[#263042] rounded-xl p-3 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-[#8a95a8]">Transaction ID</span>
                    <span className="font-mono text-white">{confirmedRecord.trxId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#8a95a8]">Verified Via</span>
                    <span className="text-[#16c765] font-semibold">
                      {confirmedRecord.senderAccount}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onFinishToHome}
                  className="w-full min-h-[46px] rounded-full bg-[#f3ba2f] hover:bg-[#e5ad24] text-[#0b0e11] font-semibold text-sm"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="bg-[#111622] border border-[#263042] rounded-xl p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[#8a95a8]">{method.accountLabel}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftAddress(liveReceivingAddress);
                        setIsEditingAddr((prev) => !prev);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-[#cbd5e1] hover:text-white"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>{isEditingAddr ? 'Cancel' : 'Edit'}</span>
                    </button>
                  </div>

                  {isEditingAddr ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={draftAddress}
                        onChange={(e) => setDraftAddress(e.target.value)}
                        className="flex-1 min-h-[38px] px-3 rounded-lg bg-[#181f2c] border border-[#3a465e] text-white font-mono text-xs focus:outline-none focus:border-[#f3ba2f]"
                      />
                      <button
                        type="button"
                        onClick={handleSaveAddress}
                        className="px-3.5 rounded-lg bg-[#0ea657] text-white text-xs font-semibold"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-white break-all select-all">
                        {liveReceivingAddress}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyAddress}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 ${
                          copied ? 'bg-[#0ea657] text-white' : 'bg-[#232b3b] text-white'
                        }`}
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  )}
                </div>

                {binanceCapable && binanceMode !== 'unconfigured' && (
                  <div className="flex items-center gap-2.5 bg-[#122720] border border-[#1f4d3b] rounded-xl px-3.5 py-2.5 text-xs text-[#bbf7d0]">
                    <Loader2 className="w-4 h-4 animate-spin text-[#16c765] shrink-0" />
                    <span>
                      Auto-listening for {displayAmount} {currencyUnit} on Binance... Or paste Order/TxID below to verify immediately.
                    </span>
                  </div>
                )}

                <form onSubmit={handleConfirmSubmit} className="space-y-3">
                  <input
                    type="text"
                    value={senderAccount}
                    onChange={(e) => setSenderAccount(e.target.value)}
                    placeholder="Sender Pay ID / Wallet (optional)"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111622] border border-[#2a3346] text-white text-sm placeholder:text-[#64748b] focus:outline-none focus:border-[#f3ba2f]"
                  />
                  <input
                    type="text"
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder={
                      binanceCapable && binanceMode !== 'unconfigured'
                        ? 'Order / TxID (optional for auto-match)'
                        : 'Enter Order / Transaction ID'
                    }
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#111622] border border-[#2a3346] text-white font-mono text-xs sm:text-sm placeholder:font-sans placeholder:text-[#64748b] focus:outline-none focus:border-[#f3ba2f]"
                  />

                  {confirmError && (
                    <div className="flex items-center gap-2 text-xs text-[#fca5a5]">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{confirmError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isCheckingBinance}
                    className="w-full min-h-[48px] rounded-full bg-[#f3ba2f] hover:bg-[#e5ad24] disabled:opacity-60 text-[#0b0e11] font-semibold text-sm flex items-center justify-center gap-2"
                  >
                    {isCheckingBinance && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {binanceCapable && binanceMode !== 'unconfigured'
                        ? 'Verify Payment with Binance'
                        : 'Confirm Payment Sent'}
                    </span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* About / Privacy Policy Info Modal */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#181f2c] border border-[#2a3346] rounded-2xl p-5 text-white space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">
                {infoModal === 'about' ? 'About Bitnbox Checkout' : 'Privacy Policy'}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="w-8 h-8 rounded-full hover:bg-[#232c3e] flex items-center justify-center text-[#9aa3b8]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#9aa3b8] leading-relaxed">
              {infoModal === 'about'
                ? 'Bitnbox provides fast, direct QR and wallet payment processing for Quotex deposits with real-time Binance verification.'
                : 'Your deposit order ID and transaction verification details are processed securely on the server and stored only for payment confirmation.'}
            </p>
            <button
              type="button"
              onClick={() => setInfoModal(null)}
              className="w-full min-h-[40px] rounded-full bg-[#232b3b] hover:bg-[#2d374b] text-white text-xs font-semibold"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
