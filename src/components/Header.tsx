import React from 'react';
import { Calendar, Menu } from 'lucide-react';
import { Language, translations } from '../utils/i18n.ts';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  availableMonths: { key: string; labelSi: string; labelEn: string }[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  lang: Language;
  onToggleSidebar: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  availableMonths,
  selectedMonth,
  onSelectMonth,
  lang,
  onToggleSidebar,
}) => {
  const t = translations[lang];

  return (
    <header className="sticky top-0 z-30 w-full bg-white/90 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/80 px-3 md:px-6 py-2.5 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 md:gap-3">
        {/* Brand Zone */}
        <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
          <img src="/hm-wallet-logo.jpg" alt="HM Wallet" className="w-10 h-10 rounded-xl object-contain bg-slate-950 shrink-0" />
          <div>
            <h1 className="text-sm md:text-base font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
              <span>{t.appTitle}</span>
            </h1>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 hidden sm:block">
              {t.appSubtitle}
            </p>
          </div>
        </div>

        <button type="button" onClick={onToggleSidebar} aria-label={lang === 'si' ? 'මෙනුව පෙන්වන්න හෝ සඟවන්න' : 'Show or hide menu'} title={lang === 'si' ? 'මෙනුව' : 'Menu'} className="hidden lg:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white/70 text-slate-700 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-600 dark:border-white/10 dark:bg-slate-900/70 dark:text-slate-200 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300">
          <Menu size={18} />
        </button>

        {/* Month Selector */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-300">
          <Calendar size={13} className="text-indigo-500 shrink-0" />
          <select
            value={selectedMonth}
            onChange={(e) => onSelectMonth(e.target.value)}
            className="bg-transparent text-slate-800 dark:text-white text-xs font-semibold focus:outline-none cursor-pointer"
          >
            <option value="all" className="bg-white dark:bg-slate-900 text-slate-800 dark:text-white">
              {t.allMonths}
            </option>
            {availableMonths.map((m) => (
              <option
                key={m.key}
                value={m.key}
                className="bg-white dark:bg-slate-900 text-slate-800 dark:text-white"
              >
                {lang === 'si' ? m.labelSi : m.labelEn}
              </option>
            ))}
          </select>
        </div>

      </div>
    </header>
  );
};
