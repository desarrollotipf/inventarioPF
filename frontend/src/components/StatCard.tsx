import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  description?: string;
  icon: LucideIcon;
  color?: 'fiesta' | 'blue' | 'emerald' | 'amber' | 'purple' | 'red';
  trend?: string | { value: number | string; isPositive?: boolean };
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  description,
  icon: Icon,
  color = 'fiesta',
  trend,
}) => {
  const displaySubtitle = subtitle || description;
  const monoScheme = {
    bg: 'bg-[#FFFFFF] border-[#CBD5E1] text-[#141D3B]',
    glow: 'group-hover:border-neutral-500',
    iconBg: 'bg-[#EEF2F8] text-white border border-neutral-700',
  };

  const scheme = monoScheme;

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

  return (
    <div className="p-5 rounded-2xl relative overflow-hidden transition-colors duration-200 group bg-[#FFFFFF] border border-[#CBD5E1] hover:border-[#1E2956]">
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
        <div className="mt-3 pt-3 border-t border-[#CBD5E1] flex items-center text-xs text-[#334155]">
          {renderTrend()}
        </div>
      )}
    </div>
  );
};
