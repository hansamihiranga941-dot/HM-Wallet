import React, { useCallback, useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Download, RefreshCw, X } from 'lucide-react';
import { Language } from '../utils/i18n.ts';
import { AndroidReleaseInfo, checkForAndroidRelease } from '../services/androidUpdateCheck.ts';

type CheckStatus = 'idle' | 'checking' | 'current' | 'error';
const NOTIFIED_RELEASE_KEY = 'hm_wallet_notified_apk_release';
const DISMISSED_RELEASE_KEY = 'hm_wallet_dismissed_apk_release';
const UPDATE_NOTIFICATION_ID = 776601;

export const AndroidUpdateNotice: React.FC<{ lang: Language }> = ({ lang }) => {
  const [status, setStatus] = useState<CheckStatus>('idle');
  const [release, setRelease] = useState<AndroidReleaseInfo | null>(null);
  const [dismissedCode, setDismissedCode] = useState<number | null>(() => {
    try {
      const value = Number(localStorage.getItem(DISMISSED_RELEASE_KEY));
      return Number.isInteger(value) && value > 0 ? value : null;
    } catch {
      return null;
    }
  });

  const checkNow = useCallback(async () => {
    if (Capacitor.getPlatform() !== 'android') return;
    setStatus('checking');
    try {
      const available = await checkForAndroidRelease();
      setRelease(available);
      setStatus(available ? 'idle' : 'current');
      if (available) {
        let alreadyNotified = false;
        try { alreadyNotified = localStorage.getItem(NOTIFIED_RELEASE_KEY) === String(available.versionCode); } catch {}
        if (!alreadyNotified) {
          try {
            const permission = await LocalNotifications.checkPermissions();
            if (permission.display === 'granted') {
              await LocalNotifications.schedule({
                notifications: [{
                  id: UPDATE_NOTIFICATION_ID,
                  title: lang === 'si' ? `HM Wallet යාවත්කාලීනය ${available.versionName}` : `HM Wallet update ${available.versionName}`,
                  body: lang === 'si' ? 'නව APK යාවත්කාලීනයක් තිබේ. App එක විවෘත කර බාගන්න.' : 'A new APK update is available. Open the app to download it.',
                  schedule: { at: new Date(Date.now() + 1500) },
                }],
              });
            }
          } catch (error) {
            console.info('Could not show the APK update notification:', error);
          }
          try { localStorage.setItem(NOTIFIED_RELEASE_KEY, String(available.versionCode)); } catch {}
        }
      }
    } catch (error) {
      console.warn('HM Wallet APK update check failed:', error);
      setStatus('error');
    }
  }, [lang]);

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return;
    void checkNow();
    const interval = window.setInterval(() => { void checkNow(); }, 12 * 60 * 60 * 1000);
    const refreshOnReturn = () => {
      if (document.visibilityState === 'visible') void checkNow();
    };
    document.addEventListener('visibilitychange', refreshOnReturn);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refreshOnReturn);
    };
  }, [checkNow]);

  if (Capacitor.getPlatform() !== 'android') return null;

  const hasAvailableUpdate = Boolean(release && dismissedCode !== release.versionCode);
  return (
    <>
      <button
        type="button"
        onClick={() => { setDismissedCode(null); void checkNow(); }}
        disabled={status === 'checking'}
        className="fixed right-3 bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-[70] inline-flex min-h-10 items-center gap-2 rounded-full border border-indigo-300 bg-white/95 px-3 py-2 text-[11px] font-bold text-indigo-700 shadow-lg backdrop-blur dark:border-indigo-800 dark:bg-slate-900/95 dark:text-indigo-300"
        aria-label={lang === 'si' ? 'HM Wallet යාවත්කාලීන පරීක්ෂා කරන්න' : 'Check for HM Wallet updates'}
      >
        <RefreshCw className={`h-3.5 w-3.5 ${status === 'checking' ? 'animate-spin' : ''}`} />
        {status === 'checking'
          ? (lang === 'si' ? 'පරීක්ෂා කරමින්' : 'Checking')
          : status === 'current'
            ? (lang === 'si' ? 'යාවත්කාලීනයි' : 'Up to date')
            : status === 'error'
              ? (lang === 'si' ? 'නැවත බලන්න' : 'Try again')
              : (lang === 'si' ? 'Update පරීක්ෂා කරන්න' : 'Check update')}
      </button>

      {release && hasAvailableUpdate && (
        <div
          role="alert"
          className="fixed left-3 right-3 z-[80] mx-auto max-w-lg rounded-2xl border border-indigo-300 bg-white p-4 text-slate-900 shadow-2xl dark:border-indigo-700 dark:bg-slate-900 dark:text-white"
          style={{ top: 'max(0.75rem, env(safe-area-inset-top))' }}
        >
          <button
            type="button"
            onClick={() => {
              setDismissedCode(release.versionCode);
              try { localStorage.setItem(DISMISSED_RELEASE_KEY, String(release.versionCode)); } catch {}
            }}
            className="absolute right-2 top-2 rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={lang === 'si' ? 'වසන්න' : 'Dismiss'}
          >
            <X size={16} />
          </button>
          <h2 className="pr-8 text-sm font-bold">
            {lang === 'si' ? `HM Wallet update ${release.versionName} තිබේ` : `HM Wallet update ${release.versionName} is available`}
          </h2>
          {(lang === 'si' ? release.releaseNotesSi : release.releaseNotesEn) && (
            <p className="mt-1 pr-5 text-xs leading-5 text-slate-600 dark:text-slate-300">
              {lang === 'si' ? release.releaseNotesSi : release.releaseNotesEn}
            </p>
          )}
          <a
            href={release.downloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
          >
            <Download size={15} />
            {lang === 'si' ? 'නව APK එක බාගන්න' : 'Download new APK'}
          </a>
          <p className="mt-2 text-[10px] leading-4 text-slate-500 dark:text-slate-400">
            {lang === 'si' ? 'බාගත කිරීමෙන් පසු Android තිරයේ උපදෙස් අනුව update එක ස්ථාපනය කරන්න.' : 'After downloading, follow Android’s prompts to install the update.'}
          </p>
        </div>
      )}
    </>
  );
};
