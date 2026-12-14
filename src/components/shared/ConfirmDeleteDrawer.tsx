import { AlertTriangle } from 'lucide-react';
import { useEffect } from 'react';
import { SlideOverDrawer } from './SlideOverDrawer';

type ConfirmDeleteDrawerProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDeleteDrawer({
  open,
  title,
  message,
  confirmLabel,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDeleteDrawerProps) {
  useEffect(() => {
    if (!open || loading) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        onConfirm();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, loading, onConfirm]);

  return (
    <SlideOverDrawer open={open} title={title} onClose={onCancel}>
      <div className="w-12 h-12 rounded-[12px] bg-[#fceeef] border border-[#ce8a8f] flex items-center justify-center text-[#9e2a2b]">
        <AlertTriangle size={24} />
      </div>

      <p className="text-[17px] leading-[26px] text-[#142c38]">{message}</p>

      <div className="flex flex-col gap-2.5 mt-2">
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="h-[50px] rounded-[10px] bg-[#9e2a2b] hover:bg-[#822122] disabled:opacity-60 text-white font-semibold text-[16px] cursor-pointer transition-colors"
        >
          {loading ? 'جارٍ الحذف...' : confirmLabel}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="h-[50px] rounded-[10px] bg-[#f1f5f6] hover:bg-[#e5ecef] border border-[#dce5e9] text-[#142c38] font-semibold text-[16px] cursor-pointer transition-colors"
        >
          إلغاء
        </button>
      </div>
    </SlideOverDrawer>
  );
}
