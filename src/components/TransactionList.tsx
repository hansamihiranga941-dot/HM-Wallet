import React, { useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Edit3,
  Calendar,
  CreditCard,
  Banknote,
  Globe,
  Tag,
  Paperclip,
  ArrowLeftRight,
  Download,
  Printer,
  Building2,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { Account, CategoryId, Transaction, TransactionType } from '../types/finance.ts';
import { CATEGORIES } from '../utils/categories.ts';
import { filterTransactions, formatRupees, groupTransactionsByDate } from '../utils/finance.ts';
import { exportTransactionsToCsv } from '../utils/storage.ts';
import { CategoryIcon } from './CategoryIcon.tsx';
import { Language } from '../utils/i18n.ts';
import { createDailyTransactionsPdf } from '../utils/dailyTransactionsPdf.ts';
import { getCurrency } from '../utils/currency.ts';
import { shareOrDownloadFile } from '../utils/exportFile.ts';

interface TransactionListProps {
  transactions: Transaction[];
  accounts: Account[];
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => void;
  onOpenAddModal: (type?: TransactionType) => void;
  onViewReceipt: (url: string, title: string) => void;
  activePeriod?: string;
  lang: Language;
  userName: string;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  accounts,
  onEdit,
  onDelete,
  onOpenAddModal,
  onViewReceipt,
  activePeriod,
  lang,
  userName,
}) => {
  const isEn = lang === 'en';
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'all'>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [exportError, setExportError] = useState('');
  const [isExporting, setIsExporting] = useState(false);

  const filtered = filterTransactions(transactions, {
    type: typeFilter,
    category: categoryFilter,
    search: searchQuery,
    dateFilter: activePeriod && activePeriod !== 'all' ? activePeriod : dateFilter,
    accountId: accountFilter,
  });

  const grouped = groupTransactionsByDate(filtered);

  const getAccountName = (accId: string) => {
    const acc = accounts.find((a) => a.id === accId);
    return acc ? acc.name : (isEn ? 'Cash' : 'මුදල්');
  };

  const paymentMethodLabel = (method: string) => {
    switch (method) {
      case 'cash':
        return { label: isEn ? 'Cash' : 'මුදල්', icon: Banknote };
      case 'card':
        return { label: isEn ? 'Card' : 'කාඩ්', icon: CreditCard };
      case 'online':
        return { label: 'Online', icon: Globe };
      default:
        return { label: isEn ? 'Cash' : 'මුදල්', icon: Banknote };
    }
  };

  const handleDownloadCsv = async () => {
    try {
      const csv = exportTransactionsToCsv(filtered, userName);
      await shareOrDownloadFile(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `transactions-${new Date().toISOString().slice(0, 10)}.csv`, 'HM Wallet transactions CSV', lang);
      setExportError('');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setExportError(error instanceof Error ? error.message : (isEn ? 'Could not export transactions.' : 'ගනුදෙනු Export කළ නොහැකි විය.'));
    }
  };

  const handleExportPdf = async () => {
    if (!filtered.length || isExporting) {
      if (!filtered.length) setExportError(isEn ? 'There are no matching transactions to export.' : 'Export කිරීමට ගැළපෙන ගනුදෙනු නැත.');
      return;
    }
    setIsExporting(true);
    setExportError('');
    try {
      const reportPeriod = activePeriod && activePeriod !== 'all' ? activePeriod : (isEn ? 'All dates' : 'සියලු දින');
      const title = isEn ? 'Transactions Report' : 'ගනුදෙනු වාර්තාව';
      const pdf = await createDailyTransactionsPdf(filtered, userName, reportPeriod, getCurrency(), isEn ? 'en' : 'si', accounts, title);
      await shareOrDownloadFile(pdf, `hm-wallet-transactions-${new Date().toISOString().slice(0, 10)}.pdf`, 'HM Wallet transactions', lang);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setExportError(error instanceof Error ? error.message : (isEn ? 'Could not prepare the PDF.' : 'PDF සකස් කළ නොහැකි විය.'));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters Header */}
      <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4 backdrop-blur-md space-y-3">
        {/* Search and export actions */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isEn ? 'Search description, category, or amount...' : 'විස්තරය, කාණ්ඩය හෝ මුදල සොයන්න...'}
              className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-950/80 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
              >
                {isEn ? 'Clear' : 'ඉවත් කරන්න'}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button onClick={handleDownloadCsv} title={isEn ? 'Share or download CSV for Excel / Sheets' : 'Excel / Sheets සඳහා CSV Share / බාගන්න'} className="min-h-10 px-2.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-950 border border-slate-800 rounded-xl hover:bg-slate-800 transition-colors flex items-center gap-1.5 shrink-0">
              <Download size={14} className="text-indigo-400" /><span>CSV</span>
            </button>
            <button onClick={handleExportPdf} disabled={isExporting} title={isEn ? 'Export all matching transactions and receipts to PDF' : 'ගැළපෙන ගනුදෙනු හා රිසිට්පත් PDF කරන්න'} className="min-h-10 px-2.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-950 border border-slate-800 rounded-xl hover:bg-slate-800 transition-colors flex items-center gap-1.5 shrink-0 disabled:opacity-50">
              <Printer size={14} className="text-violet-400" /><span>{isExporting ? (isEn ? 'PDF…' : 'සකසමින්…') : 'PDF'}</span>
            </button>
          </div>
        </div>
        {exportError && <p role="alert" className="text-xs text-rose-300">{exportError}</p>}

        {/* Type & Date Range Filter Bars */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Type tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setTypeFilter('all')}
              className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap ${
                typeFilter === 'all' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isEn ? `All (${transactions.length})` : `සියල්ල (${transactions.length})`}
            </button>
            <button
              onClick={() => setTypeFilter('expense')}
              className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap ${
                typeFilter === 'expense'
                  ? 'bg-rose-950/70 text-rose-300 border border-rose-800/50 shadow-sm'
                  : 'text-slate-400 hover:text-rose-400'
              }`}
            >
              {isEn ? 'Expenses' : 'වියදම්'}
            </button>
            <button
              onClick={() => setTypeFilter('income')}
              className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap ${
                typeFilter === 'income'
                  ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/50 shadow-sm'
                  : 'text-slate-400 hover:text-emerald-400'
              }`}
            >
              {isEn ? 'Income' : 'ආදායම්'}
            </button>
            <button
              onClick={() => setTypeFilter('transfer')}
              className={`px-3 py-1.5 font-medium rounded-lg transition-colors whitespace-nowrap ${
                typeFilter === 'transfer'
                  ? 'bg-indigo-950/70 text-indigo-300 border border-indigo-800/50 shadow-sm'
                  : 'text-slate-400 hover:text-indigo-400'
              }`}
            >
              {isEn ? 'Transfers' : 'හුවමාරු'}
            </button>
          </div>

          {/* Date range filter */}
          {!activePeriod && (
            <div className="flex items-center gap-1 text-xs overflow-x-auto pb-0.5">
              {(
                [
                  { id: 'all', label: isEn ? 'All time' : 'සියල්ල' },
                  { id: 'today', label: isEn ? 'Today' : 'අද' },
                  { id: 'week', label: isEn ? 'This week' : 'මේ සතිය' },
                  { id: 'month', label: isEn ? 'This month' : 'මේ මාසය' },
                  { id: 'last_month', label: isEn ? 'Last month' : 'පසුගිය මාසය' },
                ] as const
              ).map((df) => (
                <button
                  key={df.id}
                  onClick={() => setDateFilter(df.id)}
                  className={`px-2.5 py-1 text-[11px] rounded-lg transition-colors whitespace-nowrap ${
                    dateFilter === df.id
                      ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {df.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Account filter chips */}
        {accounts.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs no-scrollbar">
            <span className="text-[11px] text-slate-500 shrink-0">{isEn ? 'Account:' : 'පසුම්බිය:'}</span>
            <button
              onClick={() => setAccountFilter('all')}
              className={`px-2 py-0.5 text-[11px] rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                accountFilter === 'all'
                  ? 'bg-indigo-600 text-white font-medium'
                  : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {isEn ? 'All accounts' : 'සියල්ල'}
            </button>
            {accounts.map((acc) => (
              <button
                key={acc.id}
                onClick={() => setAccountFilter(acc.id)}
                className={`px-2 py-0.5 text-[11px] rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  accountFilter === acc.id
                    ? 'bg-slate-800 text-white border border-slate-600 font-medium'
                    : 'bg-slate-950/70 border border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {acc.name}
              </button>
            ))}
          </div>
        )}

        {/* Category chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs no-scrollbar pt-1 border-t border-slate-800/60">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              categoryFilter === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Tag size={12} className="text-indigo-300" />
            {isEn ? 'All categories' : 'සියලු කාණ්ඩ'}
          </button>
          {Object.values(CATEGORIES).map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                categoryFilter === cat.id
                  ? 'bg-slate-800 text-white border border-slate-600 shadow-sm'
                  : 'bg-slate-950/70 border border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <CategoryIcon category={cat.id} size={13} showBg={false} />
              <span>{isEn ? cat.nameEn : cat.nameSi}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Transactions List Grouped */}
      {grouped.length === 0 ? (
        <div className="rounded-2xl bg-slate-900/50 border border-slate-800 p-8 text-center backdrop-blur-md">
          <div className="w-12 h-12 rounded-2xl bg-indigo-950/50 border border-indigo-800/40 text-indigo-400 flex items-center justify-center mx-auto mb-3">
            <Tag size={24} />
          </div>
          <h3 className="text-sm font-semibold text-white">{isEn ? 'No records found' : 'වාර්තා කිසිවක් හමු නොවීය'}</h3>
          <p className="mt-1 text-xs text-slate-400 max-w-xs mx-auto">
            {isEn ? 'No transactions match these filters. Add your first record now.' : 'තෝරාගත් නිර්ණායකවලට අදාළ ගනුදෙනු වාර්තා නොමැත. පළමු වාර්තාව දැන්ම එක්කරන්න!'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <button
              onClick={() => onOpenAddModal('expense')}
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-all shadow-md shadow-indigo-600/30 inline-flex items-center gap-1.5"
            >
              <Plus size={15} />
              <span>{isEn ? 'Add a new record' : 'අලුත් වාර්තාවක් එක්කරන්න'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => (
            <div key={group.date} className="space-y-2">
              {/* Group Date Header */}
              <div className="flex items-center justify-between px-1 text-xs">
                <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Calendar size={13} className="text-indigo-400" />
                  <span>{group.displayLabel}</span>
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {group.totalExpense > 0 && (
                    <span className="text-rose-400 mr-2">-{formatRupees(group.totalExpense, false)}</span>
                  )}
                  {group.totalIncome > 0 && (
                    <span className="text-emerald-400">+{formatRupees(group.totalIncome, false)}</span>
                  )}
                </span>
              </div>

              {/* Transactions in this Date Group */}
              <div className="rounded-2xl bg-slate-900/70 border border-slate-800 divide-y divide-slate-800/60 overflow-hidden backdrop-blur-md">
                {group.items.map((tx) => {
                  const meta = CATEGORIES[tx.category] || CATEGORIES.other_expense;
                  const PayIcon = paymentMethodLabel(tx.paymentMethod).icon;
                  const fromAcc = getAccountName(tx.accountId);
                  const toAcc = tx.toAccountId ? getAccountName(tx.toAccountId) : '';

                  return (
                    <div
                      key={tx.id}
                      className="p-3 sm:p-4 flex items-center justify-between gap-3 hover:bg-slate-800/30 transition-colors"
                    >
                      {/* Left side: Icon, title, badges */}
                      <div className="flex items-center gap-3 min-w-0">
                        <CategoryIcon category={tx.category} size={18} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs sm:text-sm font-semibold text-white truncate">
                              {tx.description || meta.nameSi}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                              {meta.nameSi}
                            </span>
                            {tx.receiptUrl && (
                              <button
                                onClick={() => onViewReceipt(tx.receiptUrl!, tx.description)}
                                title={isEn ? 'View receipt' : 'රිසිට්පත බලන්න'}
                                className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800/50 flex items-center gap-1 hover:bg-indigo-900 transition-colors"
                              >
                                <Paperclip size={10} />
                                <span>{isEn ? 'Receipt' : 'බිල්පත'}</span>
                              </button>
                            )}
                          </div>

                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-400">
                            {tx.type === 'transfer' ? (
                              <span className="flex items-center gap-1 text-indigo-300 font-medium">
                                <ArrowLeftRight size={11} />
                                <span>
                                  {fromAcc} → {toAcc}
                                </span>
                              </span>
                            ) : (
                              <>
                                <span className="flex items-center gap-1">
                                  <PayIcon size={11} />
                                  <span>{paymentMethodLabel(tx.paymentMethod).label}</span>
                                </span>
                                <span>·</span>
                                <span className="truncate">{fromAcc}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right side: Amount and actions */}
                      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <div className="text-right">
                          <div
                            className={`text-xs sm:text-sm font-bold tabular-nums ${
                              tx.type === 'income'
                                ? 'text-emerald-400'
                                : tx.type === 'expense'
                                ? 'text-rose-400'
                                : 'text-indigo-300'
                            }`}
                          >
                            {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '↔ '}
                            {formatRupees(tx.amount)}
                          </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => onEdit(tx)}
                            aria-label={`${isEn ? 'Edit' : 'සංස්කරණය'}: ${tx.description || (isEn ? meta.nameEn : meta.nameSi)}`}
                            className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 rounded-lg transition-colors"
                            title={isEn ? 'Edit' : 'සංස්කරණය කරන්න'}
                          >
                            <Edit3 size={15} />
                          </button>

                          {confirmDeleteId === tx.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => {
                                  onDelete(tx.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 text-[10px] font-bold bg-rose-600 text-white rounded hover:bg-rose-500 transition-colors"
                              >
                                {isEn ? 'Yes' : 'ඔව්'}
                              </button>
                              <button
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 text-[10px] text-slate-400 hover:text-white"
                              >
                                {isEn ? 'No' : 'නැත'}
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setConfirmDeleteId(tx.id)}
                              aria-label={`${isEn ? 'Delete' : 'මකන්න'}: ${tx.description || (isEn ? meta.nameEn : meta.nameSi)}`}
                              className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition-colors"
                              title={isEn ? 'Delete' : 'මකන්න'}
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
