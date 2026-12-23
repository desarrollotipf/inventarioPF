import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown, ArrowUpRight } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  description?: string;
  icon: LucideIcon;
  color?: 'fiesta' | 'blue' | 'emerald' | 'amber' | 'purple' | 'red';
  trend?: string | { value: number | string; isPositive?: boolean };
  onClick?: () => void;
  ariaLabel?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  description,
  icon: Icon,
  trend,
  onClick,
  ariaLabel,
}) => {
  const displaySubtitle = subtitle || description;

  const renderTrend = () => {
    if (!trend) return null;
    if (typeof trend === 'string') {
      return <span className="text-[#334155]">{trend}</span>;
    }
    const isPos = trend.isPositive !== false;
    return (
      <div className={`flex items-center gap-1.5 font-bold tabular-nums ${isPos ? 'text-[#047857]' : 'text-[#B91C1C]'}`}>
        {isPos ? (
          <TrendingUp className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
        ) : (
          <TrendingDown className="w-3.5 h-3.5 text-[#B91C1C]" aria-hidden="true" />
        )}
        <span>{trend.value}% Operatividad</span>
      </div>
    );
  };

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-bold text-[#334155] tracking-wider uppercase">{title}</p>
          <p className="text-3xl font-extrabold tracking-tight text-[#141D3B] tabular-nums">{value}</p>
          {displaySubtitle && <p className="text-xs text-[#52607A] font-medium">{displaySubtitle}</p>}
        </div>
        <div
          className="p-3 rounded-xl bg-[#EEF2F8] text-[#1E2956] border border-[#CBD5E1] group-hover:bg-[#DD1A2B] group-hover:text-white group-hover:border-[#DD1A2B] transition-colors shrink-0"
          aria-hidden="true"
        >
          <Icon className="w-6 h-6" />
        </div>
      </div>
      {trend && (
        <div className="mt-3 pt-3 border-t border-[#CBD5E1] flex items-center justify-between gap-2 text-xs text-[#334155]">
          {renderTrend()}
          {onClick && (
            <ArrowUpRight
              className="w-3.5 h-3.5 text-[#52607A] group-hover:text-[#1E2956] transition-colors shrink-0"
              aria-hidden="true"
            />
          )}
        </div>
      )}
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel || `${title}: ${value}`}
        className="w-full text-left p-5 rounded-2xl relative overflow-hidden transition-colors duration-200 group bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1E2956] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E2956]"
      >
        {content}
      </button>
    );
  }

  return (
    <div className="p-5 rounded-2xl relative overflow-hidden transition-colors duration-200 group bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1E2956]">
      {content}
    </div>
  );
};
