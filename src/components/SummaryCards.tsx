import React, { useState } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  PiggyBank,
  AlertTriangle,
  CheckCircle2,
  Sliders,
  ArrowLeftRight,
  Building2,
  Banknote,
  Smartphone,
} from 'lucide-react';
import { Account, MonthlySummary } from '../types/finance.ts';
import { calculateBudgetProgress, formatRupees } from '../utils/finance.ts';
import { Language, translations } from '../utils/i18n.ts';
import { getCurrency } from '../utils/currency.ts';

interface SummaryCardsProps {
  summary: MonthlySummary;
  budgetLimit: number;
  incomeLimit: number;
  showIncomeLimit: boolean;
  onUpdateBudget: (newLimit: number) => void;
  accounts: Account[];
  onOpenAccountsModal: () => void;
  onOpenTransferModal: () => void;
  periodLabel: string;
  lang: Language;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({
  summary,
  budgetLimit,
  incomeLimit,
  showIncomeLimit,
  onUpdateBudget,
  accounts,
  onOpenAccountsModal,
  onOpenTransferModal,
  periodLabel,
  lang,
}) => {
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [newBudgetVal, setNewBudgetVal] = useState(budgetLimit.toString());

  const t = translations[lang];
  const budgetInfo = calculateBudgetProgress(summary.totalExpense, budgetLimit);

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(newBudgetVal);
    if (!isNaN(parsed) && parsed > 0) {
      onUpdateBudget(parsed);
      setIsEditingBudget(false);
    }
  };

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'cash':
        return Banknote;
      case 'bank':
        return Building2;
      case 'wallet':
        return Smartphone;
      default:
        return Wallet;
    }
  };

  return (
    <div className="space-y-4">
      {/* Primary Net Balance Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 dark:from-indigo-950/80 dark:via-slate-900 dark:to-purple-950/60 border border-indigo-400/30 dark:border-indigo-500/20 p-5 sm:p-6 shadow-xl text-white">
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 dark:bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-100 dark:text-indigo-300">
              <Wallet size={15} />
              <span>
                {t.currentBalance} · <strong className="text-white font-semibold">{periodLabel}</strong>
              </span>
            </div>
            <div
              className={`mt-1.5 text-2xl sm:text-4xl font-extrabold tracking-tight tabular-nums ${
                summary.balance >= 0 ? 'text-white' : 'text-rose-200 dark:text-rose-400'
              }`}
            >
              {formatRupees(summary.balance)}
            </div>
            <div className="mt-1.5 flex items-center gap-2 text-xs text-indigo-100/90 dark:text-slate-300">
              <span
                className={`flex items-center gap-1 font-semibold ${
                  summary.isDeficit
                    ? 'text-rose-200 dark:text-rose-400'
                    : 'text-emerald-300 dark:text-emerald-400'
                }`}
              >
                <PiggyBank size={14} />
                <span>
                  {summary.isDeficit
                    ? `${t.monthlyDeficit}: ${summary.savingsRate}%`
                    : `${t.savingsRate}: ${summary.savingsRate}%`}
                </span>
              </span>
              <span>·</span>
              <span className="text-indigo-200 dark:text-slate-400">
                {summary.transactionCount} {lang === 'si' ? 'වාර්තා' : 'records'}
              </span>
            </div>
          </div>

          {/* Quick Stats side */}
          <div className="flex sm:flex-col gap-2">
            <div className="flex-1 sm:flex-initial bg-white/10 dark:bg-slate-900/80 border border-white/20 dark:border-slate-800 rounded-2xl px-3.5 py-2 flex items-center justify-between gap-3">
              <span className="text-[11px] text-indigo-100 dark:text-slate-400">{t.budgetLimit}</span>
              <span className="text-xs font-bold text-white tabular-nums">
                {budgetLimit > 0 ? formatRupees(budgetLimit, false) : (lang === 'si' ? 'සකසා නැත' : 'Not set')}
              </span>
            </div>
            <button
              onClick={() => {
                setNewBudgetVal(budgetLimit.toString());
                setIsEditingBudget(!isEditingBudget);
              }}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-white/20 hover:bg-white/30 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 border border-white/25 dark:border-indigo-800/50 rounded-2xl transition-all flex items-center justify-center gap-1.5"
            >
              <Sliders size={13} />
              <span>{t.setBudgetLimit}</span>
            </button>
          </div>
        </div>

        {/* Budget Edit Form */}
        {isEditingBudget && (
          <form
            onSubmit={handleSaveBudget}
            className="mt-4 pt-3.5 border-t border-white/20 dark:border-indigo-500/20 flex flex-wrap items-center gap-2 animate-in fade-in"
          >
            <label className="text-xs text-white dark:text-slate-300 w-full sm:w-auto">
              {lang === 'si' ? `නව මාසික වියදම් සීමාව (${getCurrency()}):` : `New Monthly Limit (${getCurrency()}):`}
            </label>
            <input
              type="number"
              min="1000"
              step="500"
              value={newBudgetVal}
              onChange={(e) => setNewBudgetVal(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-xl bg-white/20 dark:bg-slate-950 border border-white/30 dark:border-slate-700 text-white placeholder-white/60 focus:outline-none w-36 tabular-nums"
              placeholder="45000"
            />
            <button
              type="submit"
              className="px-3 py-1.5 text-xs font-semibold bg-white text-indigo-700 hover:bg-slate-100 rounded-xl transition-colors shadow-sm"
            >
              {t.save}
            </button>
            <button
              type="button"
              onClick={() => setIsEditingBudget(false)}
              className="px-3 py-1.5 text-xs text-indigo-100 hover:text-white"
            >
              {t.cancel}
            </button>
          </form>
        )}

        {/* Budget Limit Progress Bar */}
        {budgetLimit > 0 && (
          <div className="mt-4 pt-3 border-t border-white/20 dark:border-slate-800/80">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-indigo-100 dark:text-slate-300 flex items-center gap-1.5">
                {budgetInfo.isExceeded ? (
                  <AlertTriangle size={13} className="text-amber-300 dark:text-rose-400" />
                ) : (
                  <CheckCircle2 size={13} className="text-emerald-300 dark:text-emerald-400" />
                )}
                <span>
                  {t.budgetSpent}: <strong className="text-white tabular-nums">{budgetInfo.percentage}%</strong>
                </span>
              </span>
              <span className="text-indigo-100/90 dark:text-slate-400 tabular-nums text-[11px]">
                {budgetInfo.isExceeded ? (
                  <span className="text-amber-200 dark:text-rose-400 font-semibold">
                    {t.budgetExceeded}: {formatRupees(Math.abs(budgetInfo.remaining))}
                  </span>
                ) : (
                  <span>{t.budgetRemaining}: {formatRupees(budgetInfo.remaining)}</span>
                )}
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-black/20 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  budgetInfo.status === 'danger'
                    ? 'bg-rose-400 dark:bg-rose-500'
                    : budgetInfo.status === 'warning'
                    ? 'bg-amber-300 dark:bg-amber-500'
                    : 'bg-emerald-300 dark:bg-emerald-400'
                }`}
                style={{ width: `${Math.min(budgetInfo.percentage, 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* 2-Column Split: Income vs Expense Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {/* Total Income Card */}
        <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-emerald-200 dark:border-emerald-900/40 p-4 relative overflow-hidden shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <TrendingUp size={14} />
              <span>{t.monthlyIncome}</span>
            </span>
            <div className="w-6 h-6 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <TrendingUp size={13} />
            </div>
          </div>
          <div className="mt-2 text-lg sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
            +{formatRupees(summary.totalIncome)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {lang === 'si' ? 'වැටුප්, දීමනා හා වෙනත්' : 'Salary, Allowance & Gifts'}
          </p>
          {showIncomeLimit && incomeLimit > 0 && (
            <div className="mt-3 border-t border-emerald-100 dark:border-emerald-900/50 pt-2.5">
              <div className="mb-1.5 flex justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                <span>{lang === 'si' ? 'ආදායම් සීමාව' : 'Income limit'}</span>
                <span className="tabular-nums">{Math.round((summary.totalIncome / incomeLimit) * 100)}% · {formatRupees(Math.max(0, incomeLimit - summary.totalIncome), false)} {lang === 'si' ? 'ඉතිරියි' : 'left'}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-emerald-100 dark:bg-slate-800">
                <div className={`h-full rounded-full transition-all duration-500 ${summary.totalIncome >= incomeLimit ? 'bg-amber-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, (summary.totalIncome / incomeLimit) * 100)}%` }} />
              </div>
            </div>
          )}
        </div>

        {/* Total Expense Card */}
        <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-rose-200 dark:border-rose-900/40 p-4 relative overflow-hidden shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
              <TrendingDown size={14} />
              <span>{t.monthlyExpense}</span>
            </span>
            <div className="w-6 h-6 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400">
              <TrendingDown size={13} />
            </div>
          </div>
          <div className="mt-2 text-lg sm:text-2xl font-bold text-slate-900 dark:text-white tabular-nums tracking-tight">
            -{formatRupees(summary.totalExpense)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {lang === 'si' ? 'ගමන්, කෑම, පංති ගාස්තු' : 'Travel, Food, Bills, Classes'}
          </p>
        </div>
      </div>

      {/* Accounts & Wallets Ribbon */}
      {accounts.length > 0 && (
        <div className="rounded-3xl bg-white dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 p-4 shadow-sm backdrop-blur-md space-y-2.5">
          <div className="flex items-center justify-between px-0.5">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Wallet size={14} className="text-indigo-500" />
              <span>{t.walletsAndAccounts}</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onOpenTransferModal}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
              >
                <ArrowLeftRight size={12} />
                <span>{t.transfer}</span>
              </button>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <button
                onClick={onOpenAccountsModal}
                className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              >
                {t.all} →
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {accounts.slice(0, 3).map((acc) => {
              const Icon = getAccountIcon(acc.type);
              return (
                <div
                  key={acc.id}
                  onClick={onOpenAccountsModal}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 cursor-pointer transition-all flex flex-col justify-between"
                >
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                    <Icon size={13} style={{ color: acc.color }} />
                    <span className="truncate font-medium">{acc.name}</span>
                  </div>
                  <div className="mt-1 text-xs sm:text-sm font-extrabold text-slate-800 dark:text-white tabular-nums">
                    {formatRupees(acc.balance || 0, false)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
