import React from 'react';

const CircleBadge: React.FC<{ code: string; size: number }> = ({ code, size }) => {
  switch (code) {
    case 'US':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#FFFFFF" />
          <rect y="0" width="24" height="2.4" fill="#DC2626" />
          <rect y="4.8" width="24" height="2.4" fill="#DC2626" />
          <rect y="9.6" width="24" height="2.4" fill="#DC2626" />
          <rect y="14.4" width="24" height="2.4" fill="#DC2626" />
          <rect y="19.2" width="24" height="2.4" fill="#DC2626" />
          <rect width="12" height="12" fill="#1D4ED8" />
          <circle cx="3.5" cy="3.5" r="0.9" fill="#FFF" />
          <circle cx="7.5" cy="3.5" r="0.9" fill="#FFF" />
          <circle cx="5.5" cy="6" r="0.9" fill="#FFF" />
          <circle cx="3.5" cy="8.5" r="0.9" fill="#FFF" />
          <circle cx="7.5" cy="8.5" r="0.9" fill="#FFF" />
        </svg>
      );
    case 'DZ':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="12" height="24" fill="#006633" />
          <rect x="12" width="12" height="24" fill="#FFFFFF" />
          <circle cx="12" cy="12" r="4.5" fill="#D21034" />
          <circle cx="13.2" cy="12" r="3.6" fill="#FFFFFF" />
          <path d="M12.5 12L15 11.2L13.5 13.3L13.5 10.7L15 12.8Z" fill="#D21034" />
        </svg>
      );
    case 'BR':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#009C3B" />
          <polygon points="12,4 20,12 12,20 4,12" fill="#FFDF00" />
          <circle cx="12" cy="12" r="4" fill="#002776" />
        </svg>
      );
    case 'CA':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#FFFFFF" />
          <rect width="6" height="24" fill="#D80621" />
          <rect x="18" width="6" height="24" fill="#D80621" />
          <path d="M12 6.5L13.5 10.5L16 10L14 13L15 15.5L12 14.5L9 15.5L10 13L8 10L10.5 10.5Z" fill="#D80621" />
        </svg>
      );
    case 'CH':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#D52B1E" />
          <rect x="10.2" y="6" width="3.6" height="12" fill="#FFFFFF" />
          <rect x="6" y="10.2" width="12" height="3.6" fill="#FFFFFF" />
        </svg>
      );
    case 'MX':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="8" height="24" fill="#006847" />
          <rect x="8" width="8" height="24" fill="#FFFFFF" />
          <rect x="16" width="8" height="24" fill="#CE1126" />
          <circle cx="12" cy="12" r="2.2" fill="#8B5E3C" />
        </svg>
      );
    case 'NZ':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#00247D" />
          <path d="M0 0L12 12M12 0L0 12" stroke="#FFF" strokeWidth="2.2" />
          <path d="M6 0V12M0 6H12" stroke="#CC142B" strokeWidth="1.5" />
          <circle cx="18" cy="8" r="1.2" fill="#CC142B" />
          <circle cx="16" cy="15" r="1.2" fill="#CC142B" />
          <circle cx="19" cy="18" r="1.2" fill="#CC142B" />
        </svg>
      );
    case 'EU':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#003399" />
          <circle cx="12" cy="6" r="1" fill="#FFCC00" />
          <circle cx="16.5" cy="7.5" r="1" fill="#FFCC00" />
          <circle cx="18" cy="12" r="1" fill="#FFCC00" />
          <circle cx="16.5" cy="16.5" r="1" fill="#FFCC00" />
          <circle cx="12" cy="18" r="1" fill="#FFCC00" />
          <circle cx="7.5" cy="16.5" r="1" fill="#FFCC00" />
          <circle cx="6" cy="12" r="1" fill="#FFCC00" />
          <circle cx="7.5" cy="7.5" r="1" fill="#FFCC00" />
        </svg>
      );
    case 'JP':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#FFFFFF" />
          <circle cx="12" cy="12" r="5.5" fill="#BC002D" />
        </svg>
      );
    case 'CO':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="12" fill="#FCD116" />
          <rect y="12" width="24" height="6" fill="#003893" />
          <rect y="18" width="24" height="6" fill="#CE1126" />
        </svg>
      );
    case 'BTC':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#F7931A" />
          <text x="12" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="bold">
            ₿
          </text>
        </svg>
      );
    case 'ETH':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#627EEA" />
          <polygon points="12,4 17,12 12,15 7,12" fill="#FFFFFF" />
          <polygon points="12,16.5 17,13.5 12,20 7,13.5" fill="#DCE4FF" />
        </svg>
      );
    case 'AU':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#EAB308" />
          <text x="12" y="15.5" textAnchor="middle" fill="#1F2937" fontSize="9.5" fontWeight="bold">
            Au
          </text>
        </svg>
      );
    case 'OIL':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#1E293B" />
          <path d="M12 5C12 5 7 11 7 14.5C7 17.5 9.2 19.5 12 19.5C14.8 19.5 17 17.5 17 14.5C17 11 12 5 12 5Z" fill="#F59E0B" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" className="rounded-full overflow-hidden">
          <rect width="24" height="24" fill="#3B82F6" />
          <text x="12" y="15" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="bold">
            {code.slice(0, 3)}
          </text>
        </svg>
      );
  }
};

export const PairFlags: React.FC<{ flagA: string; flagB: string; size?: number }> = ({
  flagA,
  flagB,
  size = 22,
}) => {
  return (
    <div className="inline-flex items-center shrink-0" style={{ width: size * 1.65 }}>
      <div className="rounded-full ring-1 ring-[#1a1f2c] overflow-hidden z-0">
        <CircleBadge code={flagA} size={size} />
      </div>
      <div
        className="rounded-full ring-2 ring-[#1f2433] overflow-hidden z-10"
        style={{ marginLeft: -Math.round(size * 0.35) }}
      >
        <CircleBadge code={flagB} size={size} />
      </div>
    </div>
  );
};
