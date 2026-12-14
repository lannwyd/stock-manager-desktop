import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

type SlideOverDrawerProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export function SlideOverDrawer({
  open,
  title,
  onClose,
  children,
}: SlideOverDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#102c39]/50 backdrop-blur-[1px] flex justify-start animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-[460px] h-full bg-white rounded-e-[20px] p-6 flex flex-col shadow-2xl overflow-y-auto custom-scroll animate-drawer-in"
        dir="rtl"
      >
        <div className="flex items-center justify-between gap-3 mb-5 shrink-0">
          <h2 className="text-[24px] leading-[34px] font-bold text-[#142c38] truncate">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-10 h-10 rounded-[8px] bg-[#f1f5f6] border border-[#dce5e9] flex items-center justify-center text-[#142c38] hover:bg-[#e4ecef] cursor-pointer transition-colors shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 flex flex-col gap-3.5">{children}</div>
      </div>
    </div>
  );
}
