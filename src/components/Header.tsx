import React from 'react';
import { Plus, Calendar } from 'lucide-react';
import { Language, translations } from '../utils/i18n.ts';

interface HeaderProps {
  onOpenAddModal: () => void;
  activeTab: string;
  setActiveTab: (tab: any) => void;
  availableMonths: { key: string; labelSi: string; labelEn: string }[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  lang: Language;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAddModal,
  activeTab,
  setActiveTab,
  availableMonths,
  selectedMonth,
  onSelectMonth,
  lang,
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

        {/* Desktop Navigation */}
        <nav className="hidden xl:flex items-center gap-1 bg-slate-100 dark:bg-slate-900/60 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'dashboard'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.tabDashboard}
          </button>
          <button
            onClick={() => setActiveTab('transactions')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'transactions'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.tabTransactions}
          </button>
          <button
            onClick={() => setActiveTab('budgets')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'budgets'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.tabBudgets}
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'analytics'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.tabAnalytics}
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'profile'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t.tabProfile}
          </button>
        </nav>

        {/* Action Controls */}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-1.5 md:gap-2">
          {/* Quick Add Button */}
          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-md shadow-indigo-600/30 whitespace-nowrap"
          >
            <Plus size={15} />
            <span className="hidden md:inline">{t.addTransaction}</span>
          </button>

        </div>
      </div>
    </header>
  );
};
