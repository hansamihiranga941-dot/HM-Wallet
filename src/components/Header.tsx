import React from 'react';
import {
  LogOut,
  Plus,
  Calendar,
  Sun,
  Moon,
  Globe,
  Smartphone,
} from 'lucide-react';
import { UserAccount } from '../types/finance.ts';
import { Language, translations } from '../utils/i18n.ts';

interface HeaderProps {
  user: UserAccount | null;
  onLogout: () => void;
  onOpenAddModal: () => void;
  onOpenApkModal: () => void;
  activeTab: string;
  setActiveTab: (tab: any) => void;
  availableMonths: { key: string; labelSi: string; labelEn: string }[];
  selectedMonth: string;
  onSelectMonth: (month: string) => void;
  lang: Language;
  onToggleLang: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onLogout,
  onOpenAddModal,
  onOpenApkModal,
  activeTab,
  setActiveTab,
  availableMonths,
  selectedMonth,
  onSelectMonth,
  lang,
  onToggleLang,
  theme,
  onToggleTheme,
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
          {/* Language Switcher Pill */}
          <button
            onClick={onToggleLang}
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 transition-all"
            title={lang === 'si' ? 'භාෂාව මාරු කරන්න' : 'Change language'}
          >
            <Globe size={13} className="text-indigo-500" />
            <span>{lang === 'si' ? '🇬🇧 English' : '🇱🇰 සිංහල'}</span>
          </button>

          {/* Theme Toggle (Dark / Bright) */}
          <button
            onClick={onToggleTheme}
            className="p-1.5 md:px-2.5 md:py-1.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 transition-all flex items-center gap-1"
            title={theme === 'dark' ? t.themeLight : t.themeDark}
          >
            {theme === 'dark' ? (
              <Sun size={15} className="text-amber-400" />
            ) : (
              <Moon size={15} className="text-indigo-500" />
            )}
            <span className="hidden md:inline">
              {theme === 'dark' ? t.themeLight : t.themeDark}
            </span>
          </button>

          {/* APK / Mobile App Guide Button */}
          <a
            href="https://drive.google.com/uc?export=download&id=1fzTynn1T3qNJdHBoSnBM-xeWlUtY7nf3"
            download
            className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/40 border border-indigo-200 dark:border-indigo-800/60 text-indigo-700 dark:text-indigo-300 transition-all"
            title="Download & Install Android App"
          >
            <Smartphone size={14} />
            <span className="hidden sm:inline">Android App</span>
          </a>

          {/* Quick Add Button */}
          <button
            onClick={onOpenAddModal}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-md shadow-indigo-600/30 whitespace-nowrap"
          >
            <Plus size={15} />
            <span className="hidden md:inline">{t.addTransaction}</span>
          </button>

          {/* User profile & Logout */}
          {user && (
            <div className="flex items-center gap-1.5 pl-1.5 border-l border-slate-200 dark:border-slate-800">
              <div
                className="w-7 h-7 rounded-full bg-indigo-100 dark:bg-slate-800 flex items-center justify-center text-xs font-bold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-slate-700"
                title={`${user.name} (${user.email || user.phoneNumber})`}
              >
                {user.name.slice(0, 1).toUpperCase()}
              </div>
              <button
                onClick={onLogout}
                aria-label={t.logout}
                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors"
                title={t.logout}
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
