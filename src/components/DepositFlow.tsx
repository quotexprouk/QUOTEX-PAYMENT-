import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, Flame, Hexagon, X } from 'lucide-react';
import {
  CRYPTO_METHODS,
  EPAY_METHODS,
  POPULAR_METHODS,
  PaymentMethod,
  PaymentTab,
} from '../data/paymentMethods';
import { PaymentLogo } from './PaymentLogos';
import { ReceivePanel, ReceivedPaymentRecord } from './ReceivePanel';
import { CompletePaymentPage } from './CompletePaymentPage';

interface DepositFlowProps {
  initialBonusCode?: string;
  customAddresses: Record<string, string>;
  onUpdateAddress: (methodId: string, newAddress: string) => void;
  onConfirmPayment: (record: Omit<ReceivedPaymentRecord, 'id' | 'createdAt'>) => ReceivedPaymentRecord;
  onViewHistory: () => void;
  onCloseDeposit: () => void;
}

const SolidWalletIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 6.5C4 5.12 5.12 4 6.5 4H18C19.1 4 20 4.9 20 6V7.5H16.5C14.84 7.5 13.5 8.84 13.5 10.5V13.5C13.5 15.16 14.84 16.5 16.5 16.5H20V18C20 19.1 19.1 20 18 20H6.5C5.12 20 4 18.88 4 17.5V6.5Z"
      fill="#FFFFFF"
    />
    <path
      d="M16.5 9C15.67 9 15 9.67 15 10.5V13.5C15 14.33 15.67 15 16.5 15H20.5C21.05 15 21.5 14.55 21.5 14V10C21.5 9.45 21.05 9 20.5 9H16.5ZM17.5 13C16.95 13 16.5 12.55 16.5 12C16.5 11.45 16.95 11 17.5 11C18.05 11 18.5 11.45 18.5 12C18.5 12.55 18.05 13 17.5 13Z"
      fill="#FFFFFF"
    />
  </svg>
);

const MethodRow: React.FC<{
  method: PaymentMethod;
  onSelect: (method: PaymentMethod) => void;
}> = ({ method, onSelect }) => {
  const isUnavailable = Boolean(method.unavailable);

  return (
    <button
      type="button"
      disabled={isUnavailable}
      onClick={() => {
        if (!isUnavailable) {
          onSelect(method);
        }
      }}
      aria-disabled={isUnavailable}
      className={`w-full rounded-[8px] px-4 py-3 min-h-[64px] flex items-center justify-between gap-3 text-left transition-all duration-150 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0ea657] ${
        isUnavailable
          ? 'bg-[#e8edf3] opacity-85 cursor-not-allowed'
          : 'bg-white hover:bg-[#f8fafc] active:scale-[0.992]'
      }`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className={isUnavailable ? 'opacity-65 grayscale-[20%] shrink-0' : 'shrink-0'}>
          <PaymentLogo id={method.logoId} size={36} />
        </div>
        <div className="min-w-0">
          <div
            className={`text-[15.5px] font-medium leading-tight truncate ${
              isUnavailable ? 'text-[#475569]' : 'text-[#1e2430]'
            }`}
          >
            {method.name}
          </div>
          {isUnavailable ? (
            <div className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#b45309] leading-tight mt-1">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{method.unavailableReason || 'Temporarily not available'}</span>
            </div>
          ) : (
            <div className="text-[13px] text-[#7a8294] leading-tight mt-1 tabular-nums">
              {method.minLabel}
            </div>
          )}
        </div>
      </div>
      {!isUnavailable && <ChevronRight className="w-5 h-5 text-[#b8c0cc] shrink-0" aria-hidden="true" />}
    </button>
  );
};

export const DepositFlow: React.FC<DepositFlowProps> = ({
  customAddresses,
  onUpdateAddress,
  onConfirmPayment,
  onViewHistory,
  onCloseDeposit,
}) => {
  const [activeTab, setActiveTab] = useState<PaymentTab>('popular');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(null);
  const [checkoutSession, setCheckoutSession] = useState<{
    method: PaymentMethod;
    amountUsd: number;
    bonusPercent?: number;
    bonusCode?: string;
    orderId: string;
  } | null>(null);

  const getAddressForMethod = (method: PaymentMethod): string => {
    return customAddresses[method.id] || method.defaultAddress;
  };

  if (checkoutSession) {
    return (
      <CompletePaymentPage
        method={checkoutSession.method}
        amountUsd={checkoutSession.amountUsd}
        bonusPercent={checkoutSession.bonusPercent}
        bonusCode={checkoutSession.bonusCode}
        receivingAddress={getAddressForMethod(checkoutSession.method)}
        orderId={checkoutSession.orderId}
        onBack={() => setCheckoutSession(null)}
        onUpdateAddress={onUpdateAddress}
        onConfirmPayment={onConfirmPayment}
        onFinishToHome={() => {
          setCheckoutSession(null);
          setSelectedMethod(null);
          onCloseDeposit();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#212633] text-white">
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-4 sm:py-6">
        {/* Top Header matching IMG_0151 & IMG_0154 */}
        <header className="flex items-center justify-between gap-4 pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            {selectedMethod && (
              <button
                type="button"
                onClick={() => setSelectedMethod(null)}
                aria-label="Back to payment methods"
                className="w-8 h-8 rounded-full bg-[#303749] hover:bg-[#3a4257] flex items-center justify-center text-[#cbd5e1] hover:text-white transition-colors shrink-0"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}
            <h1 className="text-[22px] sm:text-[24px] font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              Deposit
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              if (selectedMethod) {
                setSelectedMethod(null);
              } else {
                onCloseDeposit();
              }
            }}
            aria-label={selectedMethod ? 'Back to payment list' : 'Close Deposit'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#94a3b8] hover:text-white hover:bg-[#293040] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        {/* Dashed Horizontal Divider */}
        <div className="border-t border-dashed border-[#3b4358] mb-5" />

        {selectedMethod ? (
          <ReceivePanel
            method={selectedMethod}
            receivingAddress={getAddressForMethod(selectedMethod)}
            bdtRate={122}
            onChangeMethod={() => setSelectedMethod(null)}
            onUpdateAddress={onUpdateAddress}
            onConfirmPayment={onConfirmPayment}
            onProceedToCheckout={(details) => {
              const generatedOrderId = String(137000000 + Math.floor(Math.random() * 900000 + 100000));
              setCheckoutSession({
                method: selectedMethod,
                amountUsd: details.amountUsd,
                bonusPercent: details.bonusPercent,
                bonusCode: details.bonusCode,
                orderId: generatedOrderId,
              });
            }}
            onViewHistory={onViewHistory}
          />
        ) : (
          <div>
            {/* Top 3 Category Buttons matching IMG_0151 */}
            <div
              className="grid grid-cols-3 gap-2.5 mb-6"
              role="tablist"
              aria-label="Payment method categories"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'popular'}
                onClick={() => setActiveTab('popular')}
                className={`min-h-[62px] px-2.5 py-2.5 rounded-[8px] border flex flex-col items-center justify-center gap-1.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e] ${
                  activeTab === 'popular'
                    ? 'bg-[#0cb559] border-[#11c964] text-white shadow-sm'
                    : 'bg-[#293040] border-[#3d465b] text-[#e2e8f0] hover:bg-[#31394c]'
                }`}
              >
                <Flame className="w-[18px] h-[18px] fill-white text-white" aria-hidden="true" />
                <span className="text-[12px] font-bold tracking-wide uppercase whitespace-nowrap shrink-0">
                  POPULAR
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'epay'}
                onClick={() => setActiveTab('epay')}
                className={`min-h-[62px] px-2.5 py-2.5 rounded-[8px] border flex flex-col items-center justify-center gap-1.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e] ${
                  activeTab === 'epay'
                    ? 'bg-[#0cb559] border-[#11c964] text-white shadow-sm'
                    : 'bg-[#293040] border-[#3d465b] text-[#e2e8f0] hover:bg-[#31394c]'
                }`}
              >
                <SolidWalletIcon />
                <span className="text-[12px] font-bold tracking-wide uppercase whitespace-nowrap shrink-0">
                  E-PAY
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'crypto'}
                onClick={() => setActiveTab('crypto')}
                className={`min-h-[62px] px-2.5 py-2.5 rounded-[8px] border flex flex-col items-center justify-center gap-1.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22c55e] ${
                  activeTab === 'crypto'
                    ? 'bg-[#0cb559] border-[#11c964] text-white shadow-sm'
                    : 'bg-[#293040] border-[#3d465b] text-[#e2e8f0] hover:bg-[#31394c]'
                }`}
              >
                <Hexagon className="w-[18px] h-[18px] fill-white text-white" aria-hidden="true" />
                <span className="text-[12px] font-bold tracking-wide uppercase whitespace-nowrap shrink-0">
                  CRYPTO
                </span>
              </button>
            </div>

            {activeTab === 'popular' && (
              <section aria-labelledby="section-popular">
                <h2
                  id="section-popular"
                  className="text-[18px] font-semibold text-white mb-3.5 tracking-tight"
                >
                  Popular in your region ({POPULAR_METHODS.length})
                </h2>
                <div className="space-y-2.5">
                  {POPULAR_METHODS.map((method) => (
                    <MethodRow key={method.id} method={method} onSelect={setSelectedMethod} />
                  ))}
                </div>
              </section>
            )}

            {activeTab === 'epay' && (
              <div className="space-y-6">
                <section aria-labelledby="section-epay">
                  <h2
                    id="section-epay"
                    className="text-[18px] font-semibold text-white mb-3.5 tracking-tight"
                  >
                    E-Pay ({EPAY_METHODS.length})
                  </h2>
                  <div className="space-y-2.5">
                    {EPAY_METHODS.map((method) => (
                      <MethodRow key={method.id} method={method} onSelect={setSelectedMethod} />
                    ))}
                  </div>
                </section>

                <section aria-labelledby="section-epay-crypto">
                  <h2
                    id="section-epay-crypto"
                    className="text-[18px] font-semibold text-white mb-3.5 tracking-tight"
                  >
                    Crypto ({CRYPTO_METHODS.length})
                  </h2>
                  <div className="space-y-2.5">
                    {CRYPTO_METHODS.map((method) => (
                      <MethodRow key={method.id} method={method} onSelect={setSelectedMethod} />
                    ))}
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'crypto' && (
              <section aria-labelledby="section-crypto">
                <h2
                  id="section-crypto"
                  className="text-[18px] font-semibold text-white mb-3.5 tracking-tight"
                >
                  Crypto ({CRYPTO_METHODS.length})
                </h2>
                <div className="space-y-2.5">
                  {CRYPTO_METHODS.map((method) => (
                    <MethodRow key={method.id} method={method} onSelect={setSelectedMethod} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
