import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Check,
  Banknote,
  CreditCard,
  Globe,
  Paperclip,
  Trash2,
  ArrowLeftRight,
  Repeat,
  Image as ImageIcon,
} from 'lucide-react';
import {
  Account,
  CategoryId,
  PaymentMethod,
  Transaction,
  TransactionType,
} from '../types/finance.ts';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, CATEGORIES } from '../utils/categories.ts';
import { CategoryIcon } from './CategoryIcon.tsx';
import { getSriLankaDate } from '../utils/finance.ts';
import { Language } from '../utils/i18n.ts';
import { getCurrency } from '../utils/currency.ts';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  onSave: (tx: {
    id?: string;
    type: TransactionType;
    amount: number;
    category: CategoryId;
    description: string;
    date: string;
    paymentMethod: PaymentMethod;
    accountId: string;
    toAccountId?: string;
    receiptUrl?: string;
    isRecurring?: boolean;
    recurringFrequency?: 'daily' | 'weekly' | 'monthly';
  }) => void;
  editingTransaction?: Transaction | null;
  defaultType?: TransactionType;
  lang: Language;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  accounts,
  onSave,
  editingTransaction,
  defaultType = 'expense',
  lang,
}) => {
  const isEn = lang === 'en';
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amountStr, setAmountStr] = useState('');
  const [category, setCategory] = useState<CategoryId>('food');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getSriLankaDate());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [accountId, setAccountId] = useState<string>('');
  const [toAccountId, setToAccountId] = useState<string>('');
  const [receiptUrl, setReceiptUrl] = useState<string | undefined>(undefined);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize or reset form state
  useEffect(() => {
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountStr(editingTransaction.amount.toString());
      setCategory(editingTransaction.category);
      setDescription(editingTransaction.description || '');
      setDate(editingTransaction.date || getSriLankaDate());
      setPaymentMethod(editingTransaction.paymentMethod || 'cash');
      setAccountId(editingTransaction.accountId || accounts[0]?.id || '');
      setToAccountId(editingTransaction.toAccountId || accounts[1]?.id || '');
      setReceiptUrl(editingTransaction.receiptUrl);
      setIsRecurring(Boolean(editingTransaction.isRecurring));
    } else {
      setType(defaultType);
      setAmountStr('');
      setCategory(defaultType === 'income' ? 'salary' : defaultType === 'transfer' ? 'transfer' : 'food');
      setDescription('');
      setDate(getSriLankaDate());
      setPaymentMethod('cash');
      setAccountId(accounts[0]?.id || '');
      setToAccountId(accounts[1]?.id || accounts[0]?.id || '');
      setReceiptUrl(undefined);
      setIsRecurring(false);
    }
    setErrorMsg('');
  }, [editingTransaction, isOpen, accounts, defaultType]);

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    if (newType === 'expense' && CATEGORIES[category]?.type !== 'expense') {
      setCategory('food');
    } else if (newType === 'income' && CATEGORIES[category]?.type !== 'income') {
      setCategory('salary');
    } else if (newType === 'transfer') {
      setCategory('transfer');
      if (!description) setDescription(isEn ? 'Account transfer' : 'ගිණුම් හුවමාරුව');
    }
  };

  const handleAddQuickAmount = (val: number) => {
    const current = parseFloat(amountStr) || 0;
    setAmountStr((current + val).toString());
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg(isEn ? 'Image file must be smaller than 5 MB.' : 'ඡායාරූප ගොනුව 5MB ට වඩා කුඩා විය යුතුය.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setReceiptUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amountStr);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setErrorMsg(isEn ? 'Enter a valid amount greater than zero.' : 'ශූන්‍යයට වැඩි වලංගු මුදලක් ඇතුළත් කරන්න.');
      return;
    }

    if (type === 'transfer' && accountId && toAccountId && accountId === toAccountId) {
      setErrorMsg(isEn ? 'Choose two different accounts for the transfer.' : 'හුවමාරුව සඳහා වෙනස් ගිණුම් දෙකක් තෝරන්න.');
      return;
    }

    const defaultDesc = description.trim() || (isEn ? CATEGORIES[category]?.nameEn : CATEGORIES[category]?.nameSi) || (isEn ? 'Record' : 'වාර්තාව');

    onSave({
      id: editingTransaction ? editingTransaction.id : undefined,
      type,
      amount: parsedAmount,
      category,
      description: defaultDesc,
      date,
      paymentMethod,
      accountId: accountId || accounts[0]?.id || 'acc-cash',
      toAccountId: type === 'transfer' ? toAccountId : undefined,
      receiptUrl,
      isRecurring,
      recurringFrequency: isRecurring ? recurringFrequency : undefined,
    });
    onClose();
  };

  if (!isOpen) return null;

  const currentCategories = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/65 backdrop-blur-xl animate-in fade-in duration-200">
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-slate-900/90 border border-white/10 shadow-[0_30px_100px_-25px_rgba(79,70,229,0.45)] backdrop-blur-2xl overflow-hidden max-h-[92vh] flex flex-col"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        {/* Mobile drag bar */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-12 h-1.5 bg-slate-700 rounded-full" />
        </div>

        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h2 id="modal-title" className="text-sm sm:text-base font-bold text-white">
            {editingTransaction
              ? (isEn ? 'Edit record' : 'වාර්තාව සංස්කරණය කරන්න')
              : type === 'transfer'
              ? (isEn ? 'Transfer between accounts' : 'ගිණුම් අතර මුදල් මාරු කරන්න')
              : (isEn ? 'Add a new record' : 'අලුත් වාර්තාවක් එක්කරන්න')}
          </h2>
          <button
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'වසන්න'}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body Form */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-800 text-xs text-rose-300">
              {errorMsg}
            </div>
          )}

          {/* 3-Way Type Segmented Control */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-950 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => handleTypeChange('expense')}
              className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all text-center ${
                type === 'expense'
                  ? 'bg-rose-600 text-white shadow-md shadow-rose-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isEn ? 'Expense' : 'වියදම'}
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('income')}
              className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all text-center ${
                type === 'income'
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isEn ? 'Income' : 'ආදායම'}
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange('transfer')}
              className={`py-2 px-2 text-xs font-semibold rounded-lg transition-all text-center ${
                type === 'transfer'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isEn ? 'Transfer' : 'හුවමාරුව'}
            </button>
          </div>

          {/* Amount Input & Quick Shortcuts */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {isEn ? `Amount (${getCurrency()}): *` : `මුදල (${getCurrency()}): *`}
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                {getCurrency()}
              </span>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                placeholder="0.00"
                className="w-full pl-10 pr-4 py-2.5 text-lg font-bold rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-600 focus:outline-none focus:border-indigo-500 tabular-nums"
              />
            </div>

            {/* Quick Chips */}
            <div className="flex items-center gap-1.5 mt-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-[11px] text-slate-500 shrink-0">{isEn ? 'Quick:' : 'ක්ෂණික:'}</span>
              {[100, 500, 1000, 2500, 5000].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleAddQuickAmount(val)}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 border border-slate-700/60"
                >
                  +{val.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          {/* Transfer Specific: From Account -> To Account */}
          {type === 'transfer' ? (
            <div className="p-3.5 rounded-2xl bg-indigo-950/30 border border-indigo-800/40 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
                <ArrowLeftRight size={14} />
                <span>{isEn ? 'Transfer details' : 'ගිණුම් හුවමාරු තොරතුරු'}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    {isEn ? 'From account:' : 'මාරු කරන ගිණුම:'}
                  </label>
                  <select
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({getCurrency()} {a.balance.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-300 mb-1">
                    {isEn ? 'To account:' : 'ලැබෙන ගිණුම:'}
                  </label>
                  <select
                    value={toAccountId}
                    onChange={(e) => setToAccountId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({getCurrency()} {a.balance.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Account / Wallet selector */}
              {accounts.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {type === 'expense' ? (isEn ? 'Pay from account:' : 'වියදම් වන ගිණුම:') : (isEn ? 'Deposit to account:' : 'ආදායම ලැබෙන ගිණුම:')}
                  </label>
                  <select
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} ({isEn ? 'Balance' : 'ශේෂය'}: {getCurrency()} {a.balance.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Category Grid */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {isEn ? 'Category:' : 'කාණ්ඩය:'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {currentCategories.map((cat) => {
                    const isSelected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all ${
                          isSelected
                            ? 'bg-indigo-950/60 border-indigo-500 text-white ring-1 ring-indigo-500/50'
                            : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <CategoryIcon category={cat.id} size={14} />
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">{cat.nameSi}</div>
                          <div className="text-[10px] text-slate-400 truncate">{cat.nameEn}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* Description & Note Input */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {isEn ? 'Description:' : 'විස්තරය:'}
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={(isEn ? CATEGORIES[category]?.nameEn : CATEGORIES[category]?.nameSi) || (isEn ? 'Add a note' : 'විස්තරයක් සටහන් කරන්න')}
              className="w-full px-3.5 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Date Picker & Payment Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {isEn ? 'Date:' : 'දිනය:'}
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:border-indigo-500"
              />
            </div>

            {type !== 'transfer' && (
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  {isEn ? 'Payment method:' : 'ගෙවීම් ක්‍රමය:'}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('cash')}
                    className={`py-2 text-[11px] rounded-lg border flex flex-col items-center gap-1 transition-colors ${
                      paymentMethod === 'cash'
                        ? 'bg-indigo-950/60 border-indigo-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Banknote size={14} />
                    <span>{isEn ? 'Cash' : 'මුදල්'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('card')}
                    className={`py-2 text-[11px] rounded-lg border flex flex-col items-center gap-1 transition-colors ${
                      paymentMethod === 'card'
                        ? 'bg-indigo-950/60 border-indigo-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <CreditCard size={14} />
                    <span>{isEn ? 'Card' : 'කාඩ්'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('online')}
                    className={`py-2 text-[11px] rounded-lg border flex flex-col items-center gap-1 transition-colors ${
                      paymentMethod === 'online'
                        ? 'bg-indigo-950/60 border-indigo-500 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Globe size={14} />
                    <span>Online</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Receipt Attachment Section */}
          <div className="pt-2 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                <Paperclip size={14} className="text-indigo-400" />
                <span>{isEn ? 'Receipt image:' : 'බිල්පත / රිසිට්පත් ඡායාරූපය:'}</span>
              </label>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 text-[11px] font-medium text-indigo-300 bg-indigo-950/50 hover:bg-indigo-900/60 border border-indigo-800/50 rounded-lg transition-colors flex items-center gap-1"
              >
                <ImageIcon size={12} />
                <span>{receiptUrl ? (isEn ? 'Change' : 'වෙනස් කරන්න') : (isEn ? 'Add image' : 'ඡායාරූපය එක් කරන්න')}</span>
              </button>
            </div>

            {receiptUrl && (
              <div className="mt-2 p-2 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <img
                    src={receiptUrl}
                    alt="Receipt thumbnail"
                    className="w-12 h-12 object-cover rounded-lg border border-slate-700"
                  />
                  <span className="text-[11px] text-emerald-400 font-medium">
                    {isEn ? 'Image attached successfully' : 'ඡායාරූපය සාර්ථකව අමුණන ලදී'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptUrl(undefined)}
                  className="p-1.5 text-slate-400 hover:text-rose-400 transition-colors"
                  title={isEn ? 'Remove image' : 'ඡායාරූපය ඉවත් කරන්න'}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Recurring Transaction Switch */}
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Repeat size={14} className="text-indigo-400" />
              <div>
                <div className="text-xs font-medium text-white">{isEn ? 'Repeat this transaction?' : 'මෙම ගනුදෙනුව නැවත කරන්නද?'}</div>
                <div className="text-[10px] text-slate-400">{isEn ? 'For recurring salary, rent, or bills' : 'වැටුප්, කුලී, බිල්පත් සඳහා'}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isRecurring && (
                <select
                  value={recurringFrequency}
                  onChange={(e) => setRecurringFrequency(e.target.value as any)}
                  className="px-2 py-1 text-[11px] rounded-lg bg-slate-950 border border-slate-800 text-white"
                >
                  <option value="daily">{isEn ? 'Daily' : 'දිනපතා'}</option>
                  <option value="weekly">{isEn ? 'Weekly' : 'සතිපතා'}</option>
                  <option value="monthly">{isEn ? 'Monthly' : 'මාසිකව'}</option>
                </select>
              )}
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 bg-slate-950 border-slate-800 cursor-pointer"
              />
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3 px-4 rounded-xl font-semibold text-xs sm:text-sm text-white bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] transition-all shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2"
            >
              <Check size={16} />
              <span>{editingTransaction ? (isEn ? 'Save changes' : 'වෙනස්කම් සුරකින්න') : (isEn ? 'Save record' : 'වාර්තාව එක්කරන්න')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
