import React, { useState } from 'react';
import {
  X,
  Plus,
  ArrowLeftRight,
  Building2,
  Banknote,
  Smartphone,
  Check,
  Wallet,
  Edit3,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { Account, AccountType } from '../types/finance.ts';
import { formatRupees } from '../utils/finance.ts';
import { generateId } from '../utils/security.ts';
import { Language, translations } from '../utils/i18n.ts';
import { getCurrency } from '../utils/currency.ts';

interface AccountsModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: Account[];
  onSaveAccount: (account: Account) => void;
  onUpdateAccount: (account: Account) => void;
  onDeleteAccount: (id: string) => void;
  onOpenTransfer: () => void;
  lang: Language;
}

const COLOR_PRESETS = [
  '#3b82f6', // blue
  '#10b981', // green
  '#8b5cf6', // purple
  '#f59e0b', // amber
  '#ec4899', // pink
  '#06b6d4', // cyan
];

export const AccountsModal: React.FC<AccountsModalProps> = ({
  isOpen,
  onClose,
  accounts,
  onSaveAccount,
  onUpdateAccount,
  onDeleteAccount,
  onOpenTransfer,
  lang,
}) => {
  const t = translations[lang];

  // Adding state
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [balanceStr, setBalanceStr] = useState('');
  const [selectedColor, setSelectedColor] = useState(COLOR_PRESETS[0]);

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState<AccountType>('bank');
  const [editBalanceStr, setEditBalanceStr] = useState('');
  const [editColor, setEditColor] = useState(COLOR_PRESETS[0]);

  // Confirm delete dialog
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  if (!isOpen) return null;

  const totalBalance = accounts.reduce((sum, a) => sum + (a.balance || 0), 0);

  const getAccountIcon = (t: AccountType) => {
    switch (t) {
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

  const getAccountTypeName = (accType: AccountType) => {
    switch (accType) {
      case 'cash':
        return t.cashType;
      case 'bank':
        return t.bankType;
      case 'wallet':
        return t.walletType;
      default:
        return accType;
    }
  };

  const handleStartEdit = (acc: Account) => {
    setEditingId(acc.id);
    setEditName(acc.name);
    setEditType(acc.type);
    setEditBalanceStr(acc.balance.toString());
    setEditColor(acc.color || '#3b82f6');
    setIsAdding(false);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId || !editName.trim()) return;

    const existing = accounts.find((a) => a.id === editingId);
    if (!existing) return;

    const updated: Account = {
      ...existing,
      name: editName.trim(),
      type: editType,
      balance: parseFloat(editBalanceStr) || 0,
      color: editColor,
      icon: editType === 'cash' ? 'Banknote' : editType === 'bank' ? 'Building2' : 'Smartphone',
    };

    onUpdateAccount(updated);
    setEditingId(null);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const initialBal = parseFloat(balanceStr) || 0;

    const newAcc: Account = {
      id: generateId('acc'),
      userId: accounts[0]?.userId || 'user',
      name: name.trim(),
      type,
      balance: initialBal,
      color: selectedColor,
      icon: type === 'cash' ? 'Banknote' : type === 'bank' ? 'Building2' : 'Smartphone',
    };

    onSaveAccount(newAcc);
    setName('');
    setBalanceStr('');
    setIsAdding(false);
  };

  const handleDelete = (id: string) => {
    if (accounts.length <= 1) {
      alert(t.confirmDeleteAccount);
      return;
    }
    onDeleteAccount(id);
    setConfirmDeleteId(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col max-h-[90vh] text-slate-800 dark:text-slate-100 transition-colors">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Wallet size={19} />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {t.manageAccounts}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {lang === 'si' ? 'මුදල් ශේෂයන් කළමනාකරණය හා සංස්කරණය' : 'Manage & edit account balances'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Total Assets Banner */}
        <div className="my-3.5 p-4 rounded-2xl bg-gradient-to-r from-indigo-50 to-slate-100 dark:from-indigo-950/70 dark:to-slate-900 border border-indigo-200 dark:border-indigo-500/30 flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              {lang === 'si' ? 'සියලු ගිණුම්වල මුළු ශේෂය' : 'Total Across All Accounts'}
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">
              {formatRupees(totalBalance)}
            </div>
          </div>
          <button
            onClick={() => {
              onClose();
              onOpenTransfer();
            }}
            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/30 transition-all"
          >
            <ArrowLeftRight size={13} />
            <span>{t.transfer}</span>
          </button>
        </div>

        {/* Accounts List with Edit & Delete */}
        <div className="flex-1 overflow-y-auto space-y-2.5 py-1 pr-1">
          {accounts.map((acc) => {
            const Icon = getAccountIcon(acc.type);
            const isEditingThis = editingId === acc.id;

            return (
              <div
                key={acc.id}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 flex flex-col gap-2 hover:border-slate-300 dark:hover:border-slate-700 transition-all"
              >
                {/* View Row */}
                {!isEditingThis ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: `${acc.color}20`, color: acc.color }}
                      >
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                          <span className="truncate">{acc.name}</span>
                          {acc.isDefault && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold shrink-0">
                              {lang === 'si' ? 'ප්‍රධාන' : 'Default'}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {getAccountTypeName(acc.type)}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
                          {formatRupees(acc.balance || 0)}
                        </div>
                      </div>
                      {/* Action buttons (Edit & Delete) */}
                      <div className="flex items-center gap-1 pl-1 border-l border-slate-200 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(acc)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                          title={t.editAccount}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(acc.id)}
                          disabled={accounts.length <= 1}
                          className={`p-1.5 rounded-lg transition-colors ${
                            accounts.length <= 1
                              ? 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                              : 'text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30'
                          }`}
                          title={t.deleteAccount}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Inline Edit Form for this Account */
                  <form onSubmit={handleSaveEdit} className="space-y-3 pt-1 animate-in fade-in">
                    <div className="flex items-center justify-between text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      <span>{t.editAccount}</span>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-normal"
                      >
                        {t.cancel}
                      </button>
                    </div>

                    {/* Type selector */}
                    <div className="grid grid-cols-3 gap-1 p-1 bg-white dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                      {(['bank', 'cash', 'wallet'] as const).map((accT) => (
                        <button
                          key={accT}
                          type="button"
                          onClick={() => setEditType(accT)}
                          className={`py-1 text-[11px] font-semibold rounded-lg transition-colors ${
                            editType === accT
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          {getAccountTypeName(accT)}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                          {t.accountName}
                        </label>
                        <input
                          type="text"
                          required
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                          {t.accountBalance}
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          required
                          value={editBalanceStr}
                          onChange={(e) => setEditBalanceStr(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                        />
                      </div>
                    </div>

                    {/* Color picker */}
                    <div className="flex items-center gap-2 pt-1">
                      <span className="text-[10px] font-semibold text-slate-500">
                        {lang === 'si' ? 'වර්ණය:' : 'Color:'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {COLOR_PRESETS.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setEditColor(c)}
                            className={`w-5 h-5 rounded-full transition-transform ${
                              editColor === c ? 'scale-125 ring-2 ring-indigo-500' : 'hover:scale-110'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="submit"
                        className="flex-1 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1"
                      >
                        <Check size={14} />
                        <span>{t.saveAccount}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold"
                      >
                        {t.cancel}
                      </button>
                    </div>
                  </form>
                )}

                {/* Confirm Delete Warning Drawer */}
                {confirmDeleteId === acc.id && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-xs space-y-2 animate-in fade-in">
                    <div className="flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-bold">
                      <AlertCircle size={14} />
                      <span>{t.confirmDeleteAccount}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleDelete(acc.id)}
                        className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
                      >
                        {t.delete}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs"
                      >
                        {t.cancel}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Add Account Drawer / Button */}
        {isAdding ? (
          <form onSubmit={handleCreate} className="mt-3.5 pt-3.5 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              {lang === 'si' ? 'නව ගිණුමක් / පසුම්බියක් එක් කරන්න' : 'Add New Account / Wallet'}
            </div>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
              {(['bank', 'cash', 'wallet'] as const).map((accT) => (
                <button
                  key={accT}
                  type="button"
                  onClick={() => setType(accT)}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg transition-colors ${
                    type === accT
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {getAccountTypeName(accT)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                placeholder={lang === 'si' ? 'ගිණුමේ නම (Commercial Bank, BOC)' : 'Account Name (e.g. Bank, Cash)'}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input
                type="number"
                step="0.01"
                placeholder={lang === 'si' ? `ආරම්භක ශේෂය (${getCurrency()})` : `Initial Balance (${getCurrency()})`}
                value={balanceStr}
                onChange={(e) => setBalanceStr(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
              />
            </div>

            {/* Color picker */}
            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-[10px] font-semibold text-slate-500">
                {lang === 'si' ? 'වර්ණය:' : 'Color:'}
              </span>
              <div className="flex items-center gap-1.5">
                {COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`w-5 h-5 rounded-full transition-transform ${
                      selectedColor === c ? 'scale-125 ring-2 ring-indigo-500' : 'hover:scale-110'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Check size={14} />
                <span>{t.saveAccount}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold"
              >
                {t.cancel}
              </button>
            </div>
          </form>
        ) : (
          <div className="pt-3.5 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={() => {
                setIsAdding(true);
                setEditingId(null);
              }}
              className="w-full py-2.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-white bg-slate-50 dark:bg-slate-950/40 transition-all flex items-center justify-center gap-1.5"
            >
              <Plus size={15} />
              <span>{lang === 'si' ? 'නව ගිණුමක් / Wallet එකක් එක් කරන්න' : '+ Add New Account / Wallet'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
