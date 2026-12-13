import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Download, House, Share, X } from 'lucide-react';
import { Language } from '../utils/i18n.ts';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const PwaInstallPrompt: React.FC<{ lang: Language }> = ({ lang }) => {
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const isEn = lang === 'en';

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    const standalone = window.matchMedia('(display-mode: standalone)').matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) return;

    let timer = 0;
    try { if (sessionStorage.getItem('hmwallet-install-prompt-dismissed') === '1') return; } catch {}
    const showPrompt = () => { timer = window.setTimeout(() => setIsOpen(true), 1800); };
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
      showPrompt();
    };
    const onInstalled = () => { setIsInstalled(true); setIsOpen(false); };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    showPrompt();
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = () => {
    setIsOpen(false);
    try { sessionStorage.setItem('hmwallet-install-prompt-dismissed', '1'); } catch {}
  };

  const install = async () => {
    if (!installEvent) { dismiss(); return; }
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    if (choice.outcome === 'accepted') setIsInstalled(true);
    setInstallEvent(null);
    dismiss();
  };

  if (!isOpen || isInstalled) return null;
  const isApple = /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  return (
    <div className="fixed inset-0 z-[110] grid place-items-center bg-slate-950/60 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="hm-pwa-title" className="hm-install-card w-full max-w-sm overflow-hidden rounded-[2rem] border border-white/15 bg-[#0d1322] p-5 text-white shadow-[0_30px_100px_rgba(0,0,0,.55)]">
        <div className="flex items-center justify-between">
          <span className="rounded-full border border-indigo-300/20 bg-indigo-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[.18em] text-indigo-200">HM Wallet · Web App</span>
          <button type="button" aria-label={isEn ? 'Close install prompt' : 'ස්ථාපන පණිවිඩය වසන්න'} onClick={dismiss} className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white"><X size={17} /></button>
        </div>
        <div className="mx-auto mt-5 grid h-28 w-28 place-items-center [perspective:700px]">
          <div className="hm-install-logo relative h-24 w-24 rounded-[1.65rem] border border-white/25 bg-gradient-to-br from-indigo-500/35 via-fuchsia-500/20 to-cyan-400/25 p-1 shadow-[0_18px_50px_rgba(99,102,241,.38)]">
            <img src="/hm-wallet-logo.jpg" alt="HM Wallet" className="h-full w-full rounded-[1.4rem] object-cover" />
          </div>
        </div>
        <div className="mt-2 text-center">
          <h2 id="hm-pwa-title" className="text-xl font-extrabold tracking-tight">{isEn ? 'Keep HM Wallet close' : 'HM Wallet ඔබේ මුල් තිරයට'}</h2>
          <p className="mx-auto mt-2 max-w-xs text-xs leading-5 text-slate-300">{isEn ? 'Add the secure web app to your home screen for a clean, app-like experience.' : 'පහසු app අත්දැකීමක් සඳහා ආරක්ෂිත Web App එක දුරකථනයේ මුල් තිරයට එක්කරගන්න.'}</p>
        </div>
        <div className="my-4 grid grid-cols-3 gap-2 text-center text-[10px] text-slate-300">
          {[isEn ? 'Quick access' : 'ඉක්මන් පිවිසුම', isEn ? 'App icon' : 'App icon එක', isEn ? 'Standalone' : 'App තිරය'].map((item) => <div key={item} className="rounded-xl border border-white/10 bg-white/[.04] px-2 py-2.5">{item}</div>)}
        </div>
        {isApple && !installEvent && <p className="mb-4 rounded-xl border border-white/10 bg-white/[.04] p-3 text-xs leading-5 text-slate-300"><Share size={13} className="mr-1 inline" />{isEn ? 'In Safari, tap Share, then “Add to Home Screen”.' : 'Safari හි Share තට්ටු කර “Add to Home Screen” තෝරන්න.'}</p>}
        {!isApple && !installEvent && <p className="mb-4 rounded-xl border border-white/10 bg-white/[.04] p-3 text-xs leading-5 text-slate-300"><House size={13} className="mr-1 inline" />{isEn ? 'Open the browser menu and choose “Install app” or “Add to Home screen”.' : 'Browser menu එකෙන් “Install app” හෝ “Add to Home screen” තෝරන්න.'}</p>}
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={dismiss} className="min-h-11 rounded-xl border border-white/10 bg-white/[.04] px-3 text-xs font-semibold text-slate-300 hover:bg-white/10">{isEn ? 'Later' : 'පසුව'}</button>
          <button type="button" onClick={() => void install()} className="flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-3 text-xs font-bold shadow-lg shadow-indigo-900/50 hover:brightness-110">{installEvent && <Download size={15} />}{installEvent ? (isEn ? 'Install app' : 'App එක දාන්න') : (isEn ? 'Got it' : 'හරි, තේරුණා')}</button>
        </div>
      </section>
    </div>
  );
};
