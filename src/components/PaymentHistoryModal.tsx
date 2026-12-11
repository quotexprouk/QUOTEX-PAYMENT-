import React from 'react';
import { X, Trash2, CheckCircle2, Receipt } from 'lucide-react';
import { ReceivedPaymentRecord } from './ReceivePanel';
import { PaymentLogo } from './PaymentLogos';

interface PaymentHistoryModalProps {
  records: ReceivedPaymentRecord[];
  onClose: () => void;
  onClearHistory: () => void;
}

export const PaymentHistoryModal: React.FC<PaymentHistoryModalProps> = ({
  records,
  onClose,
  onClearHistory,
}) => {
  const totalUsd = records.reduce((acc, item) => acc + item.amountUsd, 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Received payments history"
    >
      <div className="w-full sm:max-w-xl bg-[#212633] border border-[#3a4256] rounded-t-2xl sm:rounded-xl max-h-[88vh] flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-dashed border-[#3b4358]">
          <div>
            <h2 className="text-lg font-bold text-white">Received Payments</h2>
            <p className="text-xs text-[#9aa3b8] mt-0.5 tabular-nums">
              {records.length} {records.length === 1 ? 'transaction' : 'transactions'} · Total ${totalUsd.toFixed(2)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {records.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#fca5a5] hover:bg-[#ef4444]/15 transition-colors inline-flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close history"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#9aa3b8] hover:text-white hover:bg-[#2d3548] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-2.5">
          {records.length === 0 ? (
            <div className="py-12 text-center space-y-2.5">
              <div className="w-12 h-12 rounded-xl bg-[#282e3d] border border-[#3a4256] flex items-center justify-center mx-auto text-[#8a94aa]">
                <Receipt className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-white">No received payments yet</p>
              <p className="text-xs text-[#9aa3b8] max-w-xs mx-auto">
                Select any payment method from Popular, E-Pay, or Crypto and submit a TrxID to log received funds.
              </p>
            </div>
          ) : (
            records.map((rec) => (
              <div
                key={rec.id}
                className="bg-white rounded-lg px-4 py-3 flex items-center justify-between gap-3 text-[#1e2430]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PaymentLogo id={rec.logoId} size={34} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#1e2430] truncate">
                        {rec.methodName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0ea657]">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Received</span>
                      </span>
                    </div>
                    <p className="text-xs text-[#64748b] font-mono truncate">
                      TrxID: {rec.trxId}
                    </p>
                    <p className="text-[11px] text-[#8a94aa] truncate">
                      {rec.senderAccount} · {new Date(rec.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-[#1e2430] tabular-nums">
                    +${rec.amountUsd.toFixed(2)}
                  </p>
                  {rec.amountBdt && (
                    <p className="text-[11px] text-[#64748b] tabular-nums">
                      ৳{rec.amountBdt.toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
