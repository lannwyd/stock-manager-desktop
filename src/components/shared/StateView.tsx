import { Lottie } from 'lottie-react';
import chatbotAnim from '../../assets/animations/chatbot.json';
import errorAnim from '../../assets/animations/Error.json';

type StateViewProps = {
  kind: 'loading' | 'error';
  onRetry?: () => void;
};

export function StateView({ kind, onRetry }: StateViewProps) {
  const isError = kind === 'error';

  return (
    <div className="flex-1 flex items-center justify-center p-6 min-h-[400px]">
      <div className="bg-white border border-[#dce5e9] rounded-[16px] p-8 flex flex-col items-center text-center gap-3 w-full max-w-md">
        <div className="w-44 h-44">
          <Lottie src={isError ? errorAnim : chatbotAnim} loop />
        </div>
        <h2 className="text-[20px] font-bold text-[#142c38]">
          {isError ? 'تعذّر تحميل البيانات' : 'يتم التحميل...'}
        </h2>
        {isError && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 h-[48px] px-8 rounded-[10px] bg-[#0f665f] hover:bg-[#0c524c] text-white font-semibold text-[16px] cursor-pointer transition-colors"
          >
            إعادة المحاولة
          </button>
        )}
      </div>
    </div>
  );
}
