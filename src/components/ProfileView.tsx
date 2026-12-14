import React, { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  User,
  Mail,
  Calendar,
  RotateCcw,
  Sliders,
  LogOut,
  Check,
  Upload,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Bell,
  Globe,
  Smartphone,
  Phone,
  Send,
  ExternalLink,
  Pencil,
} from 'lucide-react';
import { Account, Transaction, UserAccount } from '../types/finance.ts';
import {
  exportFullBackupJson,
  exportTransactionsToCsv,
  importFullBackupJson,
  getInitialDemoTransactions,
  saveUserTransactions,
} from '../utils/storage.ts';
import { Language, languageOptions, translations } from '../utils/i18n.ts';
import { getCurrencyFlag, getCurrencyName, getSupportedCurrencies, setCurrency, getCurrency } from '../utils/currency.ts';
import { Capacitor } from '@capacitor/core';
import { BiometryType, NativeBiometric } from '@capgo/capacitor-native-biometric';
import { getAppTimeZone, getSriLankaDate, setAppTimeZone, SUPPORTED_TIMEZONES } from '../utils/finance.ts';
import { createDailyTransactionsPdf } from '../utils/dailyTransactionsPdf.ts';
import { shareOrDownloadFile } from '../utils/exportFile.ts';
import { isAppleMobileDevice } from '../utils/device.ts';
import { disableWebPushForUser, enableWebPushForUser, showWebPushTest } from '../services/webPush.ts';
import { hasWebBiometricCredential, registerWebBiometric, removeWebBiometric } from '../services/webBiometric.ts';
import {
  getReminderSettings,
  saveReminderSettings,
  requestNotificationPermission,
  requestExactAlarmPermission,
  sendNativeTestReminder,
  sendLocalNotification,
  syncDailyReminderNotification,
} from '../utils/notifications.ts';

interface ProfileViewProps {
  user: UserAccount;
  transactions: Transaction[];
  accounts: Account[];
  onLogout: () => void;
  onOpenApkModal: () => void;
  onUpdateBudget: (newLimit: number) => void;
  onUpdateProfile: (updates: Partial<UserAccount>) => void;
  onReloadUserData: () => void;
  onShowToast: (msg: string, type: 'success' | 'error' | 'warning' | 'info') => void;
  lang: Language;
  onToggleLang: () => void;
}

function isInstalledWebApp(): boolean {
  return typeof window !== 'undefined' && (
    window.matchMedia('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isoWeekValue(dateValue: string): string {
  const date = new Date(`${dateValue}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 4 - (date.getUTCDay() || 7));
  const year = date.getUTCFullYear();
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil((((date.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

function isoWeekRange(value: string): [string, string] | null {
  const match = /^(\d{4})-W(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const week = Number(match[2]);
  if (week < 1 || week > 53) return null;
  const jan4 = new Date(Date.UTC(year, 0, 4, 12));
  const monday = new Date(jan4);
  monday.setUTCDate(jan4.getUTCDate() - ((jan4.getUTCDay() + 6) % 7) + (week - 1) * 7);
  const sunday = new Date(monday);
  sunday.setUTCDate(monday.getUTCDate() + 6);
  return [monday.toISOString().slice(0, 10), sunday.toISOString().slice(0, 10)];
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  transactions,
  accounts,
  onLogout,
  onOpenApkModal,
  onUpdateBudget,
  onUpdateProfile,
  onReloadUserData,
  onShowToast,
  lang,
  onToggleLang,
}) => {
  const t = translations[lang];

  const [budgetVal, setBudgetVal] = useState((user.monthlyBudgetLimit ?? 0).toString());
  const [incomeLimitVal, setIncomeLimitVal] = useState((user.monthlyIncomeLimit ?? 0).toString());
  const [selectedTimeZone, setSelectedTimeZone] = useState(user.timeZone || getAppTimeZone());
  const [budgetSaved, setBudgetSaved] = useState(false);
  const [incomeLimitSaved, setIncomeLimitSaved] = useState(false);
  const [webPushEnabled, setWebPushEnabled] = useState(false);
  const [webPushBusy, setWebPushBusy] = useState(false);
  const [webAppInstalled, setWebAppInstalled] = useState(isInstalledWebApp);
  const [webBiometricConfigured, setWebBiometricConfigured] = useState(() => hasWebBiometricCredential(user.id));
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(user.name);
  const [showPdfPeriodDialog, setShowPdfPeriodDialog] = useState(false);
  const [pdfPeriodType, setPdfPeriodType] = useState<'day' | 'week' | 'month' | 'custom'>('day');
  const [pdfSelectedDate, setPdfSelectedDate] = useState(() => getSriLankaDate(new Date(), user.timeZone || getAppTimeZone()));
  const [pdfSelectedWeek, setPdfSelectedWeek] = useState(() => isoWeekValue(getSriLankaDate(new Date(), user.timeZone || getAppTimeZone())));
  const [pdfSelectedMonth, setPdfSelectedMonth] = useState(() => getSriLankaDate(new Date(), user.timeZone || getAppTimeZone()).slice(0, 7));
  const [pdfRangeStart, setPdfRangeStart] = useState(() => getSriLankaDate(new Date(), user.timeZone || getAppTimeZone()));
  const [pdfRangeEnd, setPdfRangeEnd] = useState(() => getSriLankaDate(new Date(), user.timeZone || getAppTimeZone()));
  const [isExportingPeriodPdf, setIsExportingPeriodPdf] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileImageInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setWebBiometricConfigured(hasWebBiometricCredential(user.id));
  }, [user.id]);

  useEffect(() => {
    const refreshInstalledState = () => setWebAppInstalled(isInstalledWebApp());
    window.addEventListener('appinstalled', refreshInstalledState);
    window.addEventListener('focus', refreshInstalledState);
    document.addEventListener('visibilitychange', refreshInstalledState);
    return () => {
      window.removeEventListener('appinstalled', refreshInstalledState);
      window.removeEventListener('focus', refreshInstalledState);
      document.removeEventListener('visibilitychange', refreshInstalledState);
    };
  }, []);

  const handleToggleWebBiometric = async () => {
    if (webBiometricConfigured) {
      removeWebBiometric(user.id);
      setWebBiometricConfigured(false);
      onShowToast(lang === 'si' ? 'මෙම browser එකේ biometric unlock ඉවත් කළා.' : 'Biometric unlock removed from this browser.', 'success');
      return;
    }
    try {
      await registerWebBiometric(user.id, user.email);
      setWebBiometricConfigured(true);
      onShowToast(lang === 'si' ? 'මෙම browser එකට Fingerprint / Face unlock සකස් කළා.' : 'Fingerprint / Face unlock is set up for this browser.', 'success');
    } catch (error) {
      console.warn('Could not enroll a web platform authenticator:', error);
      const unsupported = error instanceof Error && error.message.startsWith('platform-authenticator-');
      onShowToast(
        unsupported
          ? (lang === 'si' ? 'මෙම browser/device එකේ platform fingerprint හෝ Face unlock නොමැත. Password එක භාවිත කරන්න.' : 'This browser/device has no platform fingerprint or Face unlock. Use your password instead.')
          : (lang === 'si' ? 'Biometric setup අවලංගු විය හෝ අසාර්ථකයි. නැවත උත්සාහ කරන්න.' : 'Biometric setup was cancelled or failed. Please try again.'),
        'warning',
      );
    }
  };

  const handleWebPushSetup = async () => {
    if (!webAppInstalled) {
      onShowToast(lang === 'si' ? 'පළමුව browser menu එකෙන් HM Wallet “Install app” / “Add to Home Screen” කරන්න. පසුව install කළ app එකෙන් මෙය ඔබන්න.' : 'First install HM Wallet from the browser menu (“Install app” / “Add to Home Screen”), then open the installed app and enable notifications here.', 'info');
      return;
    }
    setWebPushBusy(true);
    try {
      const result = await enableWebPushForUser(user.id);
      if (result === 'enabled') {
        setWebPushEnabled(true);
        onShowToast(lang === 'si' ? 'මෙම browser එකට notifications අවසරය ලබා දී ඇත.' : 'Notifications are enabled for this browser.', 'success');
      } else if (result === 'missing-vapid-key' && Notification.permission === 'granted') {
        setWebPushEnabled(true);
        onShowToast(lang === 'si' ? 'Browser notification පරීක්ෂාව සූදානම්. App එක වසා තිබියදී Push යැවීමට Firebase VAPID key සහ server sender අවශ්‍යයි.' : 'Browser notification testing is ready. Background push needs a Firebase VAPID key and server sender.', 'warning');
      } else {
        const message = result === 'missing-vapid-key'
          ? (lang === 'si' ? 'Firebase Console හි Web Push VAPID key සකසා app එක නැවත publish කළ යුතුයි.' : 'Set the Web Push VAPID key in Firebase Console and republish the app.')
          : result === 'permission-denied'
            ? (lang === 'si' ? 'Browser settings තුළ HM Wallet notifications අවසර දෙන්න.' : 'Allow HM Wallet notifications in your browser settings.')
            : result === 'unsupported'
              ? (lang === 'si' ? 'මෙම browser එක Web Push සඳහා සහාය නොදක්වයි.' : 'This browser does not support Web Push.')
              : (lang === 'si' ? 'Web Push token එක සකස් කළ නොහැකි විය.' : 'Could not create a Web Push token.');
        onShowToast(message, 'warning');
      }
    } catch (error) {
      console.error('Web push setup failed:', error);
      onShowToast(lang === 'si' ? 'Web notification සකස් කළ නොහැකි විය. Firebase setup පරීක්ෂා කරන්න.' : 'Could not set up web notifications. Check the Firebase configuration.', 'error');
    } finally {
      setWebPushBusy(false);
    }
  };

  const handleWebPushDisable = async () => {
    setWebPushBusy(true);
    try {
      await disableWebPushForUser(user.id);
      setWebPushEnabled(false);
      onShowToast(lang === 'si' ? 'මෙම browser එකේ Web Push ලියාපදිංචිය ඉවත් කළා.' : 'Web Push registration removed for this browser.', 'success');
    } catch (error) {
      console.error('Web push disable failed:', error);
      onShowToast(lang === 'si' ? 'Web Push අක්‍රිය කළ නොහැකි විය.' : 'Could not disable Web Push.', 'error');
    } finally {
      setWebPushBusy(false);
    }
  };

  const handleProfileImageChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onShowToast(lang === 'si' ? 'පින්තූර ගොනුවක් තෝරන්න.' : 'Choose an image file.', 'error');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      onShowToast(lang === 'si' ? 'පින්තූරය 8 MB ට වඩා කුඩා විය යුතුය.' : 'Choose an image smaller than 8 MB.', 'error');
      return;
    }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read image'));
        reader.onload = () => {
          const image = new Image();
          image.onerror = () => reject(new Error('Could not open image'));
          image.onload = () => {
            const canvas = document.createElement('canvas');
            const scale = Math.min(1, 320 / Math.max(image.width, image.height));
            canvas.width = Math.max(1, Math.round(image.width * scale));
            canvas.height = Math.max(1, Math.round(image.height * scale));
            canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.78));
          };
          image.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });
      onUpdateProfile({ photoDataUrl: dataUrl });
      onShowToast(lang === 'si' ? 'Profile පින්තූරය යාවත්කාලීන කළා.' : 'Profile picture updated.', 'success');
    } catch {
      onShowToast(lang === 'si' ? 'පින්තූරය කියවිය නොහැකි විය.' : 'Could not load that image.', 'error');
    }
  };

  // Evening Reminder Settings State
  const [reminderConfig, setReminderConfig] = useState(() => getReminderSettings());
  const [isSavingReminder, setIsSavingReminder] = useState(false);

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(budgetVal);
    if (!isNaN(parsed) && parsed >= 0) {
      onUpdateBudget(parsed);
      setBudgetSaved(true);
      setTimeout(() => setBudgetSaved(false), 2000);
      onShowToast(
        lang === 'si'
          ? 'මාසික අයවැය සීමාව සාර්ථකව යාවත්කාලීන විය!'
          : 'Monthly budget limit updated successfully!',
        'success'
      );
    }
  };

  const handleSaveIncomeLimit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(incomeLimitVal);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    onUpdateProfile({ monthlyIncomeLimit: parsed });
    setIncomeLimitSaved(true);
    window.setTimeout(() => setIncomeLimitSaved(false), 2000);
    onShowToast(lang === 'si' ? 'මාසික ආදායම් සීමාව යාවත්කාලීන කළා.' : 'Monthly income limit updated.', 'success');
  };

  const handleToggleReminder = async (enabled: boolean) => {
    if (enabled) {
      if (!Capacitor.isNativePlatform() && !webAppInstalled) {
        onShowToast(lang === 'si' ? 'දිනපතා browser මතක් කිරීම සඳහා පළමුව HM Wallet Web App එක Install කර එය තුළින් අවසර දෙන්න.' : 'Install HM Wallet as a web app first, then enable reminders from the installed app.', 'info');
        return;
      }
      const perm = await requestNotificationPermission();
      if (perm === 'denied') {
        onShowToast(
          lang === 'si'
            ? Capacitor.isNativePlatform() ? 'දුරකථන Settings තුළ HM Wallet සඳහා Notifications අවසර දෙන්න.' : 'Browser Settings මඟින් Notifications Allow කරන්න.'
            : Capacitor.isNativePlatform() ? 'Allow notifications for HM Wallet in your phone settings.' : 'Please enable notifications in your browser settings.',
          'warning'
        );
        return;
      }
      if (Capacitor.getPlatform() === 'android') {
        try {
          const exactAlarmsAllowed = await requestExactAlarmPermission();
          if (!exactAlarmsAllowed) {
            onShowToast(
              lang === 'si'
                ? 'Android Settings තුළ HM Wallet සඳහා නියමිත වේලාවේ Alarm අවසරය සක්‍රිය කරන්න.'
                : 'Enable exact alarms for HM Wallet in Android Settings so the reminder arrives on time.',
              'warning'
            );
            return;
          }
        } catch (error) {
          console.warn('Could not check exact-alarm permission:', error);
        }
      }
    }
    const updated = { ...reminderConfig, enabled };
    setReminderConfig(updated);
    saveReminderSettings(updated);
    try {
      await syncDailyReminderNotification(lang);
    } catch (error) {
      console.warn('Could not schedule the Android reminder:', error);
      const disabled = { ...updated, enabled: false };
      setReminderConfig(disabled);
      saveReminderSettings(disabled);
      onShowToast(
        lang === 'si' ? 'දුරකථන මතක් කිරීම සකස් කළ නොහැකි විය.' : 'Could not schedule the device reminder.',
        'warning'
      );
      return;
    }
    onShowToast(
      enabled
        ? lang === 'si'
          ? 'දිනපතා හවස මතක් කිරීම් සක්‍රිය කරන ලදී!'
          : 'Daily evening reminder enabled!'
        : lang === 'si'
        ? 'මතක් කිරීම් අක්‍රිය කරන ලදී.'
        : 'Reminder disabled.',
      'info'
    );
  };

  const handleReminderTimeChange = (newTime: string) => {
    const updated = { ...reminderConfig, time: newTime };
    setReminderConfig(updated);
    saveReminderSettings(updated);
    void syncDailyReminderNotification(lang).catch((error) =>
      console.warn('Could not update the Android reminder:', error)
    );
    onShowToast(
      lang === 'si'
        ? `මතක් කරන වේලාව ${newTime} ලෙස සුරකින ලදී.`
        : `Reminder time set to ${newTime}.`,
      'success'
    );
  };

  const handleTimeZoneChange = (timeZone: string) => {
    setSelectedTimeZone(timeZone);
    setAppTimeZone(timeZone);
    onUpdateProfile({ timeZone });
    void syncDailyReminderNotification(lang).catch((error) =>
      console.warn('Could not reschedule reminder for the selected time zone:', error)
    );
  };

  const handleTestReminder = async () => {
    const permission = await requestNotificationPermission();
    const sent = permission === 'granted'
      ? Capacitor.isNativePlatform()
        ? await sendNativeTestReminder(lang)
        : sendLocalNotification(lang === 'si' ? 'HM Wallet - පරීක්ෂණ මතක් කිරීම' : 'HM Wallet - Reminder test', lang === 'si' ? 'මතක් කිරීමේ notification එක ක්‍රියාත්මකයි.' : 'Your browser notification is working.')
      : false;

    if (sent) {
      onShowToast(
        lang === 'si'
          ? 'පරීක්ෂණ නිවේදනයක් ඔබගේ තිරයට යවන ලදී!'
          : 'Test notification sent to your screen!',
        'success'
      );
    } else {
      onShowToast(
        lang === 'si'
            ? Capacitor.isNativePlatform() ? 'Notifications අවසරය ලබා දෙන්න. Android Settings තුළත් එය පරීක්ෂා කරන්න.' : 'Browser එකේ Notifications අවසර දී නැත හෝ සහය නොදක්වයි.'
            : Capacitor.isNativePlatform() ? 'Allow notifications for HM Wallet in Android settings.' : 'Notifications permission not granted or not supported.',
        'warning'
      );
    }
  };

  const handleShareCsv = () => {
    void (async () => {
      try {
        const csv = exportTransactionsToCsv(transactions, user.name);
        const fileName = `hm-wallet-transactions-${getSriLankaDate()}.csv`;
        const action = await shareExportFile(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), fileName, 'HM Wallet transactions');
        onShowToast(action === 'shared'
          ? (lang === 'si' ? 'ගනුදෙනු ගොනුව Share කිරීමට සූදානම්.' : 'Transactions file is ready to share.')
          : (lang === 'si' ? 'ගනුදෙනු CSV ගොනුව බාගත කළා.' : 'Transactions CSV downloaded.'), 'success');
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        onShowToast(error instanceof Error ? error.message : (lang === 'si' ? 'ගොනුව Share කළ නොහැකි විය.' : 'Could not share the file.'), 'error');
      }
    })();
  };

  const shareExportFile = async (blob: Blob, fileName: string, title: string) => {
    return shareOrDownloadFile(blob, fileName, title, lang);
  };

  const handleExportPeriodPdf = async () => {
    let startDate = pdfSelectedDate;
    let endDate = pdfSelectedDate;
    const locale = lang === 'si' ? 'si-LK' : 'en';
    const formatReportDate = (value: string) => new Date(`${value}T12:00:00Z`).toLocaleDateString(locale, {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
    });
    let periodLabel = pdfSelectedDate ? formatReportDate(pdfSelectedDate) : '';

    if (pdfPeriodType === 'week') {
      const weekRange = isoWeekRange(pdfSelectedWeek);
      if (!weekRange) {
        onShowToast(lang === 'si' ? 'වලංගු සතියක් තෝරන්න.' : 'Choose a valid week.', 'warning');
        return;
      }
      [startDate, endDate] = weekRange;
      periodLabel = `${formatReportDate(startDate)} — ${formatReportDate(endDate)}`;
    } else if (pdfPeriodType === 'month') {
      const [year, month] = pdfSelectedMonth.split('-').map(Number);
      if (!year || !month) {
        onShowToast(lang === 'si' ? 'වලංගු මාසයක් තෝරන්න.' : 'Choose a valid month.', 'warning');
        return;
      }
      startDate = `${pdfSelectedMonth}-01`;
      endDate = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
      periodLabel = new Date(`${pdfSelectedMonth}-01T12:00:00Z`).toLocaleDateString(locale, {
        month: 'long', year: 'numeric', timeZone: 'UTC',
      });
    } else if (pdfPeriodType === 'custom') {
      startDate = pdfRangeStart;
      endDate = pdfRangeEnd;
      if (!startDate || !endDate || endDate < startDate) {
        onShowToast(lang === 'si' ? 'ආරම්භක දිනය සහ අවසන් දිනය නිවැරදිව තෝරන්න.' : 'Choose a valid start and end date.', 'warning');
        return;
      }
      periodLabel = `${formatReportDate(startDate)} — ${formatReportDate(endDate)}`;
    } else if (!pdfSelectedDate) {
      onShowToast(lang === 'si' ? 'දිනයක් තෝරන්න.' : 'Choose a date.', 'warning');
      return;
    }

    const selectedTransactions = transactions.filter((transaction) => transaction.date >= startDate && transaction.date <= endDate);
    if (!selectedTransactions.length) {
      onShowToast(lang === 'si' ? 'තෝරාගත් කාලය තුළ Export කිරීමට ගනුදෙනු නැත.' : 'There are no transactions in the selected period.', 'info');
      return;
    }

    setIsExportingPeriodPdf(true);
    try {
      const periodTitle = pdfPeriodType === 'day'
        ? (lang === 'si' ? 'දෛනික ගනුදෙනු වාර්තාව' : 'Daily Transactions Report')
        : pdfPeriodType === 'week'
          ? (lang === 'si' ? 'සතිපතා ගනුදෙනු වාර්තාව' : 'Weekly Transactions Report')
          : pdfPeriodType === 'month'
            ? (lang === 'si' ? 'මාසික ගනුදෙනු වාර්තාව' : 'Monthly Transactions Report')
            : (lang === 'si' ? 'ගනුදෙනු වාර්තාව' : 'Transactions Report');
      const blob = await createDailyTransactionsPdf(
        selectedTransactions,
        user.name,
        periodLabel,
        user.currency || getCurrency(),
        lang === 'si' ? 'si' : 'en',
        accounts,
        periodTitle,
      );
      const fileName = `hm-wallet-transactions-${startDate}-${endDate}.pdf`;
      const action = await shareOrDownloadFile(blob, fileName, `HM Wallet — ${periodLabel}`, lang);
      setShowPdfPeriodDialog(false);
      onShowToast(
        action === 'shared'
          ? (lang === 'si' ? 'තෝරාගත් කාලයේ PDF වාර්තාව Share කිරීමට සූදානම්.' : 'The selected-period PDF is ready to share.')
          : (lang === 'si' ? 'තෝරාගත් කාලයේ PDF වාර්තාව බාගත කළා.' : 'The selected-period PDF was downloaded.'),
        'success'
      );
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      onShowToast(error instanceof Error ? error.message : (lang === 'si' ? 'PDF වාර්තාව සකස් කළ නොහැකි විය.' : 'Could not prepare the PDF report.'), 'error');
    } finally {
      setIsExportingPeriodPdf(false);
    }
  };

  const handleShareAllTransactionsPdf = async () => {
    if (!transactions.length) {
      onShowToast(lang === 'si' ? 'PDF සෑදීමට ගනුදෙනු නොමැත.' : 'There are no transactions to export.', 'info');
      return;
    }
    try {
      const period = lang === 'si' ? 'සියලු ගනුදෙනු' : 'All transactions';
      const blob = await createDailyTransactionsPdf(
        transactions,
        user.name,
        period,
        user.currency || getCurrency(),
        lang === 'si' ? 'si' : 'en',
        accounts,
        lang === 'si' ? 'සියලු ගනුදෙනු වාර්තාව' : 'All Transactions Report',
      );
      const action = await shareOrDownloadFile(blob, `hm-wallet-transactions-${getSriLankaDate()}.pdf`, 'HM Wallet transactions', lang);
      onShowToast(
        action === 'shared'
          ? (lang === 'si' ? 'සියලු ගනුදෙනු PDF එක Share කිරීමට සූදානම්.' : 'All transactions PDF is ready to share.')
          : (lang === 'si' ? 'සියලු ගනුදෙනු PDF එක බාගත කළා.' : 'All transactions PDF downloaded.'),
        'success'
      );
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      onShowToast(error instanceof Error ? error.message : (lang === 'si' ? 'PDF වාර්තාව සකස් කළ නොහැකි විය.' : 'Could not prepare the PDF report.'), 'error');
    }
  };

  const handleShareJsonBackup = async () => {
    try {
      const fileName = `hm-wallet-backup-${getSriLankaDate()}.json`;
      const action = await shareExportFile(new Blob([exportFullBackupJson(user.id)], { type: 'application/json' }), fileName, 'HM Wallet full backup');
      onShowToast(action === 'shared'
        ? (lang === 'si' ? 'සම්පූර්ණ Backup එක Share කිරීමට සූදානම්.' : 'Full backup is ready to share.')
        : (lang === 'si' ? 'සම්පූර්ණ Backup එක බාගත කළා.' : 'Full backup downloaded.'), 'success');
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      onShowToast(error instanceof Error ? error.message : (lang === 'si' ? 'Backup එක Share කළ නොහැකි විය.' : 'Could not share the backup.'), 'error');
    }
  };

  const handleRestoreJsonBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = importFullBackupJson(user.id, content);
      if (res.success) {
        onReloadUserData();
        onShowToast(res.message, 'success');
      } else {
        onShowToast(res.message, 'error');
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleLoadDemoData = () => {
    const initial = getInitialDemoTransactions(user.id);
    saveUserTransactions(user.id, initial);
    onReloadUserData();
    onShowToast('Sample data loaded successfully.', 'success');
  };

  const handleConfirmReset = () => {
    const initial = getInitialDemoTransactions(user.id);
    saveUserTransactions(user.id, initial);
    onReloadUserData();
    setShowResetConfirm(false);
    onShowToast('Data reset to the initial state.', 'success');
  };

  const handleSaveName = () => {
    const name = nameDraft.trim();
    if (!name) {
      onShowToast(lang === 'si' ? 'නම ඇතුළත් කරන්න.' : 'Enter a name.', 'warning');
      return;
    }
    onUpdateProfile({ name });
    setEditingName(false);
    onShowToast(lang === 'si' ? 'නම යාවත්කාලීන කළා.' : 'Name updated.', 'success');
  };

  return (
    <div className="space-y-4">
      {/* Profile Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-4">
        <div className="flex items-start gap-3 sm:gap-4">
          <button type="button" onClick={() => profileImageInputRef.current?.click()} aria-label={lang === 'si' ? 'Profile පින්තූරය මාරු කරන්න' : 'Change profile picture'} className="relative w-[4.5rem] h-[4.5rem] rounded-2xl overflow-hidden bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-xl font-bold text-white shadow-lg shadow-indigo-600/30 shrink-0">
            {user.photoDataUrl ? <img src={user.photoDataUrl} alt="Profile" className="w-full h-full object-cover" /> : user.name.slice(0, 1).toUpperCase()}
            <span className="absolute inset-x-0 bottom-0 bg-black/55 text-[8px] font-semibold py-0.5">{lang === 'si' ? 'මාරු' : 'Edit'}</span>
          </button>
          <input ref={profileImageInputRef} type="file" accept="image/*" className="hidden" onChange={handleProfileImageChange} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{user.name}</h2>
                <button type="button" onClick={() => { setNameDraft(user.name); setEditingName(true); }} aria-label={lang === 'si' ? 'නම සංස්කරණය කරන්න' : 'Edit name'} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-violet-600 dark:hover:bg-slate-800"><Pencil size={14} /></button>
              <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 capitalize">
                {user.authProvider || 'Active Member'}
              </span>
            </div>
            {editingName && (
              <div className="mt-2 flex flex-wrap gap-2">
                <input autoFocus maxLength={80} value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} aria-label={lang === 'si' ? 'සම්පූර්ණ නම' : 'Full name'} className="min-h-10 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
                <button type="button" onClick={handleSaveName} className="min-h-10 rounded-xl bg-violet-600 px-3 text-xs font-bold text-white"><Check size={15} /></button>
                <button type="button" onClick={() => setEditingName(false)} className="min-h-10 rounded-xl border border-slate-300 px-3 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">{lang === 'si' ? 'අවලංගු' : 'Cancel'}</button>
              </div>
            )}
            <div className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 font-mono mt-0.5">
              <Mail size={13} />
              <span>{user.email}</span>
            </div>
            {user.phoneNumber && (
              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 font-mono mt-0.5">
                <Phone size={13} className="text-emerald-500" />
                <span>{user.phoneNumber}</span>
              </div>
            )}
            <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-1">
              <Calendar size={12} />
              <span>
                {lang === 'si' ? 'ලියාපදිංචි දිනය:' : 'Registered:'}{' '}
                {new Date(user.registeredAt).toLocaleDateString(lang === 'si' ? 'si-LK' : 'en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
          </div>
          <button type="button" onClick={onLogout} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300 dark:hover:bg-rose-900/40">
            <LogOut size={14} /><span>{t.logout}</span>
          </button>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'si' ? 'මුළු ගනුදෙනු:' : 'Total Transactions:'}
            </span>
            <div className="font-bold text-slate-900 dark:text-white tabular-nums text-sm">
              {transactions.length}
            </div>
          </div>
          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'si' ? 'සක්‍රීය පසුම්බි:' : 'Active Wallets:'}
            </span>
            <div className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums text-sm">
              {accounts.length}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {lang === 'si' ? 'වේලා කලාපය:' : 'Time Zone:'}
            </span>
            <label className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-700 dark:text-slate-300">
              <Clock size={12} />
              <select
                aria-label={t.selectTimeZone}
                value={selectedTimeZone}
                onChange={(event) => handleTimeZoneChange(event.target.value)}
                className="min-w-0 max-w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {SUPPORTED_TIMEZONES.map((zone) => (
                  <option key={zone.value} value={zone.value}>{lang === 'si' ? zone.labelSi : zone.labelEn}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 text-center text-xs text-slate-500 dark:text-slate-400">
        <img src="/hm-nexa-founder.jpeg" alt="HM Nexa (Hansa Mihiranga)" className="mx-auto mb-3 h-32 w-32 rounded-full border-2 border-white object-cover object-[50%_25%] shadow-xl shadow-indigo-500/25 ring-2 ring-indigo-400/20" />
        <p className="font-semibold">{lang === 'si' ? 'අප ගැන සහ සංවර්ධකයා' : 'About Us & Developer'}</p>
        <p>HM Nexa (Hansa Mihiranga)</p>
        <div className="mt-2 flex justify-center gap-2">
          <a href="https://wa.me/94761788245" target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-emerald-600 dark:text-emerald-400">WhatsApp</a>
          <a href="tel:+94761788245" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-indigo-600 dark:text-indigo-400">{lang === 'si' ? 'අමතන්න' : 'Call'}</a>
        </div>
      </div>

      {/* Scheduled Android reminders and permission-based web reminders. */}
      <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-indigo-200 dark:border-indigo-900/40 p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Bell size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t.eveningReminderTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{Capacitor.isNativePlatform() ? t.eveningReminderDesc : (lang === 'si' ? 'අවසර දුන් පසු මේ browser එක විවෘතව ඇති විට තෝරාගත් වේලාවට මතක් කරයි. App එක වසා තිබියදී යැවීමට server push අවශ්‍යයි.' : 'After permission, reminds at your chosen time while this browser is open. Delivery while closed needs a push server.')}</p>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            type="button"
            aria-label={lang === 'si' ? 'දිනපතා මතක් කිරීම සක්‍රිය/අක්‍රිය කරන්න' : 'Enable or disable daily reminder'}
            onClick={() => handleToggleReminder(!reminderConfig.enabled)}
            className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors ${
              reminderConfig.enabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                reminderConfig.enabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {reminderConfig.enabled && (
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-indigo-500" />
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {t.reminderTime}:
              </label>
              <input
                type="time"
                value={reminderConfig.time}
                onChange={(e) => handleReminderTimeChange(e.target.value)}
                className="px-3 py-1.5 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button
              type="button"
              onClick={handleTestReminder}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800/60 text-xs font-semibold text-indigo-700 dark:text-indigo-300 transition-colors"
            >
              <Send size={12} />
              <span>{t.reminderTestNotification}</span>
            </button>
          </div>
        )}
      </div>

      {/* Preferences & Appearance Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Globe size={16} className="text-indigo-500" />
          <span>{t.preferences}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Language Switch */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">{t.languageToggle}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {languageOptions.find((option) => option.code === lang)?.nativeName ?? 'English'}
              </div>
            </div>
            <select
              aria-label={lang === 'si' ? 'භාෂාව තෝරන්න' : 'Choose language'}
              value={lang}
              onChange={(e) => onUpdateProfile({ language: e.target.value as Language })}
              className="max-w-40 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
            >
              {languageOptions.map((option) => <option key={option.code} value={option.code}>{`${option.code === lang ? '✓ ' : ''}${option.flag} ${option.nativeName}`}</option>)}
            </select>
          </div>

          {/* Currency preference */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">{lang === 'si' ? 'මුදල් ඒකකය' : 'Currency'}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{user.currency || 'LKR'}</div>
              <div className="text-[10px] text-slate-500 dark:text-slate-500">{lang === 'si' ? 'මුදල් අගයන් ස්වයංක්‍රීයව පරිවර්තනය නොවේ.' : 'Amounts are not converted automatically.'}</div>
            </div>
            <select
              aria-label={lang === 'si' ? 'මුදල් ඒකකය තෝරන්න' : 'Choose currency'}
              value={user.currency || 'LKR'}
              onChange={(e) => {
                setCurrency(e.target.value);
                onUpdateProfile({ currency: e.target.value });
              }}
              className="max-w-44 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
            >
              {getSupportedCurrencies().map((code) => (
                <option key={code} value={code}>{`${getCurrencyFlag(code)} ${code === (user.currency || 'LKR') ? '✓ ' : ''}${code} · ${getCurrencyName(code, lang === 'si' ? 'si' : 'en')}`}</option>
              ))}
            </select>
          </div>

          {user.authProvider !== 'demo' && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 flex flex-col gap-3 sm:col-span-2">
              <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">{lang === 'si' ? 'App ආරක්ෂක අගුල' : 'App lock'}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{lang === 'si' ? 'App එකෙන් පිටවී නැවත එන විට ගිණුම නැවත තහවුරු කරයි.' : 'Reverify your account when returning to the app.'}</div>
              </div>
              <button type="button" role="switch" aria-checked={Boolean(user.appLockEnabled)} onClick={() => onUpdateProfile({ appLockEnabled: !user.appLockEnabled })} className={`rounded-full px-3 py-2 text-xs font-bold ${user.appLockEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>
                {user.appLockEnabled ? (lang === 'si' ? 'සක්‍රියයි' : 'On') : (lang === 'si' ? 'අක්‍රියයි' : 'Off')}
              </button>
              </div>
              {user.appLockEnabled && Capacitor.getPlatform() === 'android' && (
                <div className="flex items-center justify-between gap-3 border-t border-emerald-200 pt-3 dark:border-emerald-900/50">
                  <div><div className="text-xs font-semibold text-slate-800 dark:text-slate-100">Fingerprint / Face unlock</div><div className="mt-0.5 text-[10px] text-slate-500">{lang === 'si' ? 'Phone එකේ biometric lock තිබේ නම් භාවිත කරන්න. Password එකත් fallback ලෙස තියේ.' : 'Use fingerprint or face unlock when available. Password remains as a fallback.'}</div></div>
                  <button type="button" role="switch" aria-checked={Boolean(user.appBiometricsEnabled)} onClick={async () => {
                    if (user.appBiometricsEnabled) { onUpdateProfile({ appBiometricsEnabled: false }); return; }
                    try {
                      const availability = await NativeBiometric.isAvailable();
                      if (!availability.isAvailable) { onShowToast(lang === 'si' ? 'මෙම device එකේ fingerprint හෝ face unlock සකසා නැත.' : 'Set up fingerprint or face unlock on this device first.', 'warning'); return; }
                      await NativeBiometric.verifyIdentity({ reason: 'Enable HM Wallet biometric unlock', title: 'HM Wallet', subtitle: lang === 'si' ? 'Fingerprint හෝ Face unlock තහවුරු කරන්න' : 'Confirm fingerprint or face unlock', maxAttempts: 5, allowedBiometryTypes: [BiometryType.FINGERPRINT, BiometryType.FACE_AUTHENTICATION] });
                      onUpdateProfile({ appBiometricsEnabled: true });
                      onShowToast(lang === 'si' ? 'Biometric unlock සක්‍රිය කළා.' : 'Biometric unlock enabled.', 'success');
                    } catch { onShowToast(lang === 'si' ? 'Fingerprint / Face පරීක්ෂාව අසාර්ථකයි. නැවත උත්සාහ කරන්න.' : 'Fingerprint / face check failed. Please try again.', 'error'); }
                  }} className={`rounded-full px-3 py-2 text-xs font-bold ${user.appBiometricsEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>{user.appBiometricsEnabled ? (lang === 'si' ? 'සක්‍රියයි' : 'On') : (lang === 'si' ? 'අක්‍රියයි' : 'Off')}</button>
                </div>
              )}
              {user.appLockEnabled && !Capacitor.isNativePlatform() && (
                <div className="flex items-center justify-between gap-3 border-t border-emerald-200 pt-3 dark:border-emerald-900/50">
                  <div><div className="text-xs font-semibold text-slate-800 dark:text-slate-100">Fingerprint / Face unlock</div><div className="mt-0.5 text-[10px] text-slate-500">{lang === 'si' ? 'මෙම browser/device එකේ platform biometric එක භාවිත කරයි. අවශ්‍ය නම් device PIN එක පෙන්විය හැක.' : 'Uses this browser/device platform authenticator. Your device may offer its PIN as a fallback.'}</div></div>
                  <button type="button" role="switch" aria-checked={webBiometricConfigured} onClick={() => void handleToggleWebBiometric()} className={`rounded-full px-3 py-2 text-xs font-bold ${webBiometricConfigured ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200'}`}>{webBiometricConfigured ? (lang === 'si' ? 'සක්‍රියයි' : 'On') : (lang === 'si' ? 'සකසන්න' : 'Set up')}</button>
                </div>
              )}
            </div>
          )}

          {/* Install HM Wallet on mobile */}
          {Capacitor.getPlatform() === 'ios' ? null : isAppleMobileDevice() ? <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 sm:col-span-2 text-sm text-slate-700 dark:text-slate-200">
            <div className="font-bold">{lang === 'si' ? 'iPhone / iPad සඳහා HM Wallet එක්කරගන්න' : 'Add HM Wallet on iPhone / iPad'}</div>
            <p className="mt-1 text-xs">{lang === 'si' ? 'Safari වලින් මෙම වෙබ් අඩවිය විවෘත කර Share බොත්තම තට්ටු කර “Add to Home Screen” තෝරන්න.' : 'Open this website in Safari, tap Share, then choose “Add to Home Screen”.'}</p>
          </div> : <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-between sm:col-span-2">
            <div>
              <div className="text-xs font-bold text-indigo-950 dark:text-indigo-200">{t.apkDownload}</div>
              <div className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">
                {lang === 'si' ? 'දුරකථනයට ස්ථාපනය' : 'Install on Phone'}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href="https://raw.githubusercontent.com/hansamihiranga941-dot/HM-Wallet/main/release/hm-wallet-1.0.0.apk"
                download
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm"
              >
                GitHub APK · 1.0.0
              </a>
              <a
                href="https://drive.google.com/uc?export=download&id=1fzTynn1T3qNJdHBoSnBM-xeWlUtY7nf3"
                download
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl border border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-100 text-slate-700 dark:border-slate-600 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100 text-xs font-bold shadow-sm"
              >
                Google Drive
              </a>
            </div>
          </div>}
          {!Capacitor.isNativePlatform() && <a href="https://hmwallet.web.app/" target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-between rounded-2xl border border-indigo-300/50 bg-indigo-50/80 px-4 text-sm font-bold text-indigo-800 shadow-sm transition hover:border-indigo-400 hover:bg-white dark:border-indigo-800/60 dark:bg-indigo-950/30 dark:text-indigo-200 dark:hover:bg-slate-800 sm:col-span-2">
            <span>{lang === 'si' ? 'HM Wallet Web App විවෘත කරන්න' : 'Open HM Wallet Web App'}</span><ExternalLink size={16} />
          </a>}
        </div>
      </div>

      {!Capacitor.isNativePlatform() && <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <div className="rounded-2xl bg-cyan-500/10 p-3 text-cyan-500"><Bell size={18} /></div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{lang === 'si' ? 'Web Push Notifications' : 'Web Push Notifications'}</h3>
              <p className="mt-1 max-w-xl text-xs leading-5 text-slate-500 dark:text-slate-400">{!webAppInstalled ? (lang === 'si' ? 'පළමුව HM Wallet Web App එක Install කර, එය විවෘත කර මෙතැනින් browser notification අවසරය දෙන්න.' : 'Install HM Wallet as a web app first. Then open it and grant browser notification permission here.') : (lang === 'si' ? 'Install කළ Web App එකේ අවසරය ලබාගෙන notification එකක් පරීක්ෂා කරන්න. App එක වසා තිබියදී දිනපතා push යැවීමට Firebase server sender එකක්ද අවශ්‍යයි.' : 'Grant permission and test notifications in the installed web app. Daily pushes while it is closed also need a Firebase server sender.')}</p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button type="button" disabled={webPushBusy} onClick={() => void (webPushEnabled ? handleWebPushDisable() : handleWebPushSetup())} className={`min-h-10 rounded-xl px-3 text-xs font-bold disabled:opacity-60 ${webPushEnabled ? 'border border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-200' : 'bg-cyan-600 text-white hover:bg-cyan-500'}`}>
              {webPushBusy ? (lang === 'si' ? 'සකසමින්…' : 'Working…') : webPushEnabled ? (lang === 'si' ? 'අක්‍රිය කරන්න' : 'Disable') : !webAppInstalled ? (lang === 'si' ? 'Install කිරීමෙන් පසු අවසර දෙන්න' : 'Install first') : (lang === 'si' ? 'අවසර දෙන්න' : 'Allow notifications')}
            </button>
            {webPushEnabled && <button type="button" disabled={webPushBusy} onClick={() => void showWebPushTest(lang).then(() => onShowToast(lang === 'si' ? 'පරීක්ෂණ notification එක යැව්වා.' : 'Test notification sent.', 'success')).catch(() => onShowToast(lang === 'si' ? 'Browser notification permission නැත.' : 'Browser notification permission is unavailable.', 'warning'))} className="min-h-10 rounded-xl border border-cyan-300/30 px-3 text-xs font-bold text-cyan-700 dark:text-cyan-200">{lang === 'si' ? 'පරීක්ෂා කරන්න' : 'Send test'}</button>}
          </div>
        </div>
      </div>}

      {/* Monthly Budget Setting Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-3">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Sliders size={16} className="text-indigo-500" />
          <span>{t.monthlyBudgetTitle}</span>
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {lang === 'si'
            ? 'මාසික වියදම මෙම සීමාවට ළඟා වූ විට ඔබට අනතුරු ඇඟවීමේ සංඥාවක් දැක්වේ.'
            : 'You will receive an alert when your monthly expenses approach this limit.'}
        </p>

        <form onSubmit={handleSaveBudget} className="flex flex-wrap items-center gap-2 pt-1">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
              {getCurrency()}
            </span>
            <input
              type="number"
              min="0"
              step="500"
              value={budgetVal}
              onChange={(e) => setBudgetVal(e.target.value)}
              className="pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 w-40 tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl transition-colors flex items-center gap-1.5 shadow-sm"
          >
            {budgetSaved ? <Check size={14} className="text-emerald-300" /> : null}
            <span>{budgetSaved ? (lang === 'si' ? 'සුරැකිණි!' : 'Saved!') : t.setBudgetLimit}</span>
          </button>
        </form>
        <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-2.5">
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-white">{lang === 'si' ? 'සමස්ත මාසික ආදායම් සීමාව' : 'Overall Monthly Income Limit'}</h4>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{lang === 'si' ? 'මාසික ආදායම මෙම සීමාවට ළඟා වූ විට පාලන පුවරුවේ ප්‍රගතිය පෙන්වයි. සීමාවක් නොමැති නම් 0 යොදන්න.' : 'Track your monthly income against this limit on the dashboard. Enter 0 for no limit.'}</p>
          </div>
          <form onSubmit={handleSaveIncomeLimit} className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">{getCurrency()}</span>
              <input type="number" min="0" step="500" value={incomeLimitVal} onChange={(e) => setIncomeLimitVal(e.target.value)} aria-label={lang === 'si' ? 'සමස්ත මාසික ආදායම් සීමාව' : 'Overall monthly income limit'} className="pl-9 pr-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 w-40 tabular-nums" />
            </div>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-colors flex items-center gap-1.5 shadow-sm">
              {incomeLimitSaved ? <Check size={14} className="text-emerald-100" /> : null}
              <span>{incomeLimitSaved ? (lang === 'si' ? 'සුරැකිණි!' : 'Saved!') : (lang === 'si' ? 'සීමාව වෙනස් කරන්න' : 'Change Limit')}</span>
            </button>
          </form>
        </div>
      </div>

      {/* Backup, Restore & CSV Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-500" />
            <span>Data Management &amp; Backup</span>
          </h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">Export or restore your transactions, wallets, receipts, and savings goals.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {/* JSON Full Backup */}
          <button
            onClick={handleShareJsonBackup}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 text-left transition-all flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Share Full JSON Backup</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                Transactions, accounts &amp; goals
              </div>
            </div>
            <Send size={18} className="text-indigo-500 shrink-0" />
          </button>

          {/* JSON Restore */}
          <div className="relative">
            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              onChange={handleRestoreJsonBackup}
              className="hidden"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600 text-left transition-all flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">Restore JSON Backup</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  From a previous backup file
                </div>
              </div>
              <Upload size={18} className="text-emerald-500 shrink-0" />
            </button>
          </div>

          {/* CSV Transactions Export */}
          <button
            onClick={handleShareCsv}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600 text-left transition-all flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Share All Transactions (CSV)</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                For Excel and Google Sheets
              </div>
            </div>
            <Send size={18} className="text-emerald-500 shrink-0" />
          </button>

          {/* Date-range PDF export */}
          <button
            onClick={() => setShowPdfPeriodDialog(true)}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-violet-400 dark:hover:border-violet-600 text-left transition-all flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Share Transactions by Period (PDF)</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Choose a day, week, month, or custom date range</div>
            </div>
            <Send size={18} className="text-violet-500 shrink-0" />
          </button>

          <button
            onClick={handleShareAllTransactionsPdf}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-violet-400 dark:hover:border-violet-600 text-left transition-all flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Share All Transactions (PDF)</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">Includes receipt images saved with transactions</div>
            </div>
            <Send size={18} className="text-violet-500 shrink-0" />
          </button>

        </div>

        {/* Demo Data Management */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          {transactions.length === 0 ? (
            <button
              onClick={handleLoadDemoData}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium py-1"
            >
              + Load sample demo data
            </button>
          ) : (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="text-xs text-slate-500 hover:text-rose-500 flex items-center gap-1.5 transition-colors py-1"
            >
              <RotateCcw size={13} />
              <span>Reset demo data</span>
            </button>
          )}
        </div>
      </div>

      {showPdfPeriodDialog && createPortal(
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto overscroll-contain bg-slate-950/80 px-4 pb-4 pt-[calc(env(safe-area-inset-top)+5rem)]" role="dialog" aria-modal="true" aria-labelledby="pdf-period-title">
          <div className="w-full max-w-md max-h-[calc(100dvh-6rem)] overflow-y-auto space-y-4 rounded-3xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-white sm:p-6">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-500/10 text-violet-500"><Calendar size={19} /></div>
              <div>
                <h3 id="pdf-period-title" className="text-sm font-bold">{lang === 'si' ? 'වාර්තාවේ කාලය තෝරන්න' : 'Choose report period'}</h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{lang === 'si' ? 'තෝරාගත් කාලයේ ආදායම්, වියදම් සහ මාරු කිරීම් PDF එකට ඇතුළත් වේ.' : 'The PDF will include income, expenses, and transfers from the selected period.'}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2" role="group" aria-label={lang === 'si' ? 'වාර්තා කාලය' : 'Report period'}>
              {([
                ['day', lang === 'si' ? 'දිනයක්' : 'Day'],
                ['week', lang === 'si' ? 'සතියක්' : 'Week'],
                ['month', lang === 'si' ? 'මාසයක්' : 'Month'],
                ['custom', lang === 'si' ? 'දිනයන් අතර' : 'Custom range'],
              ] as const).map(([value, label]) => (
                <button key={value} type="button" aria-pressed={pdfPeriodType === value} onClick={() => setPdfPeriodType(value)} className={`min-h-11 rounded-xl border px-3 text-xs font-semibold transition-colors ${pdfPeriodType === value ? 'border-violet-500 bg-violet-500/10 text-violet-700 dark:text-violet-300' : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'}`}>
                  {label}
                </button>
              ))}
            </div>

            {pdfPeriodType === 'day' && (
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {lang === 'si' ? 'දිනය තෝරන්න' : 'Choose date'}
                <input type="date" value={pdfSelectedDate} onChange={(event) => setPdfSelectedDate(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </label>
            )}

            {pdfPeriodType === 'week' && (
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {lang === 'si' ? 'සතිය තෝරන්න' : 'Choose week'}
                <input type="week" value={pdfSelectedWeek} onChange={(event) => setPdfSelectedWeek(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
                <span className="mt-1 block text-[10px] font-normal text-slate-500">{lang === 'si' ? 'සඳුදා සිට ඉරිදා දක්වා සතිය වාර්තාවට ඇතුළත් වේ.' : 'The selected week runs Monday through Sunday.'}</span>
              </label>
            )}

            {pdfPeriodType === 'month' && (
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                {lang === 'si' ? 'මාසය තෝරන්න' : 'Choose month'}
                <input type="month" value={pdfSelectedMonth} onChange={(event) => setPdfSelectedMonth(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
              </label>
            )}

            {pdfPeriodType === 'custom' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {lang === 'si' ? 'ආරම්භක දිනය' : 'Start date'}
                  <input type="date" value={pdfRangeStart} onChange={(event) => setPdfRangeStart(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </label>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {lang === 'si' ? 'අවසන් දිනය' : 'End date'}
                  <input type="date" min={pdfRangeStart || undefined} value={pdfRangeEnd} onChange={(event) => setPdfRangeEnd(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm dark:border-slate-700 dark:bg-slate-950" />
                </label>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <button type="button" onClick={() => setShowPdfPeriodDialog(false)} disabled={isExportingPeriodPdf} className="min-h-11 flex-1 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">{lang === 'si' ? 'අවලංගු කරන්න' : 'Cancel'}</button>
              <button type="button" onClick={() => void handleExportPeriodPdf()} disabled={isExportingPeriodPdf} className="min-h-11 flex-1 rounded-xl bg-violet-600 px-4 text-xs font-bold text-white hover:bg-violet-500 disabled:opacity-60">{isExportingPeriodPdf ? (lang === 'si' ? 'සකස් කරමින්…' : 'Preparing…') : (lang === 'si' ? 'PDF Share / බාගන්න' : 'Share / Download PDF')}</button>
            </div>
          </div>
        </div>, document.body
      )}

      {/* Reset Confirmation Dialog */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="max-w-sm w-full bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-3xl p-6 shadow-2xl space-y-4 text-slate-800 dark:text-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                Reset demo data?
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                This will replace your current records with the initial sample data.
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={handleConfirmReset}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-sm"
              >
                Yes, Reset
              </button>
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
