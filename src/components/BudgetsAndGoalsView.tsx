import React, { useState } from 'react';
import {
  Sliders,
  PiggyBank,
  Target,
  Repeat,
  Plus,
  Check,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  X,
  TrendingUp,
  Tag,
  Pencil,
} from 'lucide-react';
import {
  Account,
  CategoryId,
  RecurringRule,
  SavingsGoal,
  Transaction,
  UserAccount,
} from '../types/finance.ts';
import { calculateBudgetProgress, formatRupees, getSriLankaDate } from '../utils/finance.ts';
import { EXPENSE_CATEGORIES, CATEGORIES } from '../utils/categories.ts';
import { CategoryIcon } from './CategoryIcon.tsx';
import { generateId } from '../utils/security.ts';
import { Language, translations } from '../utils/i18n.ts';
import { nextMonthlySalaryDate } from '../utils/recurringDates.ts';
import { getCurrency } from '../utils/currency.ts';

interface BudgetsAndGoalsViewProps {
  user: UserAccount;
  transactions: Transaction[];
  accounts: Account[];
  goals: SavingsGoal[];
  onSaveGoals: (goals: SavingsGoal[]) => void;
  recurringRules: RecurringRule[];
  onSaveRecurringRules: (rules: RecurringRule[]) => void;
  onUpdateOverallBudget: (limit: number, categoryBudgets?: Record<string, number>) => void;
  activeMonth: string;
  lang: Language;
}

export const BudgetsAndGoalsView: React.FC<BudgetsAndGoalsViewProps> = ({
  user,
  transactions,
  accounts,
  goals,
  onSaveGoals,
  recurringRules,
  onSaveRecurringRules,
  onUpdateOverallBudget,
  activeMonth,
  lang,
}) => {
  const t = translations[lang];
  const isSi = lang === 'si';
  const currentMonthKey = activeMonth === 'all' ? getSriLankaDate().slice(0, 7) : activeMonth;
  const currentMonthExpenses = transactions.filter(
    (t) => t.type === 'expense' && t.date?.startsWith(currentMonthKey)
  );
  const totalMonthExpense = currentMonthExpenses.reduce((s, t) => s + t.amount, 0);

  // Overall budget progress
  const overallLimit = user.monthlyBudgetLimit ?? 0;
  const overallProgress = calculateBudgetProgress(totalMonthExpense, overallLimit);

  // Category budgets
  const [categoryBudgets, setCategoryBudgets] = useState<Record<string, number>>(
    user.categoryBudgets || { food: 15000, travel: 10000, classes: 12000, bills: 8000 }
  );

  // Modals state
  const [isAddingGoal, setIsAddingGoal] = useState(false);
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');
  const [newGoalSaved, setNewGoalSaved] = useState('');
  const [newGoalDate, setNewGoalDate] = useState('2027-01-01');

  const [depositGoalId, setDepositGoalId] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState('');

  const [isAddingRecurring, setIsAddingRecurring] = useState(false);
  const [recDesc, setRecDesc] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recType, setRecType] = useState<'expense' | 'income'>('expense');
  const [recCategory, setRecCategory] = useState<CategoryId>('bills');
  const [recFrequency, setRecFrequency] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [editingSalaryId, setEditingSalaryId] = useState<string | null>(null);
  const [salaryAmount, setSalaryAmount] = useState('');
  const [salaryDay, setSalaryDay] = useState('25');
  const [salaryAccountType, setSalaryAccountType] = useState<'cash' | 'bank'>('bank');

  // Handle adding funds to a savings goal
  const handleDepositToGoal = (goalId: string) => {
    const val = parseFloat(depositAmount);
    if (!isNaN(val) && val > 0) {
      const updated = goals.map((g) => {
        if (g.id === goalId) {
          return { ...g, currentAmount: g.currentAmount + val };
        }
        return g;
      });
      onSaveGoals(updated);
      setDepositGoalId(null);
      setDepositAmount('');
    }
  };

  // Create new savings goal
  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(newGoalTarget);
    if (!newGoalTitle.trim() || isNaN(target) || target <= 0) return;

    const newGoal: SavingsGoal = {
      id: generateId('goal'),
      userId: user.id,
      title: newGoalTitle.trim(),
      targetAmount: target,
      currentAmount: parseFloat(newGoalSaved) || 0,
      targetDate: newGoalDate,
      color: '#6366f1',
      createdAt: Date.now(),
    };

    onSaveGoals([...goals, newGoal]);
    setNewGoalTitle('');
    setNewGoalTarget('');
    setNewGoalSaved('');
    setIsAddingGoal(false);
  };

  // Delete goal
  const handleDeleteGoal = (id: string) => {
    onSaveGoals(goals.filter((g) => g.id !== id));
  };

  // Create new recurring rule
  const handleCreateRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(recAmount);
    if (!recDesc.trim() || isNaN(amt) || amt <= 0) return;

    const newRule: RecurringRule = {
      id: generateId('rec'),
      userId: user.id,
      type: recType,
      amount: amt,
      category: recCategory,
      description: recDesc.trim(),
      paymentMethod: 'online',
      accountId: accounts[0]?.id || 'acc-bank',
      frequency: recFrequency,
      nextDueDate: getSriLankaDate(),
      active: true,
    };

    onSaveRecurringRules([...recurringRules, newRule]);
    setRecDesc('');
    setRecAmount('');
    setIsAddingRecurring(false);
  };

  // Toggle recurring rule active
  const handleToggleRecurring = (id: string) => {
    const updated = recurringRules.map((r) =>
      r.id === id ? { ...r, active: !r.active } : r
    );
    onSaveRecurringRules(updated);
  };

  // Delete recurring rule
  const handleDeleteRecurring = (id: string) => {
    onSaveRecurringRules(recurringRules.filter((r) => r.id !== id));
  };

  const startEditSalary = (rule: RecurringRule) => {
    setEditingSalaryId(rule.id);
    setSalaryAmount(String(rule.amount));
    setSalaryDay(String(rule.dayOfMonth ?? Number(rule.nextDueDate.slice(-2))));
    setSalaryAccountType(rule.paymentMethod === 'cash' ? 'cash' : 'bank');
  };

  const saveSalaryChanges = (event: React.FormEvent) => {
    event.preventDefault();
    const amount = Number(salaryAmount);
    const day = Number(salaryDay);
    if (!editingSalaryId || !Number.isFinite(amount) || amount <= 0 || !Number.isInteger(day) || day < 1 || day > 31) return;
    const accountType = salaryAccountType;
    const matchingAccount = accounts.find((account) => account.type === accountType);
    const nextDueDate = nextMonthlySalaryDate(getSriLankaDate(), day);
    onSaveRecurringRules(recurringRules.map((rule) => rule.id === editingSalaryId ? {
      ...rule,
      amount,
      dayOfMonth: day,
      paymentMethod: accountType === 'cash' ? 'cash' : 'online',
      accountId: matchingAccount?.id || `acc-${accountType}-${user.id}`,
      nextDueDate,
      frequency: 'monthly',
      active: true,
    } : rule));
    setEditingSalaryId(null);
  };

  // Save category budget limit
  const handleUpdateCategoryLimit = (catId: string, limit: number) => {
    const updated = { ...categoryBudgets, [catId]: limit };
    setCategoryBudgets(updated);
    onUpdateOverallBudget(overallLimit, updated);
  };

  return (
    <div className="space-y-5">
      {/* 1. Overall Monthly Budget Card */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Sliders size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{t.monthlyBudgetTitle}</h3>
              <p className="text-[11px] text-slate-400">
                {isSi ? `${currentMonthKey} මාසයේ වියදම් ප්‍රගතිය` : `Expense progress for ${currentMonthKey}`}
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-slate-400">{t.budgetLimit}</span>
            <div className="text-sm font-bold text-white tabular-nums">
              {formatRupees(overallLimit, false)}
            </div>
          </div>
        </div>

        {/* Progress Bar & Badges */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-slate-300">
              {overallProgress.isExceeded ? (
                <AlertTriangle size={13} className="text-rose-400" />
              ) : (
                <CheckCircle2 size={13} className="text-emerald-400" />
              )}
              <span>
                {isSi ? 'වියදම:' : 'Spent:'} <strong className="text-white">{formatRupees(totalMonthExpense)}</strong> ({overallProgress.percentage}%)
              </span>
            </span>
            <span className="text-[11px] tabular-nums">
              {overallProgress.isExceeded ? (
                <span className="text-rose-400 font-bold">
                  {t.budgetExceeded} {formatRupees(Math.abs(overallProgress.remaining))}
                </span>
              ) : (
                <span className="text-emerald-400">
                  {t.budgetRemaining}: {formatRupees(overallProgress.remaining)}
                </span>
              )}
            </span>
          </div>

          <div className="w-full h-3 rounded-full bg-slate-950 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                overallProgress.status === 'danger'
                  ? 'bg-rose-500'
                  : overallProgress.status === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-indigo-500'
              }`}
              style={{ width: `${Math.min(overallProgress.percentage, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. Category Budgets Grid */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
              <Tag size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{t.categoryBudgetsTitle}</h3>
              <p className="text-[11px] text-slate-400">{isSi ? 'එක් එක් වියදම් කාණ්ඩය සඳහා වෙන් කළ සීමාවන්' : 'Set a separate limit for each expense category.'}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {EXPENSE_CATEGORIES.map((cat) => {
            const limit = categoryBudgets[cat.id] || 0;
            const spent = currentMonthExpenses
              .filter((t) => t.category === cat.id)
              .reduce((s, t) => s + t.amount, 0);
            const progress = limit > 0 ? calculateBudgetProgress(spent, limit) : null;

            return (
              <div
                key={cat.id}
                className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-2 hover:border-slate-700 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CategoryIcon category={cat.id} size={15} />
                    <span className="text-xs font-bold text-white">{isSi ? cat.nameSi : cat.nameEn}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400">{t.budgetLimit}: </span>
                    <span className="text-xs font-semibold text-slate-200 tabular-nums">
                      {limit > 0 ? formatRupees(limit, false) : (isSi ? 'නැත' : 'None')}
                    </span>
                  </div>
                </div>

                {limit > 0 && progress ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] tabular-nums">
                      <span className="text-slate-400">{isSi ? 'වියදම:' : 'Spent:'} {formatRupees(spent, false)}</span>
                      <span
                        className={`font-semibold ${
                          progress.isExceeded
                            ? 'text-rose-400'
                            : progress.percentage >= 75
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {progress.percentage}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          progress.isExceeded
                            ? 'bg-rose-500'
                            : progress.percentage >= 75
                            ? 'bg-amber-500'
                            : 'bg-indigo-500'
                        }`}
                        style={{ width: `${Math.min(progress.percentage, 100)}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1">
                    <span>{isSi ? 'වියදම:' : 'Spent:'} {formatRupees(spent, false)}</span>
                    <button
                      onClick={() => {
                        const val = prompt(isSi ? `${cat.nameSi} සඳහා මාසික සීමාව (${getCurrency()}):` : `Monthly limit for ${cat.nameEn} (${getCurrency()}):`, '10000');
                        if (val && !isNaN(parseFloat(val))) {
                          handleUpdateCategoryLimit(cat.id, parseFloat(val));
                        }
                      }}
                      className="text-indigo-400 hover:text-indigo-300 text-[11px]"
                    >
                      + {isSi ? 'සීමාවක් සකසන්න' : 'Set a limit'}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Savings Goals Section */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Target size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{t.savingsGoalsTitle}</h3>
              <p className="text-[11px] text-slate-400">{isSi ? 'අනාගත අරමුණු වෙනුවෙන් ඉතිරි කරන්න' : 'Save toward your future plans.'}</p>
            </div>
          </div>
          <button
            onClick={() => setIsAddingGoal(true)}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-emerald-600/30 transition-all"
          >
            <Plus size={13} />
            <span>{isSi ? 'නව ඉලක්කයක්' : 'New Goal'}</span>
          </button>
        </div>

        {/* Add Goal Drawer */}
        {isAddingGoal && (
          <form
            onSubmit={handleCreateGoal}
            className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 animate-in fade-in"
          >
              <div className="text-xs font-bold text-white">{isSi ? 'නව ඉතිරිකිරීමේ ඉලක්කයක් එක් කරන්න' : 'Add a Savings Goal'}</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                required
                placeholder={isSi ? 'ඉලක්කයේ නම (උදා: හදිසි අරමුදල, නව Laptop)' : 'Goal name (e.g., Emergency Fund, New Laptop)'}
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
              <input
                type="number"
                required
                placeholder={isSi ? `ඉලක්ක මුදල (${getCurrency()})` : `Target amount (${getCurrency()})`}
                value={newGoalTarget}
                onChange={(e) => setNewGoalTarget(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
              <input
                type="number"
                placeholder={isSi ? `දැනට ඉතිරි මුදල (${getCurrency()})` : `Amount already saved (${getCurrency()})`}
                value={newGoalSaved}
                onChange={(e) => setNewGoalSaved(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
              <input
                type="date"
                required
                value={newGoalDate}
                onChange={(e) => setNewGoalDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Check size={14} />
                <span>{t.save}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsAddingGoal(false)}
                className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs hover:text-white"
              >
              {t.cancel}
              </button>
            </div>
          </form>
        )}

        {/* Goals List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {goals.map((goal) => {
            const pct = Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100));
            const remaining = goal.targetAmount - goal.currentAmount;

            return (
              <div
                key={goal.id}
                className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-3 hover:border-slate-700 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-white">{goal.title}</h4>
                    <span className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                      <Calendar size={11} />
                <span>{isSi ? 'ඉලක්ක දිනය:' : 'Target date:'} {goal.targetDate}</span>
                    </span>
                  </div>
                  <button
                    onClick={() => handleDeleteGoal(goal.id)}
                    className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-slate-300 font-semibold">
                      {formatRupees(goal.currentAmount, false)} / {formatRupees(goal.targetAmount, false)}
                    </span>
                    <span className="text-emerald-400 font-bold">{pct}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-400 text-right">
                    {t.goalRemaining}: {formatRupees(remaining > 0 ? remaining : 0, false)}
                  </div>
                </div>

                {depositGoalId === goal.id ? (
                  <div className="flex items-center gap-1.5 pt-1">
                    <input
                      type="number"
                      placeholder={isSi ? `මුදල (${getCurrency()})` : `Amount (${getCurrency()})`}
                      value={depositAmount}
                      onChange={(e) => setDepositAmount(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs rounded-lg bg-slate-900 border border-slate-700 text-white"
                    />
                    <button
                      onClick={() => handleDepositToGoal(goal.id)}
                      className="px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white rounded-lg"
                    >
                      {isSi ? 'එක්කරන්න' : 'Add'}
                    </button>
                    <button
                      onClick={() => setDepositGoalId(null)}
                      className="px-1.5 py-1 text-xs text-slate-400"
                    >
                    {t.cancel}
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setDepositGoalId(goal.id)}
                    className="w-full py-1.5 text-[11px] font-semibold text-emerald-300 hover:text-white bg-emerald-950/40 border border-emerald-800/40 hover:bg-emerald-900/40 rounded-xl transition-all flex items-center justify-center gap-1"
                  >
                    <Plus size={12} />
                  <span>{isSi ? 'මුදල් එක් කරන්න' : 'Add Savings'}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Recurring Transactions Section */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <Repeat size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">{t.recurringRulesTitle}</h3>
              <p className="text-[11px] text-slate-400">{isSi ? 'වැටුප්, බිල්පත් සහ කුලී සඳහා නැවත සිදුවන වාර්තා' : 'Schedule repeated salary, bill, and rent entries.'}</p>
            </div>
          </div>
          <button
            onClick={() => setIsAddingRecurring(true)}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-indigo-600/30 transition-all"
          >
            <Plus size={13} />
            <span>{isSi ? 'නව නීතියක්' : 'New Rule'}</span>
          </button>
        </div>

        {/* Add Recurring Rule Drawer */}
        {isAddingRecurring && (
          <form
            onSubmit={handleCreateRecurring}
            className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3 animate-in fade-in"
          >
              <div className="text-xs font-bold text-white">{isSi ? 'නව පුනරාවර්තන නීතියක් සාදන්න' : 'Create a Recurring Rule'}</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                required
                placeholder={isSi ? 'විස්තරය (උදා: මාසික වැටුප, කුලිය)' : 'Description (e.g., Salary, Rent)'}
                value={recDesc}
                onChange={(e) => setRecDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white"
              />
              <input
                type="number"
                required
                placeholder={isSi ? `මුදල (${getCurrency()})` : `Amount (${getCurrency()})`}
                value={recAmount}
                onChange={(e) => setRecAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white"
              />
              <select
                value={recType}
                onChange={(e) => setRecType(e.target.value as any)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-900 border border-slate-800 text-white"
              >
                <option value="expense">{t.expense}</option>
                <option value="income">{t.income}</option>
              </select>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Check size={14} />
                <span>{t.save}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsAddingRecurring(false)}
                className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs hover:text-white"
              >
              {t.cancel}
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-slate-800/60 rounded-2xl bg-slate-950/70 border border-slate-800/80 overflow-hidden">
          {recurringRules.map((rule) => {
            const meta = CATEGORIES[rule.category] || CATEGORIES.other_expense;
            return (
              <div
                key={rule.id}
                className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-900/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <CategoryIcon category={rule.category} size={16} />
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <span>{rule.description}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 capitalize">
                  {rule.frequency === 'monthly' ? t.monthly : rule.frequency === 'weekly' ? t.weekly : t.daily}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                {isSi ? 'මීළඟ දිනය:' : 'Next date:'} {rule.nextDueDate}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div
                    className={`text-xs sm:text-sm font-bold tabular-nums ${
                      rule.type === 'income' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {rule.type === 'income' ? '+' : '-'}
                    {formatRupees(rule.amount)}
                  </div>
                  <button
                    onClick={() => handleToggleRecurring(rule.id)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                      rule.active
                        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {rule.active ? (isSi ? 'සක්‍රීය' : 'Active') : (isSi ? 'අත්හිටුවා ඇත' : 'Paused')}
                  </button>
                  {rule.category === 'salary' && (
                    <button
                      type="button"
                      onClick={() => startEditSalary(rule)}
                      aria-label={isSi ? 'වැටුප වෙනස් කරන්න' : 'Edit salary'}
                      className="p-1 text-slate-400 hover:text-indigo-300 transition-colors"
                    >
                      <Pencil size={14} />
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteRecurring(rule.id)}
                    className="p-1 text-slate-500 hover:text-rose-400 transition-colors"
                  >
                    <X size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        {editingSalaryId && (
          <form onSubmit={saveSalaryChanges} className="mt-3 rounded-xl border border-indigo-500/30 bg-slate-900/70 p-4 space-y-3">
            <h4 className="text-sm font-bold text-white">{isSi ? 'මාසික වැටුප වෙනස් කරන්න' : 'Edit monthly salary'}</h4>
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs text-slate-300">
                {isSi ? `වැටුප් මුදල (${getCurrency()})` : `Salary amount (${getCurrency()})`}
                <input required min="1" step="0.01" type="number" value={salaryAmount} onChange={(e) => setSalaryAmount(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <label className="text-xs text-slate-300">
                {isSi ? 'ලැබෙන දිනය (1–31)' : 'Payday (1–31)'}
                <input required min="1" max="31" type="number" value={salaryDay} onChange={(e) => setSalaryDay(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
            </div>
            <label className="block text-xs text-slate-300">
              {isSi ? 'වැටුප යන ගිණුම' : 'Add salary to'}
              <select value={salaryAccountType} onChange={(e) => setSalaryAccountType(e.target.value as 'cash' | 'bank')} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                <option value="cash">{isSi ? 'මුදල් (Cash)' : 'Cash'}</option>
                <option value="bank">{isSi ? 'බැංකු ගිණුම (Bank)' : 'Bank account'}</option>
              </select>
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditingSalaryId(null)} className="rounded-lg bg-slate-800 px-3 py-2 text-xs text-slate-200">{t.cancel}</button>
              <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white">{t.save}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
