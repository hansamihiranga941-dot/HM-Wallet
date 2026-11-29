import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X, RotateCcw } from 'lucide-react';
import { Language } from '../utils/i18n.ts';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  onUndo?: () => void;
  duration?: number;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  lang: Language;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss, lang }) => {
  return (
    <div className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={() => onDismiss(toast.id)} lang={lang} />
      ))}
    </div>
  );
};

const ToastItem: React.FC<{ toast: ToastMessage; onDismiss: () => void; lang: Language }> = ({ toast, onDismiss, lang }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, toast.duration || 4500);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  const icons = {
    success: <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />,
    error: <AlertCircle size={16} className="text-rose-400 shrink-0" />,
    warning: <AlertTriangle size={16} className="text-amber-400 shrink-0" />,
    info: <Info size={16} className="text-indigo-400 shrink-0" />,
  };

  const bgStyles = {
    success: 'bg-slate-900/95 border-emerald-500/40 text-emerald-200',
    error: 'bg-slate-900/95 border-rose-500/40 text-rose-200',
    warning: 'bg-slate-900/95 border-amber-500/40 text-amber-200',
    info: 'bg-slate-900/95 border-indigo-500/40 text-indigo-200',
  };

  return (
    <div
      className={`pointer-events-auto p-3.5 rounded-2xl border shadow-2xl backdrop-blur-xl flex items-center justify-between gap-3 text-xs animate-in slide-in-from-bottom-2 duration-200 ${
        bgStyles[toast.type]
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {icons[toast.type]}
        <span className="font-medium truncate text-white">{toast.message}</span>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {toast.onUndo && (
          <button
            onClick={() => {
              toast.onUndo!();
              onDismiss();
            }}
            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] flex items-center gap-1 transition-colors"
          >
            <RotateCcw size={12} />
            <span>{lang === 'si' ? 'නැවත' : 'Undo'}</span>
          </button>
        )}
        <button
          onClick={onDismiss}
          className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors"
          aria-label="Close notification"
        >
          <X size={14} />
        </button>
      </div>
    </div>
  );
};
