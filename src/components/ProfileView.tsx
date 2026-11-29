import React, { useState, useRef } from 'react';
import {
  User,
  Mail,
  Calendar,
  Download,
  RotateCcw,
  Sliders,
  LogOut,
  Check,
  Upload,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Bell,
  Sun,
  Moon,
  Globe,
  Smartphone,
  Phone,
  Send,
} from 'lucide-react';
import { Account, Transaction, UserAccount } from '../types/finance.ts';
import {
  exportFullBackupJson,
  exportTransactionsToCsv,
  importFullBackupJson,
  getInitialDemoTransactions,
  saveUserTransactions,
} from '../utils/storage.ts';
import { Language, translations } from '../utils/i18n.ts';
import { Capacitor } from '@capacitor/core';
import { getAppTimeZone, setAppTimeZone, SUPPORTED_TIMEZONES } from '../utils/finance.ts';
import {
  getReminderSettings,
  saveReminderSettings,
  requestNotificationPermission,
  requestExactAlarmPermission,
  sendNativeTestReminder,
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
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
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
  theme,
  onToggleTheme,
}) => {
  const t = translations[lang];

  const [budgetVal, setBudgetVal] = useState((user.monthlyBudgetLimit ?? 0).toString());
  const [selectedTimeZone, setSelectedTimeZone] = useState(user.timeZone || getAppTimeZone());
  const [budgetSaved, setBudgetSaved] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const profileImageInputRef = useRef<HTMLInputElement>(null);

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

  const handleToggleReminder = async (enabled: boolean) => {
    if (enabled) {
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
    const sent = Capacitor.getPlatform() === 'android' && permission === 'granted'
      ? await sendNativeTestReminder(lang)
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

  const handleDownloadCsv = () => {
    const csv = exportTransactionsToCsv(transactions, user.name);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${user.name}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onShowToast(
      lang === 'si' ? 'CSV වාර්තාව සාර්ථකව බාගත විය!' : 'CSV exported successfully!',
      'success'
    );
  };

  const handleDownloadJsonBackup = () => {
    const json = exportFullBackupJson(user.id);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-finance-${user.name}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    onShowToast(
      lang === 'si' ? 'සම්පූර්ණ JSON උපස්ථය සාර්ථකව බාගත විය!' : 'Full JSON backup downloaded!',
      'success'
    );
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
    onShowToast(
      lang === 'si' ? 'නියැදි දත්ත සාර්ථකව ඇතුළත් කරන ලදී!' : 'Sample data loaded successfully!',
      'success'
    );
  };

  const handleConfirmReset = () => {
    const initial = getInitialDemoTransactions(user.id);
    saveUserTransactions(user.id, initial);
    onReloadUserData();
    setShowResetConfirm(false);
    onShowToast(
      lang === 'si' ? 'දත්ත මුල් නියැදි තත්ත්වයට පත් කරන ලදී!' : 'Data reset to initial state!',
      'success'
    );
  };

  return (
    <div className="space-y-4">
      {/* Profile Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-4">
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => profileImageInputRef.current?.click()} aria-label={lang === 'si' ? 'Profile පින්තූරය මාරු කරන්න' : 'Change profile picture'} className="relative w-16 h-16 rounded-2xl overflow-hidden bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center text-xl font-bold text-white shadow-lg shadow-indigo-600/30 shrink-0">
            {user.photoDataUrl ? <img src={user.photoDataUrl} alt="Profile" className="w-full h-full object-cover" /> : user.name.slice(0, 1).toUpperCase()}
            <span className="absolute inset-x-0 bottom-0 bg-black/55 text-[8px] font-semibold py-0.5">{lang === 'si' ? 'මාරු' : 'Edit'}</span>
          </button>
          <input ref={profileImageInputRef} type="file" accept="image/*" className="hidden" onChange={handleProfileImageChange} />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{user.name}</h2>
              <span className="px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 capitalize">
                {user.authProvider || 'Active Member'}
              </span>
            </div>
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

      <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
        <p className="font-semibold">{lang === 'si' ? 'අප ගැන සහ සංවර්ධකයා' : 'About Us & Developer'}</p>
        <p>HM Nexa (Hansa Mihiranga)</p>
        <div className="mt-2 flex justify-center gap-2">
          <a href="https://wa.me/94761788245" target="_blank" rel="noreferrer" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-emerald-600 dark:text-emerald-400">WhatsApp</a>
          <a href="tel:+94761788245" className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-indigo-600 dark:text-indigo-400">{lang === 'si' ? 'අමතන්න' : 'Call'}</a>
        </div>
      </div>

      {/* Daily reminders are available only in the installed Android app. */}
      {Capacitor.getPlatform() === 'android' && <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-indigo-200 dark:border-indigo-900/40 p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Bell size={20} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {t.eveningReminderTitle}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t.eveningReminderDesc}
              </p>
            </div>
          </div>

          {/* Toggle Switch */}
          <button
            type="button"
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
      </div>}

      {/* Preferences & Appearance Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Globe size={16} className="text-indigo-500" />
          <span>{t.preferences}</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Language Switch */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">{t.languageToggle}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'si' ? 'සිංහල (Sinhala)' : 'English'}
              </div>
            </div>
            <button
              onClick={onToggleLang}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-indigo-600 dark:text-indigo-400 shadow-sm"
            >
              {lang === 'si' ? 'Switch to English' : 'සිංහලට මාරු වන්න'}
            </button>
          </div>

          {/* Theme Switch */}
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">{t.themeToggle}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {theme === 'dark' ? t.themeDark : t.themeLight}
              </div>
            </div>
            <button
              onClick={onToggleTheme}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-indigo-600 dark:text-indigo-400 shadow-sm flex items-center gap-1.5"
            >
              {theme === 'dark' ? <Sun size={13} className="text-amber-400" /> : <Moon size={13} className="text-indigo-500" />}
              <span>{theme === 'dark' ? 'සුදු තේමාව' : 'Dark Mode'}</span>
            </button>
          </div>

          {/* Android APK / Mobile App */}
          <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-indigo-950 dark:text-indigo-200">{t.apkDownload}</div>
              <div className="text-[11px] text-indigo-700/80 dark:text-indigo-300/80 mt-0.5">
                {lang === 'si' ? 'දුරකථනයට ස්ථාපනය' : 'Install on Phone'}
              </div>
            </div>
            <a
              href="https://drive.google.com/uc?export=download&id=1fzTynn1T3qNJdHBoSnBM-xeWlUtY7nf3"
              download
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-sm"
            >
              {lang === 'si' ? 'බාගන්න' : 'Download'}
            </a>
          </div>
        </div>
      </div>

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
              {lang === 'si' ? 'රු.' : 'LKR'}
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
      </div>

      {/* Backup, Restore & CSV Card */}
      <div className="rounded-3xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm backdrop-blur-md space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck size={16} className="text-emerald-500" />
            <span>{t.dataManagement}</span>
          </h3>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {lang === 'si'
            ? 'ඔබගේ සියලු ගනුදෙනු, පසුම්බි, සහ ඉතිරිකිරීමේ ඉලක්ක JSON ගොනුවක් ලෙස සුරක්ෂිතව බාගත කරන්න හෝ නැවත ලබාගන්න.'
            : 'Export or import your full database including wallets, transactions, and savings goals.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          {/* JSON Full Backup */}
          <button
            onClick={handleDownloadJsonBackup}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 text-left transition-all flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">{t.backupJson}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'si' ? 'ගනුදෙනු, ගිණුම්, ඉලක්ක සියල්ල' : 'Transactions, accounts & goals'}
              </div>
            </div>
            <Download size={18} className="text-indigo-500 shrink-0" />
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
                <div className="text-xs font-bold text-slate-900 dark:text-white">{t.restoreJson}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {lang === 'si' ? 'කලින් බාගත කළ JSON ගොනුවකින්' : 'From previous backup file'}
                </div>
              </div>
              <Upload size={18} className="text-emerald-500 shrink-0" />
            </button>
          </div>

          {/* CSV Transactions Export */}
          <button
            onClick={handleDownloadCsv}
            className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600 text-left transition-all flex items-center justify-between"
          >
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">{t.exportCsv}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {lang === 'si' ? 'Excel හා Google Sheets සඳහා' : 'For Excel and Google Sheets'}
              </div>
            </div>
            <Download size={18} className="text-emerald-500 shrink-0" />
          </button>

        </div>

        {/* Demo Data Management */}
        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          {transactions.length === 0 ? (
            <button
              onClick={handleLoadDemoData}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium py-1"
            >
              + {lang === 'si' ? 'පරීක්ෂා කිරීම සඳහා නියැදි දත්ත ඇතුළත් කරන්න' : 'Load sample demo data'}
            </button>
          ) : (
            <button
              onClick={() => setShowResetConfirm(true)}
              className="text-xs text-slate-500 hover:text-rose-500 flex items-center gap-1.5 transition-colors py-1"
            >
              <RotateCcw size={13} />
              <span>{t.resetDemoData}</span>
            </button>
          )}
        </div>
      </div>

      {/* Reset Confirmation Dialog */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="max-w-sm w-full bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-3xl p-6 shadow-2xl space-y-4 text-slate-800 dark:text-slate-100">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <AlertTriangle size={24} />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-base font-bold text-slate-900 dark:text-white">
                {lang === 'si' ? 'දත්ත නැවත සකසන්නද?' : 'Reset demo data?'}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'si'
                  ? 'මෙමඟින් ඔබ ඇතුළත් කළ වත්මන් වාර්තා වෙනුවට මුල් නියැදි දත්ත ආදේශ වේ.'
                  : 'This will replace your current records with initial sample data.'}
              </p>
            </div>
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={handleConfirmReset}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors shadow-sm"
              >
                {lang === 'si' ? 'ඔව්, නැවත සකසන්න' : 'Yes, Reset'}
              </button>
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-200 transition-colors"
              >
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Logout button */}
      <button
        onClick={onLogout}
        className="w-full py-3.5 px-4 rounded-2xl font-bold text-xs sm:text-sm text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/40 border border-rose-200 dark:border-rose-900/50 transition-colors flex items-center justify-center gap-2 shadow-sm"
      >
        <LogOut size={16} />
        <span>{t.logout}</span>
      </button>
    </div>
  );
};
