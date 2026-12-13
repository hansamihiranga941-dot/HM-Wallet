/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useState, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Capacitor } from '@capacitor/core';
import { BiometryType, NativeBiometric } from '@capgo/capacitor-native-biometric';
import {
  Account,
  CategoryId,
  PaymentMethod,
  RecurringRule,
  SavingsGoal,
  Transaction,
  TransactionType,
  UserAccount,
} from './types/finance.ts';
import {
  getActiveUser,
  getInitialDemoTransactions,
  getUserTransactions,
  saveUserTransactions,
  setActiveUser,
  updateUserBudgetLimit,
  getUserAccounts,
  saveUserAccounts,
  getDefaultAccounts,
  getEmptyDefaultAccounts,
  getUserGoals,
  saveUserGoals,
  getUserRecurringRules,
  saveUserRecurringRules,
} from './utils/storage.ts';
import { calculateSummary, getAvailableMonths, getSriLankaDate } from './utils/finance.ts';
import { nextRecurringDate } from './utils/recurringDates.ts';
import { mergeLocalTransactionsWithServer } from './utils/syncMerge.ts';
import { generateId } from './utils/security.ts';
import { Header } from './components/Header.tsx';
import { BottomNav } from './components/BottomNav.tsx';
import { ToastContainer, ToastMessage } from './components/Toast.tsx';
import { AndroidUpdateNotice } from './components/AndroidUpdateNotice.tsx';
import { GuidedTour } from './components/GuidedTour.tsx';
import { PwaInstallPrompt } from './components/PwaInstallPrompt.tsx';
import { Language, getLanguage, normalizeLanguage, setLanguage, translations } from './utils/i18n.ts';
import { getCurrency, setCurrency } from './utils/currency.ts';
import { authenticateWebBiometric, hasWebBiometricCredential } from './services/webBiometric.ts';
import { checkAndTriggerEveningReminder, syncDailyReminderNotification } from './utils/notifications.ts';
import {
  initAuth,
  firebaseLogout,
  getCachedAccessToken,
  setCachedAccessToken,
  googleSignIn,
  reauthenticateCurrentUser,
} from './lib/firebase.ts';
import {
  saveUserToFirestore,
  subscribeToUserTransactions,
  saveTransactionToFirestore,
  deleteTransactionFromFirestore,
  saveWalletDataToFirestore,
  subscribeToWalletData,
  fetchCloudUserData,
} from './services/firestoreSync.ts';
import {
  syncTransactionsToGoogleSheet,
} from './services/googleSheets.ts';

const AuthScreen = lazy(() => import('./components/AuthScreen.tsx').then((module) => ({ default: module.AuthScreen })));
const SummaryCards = lazy(() => import('./components/SummaryCards.tsx').then((module) => ({ default: module.SummaryCards })));
const TransactionList = lazy(() => import('./components/TransactionList.tsx').then((module) => ({ default: module.TransactionList })));
const TransactionModal = lazy(() => import('./components/TransactionModal.tsx').then((module) => ({ default: module.TransactionModal })));
const BudgetsAndGoalsView = lazy(() => import('./components/BudgetsAndGoalsView.tsx').then((module) => ({ default: module.BudgetsAndGoalsView })));
const ProfileView = lazy(() => import('./components/ProfileView.tsx').then((module) => ({ default: module.ProfileView })));
const AccountsModal = lazy(() => import('./components/AccountsModal.tsx').then((module) => ({ default: module.AccountsModal })));
const ReceiptModal = lazy(() => import('./components/ReceiptModal.tsx').then((module) => ({ default: module.ReceiptModal })));
const ApkExportModal = lazy(() => import('./components/ApkExportModal.tsx').then((module) => ({ default: module.ApkExportModal })));
const AnalyticsView = lazy(() => import('./components/AnalyticsView.tsx').then((module) => ({ default: module.AnalyticsView })));

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(() => getActiveUser());
  const [isAppLocked, setIsAppLocked] = useState(false);
  const [lockPassword, setLockPassword] = useState('');
  const [lockError, setLockError] = useState('');
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [recurringRules, setRecurringRules] = useState<RecurringRule[]>([]);
  const [walletDataReadyForUser, setWalletDataReadyForUser] = useState<string | null>(null);
  const [recurringDate, setRecurringDate] = useState(() => getSriLankaDate());
  const [activeTab, setActiveTab] = useState<'dashboard' | 'transactions' | 'budgets' | 'analytics' | 'profile'>('dashboard');

  // Month / Period filter (defaults to current month in Sri Lanka e.g. '2026-11')
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getSriLankaDate().slice(0, 7));

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalDefaultType, setAddModalDefaultType] = useState<TransactionType>('expense');
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isAccountsModalOpen, setIsAccountsModalOpen] = useState(false);
  const [isApkModalOpen, setIsApkModalOpen] = useState(false);
  const [receiptViewer, setReceiptViewer] = useState<{ url: string; title: string } | null>(null);

  // Language state; the app uses the dark theme exclusively.
  const [lang, setLangState] = useState<Language>(() => getLanguage());

  useEffect(() => { document.documentElement.classList.add('dark'); }, []);

  const handleToggleLang = () => {
    const nextLang = lang === 'si' ? 'en' : 'si';
    setLangState(nextLang);
    setLanguage(nextLang);
  };

  const handleChangeLanguage = (nextLang: Language) => {
    setLangState(nextLang);
    setLanguage(nextLang);
  };

  useEffect(() => {
    if (user?.language) {
      const supportedLanguage = normalizeLanguage(user.language);
      setLangState(supportedLanguage);
      setLanguage(supportedLanguage);
    }
    if (user?.currency) setCurrency(user.currency);
  }, [user?.id, user?.language, user?.currency]);

  // Optional app lock: cover the screen on launch and whenever the app returns from background.
  useEffect(() => {
    setIsAppLocked(Boolean(user?.appLockEnabled));
  }, [user?.id, user?.appLockEnabled]);

  useEffect(() => {
    if (!isAppLocked || Capacitor.getPlatform() !== 'android' || !user?.appBiometricsEnabled) return;
    let current = true;
    let promptInFlight = false;
    const promptWhenVisible = async () => {
      if (!current || promptInFlight || document.visibilityState !== 'visible') return;
      promptInFlight = true;
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      if (!current || document.visibilityState !== 'visible') { promptInFlight = false; return; }
      try {
        await NativeBiometric.verifyIdentity({
          reason: 'Unlock HM Wallet', title: 'HM Wallet',
          subtitle: lang === 'si' ? 'ඔබගේ ගිණුම තහවුරු කරන්න' : 'Verify it is you',
          description: lang === 'si' ? 'Fingerprint හෝ මුහුණ භාවිත කරන්න. නැත්නම් password එක ඇතුළත් කරන්න.' : 'Use fingerprint or face, or enter your password instead.',
          maxAttempts: 5,
          allowedBiometryTypes: [BiometryType.FINGERPRINT, BiometryType.FACE_AUTHENTICATION],
        });
        if (current) setIsAppLocked(false);
      } catch {
        // Keep password and the explicit biometric button available on failure/cancel.
      } finally { promptInFlight = false; }
    };
    void promptWhenVisible();
    document.addEventListener('visibilitychange', promptWhenVisible);
    window.addEventListener('focus', promptWhenVisible);
    return () => {
      current = false;
      document.removeEventListener('visibilitychange', promptWhenVisible);
      window.removeEventListener('focus', promptWhenVisible);
    };
  }, [isAppLocked, user?.id, user?.appBiometricsEnabled, lang]);

  useEffect(() => {
    if (!user?.appLockEnabled) return;
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        setLockPassword('');
        setLockError('');
        setIsAppLocked(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [user?.id, user?.appLockEnabled]);

  const handleUnlockApp = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user || isUnlocking) return;
    setIsUnlocking(true);
    setLockError('');
    try {
      const passwordProviders = user.authProvider === 'firebase-password' || user.authProvider === 'password';
      await reauthenticateCurrentUser(passwordProviders ? lockPassword : undefined);
      setLockPassword('');
      setIsAppLocked(false);
    } catch {
      const passwordAccount = user.authProvider === 'firebase-password' || user.authProvider === 'password';
      setLockError(lang === 'si' ? (passwordAccount ? 'මුරපදය වැරදියි. නැවත උත්සාහ කරන්න.' : 'ගිණුම නැවත තහවුරු කළ නොහැකි විය. නැවත උත්සාහ කරන්න.') : (passwordAccount ? 'Incorrect password. Try again.' : 'Could not verify the account. Please try again.'));
    } finally {
      setIsUnlocking(false);
    }
  };

  const handleWebBiometricUnlock = async () => {
    if (!user || isUnlocking) return;
    setIsUnlocking(true);
    setLockError('');
    try {
      await authenticateWebBiometric(user.id);
      setIsAppLocked(false);
    } catch (error) {
      console.warn('Web biometric unlock did not complete:', error);
      setLockError(lang === 'si' ? 'Fingerprint / Face unlock සම්පූර්ණ කළ නොහැකි විය. Password එක භාවිත කරන්න.' : 'Biometric unlock did not complete. Use your password instead.');
    } finally {
      setIsUnlocking(false);
    }
  };

  // Native reminders are OS-scheduled; web reminders run while the app is open.
  useEffect(() => {
    void syncDailyReminderNotification(lang).catch((error) =>
      console.warn('Could not restore the Android evening reminder:', error)
    );
  }, [lang, user?.timeZone]);

  useEffect(() => {
    if (!user || Capacitor.isNativePlatform()) return;
    const checkReminder = () => {
      if (document.visibilityState !== 'visible') return;
      const result = checkAndTriggerEveningReminder(lang);
      if (result.shouldShowInAppBanner) {
        showToast(lang === 'si' ? 'අද ආදායම් සහ වියදම් සටහන් කරන්න.' : 'Remember to record today’s income and expenses.', 'info');
      }
    };
    checkReminder();
    const timer = window.setInterval(checkReminder, 30_000);
    document.addEventListener('visibilitychange', checkReminder);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', checkReminder);
    };
  }, [user?.id, lang]);

  // Refresh recurring schedules after local midnight or when returning to the app.
  useEffect(() => {
    const refreshDate = () => setRecurringDate(getSriLankaDate());
    const timer = window.setInterval(refreshDate, 60_000);
    document.addEventListener('visibilitychange', refreshDate);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshDate);
    };
  }, []);

  // Notifications / Toast
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [lastDeletedTx, setLastDeletedTx] = useState<Transaction | null>(null);

  // Sheets sync state
  const lastProcessedRecurringDate = useRef<string | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'warning' | 'info' = 'info', onUndo?: () => void) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, message, type, onUndo }]);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Firebase Auth listener on mount
  useEffect(() => {
    const unsubscribe = initAuth((fbUser, token) => {
      if (fbUser) {
        if (!fbUser.providerData.some((provider) => provider.providerId === 'google.com')) return;
        if (token) setCachedAccessToken(token);
        void fetchCloudUserData(fbUser.uid).then(({ profile }) => {
          // Do not bypass the required name, DOB, and phone completion after a
          // first Google login or an interrupted registration.
          if (!profile?.birthDate || !profile.phoneNumber) return;
          const updated: UserAccount = {
            ...profile,
            id: fbUser.uid,
            name: profile.name || fbUser.displayName || 'Google User',
            email: fbUser.email || profile.email || '',
            registeredAt: profile.registeredAt || fbUser.metadata.creationTime || new Date().toISOString(),
            authProvider: 'google',
          };
          setActiveUser(updated);
          setUser((prev) => !prev || prev.authProvider === 'google' || prev.id === fbUser.uid ? updated : prev);
        }).catch((error) => console.warn('Could not restore the Google account profile:', error));
      }
    });

    return () => unsubscribe();
  }, []);

  // Load user data whenever active user changes
  useEffect(() => {
    lastProcessedRecurringDate.current = null;
    setWalletDataReadyForUser(null);
    if (!user) {
      setTransactions([]);
      setAccounts([]);
      setGoals([]);
      setRecurringRules([]);
      return;
    }

    const localTxs = getUserTransactions(user.id);
    let localAccounts = getUserAccounts(user.id);
    if (localAccounts.length === 0) {
      localAccounts = user.authProvider === 'demo' ? getDefaultAccounts(user.id) : getEmptyDefaultAccounts(user.id);
      saveUserAccounts(user.id, localAccounts);
    }
    const localGoals = getUserGoals(user.id);
    const localRecurring = getUserRecurringRules(user.id);

    setTransactions(localTxs);
    setAccounts(localAccounts);
    setGoals(localGoals);
    setRecurringRules(localRecurring);

    // Demo/local-only sessions never access Firestore. Normal sessions render
    // the persistent local cache immediately and let the live listeners below
    // perform one server read, then only read changed documents.
    if (user.authProvider === 'demo' || !navigator.onLine) setWalletDataReadyForUser(user.id);

    // Remote Firestore listeners (for active multi-device real-time sync)
    let unsubTransactions = () => {};
    let unsubWalletData = () => {};
    let serverTransactionsReady = false;
    let serverWalletReady = false;
    const markCloudDataReady = () => {
      if (serverTransactionsReady && serverWalletReady) setWalletDataReadyForUser(user.id);
    };
    if (user.authProvider === 'demo') return () => {};
    const readinessTimeout = window.setTimeout(() => setWalletDataReadyForUser(user.id), 8_000);
    try {
      let initialTransactionSnapshot = true;
      unsubTransactions = subscribeToUserTransactions(
        user.id,
        (remoteTxs, fromCache) => {
          if (fromCache) {
            // A cache snapshot can be incomplete while offline. Keep locally
            // saved transactions visible and add any cached cloud-only records.
            const cachedMerge = getUserTransactions(user.id);
            const cachedIds = new Set(cachedMerge.map((transaction) => transaction.id));
            remoteTxs.forEach((transaction) => {
              if (!cachedIds.has(transaction.id)) cachedMerge.push(transaction);
            });
            cachedMerge.sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0));
            setTransactions(cachedMerge);
            saveUserTransactions(user.id, cachedMerge);
            return;
          }
          if (initialTransactionSnapshot) {
            const latestLocalTransactions = getUserTransactions(user.id);
            const merged = mergeLocalTransactionsWithServer(latestLocalTransactions, remoteTxs);
            const remoteIds = new Set(remoteTxs.map((transaction) => transaction.id));
            const localOnlyTransactions = merged.filter((transaction) => !remoteIds.has(transaction.id));
            localOnlyTransactions.forEach((transaction) => {
              void saveTransactionToFirestore(user.id, transaction).catch(() => {});
            });
            setTransactions(merged);
            saveUserTransactions(user.id, merged);
          } else {
            setTransactions(remoteTxs);
            saveUserTransactions(user.id, remoteTxs);
          }
          initialTransactionSnapshot = false;
          serverTransactionsReady = true;
          markCloudDataReady();
        },
        (error) => {
          console.error('Transaction sync listener error:', error);
          serverTransactionsReady = true;
          setWalletDataReadyForUser(user.id);
          showToast(lang === 'si'
            ? 'මෙම device එකේ ආදායම්/වියදම් Cloud එකට සම්බන්ධ නොවීය.'
            : 'Income and expenses could not connect to cloud sync on this device.', 'warning');
        }
      );
      let initialWalletSnapshot = true;
      unsubWalletData = subscribeToWalletData(user.id, (remote) => {
        // Don't let an old offline cache overwrite fresh local state or seed
        // defaults until Firestore confirms the current server document.
        if (remote.fromCache) return;
        if (remote.accounts && remote.accounts.length > 0) {
          setAccounts(remote.accounts);
          saveUserAccounts(user.id, remote.accounts);
        }
        if (remote.goals) {
          setGoals(remote.goals);
          saveUserGoals(user.id, remote.goals);
        }
        if (remote.recurringRules) {
          setRecurringRules(remote.recurringRules);
          saveUserRecurringRules(user.id, remote.recurringRules);
        }
        if (remote.user) {
          setUser((current) => current?.id === user.id ? { ...current, ...remote.user, id: user.id } : current);
        }
        if (initialWalletSnapshot && remote.user && (!remote.accounts || !remote.goals || !remote.recurringRules)) {
          void saveWalletDataToFirestore(user.id, {
            accounts: remote.accounts || localAccounts,
            goals: remote.goals || localGoals,
            recurringRules: remote.recurringRules || localRecurring,
          }).catch(() => {});
        }
        initialWalletSnapshot = false;
        serverWalletReady = true;
        markCloudDataReady();
      }, (error) => {
        console.error('Wallet sync listener error:', error);
        serverWalletReady = true;
        setWalletDataReadyForUser(user.id);
        showToast(lang === 'si'
          ? 'ගිණුම් Cloud එකෙන් සජීවීව sync නොවේ. Internet/Firebase rules පරීක්ෂා කරන්න.'
          : 'Accounts are not syncing live from cloud. Check internet and Firebase rules.', 'warning');
      });
    } catch {}

    return () => {
      window.clearTimeout(readinessTimeout);
      unsubTransactions();
      unsubWalletData();
    };
  }, [user?.id]);

  // Process due salary and other recurring entries after local and cloud data
  // have loaded. Stable transaction IDs keep two signed-in devices in sync
  // without adding the same scheduled entry twice.
  useEffect(() => {
    if (!user || walletDataReadyForUser !== user.id || recurringRules.length === 0) return;
    const runKey = `${user.id}:${recurringDate}`;
    if (lastProcessedRecurringDate.current === runKey) return;
    lastProcessedRecurringDate.current = runKey;

    const knownIds = new Set(transactions.map((transaction) => transaction.id));
    const newTransactions: Transaction[] = [];
    let updatedAccounts = accounts;
    const updatedRules = recurringRules.map((rule) => {
      if (!rule.active || !rule.nextDueDate || rule.nextDueDate > recurringDate) return rule;
      let dueDate = rule.nextDueDate;
      let processedCount = 0;
      while (dueDate <= recurringDate && processedCount < 240) {
        const transactionId = `auto-${rule.id}-${dueDate}`;
        if (!knownIds.has(transactionId)) {
          const transaction: Transaction = {
            id: transactionId,
            userId: user.id,
            type: rule.type,
            amount: rule.amount,
            category: rule.category,
            description: lang === 'si' ? `[ස්වයංක්‍රීය] ${rule.description}` : `[Automatic] ${rule.description}`,
            date: dueDate,
            paymentMethod: rule.paymentMethod,
            accountId: rule.accountId,
            isRecurring: true,
            createdAt: Date.now(),
          };
          newTransactions.push(transaction);
          knownIds.add(transactionId);
          updatedAccounts = updatedAccounts.map((account) => {
            if (account.id !== rule.accountId) return account;
            if (rule.type === 'income') return { ...account, balance: (account.balance || 0) + rule.amount };
            if (rule.type === 'expense') return { ...account, balance: (account.balance || 0) - rule.amount };
            return account;
          });
        }
        dueDate = nextRecurringDate(rule, dueDate);
        processedCount += 1;
      }
      return dueDate !== rule.nextDueDate ? { ...rule, nextDueDate: dueDate } : rule;
    });

    const rulesChanged = updatedRules.some((rule, index) => rule !== recurringRules[index]);
    if (newTransactions.length === 0 && !rulesChanged) return;
    const mergedTransactions = [...newTransactions, ...transactions];
    setTransactions(mergedTransactions);
    saveUserTransactions(user.id, mergedTransactions);
    setAccounts(updatedAccounts);
    saveUserAccounts(user.id, updatedAccounts);
    setRecurringRules(updatedRules);
    saveUserRecurringRules(user.id, updatedRules);
    void saveWalletDataToFirestore(user.id, { accounts: updatedAccounts, goals, recurringRules: updatedRules }).catch(() => {});
    newTransactions.forEach((transaction) => {
      void saveTransactionToFirestore(user.id, transaction).catch(() => {});
    });
    if (newTransactions.length > 0) {
      showToast(lang === 'si' ? `ස්වයංක්‍රීය ගනුදෙනු ${newTransactions.length} ක් සටහන් විය.` : `${newTransactions.length} automatic entries were added.`, 'info');
    }
  }, [user?.id, walletDataReadyForUser, recurringDate, recurringRules, transactions, accounts, goals, lang]);

  const handleLoginSuccess = (loggedInUser: UserAccount, token?: string | null) => {
    if (loggedInUser.language) {
      const supportedLanguage = normalizeLanguage(loggedInUser.language);
      setLangState(supportedLanguage);
      setLanguage(supportedLanguage);
    }
    setCurrency(loggedInUser.currency || getCurrency());
    let initialAccounts = getUserAccounts(loggedInUser.id);
    if (initialAccounts.length === 0) {
      initialAccounts = loggedInUser.authProvider === 'demo'
        ? getDefaultAccounts(loggedInUser.id)
        : getEmptyDefaultAccounts(loggedInUser.id);
      saveUserAccounts(loggedInUser.id, initialAccounts);
    }
    setAccounts(initialAccounts);
    setUser(loggedInUser);
    try { if (localStorage.getItem(`hmwallet_tour_complete_${loggedInUser.id}`) !== '1') setIsTourOpen(true); } catch {}
    setActiveUser(loggedInUser);
    if (token) setCachedAccessToken(token);
    setActiveTab('dashboard');
    showToast(lang === 'si' ? `ආයුබෝවන්, ${loggedInUser.name}! සාර්ථකව පිවිසෙන ලදී.` : `Welcome, ${loggedInUser.name}! You are signed in.`, 'success');
  };

  const handleLogout = async () => {
    try {
      await firebaseLogout();
    } catch {}
    setActiveUser(null);
    setUser(null);
    setTransactions([]);
    setAccounts([]);
    setGoals([]);
    setRecurringRules([]);
  };

  // Save Transaction (Add / Edit) with Account balance updates
  const handleSaveTransaction = (txData: {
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
  }) => {
    if (!user) return;

    let updatedList: Transaction[];
    let targetTx: Transaction;

    if (txData.id) {
      targetTx = {
        id: txData.id,
        userId: user.id,
        type: txData.type,
        amount: txData.amount,
        category: txData.category,
        description: txData.description,
        date: txData.date,
        paymentMethod: txData.paymentMethod,
        accountId: txData.accountId,
        toAccountId: txData.toAccountId,
        receiptUrl: txData.receiptUrl,
        isRecurring: txData.isRecurring,
        createdAt: Date.now(),
      };
      updatedList = transactions.map((t) => (t.id === txData.id ? targetTx : t));
      showToast(lang === 'si' ? 'වාර්තාව device එකේ යාවත්කාලීන කළා; Cloud එකට යවමින්...' : 'Record updated on this device; syncing to cloud...', 'info');
    } else {
      targetTx = {
        id: generateId('tx'),
        userId: user.id,
        type: txData.type,
        amount: txData.amount,
        category: txData.category,
        description: txData.description,
        date: txData.date,
        paymentMethod: txData.paymentMethod,
        accountId: txData.accountId,
        toAccountId: txData.toAccountId,
        receiptUrl: txData.receiptUrl,
        isRecurring: txData.isRecurring,
        createdAt: Date.now(),
      };
      updatedList = [targetTx, ...transactions];
      showToast(
        txData.type === 'income'
          ? (lang === 'si' ? 'ආදායම device එකේ සටහන් කළා; Cloud එකට යවමින්...' : 'Income saved on this device; syncing to cloud...')
          : txData.type === 'expense'
          ? (lang === 'si' ? 'වියදම device එකේ සටහන් කළා; Cloud එකට යවමින්...' : 'Expense saved on this device; syncing to cloud...')
          : (lang === 'si' ? 'හුවමාරුව device එකේ සටහන් කළා; Cloud එකට යවමින්...' : 'Transfer saved on this device; syncing to cloud...'),
        'info'
      );
    }

    setTransactions(updatedList);
    saveUserTransactions(user.id, updatedList);

    // Update account balances
    const updatedAccounts = accounts.map((acc) => {
      let b = acc.balance || 0;
      if (acc.id === txData.accountId) {
        if (txData.type === 'expense' || txData.type === 'transfer') b -= txData.amount;
        else if (txData.type === 'income') b += txData.amount;
      }
      if (txData.type === 'transfer' && txData.toAccountId && acc.id === txData.toAccountId) {
        b += txData.amount;
      }
      return { ...acc, balance: b };
    });
    setAccounts(updatedAccounts);
    saveUserAccounts(user.id, updatedAccounts);
    void saveWalletDataToFirestore(user.id, { accounts: updatedAccounts, goals, recurringRules }).catch(() => {});

    // Save to Firestore & Sheets in background
    void saveTransactionToFirestore(user.id, targetTx).then(() => {
      showToast(lang === 'si' ? 'වාර්තාව Cloud එකට sync වුණා.' : 'Record synced to cloud.', 'success');
    }).catch((error) => {
      console.error('Transaction cloud save failed:', error);
      showToast(lang === 'si'
        ? 'වාර්තාව මේ device එකේ save වුණා; Cloud sync අසාර්ථකයි. Internet/Firebase rules පරීක්ෂා කරන්න.'
        : 'Record saved on this device, but cloud sync failed. Check internet and Firebase rules.', 'warning');
    });
    const token = getCachedAccessToken();
    if (token && user.googleSheetId) {
      void syncTransactionsToGoogleSheet(token, user.googleSheetId, updatedList).then((sheetTransactions) => {
        const receiptLinks = new Map(sheetTransactions.filter((item) => item.receiptDriveUrl).map((item) => [item.id, item.receiptDriveUrl!]));
        if (!receiptLinks.size) return;
        const latestLocal = getUserTransactions(user.id).map((item) => receiptLinks.has(item.id)
          ? { ...item, receiptDriveUrl: receiptLinks.get(item.id) }
          : item);
        setTransactions(latestLocal);
        saveUserTransactions(user.id, latestLocal);
        sheetTransactions.forEach((item) => {
          if (item.receiptDriveUrl && updatedList.find((original) => original.id === item.id)?.receiptDriveUrl !== item.receiptDriveUrl) {
            void saveTransactionToFirestore(user.id, item).catch(() => {});
          }
        });
      }).catch((error) => {
        console.warn('Google Sheets transaction export failed:', error);
        showToast(lang === 'si'
          ? 'Google Sheets වෙත දත්ත යැවිය නොහැකි විය. Google සම්බන්ධතාවය පරීක්ෂා කරන්න.'
          : 'Could not send the data to Google Sheets. Check the Google connection.', 'warning');
      });
    }
  };

  // Delete transaction with UNDO support
  const handleDeleteTransaction = (id: string) => {
    if (!user) return;
    const toDelete = transactions.find((t) => t.id === id);
    if (!toDelete) return;

    const updated = transactions.filter((t) => t.id !== id);
    setTransactions(updated);
    saveUserTransactions(user.id, updated);
    setLastDeletedTx(toDelete);

    // Reverse account balance adjustment
    const updatedAccounts = accounts.map((acc) => {
      let b = acc.balance || 0;
      if (acc.id === toDelete.accountId) {
        if (toDelete.type === 'expense' || toDelete.type === 'transfer') b += toDelete.amount;
        else if (toDelete.type === 'income') b -= toDelete.amount;
      }
      if (toDelete.type === 'transfer' && toDelete.toAccountId && acc.id === toDelete.toAccountId) {
        b -= toDelete.amount;
      }
      return { ...acc, balance: b };
    });
    setAccounts(updatedAccounts);
    saveUserAccounts(user.id, updatedAccounts);
    void saveWalletDataToFirestore(user.id, { accounts: updatedAccounts, goals, recurringRules }).catch(() => {});

    // Remote delete
    deleteTransactionFromFirestore(user.id, id).catch((error) => {
      console.error('Transaction cloud delete failed:', error);
      showToast(lang === 'si'
        ? 'වාර්තාව device එකෙන් ඉවත් කළා; Cloud එකෙන් ඉවත් කිරීමට නොහැකි විය.'
        : 'Record was removed on this device, but cloud deletion failed.', 'warning');
    });

    // Show toast with UNDO callback!
    showToast(lang === 'si' ? 'වාර්තාව ඉවත් කරන ලදී.' : 'Record deleted.', 'warning', () => {
      // UNDO: restore deleted transaction
      const restored = [toDelete, ...updated];
      setTransactions(restored);
      saveUserTransactions(user.id, restored);
      saveTransactionToFirestore(user.id, toDelete).catch((error) => {
        console.error('Transaction cloud restore failed:', error);
        showToast(lang === 'si' ? 'වාර්තාව නැවත Cloud එකට යැවීමට නොහැකි විය.' : 'Could not restore this record to cloud.', 'warning');
      });
      showToast(lang === 'si' ? 'වාර්තාව නැවත ප්‍රතිස්ථාපනය විය!' : 'Record restored!', 'success');
    });
  };

  // Update overall budget
  const handleUpdateBudget = (newLimit: number, categoryBudgets?: Record<string, number>) => {
    if (!user) return;
    updateUserBudgetLimit(user.id, newLimit, categoryBudgets);
    const updated = {
      ...user,
      monthlyBudgetLimit: newLimit,
      categoryBudgets: categoryBudgets || user.categoryBudgets,
    };
    setUser(updated);
    saveUserToFirestore(updated).catch(() => {});
  };

  const handleUpdateProfile = (updates: Partial<UserAccount>) => {
    if (!user) return;
    const updated = { ...user, ...updates };
    setUser(updated);
    setActiveUser(updated);
    saveUserToFirestore(updated).catch(() => {});
  };

  // Save Account
  const handleSaveAccount = (account: Account) => {
    if (!user) return;
    const exists = accounts.some((a) => a.id === account.id);
    const updated = exists
      ? accounts.map((a) => (a.id === account.id ? account : a))
      : [...accounts, account];
    setAccounts(updated);
    saveUserAccounts(user.id, updated);
    void saveWalletDataToFirestore(user.id, { accounts: updated, goals, recurringRules })
      .then(() => showToast(lang === 'si' ? 'පසුම්බිය සාර්ථකව සුරැකිණි!' : 'Account saved successfully!', 'success'))
      .catch((error) => {
        showToast(lang === 'si'
          ? 'ගිණුම මේ device එකේ save වුණා; cloud sync අසාර්ථකයි. Internet එක පරීක්ෂා කරන්න.'
          : 'Account saved on this device, but cloud sync failed. Check your connection.', 'warning');
        console.error('Account cloud sync failed:', error);
      });
  };

  // Save Goals
  const handleSaveGoals = (updatedGoals: SavingsGoal[]) => {
    if (!user) return;
    setGoals(updatedGoals);
    saveUserGoals(user.id, updatedGoals);
    void saveWalletDataToFirestore(user.id, { accounts, goals: updatedGoals, recurringRules }).catch(() => {});
    showToast(lang === 'si' ? 'ඉතිරිකිරීමේ ඉලක්ක යාවත්කාලීන විය!' : 'Savings goals updated!', 'success');
  };

  // Save Recurring Rules
  const handleSaveRecurring = (rules: RecurringRule[]) => {
    if (!user) return;
    setRecurringRules(rules);
    saveUserRecurringRules(user.id, rules);
    void saveWalletDataToFirestore(user.id, { accounts, goals, recurringRules: rules }).catch(() => {});
    showToast(lang === 'si' ? 'පුනරාවර්තන නීති යාවත්කාලීන විය!' : 'Recurring rules updated!', 'success');
  };

  // Reload data from storage (after backup restore or demo load)
  const handleReloadUserData = () => {
    if (!user) return;
    const restoredTransactions = getUserTransactions(user.id);
    const restoredAccounts = getUserAccounts(user.id);
    const restoredGoals = getUserGoals(user.id);
    const restoredRecurringRules = getUserRecurringRules(user.id);
    setTransactions(restoredTransactions);
    setAccounts(restoredAccounts);
    setGoals(restoredGoals);
    setRecurringRules(restoredRecurringRules);
    const active = getActiveUser();
    if (active) {
      setUser(active);
      void (async () => {
        try {
          const cloud = await fetchCloudUserData(user.id);
          const restoredIds = new Set(restoredTransactions.map((transaction) => transaction.id));
          await Promise.all([
            ...cloud.transactions.filter((transaction) => !restoredIds.has(transaction.id)).map((transaction) => deleteTransactionFromFirestore(user.id, transaction.id)),
            ...restoredTransactions.map((transaction) => saveTransactionToFirestore(user.id, transaction)),
            saveUserToFirestore(active, { accounts: restoredAccounts, goals: restoredGoals, recurringRules: restoredRecurringRules }),
          ]);
          showToast(lang === 'si' ? 'Restore කළ දත්ත Cloud එකට sync කළා.' : 'Restored data synced to the cloud.', 'success');
        } catch (error) {
          console.warn('Restored backup could not be synchronized to Firestore:', error);
          showToast(lang === 'si' ? 'දත්ත මේ device එකට restore කළා; Cloud sync කිරීමට නොහැකි විය.' : 'Data was restored on this device, but could not sync to the cloud.', 'warning');
        }
      })();
    }
  };

  // Available months for selector
  const availableMonths = useMemo(() => getAvailableMonths(transactions), [transactions]);

  // Selected period label for UI
  const periodLabel = useMemo(() => {
    if (selectedMonth === 'all') return lang === 'si' ? 'සියලු කාලය (All Time)' : 'All Time';
    const match = availableMonths.find((m) => m.key === selectedMonth);
    return match ? (lang === 'si' ? match.labelSi : match.labelEn) : selectedMonth;
  }, [selectedMonth, availableMonths, lang]);

  // Summary calculated strictly for the chosen period!
  const summary = useMemo(
    () => calculateSummary(transactions, selectedMonth),
    [transactions, selectedMonth]
  );

  const budgetLimit = user?.monthlyBudgetLimit ?? 0;
  const incomeLimit = user?.monthlyIncomeLimit ?? 0;

  // Unauthenticated screen
  if (!user) {
    return (
      <div className="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans transition-colors">
        <Suspense fallback={<div role="status" className="grid min-h-dvh place-items-center text-sm text-slate-400">{lang === 'si' ? 'HM Wallet පූරණය වෙමින්…' : 'Loading HM Wallet…'}</div>}>
          <AuthScreen
            onLoginSuccess={handleLoginSuccess}
            lang={lang}
            onToggleLang={handleToggleLang}
            onChangeLanguage={handleChangeLanguage}
          />
        </Suspense>
        <AndroidUpdateNotice lang={lang} />
        <PwaInstallPrompt lang={lang} />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} lang={lang} />
      </div>
    );
  }

  return (
    <div data-active-tab={activeTab} className="hm-app-shell min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans antialiased flex flex-col transition-colors selection:bg-indigo-500/30">
      <AndroidUpdateNotice lang={lang} />
      <PwaInstallPrompt lang={lang} />
      {isTourOpen && !isAppLocked && <GuidedTour lang={lang} onTabChange={(tab) => setActiveTab(tab as typeof activeTab)} onClose={() => {
        if (user) { try { localStorage.setItem(`hmwallet_tour_complete_${user.id}`, '1'); } catch {} }
        setIsTourOpen(false);
      }} />}
      {isAppLocked && user && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/95 p-5 backdrop-blur-xl" style={{ paddingTop: 'max(1.25rem, env(safe-area-inset-top))' }}>
          <form onSubmit={handleUnlockApp} className="hm-lock-card w-full max-w-sm space-y-4 rounded-[2rem] border border-indigo-300/20 p-6 text-white">
            <div className="hm-lock-stage mx-auto grid h-28 w-28 place-items-center [perspective:700px]"><div className="hm-lock-logo h-24 w-24 rounded-[1.6rem] border border-white/20 p-1"><img src="/hm-wallet-logo.jpg" alt="HM Wallet" className="h-full w-full rounded-[1.4rem] object-cover" /></div></div>
            <div className="text-center"><h2 className="text-xl font-extrabold tracking-tight">{lang === 'si' ? 'HM Wallet අගුළු හැරීම' : 'Unlock HM Wallet'}</h2><p className="mt-1 text-xs text-slate-400">{user.email}</p><p className="mt-2 text-[11px] text-indigo-200/80">{lang === 'si' ? 'ඔබේ මුදල් තොරතුරු ආරක්ෂිතයි' : 'Your finances, protected'}</p></div>
            {(user.authProvider === 'firebase-password' || user.authProvider === 'password') ? <label className="block text-xs font-semibold text-slate-300">{lang === 'si' ? 'මුරපදය' : 'Password'}<input autoComplete="current-password" type="password" required value={lockPassword} onChange={(e) => setLockPassword(e.target.value)} className="mt-1.5 min-h-12 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500" /></label> : <p className="text-center text-xs text-slate-400">{lang === 'si' ? 'ඔබගේ Google / Facebook ගිණුමෙන් නැවත තහවුරු කරන්න.' : `Verify again with ${user.authProvider === 'facebook' ? 'Facebook' : 'Google'}.`}</p>}
            {lockError && <p role="alert" className="text-xs text-rose-300">{lockError}</p>}
            {Capacitor.getPlatform() === 'android' && user.appBiometricsEnabled && <button type="button" onClick={async () => {
              setLockError('');
              try {
                const available = await NativeBiometric.isAvailable();
                if (!available.isAvailable) throw new Error('unavailable');
                await NativeBiometric.verifyIdentity({ reason: 'Unlock HM Wallet', title: 'HM Wallet', subtitle: lang === 'si' ? 'ඔබගේ ගිණුම තහවුරු කරන්න' : 'Verify it is you', maxAttempts: 5, allowedBiometryTypes: [BiometryType.FINGERPRINT, BiometryType.FACE_AUTHENTICATION] });
                setIsAppLocked(false);
              } catch {
                setLockError(lang === 'si' ? 'Biometric unlock අසාර්ථක විය. Password එක භාවිත කරන්න.' : 'Biometric unlock failed. Please use your password.');
              }
            }} className="min-h-11 w-full rounded-xl border border-indigo-400/50 bg-indigo-500/10 text-sm font-semibold text-indigo-200">{lang === 'si' ? 'Fingerprint / Face unlock' : 'Unlock with fingerprint / face'}</button>}
            {!Capacitor.isNativePlatform() && hasWebBiometricCredential(user.id) && <button type="button" disabled={isUnlocking} onClick={() => void handleWebBiometricUnlock()} className="min-h-11 w-full rounded-xl border border-indigo-400/50 bg-indigo-500/10 text-sm font-semibold text-indigo-200 disabled:opacity-60">{isUnlocking ? (lang === 'si' ? 'පරීක්ෂා කරමින්…' : 'Verifying…') : (lang === 'si' ? 'Fingerprint / Face unlock' : 'Unlock with fingerprint / face')}</button>}
            <button disabled={isUnlocking} className="min-h-12 w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-sm font-bold disabled:opacity-60">{isUnlocking ? (lang === 'si' ? 'පරීක්ෂා කරමින්...' : 'Checking...') : (lang === 'si' ? 'ඇතුළු වන්න' : 'Unlock')}</button>
            <button type="button" onClick={handleLogout} className="w-full py-2 text-xs font-semibold text-slate-400 hover:text-white">{lang === 'si' ? 'ගිණුමෙන් ඉවත් වන්න' : 'Sign out'}</button>
          </form>
        </div>
      )}
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={(t) => setActiveTab(t as any)}
        availableMonths={availableMonths}
        selectedMonth={selectedMonth}
        onSelectMonth={(m) => setSelectedMonth(m)}
        lang={lang}
      />

      {/* Main Content */}
      <main className="hm-app-main flex-1 w-full max-w-7xl mx-auto px-3 sm:px-5 py-4 md:py-6 pb-32 space-y-5">
        <Suspense fallback={<div role="status" className="grid min-h-[45vh] place-items-center rounded-3xl border border-white/10 bg-slate-900/50 text-sm text-slate-400">{lang === 'si' ? 'තිරය සකස් කරමින්…' : 'Preparing screen…'}</div>}>
        <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 12, rotateX: -2, scale: 0.992 }}
          animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, rotateX: 1.5, scale: 0.996 }}
          transition={{ duration: 0.26, ease: [0.22, 0.75, 0.25, 1] }}
          style={{ transformPerspective: 1200, transformOrigin: 'top center', backfaceVisibility: 'hidden' }}
          className="space-y-5"
        >
        {/* Tab 1: Dashboard */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)] xl:gap-6 xl:space-y-0">
            <SummaryCards
              summary={summary}
              budgetLimit={budgetLimit}
              incomeLimit={incomeLimit}
              showIncomeLimit={selectedMonth !== 'all'}
              onUpdateBudget={(limit) => handleUpdateBudget(limit)}
              accounts={accounts}
              onOpenAccountsModal={() => setIsAccountsModalOpen(true)}
              onOpenTransferModal={() => {
                setEditingTransaction(null);
                setAddModalDefaultType('transfer');
                setIsAddModalOpen(true);
              }}
              periodLabel={periodLabel}
              lang={lang}
            />

            {/* Recent Transactions */}
            <div>
              <div className="flex items-center justify-between mb-3 px-1">
                <h2 className="text-sm md:text-base font-bold text-slate-900 dark:text-white">
                  {lang === 'si' ? 'මෑත ගනුදෙනු වාර්තා' : 'Recent Transactions'} · <span className="text-xs text-indigo-600 dark:text-indigo-400 font-normal">{periodLabel}</span>
                </h2>
                <button
                  onClick={() => setActiveTab('transactions')}
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
                >
                  {lang === 'si' ? 'සියල්ල බලන්න →' : 'View All →'}
                </button>
              </div>

              <TransactionList
                transactions={transactions}
                accounts={accounts}
                onEdit={(tx) => {
                  setEditingTransaction(tx);
                  setIsAddModalOpen(true);
                }}
                onDelete={handleDeleteTransaction}
                onOpenAddModal={(type) => {
                  setEditingTransaction(null);
                  setAddModalDefaultType(type || 'expense');
                  setIsAddModalOpen(true);
                }}
                onViewReceipt={(url, title) => setReceiptViewer({ url, title })}
                activePeriod={selectedMonth}
                lang={lang}
                userName={user.name}
              />
            </div>
          </div>
        )}

        {/* Tab 2: Transactions List */}
        {activeTab === 'transactions' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  {lang === 'si' ? 'සියලු ආදායම්, වියදම් හා හුවමාරු වාර්තා' : 'All Transactions & Transfers'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'si'
                    ? 'දිනය, කාණ්ඩය, පසුම්බිය සහ වර්ගය අනුව සෙවීම හා කළමනාකරණය'
                    : 'Filter and manage records by date, category, account, and type'}
                </p>
              </div>
            </div>

            <TransactionList
              transactions={transactions}
              accounts={accounts}
              onEdit={(tx) => {
                setEditingTransaction(tx);
                setIsAddModalOpen(true);
              }}
              onDelete={handleDeleteTransaction}
              onOpenAddModal={(type) => {
                setEditingTransaction(null);
                setAddModalDefaultType(type || 'expense');
                setIsAddModalOpen(true);
              }}
              onViewReceipt={(url, title) => setReceiptViewer({ url, title })}
              activePeriod={selectedMonth}
              lang={lang}
              userName={user.name}
            />
          </div>
        )}

        {/* Tab 3: Budgets & Goals */}
        {activeTab === 'budgets' && (
          <BudgetsAndGoalsView
            user={user}
            transactions={transactions}
            accounts={accounts}
            goals={goals}
            onSaveGoals={handleSaveGoals}
            recurringRules={recurringRules}
            onSaveRecurringRules={handleSaveRecurring}
            onUpdateOverallBudget={handleUpdateBudget}
            activeMonth={selectedMonth}
            lang={lang}
          />
        )}

        {/* Tab 4: Analytics */}
        {activeTab === 'analytics' && (
          <Suspense fallback={<div role="status" className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center text-sm text-slate-400">{lang === 'si' ? 'Analytics පූරණය වෙමින්…' : 'Loading analytics…'}</div>}>
            <AnalyticsView
              transactions={transactions}
              summary={summary}
              activePeriod={selectedMonth}
              lang={lang}
            />
          </Suspense>
        )}

        {/* Tab 5: Profile & Backup */}
        {activeTab === 'profile' && (
          <ProfileView
            user={user}
            transactions={transactions}
            accounts={accounts}
            onLogout={handleLogout}
            onOpenApkModal={() => setIsApkModalOpen(true)}
            onUpdateBudget={(limit) => handleUpdateBudget(limit)}
            onUpdateProfile={handleUpdateProfile}
            onReloadUserData={handleReloadUserData}
            onShowToast={showToast}
            lang={lang}
            onToggleLang={handleToggleLang}
          />
        )}
        </motion.div>
        </AnimatePresence>
        </Suspense>
      </main>

      {/* Mobile Bottom Navigation */}
      <BottomNav
        activeTab={activeTab}
        setActiveTab={(t) => setActiveTab(t as any)}
        onOpenAddModal={() => {
          setEditingTransaction(null);
          setAddModalDefaultType('expense');
          setIsAddModalOpen(true);
        }}
        lang={lang}
      />

      {/* Add / Edit Transaction Modal */}
      {isAddModalOpen && <Suspense fallback={null}><TransactionModal
        isOpen={true}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingTransaction(null);
        }}
        accounts={accounts}
        onSave={handleSaveTransaction}
        editingTransaction={editingTransaction}
        defaultType={addModalDefaultType}
        lang={lang}
      /></Suspense>}

      {/* Accounts & Wallets Modal */}
      {isAccountsModalOpen && <Suspense fallback={null}><AccountsModal
        isOpen={true}
        onClose={() => setIsAccountsModalOpen(false)}
        accounts={accounts}
        onSaveAccount={handleSaveAccount}
        onUpdateAccount={handleSaveAccount}
        onDeleteAccount={(id) => {
          if (!user) return;
          const updated = accounts.filter((account) => account.id !== id);
          setAccounts(updated);
          saveUserAccounts(user.id, updated);
          void saveWalletDataToFirestore(user.id, { accounts: updated, goals, recurringRules }).catch(() => {});
        }}
        lang={lang}
        onOpenTransfer={() => {
          setEditingTransaction(null);
          setAddModalDefaultType('transfer');
          setIsAddModalOpen(true);
        }}
      /></Suspense>}

      {/* Receipt Image Viewer Modal */}
      {receiptViewer && <Suspense fallback={null}><ReceiptModal
        isOpen={true}
        onClose={() => setReceiptViewer(null)}
        imageUrl={receiptViewer?.url}
        title={receiptViewer?.title || (lang === 'si' ? 'රිසිට්පත' : 'Receipt')}
        lang={lang}
      /></Suspense>}

      {/* Android APK & Mobile App Export Modal */}
      {isApkModalOpen && <Suspense fallback={null}><ApkExportModal
        isOpen={true}
        onClose={() => setIsApkModalOpen(false)}
        lang={lang}
      /></Suspense>}

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} lang={lang} />
    </div>
  );
}
