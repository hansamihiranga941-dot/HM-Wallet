import React from 'react';
import { Home, ListOrdered, Target, PieChart, User, Plus } from 'lucide-react';
import { Language, translations } from '../utils/i18n.ts';

interface BottomNavProps {
  activeTab: string;
  setActiveTab: (tab: any) => void;
  onOpenAddModal: () => void;
  lang: Language;
  sidebarOpen: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, setActiveTab, onOpenAddModal, lang, sidebarOpen }) => {
  const t = translations[lang];
  const items = [
    { id: 'dashboard', label: t.tabDashboard, Icon: Home },
    { id: 'transactions', label: t.tabTransactions, Icon: ListOrdered },
    { id: 'budgets', label: t.tabBudgets, Icon: Target },
    { id: 'analytics', label: t.tabAnalytics, Icon: PieChart },
    { id: 'profile', label: t.tabProfile, Icon: User },
  ];

  const addButton = (mobile = false) => (
    <button
      type="button"
      onClick={onOpenAddModal}
      aria-label={t.addTransaction}
      title={t.addTransaction}
      className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white shadow-lg shadow-indigo-600/40 ring-1 ring-white/30 active:scale-95 transition-transform ${mobile ? 'h-11 w-11' : 'h-12 w-12'}`}
    >
      <Plus size={22} strokeWidth={2.5} />
    </button>
  );

  return (
    <>
      {/* Collapsible glass sidebar on larger screens */}
      <aside
        aria-label={lang === 'si' ? 'ප්‍රධාන මෙනුව' : 'Main navigation'}
        aria-hidden={!sidebarOpen}
        className={`fixed left-4 top-[4.5rem] z-40 hidden w-[216px] overflow-hidden rounded-[1.5rem] border border-white/60 bg-white/75 p-3 shadow-[0_18px_55px_rgba(15,23,42,0.24)] backdrop-blur-2xl transition-all duration-300 dark:border-white/10 dark:bg-slate-950/75 lg:flex lg:flex-col ${sidebarOpen ? 'translate-x-0 opacity-100' : 'pointer-events-none -translate-x-[120%] opacity-0'}`}
        style={{ left: 'max(1rem, env(safe-area-inset-left))', maxHeight: 'calc(100dvh - 6rem)' }}
      >
        <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-cyan-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-10 -left-8 h-36 w-36 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="relative mb-4 flex items-center gap-2.5 rounded-2xl border border-white/50 bg-white/35 p-2 dark:border-white/5 dark:bg-slate-900/35">
          <img src="/hm-wallet-logo.jpg" alt="HM Wallet" className="h-10 w-10 shrink-0 rounded-xl bg-slate-950 object-contain shadow-md shadow-indigo-950/20" />
          <div className="min-w-0">
            <div className="truncate text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">HM Wallet</div>
            <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">HM Nexa</div>
          </div>
        </div>

        <nav className="relative flex flex-col gap-1" aria-label={lang === 'si' ? 'පිටු' : 'Pages'}>
          {items.slice(0, 1).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button key={id} type="button" onClick={() => setActiveTab(id)} aria-current={active ? 'page' : undefined}
                className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold transition-all duration-200 ${active ? 'bg-indigo-500/10 text-indigo-700 ring-1 ring-indigo-500/15 dark:bg-indigo-400/10 dark:text-indigo-300' : 'text-slate-600 hover:bg-white/55 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'}`}>
                <Icon size={17} className={active ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-400 group-hover:text-indigo-500'} />
                <span className="flex-1 truncate">{label}</span>
                {active && <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.8)]" />}
              </button>
            );
          })}

          <div className="flex items-center gap-3 rounded-xl px-3 py-1.5">
            {addButton()}
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{t.addTransaction}</span>
          </div>

          {items.slice(1).map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button key={id} type="button" onClick={() => setActiveTab(id)} aria-current={active ? 'page' : undefined}
                className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-xs font-semibold transition-all duration-200 ${active ? 'bg-indigo-500/10 text-indigo-700 ring-1 ring-indigo-500/15 dark:bg-indigo-400/10 dark:text-indigo-300' : 'text-slate-600 hover:bg-white/55 hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'}`}>
                <Icon size={17} className={active ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-400 group-hover:text-indigo-500'} />
                <span className="flex-1 truncate">{label}</span>
                {active && <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.8)]" />}
              </button>
            );
          })}
        </nav>
        <div className="relative mt-3 border-t border-slate-300/50 px-2 pt-3 text-[9px] font-medium text-slate-400 dark:border-white/10 dark:text-slate-500">
          {lang === 'si' ? 'ඔබේ මුදල් සැලසුම' : 'Your money, in balance'}
        </div>
      </aside>

      {/* Compact floating glass dock on phones */}
      <nav aria-label={lang === 'si' ? 'ප්‍රධාන මෙනුව' : 'Main navigation'} className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 flex items-center justify-between gap-1 rounded-[1.35rem] border border-white/70 bg-white/70 px-2 py-2 shadow-[0_16px_50px_rgba(15,23,42,0.22)] backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/70 lg:hidden">
        {items.slice(0, 2).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return <button key={id} type="button" onClick={() => setActiveTab(id)} aria-current={active ? 'page' : undefined} className={`flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${active ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`}><Icon size={18} /><span className="max-w-full truncate px-0.5 text-[9px] font-semibold">{label}</span></button>;
        })}
        <div className="flex shrink-0 items-center justify-center px-0.5">{addButton(true)}</div>
        {items.slice(2).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return <button key={id} type="button" onClick={() => setActiveTab(id)} aria-current={active ? 'page' : undefined} className={`flex min-h-11 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${active ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400'}`}><Icon size={18} /><span className="max-w-full truncate px-0.5 text-[9px] font-semibold">{label}</span></button>;
        })}
      </nav>
    </>
  );
};
