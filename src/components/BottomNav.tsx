import React from 'react';
import { Home, ListOrdered, Target, PieChart, User, Plus } from 'lucide-react';
import { Language, translations } from '../utils/i18n.ts';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  onOpenAddModal: () => void;
  lang: Language;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, setActiveTab, onOpenAddModal, lang }) => {
  const t = translations[lang];
  const items = [
    { id: 'dashboard', label: t.tabDashboard, Icon: Home },
    { id: 'transactions', label: t.tabTransactions, Icon: ListOrdered },
    { id: 'budgets', label: t.tabBudgets, Icon: Target },
    { id: 'analytics', label: t.tabAnalytics, Icon: PieChart },
    { id: 'profile', label: t.tabProfile, Icon: User },
  ];

  const renderItem = ({ id, label, Icon }: typeof items[number]) => {
    const active = activeTab === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => setActiveTab(id)}
        aria-current={active ? 'page' : undefined}
        className={`hm-bottom-nav-item flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${active ? `hm-bottom-nav-active hm-bottom-nav-${id}` : 'text-slate-500 dark:text-slate-400'}`}
      >
        <Icon size={18} />
        <span className="max-w-full truncate px-0.5 text-[9px] font-semibold">{label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label={lang === 'si' ? 'ප්‍රධාන මෙනුව' : 'Main navigation'}
      data-active-tab={activeTab}
      className="hm-bottom-dock fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-0.5 border-t border-slate-200/80 bg-white/90 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(15,23,42,0.10)] backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/90 sm:inset-x-3 sm:bottom-[max(0.75rem,env(safe-area-inset-bottom))] sm:rounded-2xl sm:border sm:px-3 sm:pb-2"
    >
      {items.slice(0, 2).map(renderItem)}
      <div className="flex shrink-0 items-center justify-center px-0.5">
        <button
          type="button"
          onClick={onOpenAddModal}
          aria-label={t.addTransaction}
          title={t.addTransaction}
          className="hm-bottom-add flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white shadow-lg shadow-indigo-600/40 ring-1 ring-white/30 transition-transform active:scale-95"
        >
          <Plus size={22} strokeWidth={2.5} />
        </button>
      </div>
      {items.slice(2).map(renderItem)}
    </nav>
  );
};
