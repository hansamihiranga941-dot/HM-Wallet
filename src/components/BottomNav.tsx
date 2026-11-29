import React from 'react';
import { Home, ListOrdered, Target, PieChart, User, Plus } from 'lucide-react';
import { Language, translations } from '../utils/i18n.ts';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  onOpenAddModal: () => void;
  lang: Language;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  setActiveTab,
  onOpenAddModal,
  lang,
}) => {
  const t = translations[lang];

  return (
    <nav className="xl:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-lg border-t border-slate-200 dark:border-slate-800/80 px-2 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] flex items-center justify-around transition-colors">
      <button
        onClick={() => setActiveTab('dashboard')}
        className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] transition-colors ${
          activeTab === 'dashboard'
            ? 'text-indigo-600 dark:text-indigo-400 font-bold'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <Home size={18} />
        <span className="text-[10px] mt-0.5">{t.tabDashboard}</span>
      </button>

      <button
        onClick={() => setActiveTab('transactions')}
        className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] transition-colors ${
          activeTab === 'transactions'
            ? 'text-indigo-600 dark:text-indigo-400 font-bold'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <ListOrdered size={18} />
        <span className="text-[10px] mt-0.5">{t.tabTransactions}</span>
      </button>

      {/* Floating Center Action Button */}
      <button
        onClick={onOpenAddModal}
        aria-label={t.addTransaction}
        className="flex items-center justify-center w-11 h-11 rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white shadow-lg shadow-indigo-600/40 -mt-4 active:scale-95 transition-transform"
      >
        <Plus size={22} />
      </button>

      <button
        onClick={() => setActiveTab('budgets')}
        className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] transition-colors ${
          activeTab === 'budgets'
            ? 'text-indigo-600 dark:text-indigo-400 font-bold'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <Target size={18} />
        <span className="text-[10px] mt-0.5">{t.tabBudgets}</span>
      </button>

      <button
        onClick={() => setActiveTab('analytics')}
        className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] transition-colors ${
          activeTab === 'analytics'
            ? 'text-indigo-600 dark:text-indigo-400 font-bold'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <PieChart size={18} />
        <span className="text-[10px] mt-0.5">{t.tabAnalytics}</span>
      </button>

      <button
        onClick={() => setActiveTab('profile')}
        className={`flex flex-col items-center justify-center min-w-[48px] min-h-[44px] transition-colors ${
          activeTab === 'profile'
            ? 'text-indigo-600 dark:text-indigo-400 font-bold'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
        }`}
      >
        <User size={18} />
        <span className="text-[10px] mt-0.5">{t.tabProfile}</span>
      </button>
    </nav>
  );
};
