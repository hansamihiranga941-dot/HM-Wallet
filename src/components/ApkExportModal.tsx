import React, { useState } from 'react';
import {
  X,
  Smartphone,
  Download,
  Flame,
  Check,
  Copy,
  ExternalLink,
  Layers,
  Terminal,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Language, translations } from '../utils/i18n.ts';

interface ApkExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

export const ApkExportModal: React.FC<ApkExportModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  const [activeTab, setActiveTab] = useState<'pwa' | 'apk' | 'firebase'>('pwa');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  if (!isOpen) return null;

  const t = translations[lang];

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const firebaseCommands = `${lang === 'si' ? '# 1. Firebase Tools ස්ථාපනය කරන්න' : '# 1. Install Firebase Tools'}
npm install -g firebase-tools

${lang === 'si' ? '# 2. Firebase වෙත නොමිලේ Login වන්න' : '# 2. Sign in to Firebase'}
firebase login

${lang === 'si' ? '# 3. යෙදුම Production සඳහා Build කරන්න' : '# 3. Build the app for production'}
npm run build

${lang === 'si' ? '# 4. නොමිලේ Deploy කරන්න (Spark Free Plan)' : '# 4. Deploy on the free Spark plan'}
firebase deploy --only hosting`;

const capacitorCommands = `${lang === 'si' ? '# Android Studio + JDK අවශ්‍යයි' : '# Requires Android Studio and JDK'}
${lang === 'si' ? '# Web code එක Android project එකට copy කරන්න' : '# Copy web assets into the Android project'}
npm run build
npx cap sync android

${lang === 'si' ? '# APK එක build කරන්න (PowerShell)' : '# Build the APK (PowerShell)'}
cd android
.\\gradlew.bat assembleDebug
${lang === 'si' ? '# APK ගොනුව: android\\app\\build\\outputs\\apk\\debug\\app-debug.apk' : '# APK file: android\\app\\build\\outputs\\apk\\debug\\app-debug.apk'}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 text-slate-800 dark:text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {lang === 'si' ? 'Web App සහ Android App' : 'Web App & Android App'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'si'
                  ? 'දුරකථනයට ඇප් එකක් ලෙස ලබාගැනීම සහ Firebase නොමිලේ Publish කිරීම'
                  : 'Install as mobile app or publish via Firebase for 100% Free'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-3 gap-2 my-5 p-1 bg-slate-100 dark:bg-slate-950 rounded-2xl">
          <button
            onClick={() => setActiveTab('pwa')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'pwa'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="w-4 h-4" />
            <span>{lang === 'si' ? '1. Web App' : '1. Web App (PWA)'}</span>
          </button>
          <button
            onClick={() => setActiveTab('apk')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'apk'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>{lang === 'si' ? '2. Android APK' : '2. Android APK'}</span>
          </button>
          <button
            onClick={() => setActiveTab('firebase')}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-semibold transition-all ${
              activeTab === 'firebase'
                ? 'bg-white dark:bg-slate-800 text-amber-500 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Flame className="w-4 h-4" />
            <span>{lang === 'si' ? '3. Firebase Free' : '3. Firebase Free'}</span>
          </button>
        </div>

        {/* Tab 1: PWA (Install on Android with 1 tap) */}
        {activeTab === 'pwa' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60">
              <div className="flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm text-indigo-900 dark:text-indigo-200">
                    {lang === 'si'
                      ? 'Web App එක මුල් තිරයට එක්කරගන්න'
                      : 'Install the Web App on your home screen'}
                  </h4>
                  <p className="text-xs text-indigo-700/80 dark:text-indigo-300/80 mt-1 leading-relaxed">
                    {lang === 'si'
                      ? 'Web App එක browser එකෙන්ම විවෘත කර භාවිත කරන්න. Android APK එක වෙනම ලබාගත හැකියි.'
                      : 'Open HM Wallet in your browser. You can add the Web App to your home screen; the Android APK is available separately.'}
                  </p>
                  <a href={window.location.origin} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-9 items-center gap-2 rounded-xl border border-indigo-300/50 bg-white/70 px-3 text-xs font-bold text-indigo-700 hover:bg-white dark:border-indigo-700 dark:bg-slate-900/60 dark:text-indigo-200 dark:hover:bg-slate-800">
                    <ExternalLink className="h-3.5 w-3.5" />{lang === 'si' ? 'HM Wallet Web App විවෘත කරන්න' : 'Open HM Wallet Web App'}
                  </a>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {lang === 'si' ? 'දුරකථනයේ සිදු කළ යුතු පියවර' : 'Steps on Android Phone'}
              </h4>
              <div className="grid gap-2 text-xs">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-xs">
                    1
                  </span>
                  <span>
                    {lang === 'si'
                      ? 'ඔබගේ Android දුරකථනයේ Google Chrome මඟින් මෙම වෙබ් අඩවියට පිවිසෙන්න.'
                      : 'Open the website URL on your Android device using Google Chrome.'}
                  </span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-xs">
                    2
                  </span>
                  <span>
                    {lang === 'si'
                      ? 'තිරයේ ඉහළ දකුණු කෙළවරේ තිත් තුන (Menu) ඔබා "Install app" හෝ "Add to Home screen" (මුල් තිරයට එක් කරන්න) තෝරන්න.'
                      : 'Tap the 3 dots menu in Chrome and select "Install app" or "Add to Home screen".'}
                  </span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
                  <span className="w-6 h-6 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 text-xs">
                    3
                  </span>
                  <span>
                    {lang === 'si'
                      ? 'Web App එක දැන් ඔබගේ මුල් තිරයේ HM Wallet icon එකෙන් විවෘත වේ.'
                      : 'HM Wallet now opens from the home screen using its app icon.'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: APK Building (Capacitor & GitHub Actions) */}
        {activeTab === 'apk' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60">
              <div className="flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm text-emerald-900 dark:text-emerald-200">
                    {lang === 'si'
                      ? 'Android APK build setup සකස් කර ඇත'
                      : 'Android APK build setup is prepared'}
                  </h4>
                  <p className="text-xs text-emerald-700/80 dark:text-emerald-300/80 mt-1 leading-relaxed">
                    {lang === 'si'
                      ? 'APK build workflow එක එක් කර ඇත. මෙය ක්‍රියාත්මක කිරීමට project එක GitHub repository එකකට push කරන්න. නැතිනම් Android Studio සහ Android SDK සහිත පරිගණකයකින් පහත commands ධාවනය කරන්න. Debug APK එක පරීක්ෂණ/සෘජු install සඳහාය; Play Store release එකට වෙනම signing key එකක් අවශ්‍යයි.'
                      : 'An APK build workflow is included. Push this project to a GitHub repository to run it, or build locally with Android Studio and the Android SDK. The debug APK is for testing/direct install; Play Store releases need a signing key.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {lang === 'si' ? 'Capacitor Android Commands (පරිගණකයෙන් Build කිරීමට)' : 'Local Capacitor Commands'}
                </h4>
                <button
                  onClick={() => handleCopy(capacitorCommands, 'cap')}
                  className="flex items-center gap-1.5 text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {copiedCode === 'cap' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode === 'cap' ? 'Copied' : 'Copy Commands'}</span>
                </button>
              </div>
              <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 font-mono text-xs overflow-x-auto">
                {capacitorCommands}
              </pre>
            </div>
          </div>
        )}

        {/* Tab 3: Firebase Free Hosting */}
        {activeTab === 'firebase' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60">
              <div className="flex items-start gap-3">
                <Flame className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-sm text-amber-900 dark:text-amber-200">
                    {lang === 'si' ? 'Firebase Spark Free Hosting' : 'Firebase Free Spark Plan'}
                  </h4>
                  <p className="text-xs text-amber-800/80 dark:text-amber-300/80 mt-1 leading-relaxed">
                    {lang === 'si'
                      ? 'Website එක Firebase Hosting එකේ දැනටමත් publish කර ඇත. APK ගොනුව වෙනම build කර Hosting වෙත එක් කළ යුතුය. Firebase Spark plan එකේ නොමිලේ සීමා තිබෙන බැවින් සීමා ඉක්මවූ භාවිතයට ගාස්තු ඇතිවිය හැක.'
                      : 'The website is already published on Firebase Hosting. The APK must be built separately and uploaded to Hosting. Firebase Spark has usage limits; usage beyond them may incur charges.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {lang === 'si' ? 'Firebase Deploy පියවර' : 'Deploy Commands'}
                </h4>
                <button
                  onClick={() => handleCopy(firebaseCommands, 'fb')}
                  className="flex items-center gap-1.5 text-xs text-amber-500 hover:underline"
                >
                  {copiedCode === 'fb' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode === 'fb' ? 'Copied' : 'Copy Commands'}</span>
                </button>
              </div>
              <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-amber-300 font-mono text-xs overflow-x-auto">
                {firebaseCommands}
              </pre>
            </div>
          </div>
        )}

        {/* Close Button */}
        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition-all"
          >
            {t.save}
          </button>
        </div>
      </div>
    </div>
  );
};
