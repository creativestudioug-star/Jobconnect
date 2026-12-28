import React, { useState } from 'react';
import { BRAND } from '../config/brand';

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="36" height="36" rx="9" fill="#00182D" />
    <path
      d="M11 14.5C11 12.8431 12.3431 11.5 14 11.5H22C23.6569 11.5 25 12.8431 25 14.5V22.5C25 24.1569 23.6569 25.5 22 25.5H14C12.3431 25.5 11 24.1569 11 22.5V14.5Z"
      stroke="#FFFFFF"
      strokeWidth="2"
    />
    <path
      d="M15 11.5V10.5C15 9.39543 15.8954 8.5 17 8.5H19C20.1046 8.5 21 9.39543 21 10.5V11.5"
      stroke="#00E879"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M15 18.5L17.2 20.7L21.5 16.2"
      stroke="#00E879"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

interface BrandWordmarkProps {
  variant?: 'dark' | 'light';
  className?: string;
}

export const BrandWordmark: React.FC<BrandWordmarkProps> = ({
  variant = 'dark',
  className = 'text-xl',
}) => (
  <span
    className={`font-display font-bold tracking-[-0.02em] leading-none ${
      variant === 'light' ? 'text-white' : 'text-[#00182D] dark:text-white'
    } ${className}`}
  >
    {BRAND.prefix}
    <span className={variant === 'light' ? 'text-[#00E879]' : 'text-[#047857] dark:text-[#00E879]'}>
      {BRAND.accentSuffix}
    </span>
  </span>
);

interface CompanyLogoProps {
  logoKey: string;
  logoUrl?: string;
  name: string;
  brandColor?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const CompanyLogo: React.FC<CompanyLogoProps> = ({
  logoKey,
  logoUrl,
  name,
  brandColor = '#00182D',
  size = 'md',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const baseSizeClass =
    size === 'sm'
      ? 'w-10 h-10 text-xs rounded-lg'
      : size === 'lg'
        ? 'w-16 h-16 text-lg rounded-xl'
        : 'w-12 h-12 text-sm rounded-xl';
  const sizeClass = `${baseSizeClass} ${className}`.trim();

  if (logoUrl && !imgFailed) {
    return (
      <img
        src={logoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 object-cover border border-slate-200 bg-white`}
      />
    );
  }

  const initials = (name || 'JC')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  switch (logoKey) {
    case 'mtn':
      return (
        <div
          className={`${sizeClass} shrink-0 flex items-center justify-center bg-[#FFCB05] text-[#00182D] font-bold tracking-tight border border-[#E5B700]`}
          role="img"
          aria-label={name}
        >
          MTN
        </div>
      );
    case 'stanbic':
      return (
        <div
          className={`${sizeClass} shrink-0 flex items-center justify-center bg-[#0033A1] text-white font-bold tracking-tight`}
          role="img"
          aria-label={name}
        >
          SB
        </div>
      );
    case 'safeboda':
      return (
        <div
          className={`${sizeClass} shrink-0 flex items-center justify-center bg-[#F97316] text-white font-bold tracking-tight`}
          role="img"
          aria-label={name}
        >
          SB+
        </div>
      );
    case 'centenary':
      return (
        <div
          className={`${sizeClass} shrink-0 flex items-center justify-center bg-[#006837] text-white font-bold tracking-tight`}
          role="img"
          aria-label={name}
        >
          CB
        </div>
      );
    case 'tugende':
      return (
        <div
          className={`${sizeClass} shrink-0 flex items-center justify-center bg-[#047857] text-white font-bold tracking-tight`}
          role="img"
          aria-label={name}
        >
          TG
        </div>
      );
    case 'total':
      return (
        <div
          className={`${sizeClass} shrink-0 flex items-center justify-center bg-white border border-slate-200 text-[#EE3124] font-bold tracking-tight`}
          role="img"
          aria-label={name}
        >
          TE
        </div>
      );
    case 'ensibuuko':
      return (
        <div
          className={`${sizeClass} shrink-0 flex items-center justify-center bg-[#00182D] text-[#00E879] font-bold tracking-tight`}
          role="img"
          aria-label={name}
        >
          EN
        </div>
      );
    case 'clinicpesa':
      return (
        <div
          className={`${sizeClass} shrink-0 flex items-center justify-center bg-[#0D9488] text-white font-bold tracking-tight`}
          role="img"
          aria-label={name}
        >
          CP
        </div>
      );
    default:
      return (
        <div
          className={`${sizeClass} shrink-0 flex items-center justify-center text-white font-semibold tracking-tight`}
          style={{ backgroundColor: brandColor }}
          role="img"
          aria-label={name}
        >
          {initials}
        </div>
      );
  }
};
