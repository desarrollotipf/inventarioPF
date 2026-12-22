import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  title?: string;
  subtitle?: string;
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-[72px] h-[72px]',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'sm',
  showText = false,
  title = 'Pollo Fiesta S.A.',
  subtitle,
  className = '',
}) => {
  return (
    <div className={`inline-flex items-center gap-3 shrink-0 ${className}`}>
      <img
        src="/logo-fia.jpg"
        alt="Logo FIA — Pollo Fiesta S.A."
        className={`${SIZE_CLASSES[size]} rounded-full object-cover ring-2 ring-[#1E2956]/25 bg-[#1E2956] shrink-0`}
      />
      {showText && (
        <div className="min-w-0">
          <span className="block text-sm sm:text-base font-black tracking-tight text-[#141D3B] uppercase leading-tight truncate">
            {title}
          </span>
          {subtitle && (
            <span className="hidden sm:block text-[11px] font-semibold text-[#52607A] leading-tight truncate">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default BrandLogo;
