import React, { useState } from 'react';
import {
  PieChart,
  BarChart2,
  AlertCircle,
  Lightbulb,
  Sparkles,
  Printer,
  Calendar,
  FileText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { MonthlySummary, Transaction, TransactionType } from '../types/finance.ts';
import {
  calculateCategoryBreakdown,
  calculateMonthlyComparison,
  formatRupees,
} from '../utils/finance.ts';
import { CategoryIcon } from './CategoryIcon.tsx';
import { Language } from '../utils/i18n.ts';
import { createAnalyticsPdf } from '../utils/analyticsPdf.ts';
import { getCurrency } from '../utils/currency.ts';
import { shareOrDownloadFile } from '../utils/exportFile.ts';

interface AnalyticsViewProps {
  transactions: Transaction[];
  summary: MonthlySummary;
  activePeriod: string;
  lang: Language;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  transactions,
  summary,
  activePeriod,
  lang,
}) => {
  const isEn = lang === 'en';
  const [activeType, setActiveType] = useState<TransactionType>('expense');
  const [chartMonthsCount, setChartMonthsCount] = useState<number>(6);
  const [hoveredWeekday, setHoveredWeekday] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  // Period-aware category breakdown
  const breakdown = calculateCategoryBreakdown(transactions, activeType, activePeriod);
  const totalAmount = activeType === 'expense' ? summary.totalExpense : summary.totalIncome;

  // Monthly comparison data for Recharts bar chart
  const monthlyData = calculateMonthlyComparison(transactions, chartMonthsCount);

  // Calculate highest category
  const topCategory = breakdown.length > 0 ? breakdown[0] : null;

  // Calculate average daily spending over the active period
  const periodTransactions = transactions.filter((t) => {
    if (activePeriod && activePeriod !== 'all') {
      return t.date?.startsWith(activePeriod);
    }
    return true;
  });
  const expenseTransactions = periodTransactions.filter((t) => t.type === 'expense');
  const uniqueDates = Array.from(new Set(expenseTransactions.map((t) => t.date)));
  const activeDaysCount = Math.max(1, uniqueDates.length);
  const avgDailyExpense = summary.totalExpense > 0 ? Math.round(summary.totalExpense / activeDaysCount) : 0;
  const largestExpense = expenseTransactions.reduce<Transaction | null>((largest, item) => !largest || item.amount > largest.amount ? item : largest, null);
  const weekdaySpending = Array.from({ length: 7 }, (_, weekday) => {
    const day = new Intl.DateTimeFormat(isEn ? 'en' : 'si-LK', { weekday: 'short', timeZone: 'UTC' })
      .format(new Date(Date.UTC(2024, 0, 7 + weekday, 12)));
    const amount = expenseTransactions.reduce((total, item) => {
      const parsed = /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? new Date(`${item.date}T12:00:00Z`).getUTCDay() : -1;
      return total + (parsed === weekday ? item.amount : 0);
    }, 0);
    return { weekday, day, amount };
  });
  const busiestSpendingDay = weekdaySpending.reduce((largest, item) => item.amount > largest.amount ? item : largest, weekdaySpending[0]);

  // Print monthly summary report
  const handlePrintReport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportError('');
    try {
      const blob = await createAnalyticsPdf(summary, monthlyData, breakdown, activePeriod || 'all', getCurrency(), avgDailyExpense, uniqueDates.length, isEn ? 'en' : 'si');
      const suffix = (activePeriod || 'all').replace(/[^a-zA-Z0-9-]/g, '-');
      await shareOrDownloadFile(blob, `hm-wallet-analytics-${suffix}.pdf`, 'HM Wallet Analytics', isEn ? 'en' : 'si');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setExportError(error instanceof Error ? error.message : (isEn ? 'Could not prepare the analytics PDF.' : 'Analytics PDF සකස් කළ නොහැකි විය.'));
    } finally {
      setIsExporting(false);
    }
  };

  // Custom Tooltip for Recharts
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const dataItem = payload[0].payload;
      return (
        <div className="rounded-xl bg-slate-900/95 border border-slate-700 p-3 shadow-2xl backdrop-blur-md text-xs space-y-1.5">
          <div className="font-bold text-white border-b border-slate-800 pb-1 flex items-center justify-between gap-4">
            <span>{isEn ? dataItem.labelEn : dataItem.labelSi} ({dataItem.monthKey})</span>
            <span
              className={`font-semibold tabular-nums ${
                dataItem.balance >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {isEn ? 'Balance:' : 'ශේෂය:'} {formatRupees(dataItem.balance, false)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 text-emerald-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>{isEn ? 'Income:' : 'ආදායම:'}</span>
            </span>
            <span className="font-bold tabular-nums">+{formatRupees(dataItem.income)}</span>
          </div>
          <div className="flex items-center justify-between gap-4 text-rose-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              <span>{isEn ? 'Expense:' : 'වියදම:'}</span>
            </span>
            <span className="font-bold tabular-nums">-{formatRupees(dataItem.expense)}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4 print:text-black">
      {/* Analytics KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur-md">
          <div className="text-[11px] text-slate-400">{isEn ? 'Top expense category' : 'වැඩිම වියදම් කාණ්ඩය'}</div>
          <div className="mt-1 text-sm sm:text-base font-bold text-white truncate">
            {topCategory ? (isEn ? topCategory.nameEn : topCategory.nameSi) : (isEn ? 'None' : 'නැත')}
          </div>
          {topCategory && (
            <div className="text-[11px] text-rose-400 tabular-nums">
              {formatRupees(topCategory.amount)} ({topCategory.percentage}%)
            </div>
          )}
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur-md">
          <div className="text-[11px] text-slate-400">{isEn ? 'Average daily expense' : 'දෛනික සාමාන්‍ය වියදම'}</div>
          <div className="mt-1 text-sm sm:text-base font-bold text-white tabular-nums">
            {formatRupees(avgDailyExpense, false)}
          </div>
          <div className="text-[10px] text-slate-400">{isEn ? `Average across ${activeDaysCount} spending days` : `වියදම් කළ දින ${activeDaysCount} ක සාමාන්‍යය`}</div>
        </div>

        <div className="col-span-2 sm:col-span-1 p-4 rounded-2xl bg-slate-900/70 border border-slate-800 backdrop-blur-md">
          <div className="text-[11px] text-slate-400">
            {summary.isDeficit ? (isEn ? 'Budget deficit rate' : 'අයවැය හිඟ ප්‍රතිශතය') : (isEn ? 'Savings rate' : 'ඉතිරි කිරීමේ ප්‍රතිශතය')}
          </div>
          <div
            className={`mt-1 text-sm sm:text-base font-bold tabular-nums ${
              summary.isDeficit ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {summary.savingsRate}%
          </div>
          <div className="text-[11px] text-slate-400">
            {isEn ? 'Balance:' : 'ශේෂය:'} {formatRupees(summary.balance, false)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="text-[11px] text-slate-400">{isEn ? 'Largest expense' : 'වැඩිම තනි වියදම'}</div>
          <div className="mt-1 truncate text-sm font-bold text-rose-300">{largestExpense ? formatRupees(largestExpense.amount) : formatRupees(0)}</div>
          <div className="mt-0.5 truncate text-[10px] text-slate-400">{largestExpense?.description || (isEn ? 'No expenses in this period' : 'මෙම කාලයේ වියදම් නැත')}</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
          <div className="text-[11px] text-slate-400">{isEn ? 'Highest spend day' : 'වැඩිම වියදම් දවස'}</div>
          <div className="mt-1 text-sm font-bold text-cyan-300">{busiestSpendingDay.amount ? busiestSpendingDay.day : (isEn ? 'No data' : 'දත්ත නැත')}</div>
          <div className="mt-0.5 text-[10px] text-slate-400">{formatRupees(busiestSpendingDay.amount)} · {expenseTransactions.length} {isEn ? 'expense entries' : 'වියදම්'}</div>
        </div>
      </div>

      {/* Monthly Bar Chart (Recharts) */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-4 sm:p-5 backdrop-blur-md space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart2 size={17} className="text-indigo-400" />
              <span>{isEn ? 'Monthly income vs expenses' : 'මාසික ආදායම් හා වියදම් සැසඳීම'}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {isEn ? 'Compare income and spending trends over recent months' : 'පසුගිය මාසවල ආදායම සහ වියදම් ප්‍රවණතාවය සංසන්දනය කරන්න'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setChartMonthsCount(3)}
                className={`px-3 py-1 font-medium rounded-lg transition-colors ${
                  chartMonthsCount === 3
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {isEn ? '3 months' : 'මාස 3'}
              </button>
              <button
                onClick={() => setChartMonthsCount(6)}
                className={`px-3 py-1 font-medium rounded-lg transition-colors ${
                  chartMonthsCount === 6
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {isEn ? '6 months' : 'මාස 6'}
              </button>
            </div>

            <button
              onClick={handlePrintReport}
              disabled={isExporting}
              title={isEn ? 'Share or download full analytics PDF' : 'සම්පූර්ණ Analytics PDF Share / බාගන්න'}
              aria-label={isEn ? 'Export analytics PDF' : 'Analytics PDF ලබාගන්න'}
              className="min-h-10 px-3 rounded-xl bg-slate-950 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors disabled:opacity-50"
            >
              <span className="flex items-center gap-1.5"><Printer size={15} />{isEn ? (isExporting ? 'Preparing…' : 'PDF') : (isExporting ? 'සකස් කරමින්…' : 'PDF')}</span>
            </button>
          </div>
        </div>
        {exportError && <p role="alert" className="text-xs text-rose-300">{exportError}</p>}

        {/* Recharts Bar Chart Container */}
        <div className="w-full h-64 pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.08)" vertical={false} />
              <XAxis
                dataKey={isEn ? 'labelEn' : 'labelSi'}
                stroke="#94a3b8"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: 'rgba(148, 163, 184, 0.2)' }}
              />
              <YAxis
                stroke="#94a3b8"
                fontSize={10}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value) => (value >= 1000 ? `${(value / 1000).toFixed(0)}k` : `${value}`)}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} />
              <Legend
                verticalAlign="top"
                align="right"
                iconType="circle"
                wrapperStyle={{ paddingBottom: '12px', fontSize: '11px' }}
                formatter={(value) => <span className="text-slate-300 text-xs font-medium mr-2">{value}</span>}
              />
              <Bar dataKey="income" name={isEn ? 'Income' : 'ආදායම'} fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={28} />
              <Bar dataKey="expense" name={isEn ? 'Expenses' : 'වියදම'} fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Comparison Series Footer Banner */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-800/80 text-xs">
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <span className="text-[11px] text-slate-400">{isEn ? 'Total income:' : 'මුළු සංසන්දිත ආදායම:'}</span>
            <div className="font-bold text-emerald-400 tabular-nums">
              +{formatRupees(monthlyData.reduce((s, m) => s + m.income, 0), false)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <span className="text-[11px] text-slate-400">{isEn ? 'Total expenses:' : 'මුළු සංසන්දිත වියදම:'}</span>
            <div className="font-bold text-rose-400 tabular-nums">
              -{formatRupees(monthlyData.reduce((s, m) => s + m.expense, 0), false)}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
            <span className="text-[11px] text-slate-400">{isEn ? 'Net savings:' : 'ශුද්ධ ඉතිරිය:'}</span>
            <div className="font-bold text-indigo-300 tabular-nums">
              {formatRupees(
                monthlyData.reduce((s, m) => s + (m.income - m.expense), 0),
                false
              )}
            </div>
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5" aria-label={isEn ? 'Spending by weekday' : 'සතියේ දින අනුව වියදම්'}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white">{isEn ? 'Spending rhythm' : 'සතියේ වියදම් රටාව'}</h3>
            <p className="mt-1 text-[11px] text-slate-400">{isEn ? 'Expenses grouped by weekday for this period' : 'තෝරාගත් කාලයේ සතියේ දින අනුව වියදම්'}</p>
          </div>
          <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-2.5 py-1 text-[10px] font-semibold text-cyan-200">{isEn ? 'Peak' : 'ඉහළම'} · {busiestSpendingDay.day}</span>
        </div>
        <div className="mt-4 grid grid-cols-7 items-end gap-2">
          {weekdaySpending.map((item) => {
            const height = item.amount ? Math.max(8, Math.round((item.amount / Math.max(1, ...weekdaySpending.map((day) => day.amount))) * 68)) : 3;
            return <div key={item.weekday} className="group relative min-w-0 text-center" title={`${item.day}: ${formatRupees(item.amount)}`} tabIndex={0} onMouseEnter={() => setHoveredWeekday(item.weekday)} onMouseLeave={() => setHoveredWeekday(null)} onFocus={() => setHoveredWeekday(item.weekday)} onBlur={() => setHoveredWeekday(null)} aria-label={`${item.day}: ${formatRupees(item.amount)}`}>
              {hoveredWeekday === item.weekday && <div role="status" className="absolute bottom-full left-1/2 z-20 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-left text-[11px] shadow-xl"><div className="font-semibold text-slate-200">{item.day}</div><div className="mt-0.5 font-bold tabular-nums text-white">{formatRupees(item.amount)}</div></div>}
              <div className="flex h-[72px] items-end justify-center"><div className={`w-full max-w-8 rounded-t-lg ${item.weekday === busiestSpendingDay.weekday && item.amount ? 'bg-gradient-to-t from-cyan-600 to-indigo-400' : 'bg-slate-700'}`} style={{ height: `${height}px` }} /></div>
              <div className="mt-1 truncate text-[9px] font-medium text-slate-400">{item.day}</div>
              <div className="mt-0.5 truncate text-[9px] tabular-nums text-slate-300">{item.amount ? formatRupees(item.amount, false) : '—'}</div>
            </div>;
          })}
        </div>
      </section>

      {/* Category Breakdown Card */}
      <div className="rounded-2xl bg-slate-900/70 border border-slate-800 p-5 backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <PieChart size={16} className="text-indigo-400" />
              <span>{isEn ? 'Category analysis' : 'කාණ්ඩ අනුව විශ්ලේෂණය'}</span>
            </h3>
            <p className="text-xs text-slate-400">
              {activeType === 'expense' ? (isEn ? 'How expenses are distributed' : 'වියදම් බෙදී ඇති ආකාරය') : (isEn ? 'Where income came from' : 'ආදායම් ලැබුණු ආකාරය')}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setActiveType('expense')}
              className={`px-3 py-1 font-medium rounded-lg transition-colors ${
                activeType === 'expense'
                  ? 'bg-rose-950/80 text-rose-300 border border-rose-800/60'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {isEn ? 'Expenses' : 'වියදම්'}
            </button>
            <button
              onClick={() => setActiveType('income')}
              className={`px-3 py-1 font-medium rounded-lg transition-colors ${
                activeType === 'income'
                  ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800/60'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {isEn ? 'Income' : 'ආදායම්'}
            </button>
          </div>
        </div>

        {/* Total in category */}
        <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between">
          <span className="text-xs text-slate-400">{isEn ? 'Total:' : 'මුළු එකතුව:'}</span>
          <span className="text-sm font-bold text-white tabular-nums">{formatRupees(totalAmount)}</span>
        </div>

        {/* Visual Progress Bar Strip */}
        {breakdown.length > 0 && (
          <div className="space-y-1.5">
            <div className="h-3 w-full rounded-full bg-slate-950 overflow-hidden flex">
              {breakdown.map((item) => (
                <div
                  key={item.category}
                  title={`${isEn ? item.nameEn : item.nameSi}: ${item.percentage}%`}
                  style={{
                    width: `${Math.max(item.percentage, 2)}%`,
                    backgroundColor: item.color,
                  }}
                  className="h-full transition-all duration-300"
                />
              ))}
            </div>
            <p className="text-[10px] text-slate-500 text-right">{isEn ? `${breakdown.length} categories` : `කාණ්ඩ ${breakdown.length} ක්`}</p>
          </div>
        )}

        {/* Category List */}
        {breakdown.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-400">{isEn ? 'No data yet' : 'දත්ත නොමැත'}</div>
        ) : (
          <div className="space-y-3 pt-2">
            {breakdown.map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <CategoryIcon category={item.category} size={14} />
                    <span className="font-medium text-white">{isEn ? item.nameEn : item.nameSi}</span>
                    <span className="text-[11px] text-slate-400">({item.count})</span>
                  </div>
                  <div className="flex items-center gap-2 tabular-nums">
                    <span className="text-slate-300 font-semibold">{formatRupees(item.amount)}</span>
                    <span className="text-xs font-bold" style={{ color: item.color }}>
                      {item.percentage}%
                    </span>
                  </div>
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-950 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${item.percentage}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Smart Financial Insights */}
      <div className="rounded-2xl bg-indigo-950/30 border border-indigo-800/40 p-5 backdrop-blur-md space-y-3">
        <h3 className="text-xs sm:text-sm font-bold text-indigo-300 flex items-center gap-2">
          <Lightbulb size={16} className="text-indigo-400" />
          <span>{isEn ? 'Smart financial insights' : 'ස්මාර්ට් මුදල් කළමනාකරණ උපදෙස්'}</span>
        </h3>

        <div className="space-y-2 text-xs text-slate-300">
          {summary.isDeficit ? (
            <div className="p-3 rounded-xl bg-rose-950/40 border border-rose-800/40 flex items-start gap-2.5">
              <AlertCircle size={16} className="text-rose-400 shrink-0 mt-0.5" />
              <div>
                <><strong className="text-rose-300">{isEn ? 'Attention:' : 'අවධානයට:'}</strong> {isEn ? `Your expenses exceeded your income during this period (deficit ${Math.abs(summary.savingsRate)}%). Reduce non-essential spending or focus on savings goals.` : `මෙම කාලය තුළ වියදම් ආදායම ඉක්මවා ඇත (හිඟය ${Math.abs(summary.savingsRate)}%). අත්‍යවශ්‍ය නොවන වියදම් අඩු කර ඉතිරි කිරීමේ ඉලක්ක වෙත යොමුවන්න.`}</>
              </div>
            </div>
          ) : summary.savingsRate >= 30 ? (
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-800/40 flex items-start gap-2.5">
              <Sparkles size={16} className="text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <><strong className="text-emerald-300">{isEn ? 'Excellent!' : 'ඉතා විශිෂ්ටයි!'}</strong> {isEn ? `You saved ${summary.savingsRate}% of your income. Consider setting this aside for an emergency fund.` : `ඔබ ආදායමෙන් ${summary.savingsRate}% ක් ඉතිරි කර ඇත. එය හදිසි අරමුදලකට වෙන් කිරීම සලකා බලන්න.`}</>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-800/40 flex items-start gap-2.5">
              <AlertCircle size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <div>
                <><strong className="text-amber-300">{isEn ? 'Steady progress:' : 'සාමාන්‍ය තත්ත්වය:'}</strong> {isEn ? `Your savings rate is ${summary.savingsRate}%. Limiting unnecessary shopping and snacks may help increase savings.` : `ඔබේ ඉතිරිකිරීමේ අනුපාතය ${summary.savingsRate}% කි. අනවශ්‍ය වියදම් සීමා කිරීමෙන් ඉතිරිය වැඩි කළ හැක.`}</>
              </div>
            </div>
          )}

          {topCategory && topCategory.percentage > 35 && (
            <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 flex items-start gap-2.5">
              <CategoryIcon category={topCategory.category} size={14} />
              <div>
                {isEn ? <>Your largest expense is <strong className="text-white">{topCategory.nameEn}</strong> ({topCategory.percentage}%). Consider setting a budget limit for this category.</> : <>ඔබේ වැඩිම වියදම <strong className="text-white">{topCategory.nameSi}</strong> සඳහා යොමුවී ඇත ({topCategory.percentage}%). එම කාණ්ඩය සඳහා අයවැය සීමාවක් සකසන්න.</>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
