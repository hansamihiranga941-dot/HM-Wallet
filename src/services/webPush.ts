import { deleteDoc, doc, setDoc } from 'firebase/firestore';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { app, db } from '../lib/firebase.ts';

const VAPID_KEY = (import.meta.env.VITE_FIREBASE_VAPID_KEY || '').trim();

async function hashToken(token: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, '0')).join('');
}

export type WebPushSetupResult = 'enabled' | 'unsupported' | 'missing-vapid-key' | 'permission-denied' | 'token-unavailable';

export async function enableWebPushForUser(userId: string): Promise<WebPushSetupResult> {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return 'unsupported';

  // Request permission before any awaited setup work so browsers receive the
  // request directly from the user's button gesture.
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') return 'permission-denied';
  if (!(await isSupported())) return 'unsupported';
  // A browser notification can still be permission-tested without FCM. A VAPID
  // key is needed only to register a token for server-sent, background pushes.
  if (!VAPID_KEY) return 'missing-vapid-key';

  const registration = await navigator.serviceWorker.ready;
  const token = await getToken(getMessaging(app), { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  if (!token) return 'token-unavailable';

  const tokenId = await hashToken(token);
  await setDoc(doc(db, 'users', userId, 'webPushTokens', tokenId), {
    token,
    platform: 'web',
    updatedAt: Date.now(),
  }, { merge: true });
  return 'enabled';
}

export async function disableWebPushForUser(userId: string): Promise<void> {
  if (!('serviceWorker' in navigator) || !VAPID_KEY || !(await isSupported())) return;
  const token = await getToken(getMessaging(app), {
    vapidKey: VAPID_KEY,
    serviceWorkerRegistration: await navigator.serviceWorker.ready,
  });
  if (!token) return;
  const tokenId = await hashToken(token);
  await deleteDoc(doc(db, 'users', userId, 'webPushTokens', tokenId));
}

export async function showWebPushTest(lang: 'si' | 'en'): Promise<void> {
  if (!('serviceWorker' in navigator) || Notification.permission !== 'granted') throw new Error('notification-permission-required');
  const registration = await navigator.serviceWorker.ready;
  await registration.showNotification(lang === 'si' ? 'HM Wallet - පරීක්ෂණ දැනුම්දීම' : 'HM Wallet - Test notification', {
    body: lang === 'si' ? 'Web notification සාර්ථකව ක්‍රියාත්මකයි.' : 'HM Wallet web notifications are working.',
    icon: '/icons/hm-wallet-192.png',
    badge: '/icons/hm-wallet-192.png',
    tag: 'hm-wallet-webpush-test',
  });
}
