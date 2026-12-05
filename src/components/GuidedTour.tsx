import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { Language } from '../utils/i18n.ts';

const TOUR_STEPS = [
  { tab: 'dashboard', en: ['Your dashboard', 'See this month’s balance, income, expenses, and wallets here.'], si: ['ඔබේ මුල් පිටුව', 'මේ මාසයේ ශේෂය, ආදායම, වියදම් සහ ගිණුම් මෙහි බලන්න.'] },
  { tab: 'transactions', en: ['Add and review entries', 'Use the purple + button to record income, expenses, or transfers. Edit or filter them in Transactions.'], si: ['වාර්තා එක්කර බලන්න', 'දම් පාට + බොත්තමෙන් ආදායම්, වියදම් හෝ හුවමාරු එක්කර Transactions හි ඒවා වෙනස් කරන්න.'] },
  { tab: 'dashboard', en: ['Manage accounts', 'Open Accounts & Wallets from the dashboard to add a cash wallet or bank account and update its balance.'], si: ['ගිණුම් කළමනාකරණය', 'මුදල් පසුම්බියක් හෝ බැංකු ගිණුමක් එක්කර ශේෂය වෙනස් කිරීමට මුල් පිටුවේ Accounts & Wallets විවෘත කරන්න.'] },
  { tab: 'budgets', en: ['Set your plan', 'Set monthly spending limits, savings goals, and recurring salary or bill entries.'], si: ['අයවැය සැලසුම් කරන්න', 'මාසික වියදම් සීමා, ඉතිරි කිරීමේ ඉලක්ක සහ නැවත සිදුවන වැටුප් හෝ බිල්පත් සකසන්න.'] },
  { tab: 'analytics', en: ['Understand your trends', 'Use Analytics to review how income and spending change over time.'], si: ['වියදම් රටා බලන්න', 'කාලයත් සමඟ ආදායම සහ වියදම වෙනස් වන ආකාරය Analytics හි බලන්න.'] },
  { tab: 'profile', en: ['Preferences and safety', 'Change language, currency, theme, backups, reminders, and app lock in Settings.'], si: ['සැකසුම් සහ ආරක්ෂාව', 'Settings තුළ භාෂාව, මුදල් ඒකකය, තේමාව, backup, මතක් කිරීම් සහ app lock වෙනස් කරන්න.'] },
] as const;

export const GuidedTour: React.FC<{ lang: Language; onTabChange: (tab: string) => void; onClose: () => void }> = ({ lang, onTabChange, onClose }) => {
  const [step, setStep] = useState(0);
  const copy = TOUR_STEPS[step];
  const title = lang === 'si' ? copy.si[0] : copy.en[0];
  const description = lang === 'si' ? copy.si[1] : copy.en[1];
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/60 p-4 backdrop-blur-sm sm:items-center" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <section className="w-full max-w-md rounded-3xl border border-indigo-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-indigo-800 dark:bg-slate-900 dark:text-white">
        <div className="flex items-center justify-between"><span className="text-[11px] font-bold uppercase tracking-widest text-indigo-500">{lang === 'si' ? `පියවර ${step + 1} / ${TOUR_STEPS.length}` : `Step ${step + 1} of ${TOUR_STEPS.length}`}</span><button onClick={onClose} aria-label={lang === 'si' ? 'වසා දමන්න' : 'Close'} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={17} /></button></div>
        <h2 id="tour-title" className="mt-4 text-lg font-bold">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p>
        <div className="mt-5 flex items-center gap-2"><button disabled={step === 0} onClick={() => { const next = step - 1; setStep(next); onTabChange(TOUR_STEPS[next].tab); }} className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"><ArrowLeft size={14} />{lang === 'si' ? 'පෙර' : 'Back'}</button><button onClick={() => { if (step === TOUR_STEPS.length - 1) onClose(); else { const next = step + 1; setStep(next); onTabChange(TOUR_STEPS[next].tab); } }} className="ml-auto inline-flex min-h-11 items-center gap-1 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white">{step === TOUR_STEPS.length - 1 ? (lang === 'si' ? 'අවසන්' : 'Finish') : (lang === 'si' ? 'ඊළඟ' : 'Next')}<ArrowRight size={14} /></button></div>
      </section>
    </div>
  );
};
