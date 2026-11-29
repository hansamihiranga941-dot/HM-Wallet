import React from 'react';
import { X, Download, FileText } from 'lucide-react';
import { Language } from '../utils/i18n.ts';

interface ReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl?: string;
  title: string;
  lang: Language;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  isOpen,
  onClose,
  imageUrl,
  title,
  lang,
}) => {
  if (!isOpen || !imageUrl) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative max-w-lg w-full bg-slate-900 border border-slate-800 rounded-3xl p-4 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <FileText size={16} className="text-indigo-400" />
            <span className="truncate">{title} - {lang === 'si' ? 'බිල්පත / රිසිට්පත' : 'Receipt'}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex-1 overflow-auto py-3 flex items-center justify-center bg-slate-950/60 rounded-2xl my-2">
          <img
            src={imageUrl}
            alt={title}
            className="max-w-full max-h-[65vh] object-contain rounded-xl shadow-lg"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
          <a
            href={imageUrl}
            download={`receipt-${title}-${Date.now()}.png`}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-colors flex items-center gap-1.5"
          >
            <Download size={14} />
            <span>{lang === 'si' ? 'බාගන්න' : 'Download'}</span>
          </a>
          <button
            onClick={onClose}
            className="px-3.5 py-2 text-xs text-slate-300 hover:text-white bg-slate-800 rounded-xl transition-colors"
          >
            {lang === 'si' ? 'වසන්න' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
