import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Pencil,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  ChevronUp,
  Ticket,
  AlertCircle,
  X,
} from 'lucide-react';
import { PaymentMethod } from '../data/paymentMethods';
import { PaymentLogo } from './PaymentLogos';
import { QrCodeMatrix } from './QrCodeMatrix';

export interface ReceivedPaymentRecord {
  id: string;
  methodId: string;
  methodName: string;
  logoId: PaymentMethod['logoId'];
  amountUsd: number;
  amountBdt?: number;
  bonusCode?: string;
  senderAccount: string;
  trxId: string;
  note?: string;
  receivedAddress: string;
  createdAt: string;
}

interface ReceivePanelProps {
  method: PaymentMethod;
  receivingAddress: string;
  bdtRate: number;
  onChangeMethod: () => void;
  onUpdateAddress: (methodId: string, newAddress: string) => void;
  onConfirmPayment: (record: Omit<ReceivedPaymentRecord, 'id' | 'createdAt'>) => ReceivedPaymentRecord;
  onProceedToCheckout: (details: {
    amountUsd: number;
    bonusPercent?: number;
    bonusCode?: string;
  }) => void;
  onViewHistory: () => void;
}

interface PromoCodeOption {
  code: string;
  bonusPercent: number;
  minDeposit: number;
}

const PROMO_CODES: PromoCodeOption[] = [
  { code: 'QUOTEX100%', bonusPercent: 100, minDeposit: 30 },
  { code: 'QUOTEX150%', bonusPercent: 150, minDeposit: 50 },
  { code: 'QUOTEX200%', bonusPercent: 200, minDeposit: 100 },
];

const PRESET_AMOUNTS = [150, 200, 300, 500];

export const ReceivePanel: React.FC<ReceivePanelProps> = ({
  method,
  receivingAddress,
  bdtRate,
  onChangeMethod,
  onUpdateAddress,
  onConfirmPayment,
  onProceedToCheckout,
  onViewHistory,
}) => {
  const [step, setStep] = useState<'amount' | 'checkout' | 'done'>('amount');

  const [amountInput, setAmountInput] = useState('100');
  const [showBonusInput, setShowBonusInput] = useState(false);
  const [bonusCodeInput, setBonusCodeInput] = useState('');
  const [appliedBonus, setAppliedBonus] = useState<{
    code: string;
    percent: number;
    minDeposit: number;
  } | null>(null);
  const [bonusError, setBonusError] = useState<string | null>(null);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [isProceeding, setIsProceeding] = useState(false);

  const [copied, setCopied] = useState(false);
  const [isEditingAddr, setIsEditingAddr] = useState(false);
  const [draftAddress, setDraftAddress] = useState(receivingAddress);
  const [senderAccount, setSenderAccount] = useState('');
  const [trxId, setTrxId] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [submittedRecord, setSubmittedRecord] = useState<ReceivedPaymentRecord | null>(null);

  useEffect(() => {
    setStep('amount');
    setAmountInput(method.minAmount > 100 ? String(method.minAmount) : '100');
    setShowBonusInput(false);
    setBonusCodeInput('');
    setAppliedBonus(null);
    setBonusError(null);
    setShowTermsModal(false);
    setAmountError(null);
    setIsProceeding(false);
    setDraftAddress(receivingAddress);
    setIsEditingAddr(false);
    setSenderAccount('');
    setTrxId('');
    setCheckoutError(null);
    setSubmittedRecord(null);
  }, [method.id, method.minAmount, receivingAddress]);

  useEffect(() => {
    if (!isProceeding) return;
    const timer = setTimeout(() => {
      setIsProceeding(false);
      onProceedToCheckout({
        amountUsd: safeAmount,
        bonusPercent: appliedBonus && isBonusEligible ? appliedBonus.percent : undefined,
        bonusCode: appliedBonus && isBonusEligible ? appliedBonus.code : undefined,
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [isProceeding]);

  const parsedAmount = Number.parseFloat(amountInput);
  const safeAmount = Number.isNaN(parsedAmount) || parsedAmount < 0 ? 0 : parsedAmount;
  const isBonusEligible = appliedBonus ? safeAmount >= appliedBonus.minDeposit : false;
  const bonusAmount = appliedBonus && isBonusEligible ? (safeAmount * appliedBonus.percent) / 100 : 0;
  const totalReceiveUsd = safeAmount + bonusAmount;
  const bdtTotal = Math.round(safeAmount * bdtRate);

  const trimmedBonusQuery = bonusCodeInput.trim().toUpperCase();
  const isExactPreset = PROMO_CODES.some((p) => p.code === trimmedBonusQuery);
  const suggestedPromoCodes =
    !trimmedBonusQuery || isExactPreset
      ? PROMO_CODES
      : PROMO_CODES.filter((p) => p.code.includes(trimmedBonusQuery));

  const handleSelectPromoSuggestion = (promo: PromoCodeOption) => {
    setBonusCodeInput(promo.code);
    setBonusError(null);
    if (safeAmount < promo.minDeposit) {
      setAmountInput(String(promo.minDeposit));
      setAmountError(null);
    }
    setAppliedBonus({
      code: promo.code,
      percent: promo.bonusPercent,
      minDeposit: promo.minDeposit,
    });
    setShowBonusInput(true);
  };

  const handleApplyTypedBonus = () => {
    setBonusError(null);
    const code = bonusCodeInput.trim().toUpperCase();
    if (!code) {
      setAppliedBonus(null);
      return;
    }

    const matched = PROMO_CODES.find((p) => p.code === code);
    if (!matched) {
      setBonusError('Invalid promo code. Please choose one of the suggested codes below.');
      return;
    }

    if (safeAmount < matched.minDeposit) {
      setBonusError(
        `${matched.code} requires a minimum deposit of $${matched.minDeposit.toFixed(2)}.`
      );
      return;
    }

    setAppliedBonus({
      code: matched.code,
      percent: matched.bonusPercent,
      minDeposit: matched.minDeposit,
    });
    setShowBonusInput(true);
  };

  const handleProceedToPay = () => {
    if (isProceeding) return;
    setAmountError(null);
    if (Number.isNaN(parsedAmount) || parsedAmount < method.minAmount) {
      setAmountError(`Minimum amount is ${method.minAmount} $. Smaller payments won't be credited.`);
      return;
    }
    if (parsedAmount > (method.maxAmount ?? 50000)) {
      setAmountError(
        `Maximum amount is $${(method.maxAmount ?? 50000).toLocaleString('en-US', {
          minimumFractionDigits: 2,
        })}.`
      );
      return;
    }
    setIsProceeding(true);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receivingAddress);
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

  const handleSubmitConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    if (!trxId.trim()) {
      setCheckoutError('Please enter your Transaction ID (TrxID / TxHash).');
      return;
    }

    const created = onConfirmPayment({
      methodId: method.id,
      methodName: method.name,
      logoId: method.logoId,
      amountUsd: totalReceiveUsd,
      amountBdt: method.currencyType === 'bdt' ? bdtTotal : undefined,
      bonusCode: appliedBonus?.code,
      senderAccount: senderAccount.trim() || 'Not specified',
      trxId: trxId.trim(),
      receivedAddress: receivingAddress,
    });

    setSubmittedRecord(created);
    setStep('done');
  };

  if (step === 'done' && submittedRecord) {
    return (
      <div className="bg-[#282e3d] border border-[#3a4256] rounded-[10px] p-5 text-white space-y-4">
        <div className="flex items-center gap-3 pb-4 border-b border-dashed border-[#3e475e]">
          <div className="w-11 h-11 rounded-lg bg-[#0ea657]/15 border border-[#0ea657]/40 flex items-center justify-center text-[#22c55e] shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Deposit Confirmed</h3>
            <p className="text-xs text-[#9aa3b8] mt-0.5">
              {submittedRecord.methodName} · Saved to Received Ledger
            </p>
          </div>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="flex items-center justify-between py-1.5 border-b border-[#343c4f]">
            <span className="text-[#9aa3b8]">Amount Credited</span>
            <span className="font-bold text-base text-[#22c55e] tabular-nums">
              ${submittedRecord.amountUsd.toFixed(2)}
              {submittedRecord.amountBdt ? ` (৳${submittedRecord.amountBdt.toLocaleString()})` : ''}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 py-1.5 border-b border-[#343c4f]">
            <span className="text-[#9aa3b8] shrink-0">Transaction ID</span>
            <span className="font-mono text-xs text-white truncate">{submittedRecord.trxId}</span>
          </div>
          <div className="flex items-center justify-between gap-4 py-1.5">
            <span className="text-[#9aa3b8] shrink-0">Receiving Account</span>
            <span className="font-mono text-xs text-[#cbd5e1] truncate">
              {submittedRecord.receivedAddress}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onChangeMethod}
            className="min-h-[44px] px-4 py-2.5 rounded-[8px] bg-[#0088ff] hover:bg-[#0077e6] text-white font-semibold text-sm transition-colors"
          >
            New Deposit
          </button>
          <button
            type="button"
            onClick={onViewHistory}
            className="min-h-[44px] px-4 py-2.5 rounded-[8px] bg-[#212633] hover:bg-[#323a4e] border border-[#3d465b] text-white font-medium text-sm transition-colors"
          >
            View Received Ledger
          </button>
        </div>
      </div>
    );
  }

  if (step === 'checkout') {
    return (
      <div className="space-y-4">
        {/* Selected Method Card */}
        <div className="bg-white rounded-[8px] overflow-hidden text-[#1e2430] shadow-xs">
          <div className="px-4 py-3.5 flex items-center justify-between border-b border-[#eef1f6]">
            <div className="flex items-center gap-3 min-w-0">
              <PaymentLogo id={method.logoId} size={32} />
              <span className="text-[15.5px] font-medium text-[#1e2430] truncate">{method.name}</span>
            </div>
            <button
              type="button"
              onClick={() => setStep('amount')}
              className="inline-flex items-center gap-1 text-[12px] font-bold text-[#0088ff] hover:text-[#006fd6] uppercase tracking-wide shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Edit Amount</span>
            </button>
          </div>
          <div className="px-4 py-3 flex items-center justify-between text-sm">
            <span className="text-[#7a8294]">Amount to pay:</span>
            <span className="font-bold text-[#1e2430] tabular-nums">
              ${safeAmount.toFixed(2)}
              {method.currencyType === 'bdt' ? ` (৳${bdtTotal.toLocaleString()})` : ''}
            </span>
          </div>
        </div>

        {/* Receiving Address & QR */}
        <div className="bg-[#282e3d] border border-[#3a4256] rounded-[8px] p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#9aa3b8]">{method.accountLabel}</span>
            <button
              type="button"
              onClick={() => {
                setDraftAddress(receivingAddress);
                setIsEditingAddr((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#cbd5e1] hover:text-white py-1 px-2 rounded hover:bg-[#323a4e] transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{isEditingAddr ? 'Cancel' : 'Edit Account'}</span>
            </button>
          </div>

          {isEditingAddr ? (
            <div className="flex gap-2">
              <input
                type="text"
                value={draftAddress}
                onChange={(e) => setDraftAddress(e.target.value)}
                className="flex-1 min-h-[42px] px-3 py-2 rounded-[6px] bg-[#212633] border border-[#4a546d] text-white font-mono text-xs focus:outline-none focus:border-[#0088ff]"
              />
              <button
                type="button"
                onClick={handleSaveAddress}
                className="min-h-[42px] px-4 py-2 rounded-[6px] bg-[#0ea657] hover:bg-[#11b962] text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                Save
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-2 bg-[#1c212e] border border-[#343c50] rounded-[6px] px-3 py-2.5">
              <span className="font-mono text-xs text-white break-all select-all">
                {receivingAddress}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className={`min-h-[34px] px-3 py-1 rounded text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                  copied ? 'bg-[#0ea657] text-white' : 'bg-[#2d3548] hover:bg-[#3a445c] text-white'
                }`}
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center gap-4 pt-1">
            <QrCodeMatrix value={`${method.id}:${receivingAddress}`} size={112} />
            <div className="space-y-1.5 text-xs text-[#a5b0c7]">
              {method.instructions.map((line, i) => (
                <p key={i} className="leading-relaxed">
                  <span className="font-semibold text-white">{i + 1}.</span> {line}
                </p>
              ))}
            </div>
          </div>
        </div>

        {/* Confirm Transaction ID */}
        <form onSubmit={handleSubmitConfirm} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={senderAccount}
              onChange={(e) => setSenderAccount(e.target.value)}
              placeholder={
                method.currencyType === 'bdt'
                  ? 'Sender Number (optional)'
                  : 'Sender ID / Wallet (optional)'
              }
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[8px] bg-[#282e3d] border border-[#444d63] text-white text-sm placeholder:text-[#7a8294] focus:outline-none focus:border-[#0088ff]"
            />
            <input
              type="text"
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              placeholder="Transaction ID (TrxID / TxHash)"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-[8px] bg-[#282e3d] border border-[#444d63] text-white font-mono text-xs sm:text-sm placeholder:font-sans placeholder:text-[#7a8294] focus:outline-none focus:border-[#0088ff]"
            />
          </div>

          {checkoutError && (
            <div className="flex items-center gap-2 text-xs text-[#fca5a5] bg-[#ef4444]/10 border border-[#ef4444]/30 rounded-[8px] px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{checkoutError}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[48px] px-5 py-3 rounded-[8px] bg-[#0ea657] hover:bg-[#11b962] text-white font-semibold text-[15.5px] transition-colors shadow-xs"
          >
            Confirm Payment Received
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Selected Payment Method White Card */}
      <div className="bg-white rounded-[8px] overflow-hidden text-[#1e2430] shadow-xs">
        <div className="px-4 py-3.5 flex items-center justify-between border-b border-dashed border-[#d9dfe9]">
          <div className="flex items-center gap-3 min-w-0">
            <PaymentLogo id={method.logoId} size={32} />
            <span className="text-[15.5px] font-medium text-[#1e2430] truncate">
              {method.name}
            </span>
          </div>
          <button
            type="button"
            onClick={onChangeMethod}
            className="text-[12px] font-bold text-[#0088ff] hover:text-[#006fd6] uppercase tracking-wide shrink-0 py-1 px-1"
          >
            CHANGE
          </button>
        </div>
        <div className="px-4 py-3 space-y-2 text-[14px]">
          <div className="flex items-center justify-between">
            <span className="text-[#7a8294]">Min amount:</span>
            <span className="font-semibold text-[#1e2430] tabular-nums">
              ${method.minAmount.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#7a8294]">Max amount:</span>
            <span className="font-semibold text-[#1e2430] tabular-nums">
              ${(method.maxAmount ?? 50000).toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* First Orange Warning Banner */}
      <div className="bg-[#34333d] rounded-[8px] px-4 py-3 flex items-start gap-3">
        <span
          className="w-5 h-5 rounded-full bg-[#f59e0b] text-[#212633] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5"
          aria-hidden="true"
        >
          !
        </span>
        <p className="text-[13.5px] leading-snug text-[#d1d5db]">
          <span className="font-bold text-white">Minimum amount – {method.minAmount} $.</span>{' '}
          Smaller payments won&apos;t be credited.
        </p>
      </div>

      {/* Floating-Label Deposit Amount Input */}
      <div className="pt-1">
        <div className="relative border border-[#4b5369] focus-within:border-[#0088ff] rounded-[8px] px-4 py-3.5 flex items-center justify-between transition-colors">
          <label
            htmlFor="deposit-amount-input"
            className="absolute -top-2.5 left-3 bg-[#212633] px-1.5 text-[12px] text-[#9aa3b8]"
          >
            Deposit amount
          </label>
          <input
            id="deposit-amount-input"
            type="number"
            step="0.01"
            min={0}
            value={amountInput}
            onChange={(e) => {
              setAmountInput(e.target.value);
              setAmountError(null);
            }}
            className="w-full bg-transparent text-white text-[17px] font-medium tabular-nums focus:outline-none pr-3"
          />
          <span className="text-[#7a8294] text-[17px] shrink-0">$</span>
        </div>
      </div>

      {/* 4 Preset Amount Buttons: 150 $, 200 $, 300 $, 500 $ */}
      <div className="grid grid-cols-4 gap-2.5">
        {PRESET_AMOUNTS.map((amt) => {
          const isActive = Number(amountInput) === amt;
          return (
            <button
              key={amt}
              type="button"
              onClick={() => {
                setAmountInput(String(amt));
                setAmountError(null);
              }}
              className={`min-h-[42px] rounded-[6px] text-[14px] font-semibold tabular-nums transition-colors ${
                isActive
                  ? 'bg-[#3f4961] ring-1 ring-[#0088ff] text-white'
                  : 'bg-[#31384a] hover:bg-[#3a4256] text-white'
              }`}
            >
              {amt} $
            </button>
          );
        })}
      </div>

      {/* Bonus Code Row & Dropdown / Applied Card matching IMG_0162 & IMG_0163 */}
      <div className="bg-[#293040] border border-[#343c50] rounded-[8px]">
        <button
          type="button"
          onClick={() => {
            setShowBonusInput((prev) => !prev);
            setBonusError(null);
          }}
          aria-expanded={showBonusInput}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left"
        >
          <div className="flex items-center gap-3 min-w-0">
            <Ticket className="w-5 h-5 text-[#e14b6a] shrink-0" aria-hidden="true" />
            <div className="flex items-center gap-2.5 flex-wrap min-w-0">
              <span className="text-[15px] font-semibold text-white">Bonus Code</span>
              {appliedBonus && (
                <span
                  className={`text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-[5px] ${
                    isBonusEligible
                      ? 'bg-[#193b2e] text-[#22c55e]'
                      : 'bg-[#3b3324] text-[#f59e0b]'
                  }`}
                >
                  +{appliedBonus.percent}% BONUS
                </span>
              )}
            </div>
          </div>

          {showBonusInput ? (
            <ChevronUp className="w-4 h-4 text-[#0088ff] shrink-0" aria-hidden="true" />
          ) : (
            <span className="inline-flex items-center gap-2 shrink-0">
              <span className="bg-[#1e2533] border border-[#2d384f] text-[#0088ff] text-[11.5px] font-bold uppercase tracking-wide px-3.5 py-1.5 rounded-[5px]">
                {appliedBonus ? 'CHANGE' : 'ACTIVATE'}
              </span>
              <ChevronRight className="w-4 h-4 text-[#0088ff]" aria-hidden="true" />
            </span>
          )}
        </button>

        {showBonusInput && (
          <div className="px-4 pb-4 pt-1 space-y-3">
            {/* Floating-Label Typing Box: "Your promo code" */}
            <div className="relative border border-[#9aa3b8] focus-within:border-white rounded-[8px] px-3.5 py-2.5 flex items-center gap-2.5 transition-colors">
              <label
                htmlFor="promo-code-input"
                className="absolute -top-2.5 left-3 bg-[#293040] px-1.5 text-[12px] text-[#9aa3b8]"
              >
                Your promo code
              </label>
              <Ticket className="w-4 h-4 text-[#0088ff] shrink-0" aria-hidden="true" />
              {appliedBonus ? (
                <>
                  <span className="flex-1 min-w-0 text-white text-[15px] font-medium tracking-wide truncate">
                    {appliedBonus.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedBonus(null);
                      setBonusCodeInput('');
                      setBonusError(null);
                    }}
                    aria-label="Clear applied promo code"
                    className="w-6 h-6 rounded-full bg-[#4c5569] hover:bg-[#5c677e] flex items-center justify-center text-white transition-colors shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <input
                    id="promo-code-input"
                    type="text"
                    value={bonusCodeInput}
                    onChange={(e) => {
                      setBonusCodeInput(e.target.value);
                      setBonusError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyTypedBonus();
                      }
                    }}
                    placeholder="Select or enter code"
                    className="flex-1 min-w-0 bg-transparent text-white text-[14.5px] placeholder:text-[#7a8294] focus:outline-none"
                  />
                  <span className="h-5 w-px bg-[#475066] shrink-0" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={handleApplyTypedBonus}
                    className="text-[#0088ff] hover:text-[#38bdf8] font-medium text-[14px] px-1 shrink-0 transition-colors"
                  >
                    Apply
                  </button>
                </>
              )}
            </div>

            {bonusError && (
              <p className="text-xs text-[#fca5a5] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{bonusError}</span>
              </p>
            )}

            {/* Terms & Conditions row + Green Confirmation Box when promo is applied (IMG_0163) */}
            {appliedBonus ? (
              <div className="space-y-3">
                <p className="text-[12.5px] text-[#9aa3b8]">
                  By using the bonus, you agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    className="text-[#0088ff] hover:text-[#38bdf8] hover:underline font-medium transition-colors"
                  >
                    Terms &amp; Conditions
                  </button>
                </p>

                {isBonusEligible ? (
                  <div className="bg-[#18382e] border border-[#235243] rounded-[8px] px-4 py-3.5 flex items-start gap-3">
                    <span
                      className="w-5 h-5 rounded-full bg-[#16c765] text-[#18382e] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      !
                    </span>
                    <p className="text-[13.5px] leading-snug text-white">
                      Promo code applied successfully. You will get {appliedBonus.percent}% bonus.
                      You can withdraw this anytime.
                    </p>
                  </div>
                ) : (
                  <div className="bg-[#3b3324] border border-[#594b30] rounded-[8px] px-4 py-3 flex items-start gap-3">
                    <span
                      className="w-5 h-5 rounded-full bg-[#f59e0b] text-[#212633] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      !
                    </span>
                    <p className="text-[13.5px] leading-snug text-[#fde68a]">
                      Minimum deposit of ${appliedBonus.minDeposit.toFixed(2)} is required to
                      activate {appliedBonus.code}.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* Promo Code Suggestion Dropdown Card matching IMG_0162 */
              <div className="space-y-2.5">
                <div className="bg-[#434957] border border-[#565d70] rounded-[8px] overflow-hidden divide-y divide-[#565d70] shadow-lg">
                  {suggestedPromoCodes.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-[#cbd5e1]">
                      No preset promo code matches &ldquo;{bonusCodeInput.trim()}&rdquo;.
                    </div>
                  ) : (
                    suggestedPromoCodes.map((promo, index) => (
                      <button
                        key={promo.code}
                        type="button"
                        onClick={() => handleSelectPromoSuggestion(promo)}
                        className="w-full text-left px-4 py-3 hover:bg-[#4e5565] transition-colors block"
                      >
                        <div
                          className={`text-[13.5px] font-bold tracking-wide ${
                            index === 0 ? 'text-[#22c55e]' : 'text-white'
                          }`}
                        >
                          {promo.code}
                        </div>
                        <div className="text-[13px] text-[#e2e8f0] mt-0.5 leading-snug">
                          <span className="font-bold text-white">+{promo.bonusPercent}% BONUS</span>{' '}
                          if you deposit{' '}
                          <span className="font-bold text-white tabular-nums">
                            ${promo.minDeposit.toFixed(2)}
                          </span>{' '}
                          or more.
                        </div>
                      </button>
                    ))
                  )}
                </div>

                <p className="text-[12.5px] text-[#9aa3b8]">
                  By using a bonus, you agree to the{' '}
                  <button
                    type="button"
                    onClick={() => setShowTermsModal(true)}
                    className="text-[#0088ff] hover:text-[#38bdf8] hover:underline font-medium transition-colors"
                  >
                    Terms &amp; Conditions
                  </button>
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Second Orange Warning Banner */}
      <div className="bg-[#34333d] rounded-[8px] px-4 py-3 flex items-start gap-3">
        <span
          className="w-5 h-5 rounded-full bg-[#f59e0b] text-[#212633] font-bold text-xs flex items-center justify-center shrink-0 mt-0.5"
          aria-hidden="true"
        >
          !
        </span>
        <p className="text-[13.5px] leading-snug text-[#d1d5db]">
          A new address is generated for each transaction. Do not reuse.
        </p>
      </div>

      {amountError && (
        <div className="flex items-center gap-2 text-xs text-[#fca5a5] bg-[#ef4444]/10 border border-[#ef4444]/30 rounded-[8px] px-3 py-2.5">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{amountError}</span>
        </div>
      )}

      {/* Bonus & You will receive rows (IMG_0163) */}
      <div className="pt-2 pb-1 space-y-2.5">
        {appliedBonus && isBonusEligible && (
          <div className="flex items-end justify-between">
            <span className="inline-flex items-center gap-2 text-[14.5px] text-[#9aa3b8] shrink-0">
              <Ticket className="w-4 h-4 text-[#0088ff]" aria-hidden="true" />
              <span>Bonus {appliedBonus.percent}%</span>
            </span>
            <div className="flex-1 border-b border-dashed border-[#3b4358] mx-3 mb-1.5" />
            <span className="text-[15.5px] font-bold text-white tabular-nums shrink-0">
              +${bonusAmount.toFixed(2)}
            </span>
          </div>
        )}

        <div className="flex items-end justify-between">
          <span className="text-[15px] text-[#9aa3b8] shrink-0">You will receive</span>
          <div className="flex-1 border-b border-dashed border-[#3b4358] mx-3 mb-1.5" />
          <span className="text-[16px] font-bold text-white tabular-nums shrink-0">
            ${totalReceiveUsd.toFixed(2)}
          </span>
        </div>
      </div>

      {/* Proceed to Pay Blue CTA / 1s Loading State matching IMG_0164 */}
      <button
        type="button"
        disabled={isProceeding}
        onClick={handleProceedToPay}
        aria-busy={isProceeding}
        className={`w-full min-h-[48px] px-5 py-3.5 rounded-[8px] font-semibold text-[16px] flex items-center justify-center transition-all shadow-sm ${
          isProceeding
            ? 'bg-[#163f6d] text-white cursor-wait'
            : 'bg-[#0088ff] hover:bg-[#0077e6] active:scale-[0.992] text-white'
        }`}
      >
        {isProceeding ? (
          <span
            className="w-6 h-6 rounded-full border-[2.5px] border-white border-t-transparent animate-spin"
            aria-label="Loading payment page"
          />
        ) : (
          'Proceed to Pay'
        )}
      </button>

      {/* Bonus Terms & Conditions Modal */}
      {showTermsModal && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Bonus Terms and Conditions"
        >
          <div className="w-full sm:max-w-md bg-[#212633] border border-[#3a4256] rounded-t-2xl sm:rounded-xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-dashed border-[#3b4358]">
              <h3 className="text-lg font-bold text-white">Bonus Terms &amp; Conditions</h3>
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                aria-label="Close Terms and Conditions"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#9aa3b8] hover:text-white hover:bg-[#2d3548] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm text-[#cbd5e1] max-h-[70vh] overflow-y-auto">
              <div className="space-y-1.5">
                <h4 className="font-semibold text-white">1. Qualifying Promo Tiers</h4>
                <ul className="space-y-1 text-xs text-[#a5b0c7] leading-relaxed">
                  <li>
                    <span className="font-semibold text-white">QUOTEX100%</span> — Receive +100%
                    bonus on deposits of <span className="tabular-nums">$30.00</span> or more.
                  </li>
                  <li>
                    <span className="font-semibold text-white">QUOTEX150%</span> — Receive +150%
                    bonus on deposits of <span className="tabular-nums">$50.00</span> or more.
                  </li>
                  <li>
                    <span className="font-semibold text-white">QUOTEX200%</span> — Receive +200%
                    bonus on deposits of <span className="tabular-nums">$100.00</span> or more.
                  </li>
                </ul>
              </div>

              <div className="space-y-1">
                <h4 className="font-semibold text-white">2. Instant Credit &amp; Withdrawal</h4>
                <p className="text-xs text-[#a5b0c7] leading-relaxed">
                  Once your deposit is confirmed, the bonus amount is credited directly to your
                  receiving balance. You can withdraw your deposited funds and bonus anytime.
                </p>
              </div>

              <div className="space-y-1">
                <h4 className="font-semibold text-white">3. Single Code Per Transaction</h4>
                <p className="text-xs text-[#a5b0c7] leading-relaxed">
                  Only one promo code can be applied per deposit transaction. Switching codes
                  replaces the previously selected offer.
                </p>
              </div>

              <div className="space-y-1">
                <h4 className="font-semibold text-white">4. Minimum Amount Rule</h4>
                <p className="text-xs text-[#a5b0c7] leading-relaxed">
                  The deposit amount must meet or exceed both the selected payment method&apos;s
                  minimum limit and the promo code&apos;s minimum deposit threshold.
                </p>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-[#343c50]">
              <button
                type="button"
                onClick={() => setShowTermsModal(false)}
                className="w-full min-h-[44px] rounded-[8px] bg-[#0088ff] hover:bg-[#0077e6] text-white font-semibold text-sm transition-colors"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
