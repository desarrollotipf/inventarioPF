import React from 'react';

interface BadgeProps {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info' | 'purple' | 'cyan';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'default', children, className = '' }) => {
  const styles = {
    default: 'bg-[#EEF2F8] text-[#141D3B] border-[#CBD5E1]',
    success: 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] font-bold',
    warning: 'bg-[#FEF9C3] text-[#92400E] border-[#FDE047] font-semibold',
    danger: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] font-bold',
    info: 'bg-[#EFF6FF] text-[#1E3A8A] border-[#BFDBFE] font-bold',
    purple: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
    cyan: 'bg-[#ECFEFF] text-[#0E7490] border-[#A5F3FC]',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${styles[variant]} ${className}`}>
      {children}
    </span>
  );
};
