import type { ReactNode } from 'react';

type EmptyStateCardProps = {
  icon: ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  actionIcon?: ReactNode;
  onAction?: () => void;
};

export function EmptyStateCard({
  icon,
  title,
  description,
  actionLabel,
  actionIcon,
  onAction,
}: EmptyStateCardProps) {
  return (
    <div className="bg-white border border-[#dce5e9] rounded-[16px] p-10 flex flex-col items-center justify-center text-center gap-4 min-h-[280px]">
      <div className="w-18 h-18 rounded-[20px] bg-[#e6f4f0] flex items-center justify-center text-[#0f665f]">
        {icon}
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-[20px] leading-[28px] font-bold text-[#142c38]">{title}</h3>
        {description && (
          <p className="text-[15px] leading-[22px] text-[#41545f]">{description}</p>
        )}
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-1 h-[48px] px-7 rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] text-white font-semibold text-[16px] flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          {actionIcon}
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}
