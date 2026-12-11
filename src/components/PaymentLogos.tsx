import React from 'react';

export type PaymentLogoId =
  | 'binance'
  | 'bkash'
  | 'nagad'
  | 'usdt-bep20'
  | 'bybit'
  | 'usdt-trc20'
  | 'kucoin'
  | 'usdt-erc20'
  | 'usdt-polygon'
  | 'usdc-erc20'
  | 'usdc-polygon'
  | 'usdc-bep20';

const LOGO_ALT_MAP: Record<PaymentLogoId, string> = {
  binance: 'Binance Pay',
  bkash: 'Bkash (P2C)',
  nagad: 'Nagad (P2C)',
  'usdt-bep20': 'USDT (BEP-20)',
  bybit: 'Bybit Pay',
  'usdt-trc20': 'USDT (TRC-20)',
  kucoin: 'Kucoin Pay',
  'usdt-erc20': 'USDT (ERC-20)',
  'usdt-polygon': 'USDT (Polygon)',
  'usdc-erc20': 'USDC (ERC-20)',
  'usdc-polygon': 'USDC (Polygon)',
  'usdc-bep20': 'USDC (BEP-20)',
};

export const PaymentLogo: React.FC<{ id: PaymentLogoId; size?: number }> = ({ id, size = 36 }) => {
  return (
    <div
      style={{ width: size, height: size }}
      className="flex items-center justify-center shrink-0 select-none"
    >
      <img
        src={`/assets/logos/${id}.png`}
        alt={LOGO_ALT_MAP[id]}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        draggable={false}
        className="w-full h-full object-contain"
      />
    </div>
  );
};
