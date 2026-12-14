import type { ReactNode } from 'react';

type StatCardProps = {
  value: number | string;
  label: string;
  icon: ReactNode;
  variant?: 'default' | 'accent';
};

export function StatCard({ value, label, icon, variant = 'default' }: StatCardProps) {
  return (
    <div
      className={`rounded-[16px] p-5 flex flex-col justify-between min-h-[132px] border ${
        variant === 'accent'
          ? 'bg-[#e6f4f0] border-[#e6f4f0]'
          : 'bg-white border-[#dce5e9]'
      }`}
    >
      <div className="flex items-center justify-start text-[#0f665f]">{icon}</div>
      <div className="mt-2">
        <div className="text-[34px] leading-[46px] font-bold text-[#142c38]">{value}</div>
        <div className="text-[16px] leading-[24px] font-medium text-[#41545f]">{label}</div>
      </div>
    </div>
  );
}
