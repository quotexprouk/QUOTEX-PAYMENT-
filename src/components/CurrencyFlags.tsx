import React from 'react';
import { FlagCode } from '../data/tradingPairs';

interface SingleFlagProps {
  code: FlagCode;
  size?: number;
  className?: string;
}

export const SingleFlag: React.FC<SingleFlagProps> = ({
  code,
  size = 20,
  className = '',
}) => {
  const renderFlagGraphic = () => {
    switch (code) {
      case 'DZD':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="12" height="24" x="0" y="0" fill="#006633" />
            <rect width="12" height="24" x="12" y="0" fill="#FFFFFF" />
            <path
              d="M13.8 8.2A4.2 4.2 0 1 0 13.8 15.8A3.3 3.3 0 1 1 13.8 8.2Z"
              fill="#D21034"
            />
            <polygon
              points="14.2,10.3 14.8,11.6 16.2,11.6 15.1,12.4 15.5,13.7 14.2,12.9 12.9,13.7 13.3,12.4 12.2,11.6 13.6,11.6"
              fill="#D21034"
            />
          </svg>
        );
      case 'BRL':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#009B3A" />
            <polygon points="12,4 21,12 12,20 3,12" fill="#FFDF00" />
            <circle cx="12" cy="12" r="4.2" fill="#002776" />
          </svg>
        );
      case 'MXN':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="8" height="24" x="0" fill="#006847" />
            <rect width="8" height="24" x="8" fill="#FFFFFF" />
            <rect width="8" height="24" x="16" fill="#CE1126" />
            <circle cx="12" cy="12" r="2.1" fill="#8B5A2B" />
          </svg>
        );
      case 'NZD':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#012169" />
            <path d="M0 0L12 12M12 0L0 12" stroke="#FFFFFF" strokeWidth="2.4" />
            <path d="M6 0V12M0 6H12" stroke="#C8102E" strokeWidth="2" />
            <circle cx="17.5" cy="7.5" r="1.3" fill="#C8102E" />
            <circle cx="18.5" cy="14" r="1.4" fill="#C8102E" />
            <circle cx="14.5" cy="18" r="1.2" fill="#C8102E" />
          </svg>
        );
      case 'COP':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="12" y="0" fill="#FCD116" />
            <rect width="24" height="6" y="12" fill="#003893" />
            <rect width="24" height="6" y="18" fill="#CE1126" />
          </svg>
        );
      case 'CAD':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#FFFFFF" />
            <rect width="6.5" height="24" x="0" y="0" fill="#E11D48" />
            <rect width="6.5" height="24" x="17.5" y="0" fill="#E11D48" />
            <path
              d="M12 6.2l1.1 2.7 2.2-.8-.7 2.1 1.9.7-2.2 1.6.4 1.3-2.1-.3v2.5h-1.2v-2.5l-2.1.3.4-1.3-2.2-1.6 1.9-.7-.7-2.1 2.2.8z"
              fill="#E11D48"
            />
          </svg>
        );
      case 'CHF':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#DC2626" />
            <rect x="10" y="5.5" width="4" height="13" rx="0.5" fill="#FFFFFF" />
            <rect x="5.5" y="10" width="13" height="4" rx="0.5" fill="#FFFFFF" />
          </svg>
        );
      case 'EUR':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#1D4ED8" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const cx = 12 + Math.cos(rad) * 6.5;
              const cy = 12 + Math.sin(rad) * 6.5;
              return <circle key={deg} cx={cx} cy={cy} r="1.15" fill="#FACC15" />;
            })}
          </svg>
        );
      case 'USD':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#FFFFFF" />
            {[0, 4, 8, 12, 16, 20].map((y) => (
              <rect key={y} x="0" y={y} width="24" height="2" fill="#DC2626" />
            ))}
            <rect x="0" y="0" width="12" height="12" fill="#1E3A8A" />
            <circle cx="3.5" cy="3.5" r="0.9" fill="#FFFFFF" />
            <circle cx="8" cy="3.5" r="0.9" fill="#FFFFFF" />
            <circle cx="5.8" cy="6.2" r="0.9" fill="#FFFFFF" />
            <circle cx="3.5" cy="8.8" r="0.9" fill="#FFFFFF" />
            <circle cx="8" cy="8.8" r="0.9" fill="#FFFFFF" />
          </svg>
        );
      case 'GBP':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#1E3A8A" />
            <path d="M0 0L24 24M24 0L0 24" stroke="#FFFFFF" strokeWidth="4" />
            <path d="M0 0L24 24M24 0L0 24" stroke="#DC2626" strokeWidth="1.8" />
            <path d="M12 0V24M0 12H24" stroke="#FFFFFF" strokeWidth="6" />
            <path d="M12 0V24M0 12H24" stroke="#DC2626" strokeWidth="3.4" />
          </svg>
        );
      case 'JPY':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#FFFFFF" />
            <circle cx="12" cy="12" r="5.8" fill="#DC2626" />
          </svg>
        );
      case 'AUD':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#1E3A8A" />
            <path d="M0 0L12 12M12 0L0 12" stroke="#FFFFFF" strokeWidth="2.5" />
            <path d="M6 0V12M0 6H12" stroke="#DC2626" strokeWidth="2.2" />
            <circle cx="17.5" cy="7" r="1.3" fill="#FFFFFF" />
            <circle cx="18.5" cy="14.5" r="1.5" fill="#FFFFFF" />
            <circle cx="14" cy="18" r="1.2" fill="#FFFFFF" />
          </svg>
        );
      case 'BTC':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#F7931A" />
            <text x="12" y="16.5" textAnchor="middle" fill="#FFFFFF" fontSize="13.5" fontWeight="bold">
              ₿
            </text>
          </svg>
        );
      case 'ETH':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#627EEA" />
            <polygon points="12,4 17,12 12,15 7,12" fill="#FFFFFF" />
            <polygon points="12,16.5 17,13.5 12,20 7,13.5" fill="#CBD5E1" />
          </svg>
        );
      case 'SOL':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#0F172A" />
            <rect x="6" y="7" width="12" height="2.2" rx="1" fill="#14F195" />
            <rect x="6" y="11" width="12" height="2.2" rx="1" fill="#00C2FF" />
            <rect x="6" y="15" width="12" height="2.2" rx="1" fill="#9945FF" />
          </svg>
        );
      case 'XAU':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#EAB308" />
            <text x="12" y="15.2" textAnchor="middle" fill="#422006" fontSize="9" fontWeight="bold">
              Au
            </text>
          </svg>
        );
      case 'XAG':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#94A3B8" />
            <text x="12" y="15.2" textAnchor="middle" fill="#0F172A" fontSize="9" fontWeight="bold">
              Ag
            </text>
          </svg>
        );
      case 'OIL':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect width="24" height="24" fill="#1E293B" />
            <path d="M12 5C12 5 7 11.5 7 14.5A5 5 0 0 0 17 14.5C17 11.5 12 5 12 5Z" fill="#38BDF8" />
          </svg>
        );
      case 'AAPL':
      case 'TSLA':
      case 'NVDA':
        return (
          <svg viewBox="0 0 24 24" className="w-full h-full">
            <rect
              width="24"
              height="24"
              fill={code === 'TSLA' ? '#DC2626' : code === 'NVDA' ? '#16A34A' : '#334155'}
            />
            <text x="12" y="15" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="bold">
              {code.slice(0, 2)}
            </text>
          </svg>
        );
    }
  };

  return (
    <span
      style={{ width: size, height: size }}
      className={`inline-block rounded-full overflow-hidden border border-[#222737] shrink-0 ${className}`}
    >
      {renderFlagGraphic()}
    </span>
  );
};

interface CurrencyPairFlagsProps {
  base: FlagCode;
  quote: FlagCode;
  size?: number;
}

export const CurrencyPairFlags: React.FC<CurrencyPairFlagsProps> = ({
  base,
  quote,
  size = 20,
}) => {
  return (
    <span className="inline-flex items-center shrink-0">
      <SingleFlag code={base} size={size} className="z-10" />
      <SingleFlag code={quote} size={size} className="-ml-1.5 z-0" />
    </span>
  );
};
