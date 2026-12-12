/**
 * Daily Evening Reminder & Web Notification Utilities
 */

import { getAppTimeZone, getSriLankaDate } from './finance.ts';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const REMINDER_ENABLED_KEY = 'hansa_evening_reminder_enabled';
const REMINDER_TIME_KEY = 'hansa_evening_reminder_time';
const LAST_SHOWN_DATE_KEY = 'hansa_last_reminder_shown_date';
const DAILY_REMINDER_ID = 731001;
const DAILY_REMINDER_DAYS = 30;
const TEST_REMINDER_ID = 731050;
const REMINDER_CHANNEL_ID = 'evening-reminder';

async function ensureReminderChannel(): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return;
  await LocalNotifications.createChannel({
    id: REMINDER_CHANNEL_ID,
    name: 'HM Wallet reminders',
    description: 'Daily reminders to record income and expenses',
    importance: 4,
    visibility: 0,
    vibration: true,
  });
}

export interface ReminderSettings {
  enabled: boolean;
  time: string; // "HH:MM" e.g. "20:00" (8:00 PM)
}

export function isNotificationSupported(): boolean {
  if (Capacitor.isNativePlatform()) return true;
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission {
  if (Capacitor.isNativePlatform()) return 'default';
  if (!isNotificationSupported()) return 'denied';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  if (!isNotificationSupported()) return 'denied';
  try {
    if (Capacitor.isNativePlatform()) {
      let state = await LocalNotifications.checkPermissions();
      if (state.display !== 'granted') state = await LocalNotifications.requestPermissions();
      return state.display === 'granted' ? 'granted' : 'denied';
    }
    const perm = await Notification.requestPermission();
    return perm;
  } catch (err) {
    console.error('Notification permission error:', err);
    return 'denied';
  }
}

/** Android 12+ needs exact-alarm access for reminders to arrive on time. */
export async function requestExactAlarmPermission(): Promise<boolean> {
  if (Capacitor.getPlatform() !== 'android') return true;
  const current = await LocalNotifications.checkExactNotificationSetting();
  if (current.exact_alarm === 'granted') return true;
  const updated = await LocalNotifications.changeExactNotificationSetting();
  return updated.exact_alarm === 'granted';
}

function timeZoneDateParts(date: Date, timeZone: string): Record<string, number> {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(date);
  return Object.fromEntries(
    parts.filter((part) => part.type !== 'literal').map((part) => [part.type, Number(part.value)])
  );
}

function localTimeInZoneToDate(year: number, month: number, day: number, hour: number, minute: number, timeZone: string): Date {
  const wallClockAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  let timestamp = wallClockAsUtc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const parts = timeZoneDateParts(new Date(timestamp), timeZone);
    const representedAsUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute);
    const correction = wallClockAsUtc - representedAsUtc;
    timestamp += correction;
    if (correction === 0) break;
  }
  return new Date(timestamp);
}

function getUpcomingReminderDates(time: string, timeZone: string, count: number): Date[] {
  const now = new Date();
  const today = timeZoneDateParts(now, timeZone);
  const [hour, minute] = time.split(':').map(Number);
  const dates: Date[] = [];
  for (let offset = 0; offset < count + 3 && dates.length < count; offset += 1) {
    const day = new Date(Date.UTC(today.year, today.month - 1, today.day + offset));
    const candidate = localTimeInZoneToDate(
      day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), hour, minute, timeZone
    );
    if (candidate.getTime() > now.getTime() + 1000) dates.push(candidate);
  }
  return dates;
}

/** Schedule the reminder on Android so it still arrives when the app is closed. */
export async function syncDailyReminderNotification(lang: string = 'si'): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const settings = getReminderSettings();
  await LocalNotifications.cancel({
    notifications: Array.from({ length: DAILY_REMINDER_DAYS }, (_, index) => ({ id: DAILY_REMINDER_ID + index })),
  });
  if (!settings.enabled) return;

  await ensureReminderChannel();
  const dates = getUpcomingReminderDates(settings.time, getAppTimeZone(), DAILY_REMINDER_DAYS);
  await LocalNotifications.schedule({
    notifications: dates.map((at, index) => ({
      id: DAILY_REMINDER_ID + index,
      title: lang === 'si' ? 'HM Wallet - හවස මතක් කිරීම' : 'HM Wallet - Evening Reminder',
      body: lang === 'si'
        ? 'අද දවසේ ඔබගේ ආදායම් සහ වියදම් සටහන් කළාද? දැන්ම ඇතුළත් කරන්න!'
        : "Did you record today's income and expenses? Log them now!",
      schedule: { at, allowWhileIdle: true },
      channelId: REMINDER_CHANNEL_ID,
      largeIcon: 'hm_wallet_notification',
      extra: { route: '/' },
    })),
  });
}

export async function sendNativeTestReminder(lang: string = 'si'): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false;
  const permission = await requestNotificationPermission();
  if (permission !== 'granted') return false;
  await ensureReminderChannel();
  await LocalNotifications.schedule({
    notifications: [{
      id: TEST_REMINDER_ID,
      title: lang === 'si' ? 'HM Wallet - පරීක්ෂණය' : 'HM Wallet - Test',
      body: lang === 'si' ? 'මතක් කිරීම ක්‍රියාත්මකයි.' : 'Your reminder is working.',
      schedule: { at: new Date(Date.now() + 2000) },
      channelId: REMINDER_CHANNEL_ID,
      largeIcon: 'hm_wallet_notification',
    }],
  });
  return true;
}

export function getReminderSettings(): ReminderSettings {
  let enabled = false;
  let time = '20:00'; // Default 8:00 PM

  try {
    const savedEnabled = localStorage.getItem(REMINDER_ENABLED_KEY);
    if (savedEnabled !== null) {
      enabled = savedEnabled === 'true';
    }
    const savedTime = localStorage.getItem(REMINDER_TIME_KEY);
    if (savedTime && /^\d{2}:\d{2}$/.test(savedTime)) {
      time = savedTime;
    }
  } catch {}

  return { enabled, time };
}

export function saveReminderSettings(settings: ReminderSettings): void {
  try {
    localStorage.setItem(REMINDER_ENABLED_KEY, String(settings.enabled));
    localStorage.setItem(REMINDER_TIME_KEY, settings.time);
  } catch (err) {
    console.error('Failed to save reminder settings', err);
  }
}

export function hasReminderBeenShownToday(): boolean {
  try {
    const today = getSriLankaDate();
    const lastShown = localStorage.getItem(LAST_SHOWN_DATE_KEY);
    return lastShown === today;
  } catch {
    return false;
  }
}

export function markReminderShownToday(): void {
  try {
    localStorage.setItem(LAST_SHOWN_DATE_KEY, getSriLankaDate());
  } catch {}
}

export function sendLocalNotification(title: string, body: string): boolean {
  if (Capacitor.isNativePlatform()) return false;
  if (!isNotificationSupported()) return false;

  if (Notification.permission === 'granted') {
    try {
      new Notification(title, {
        body,
        icon: '/icons/hm-wallet-192.png',
        badge: '/icons/hm-wallet-192.png',
      });
      return true;
    } catch (err) {
      console.warn('Could not fire Notification constructor:', err);
    }
  }
  return false;
}

/**
 * Checks whether it's evening time in Sri Lanka and triggers notification
 */
export function checkAndTriggerEveningReminder(lang: 'si' | 'en' = 'si'): {
  triggered: boolean;
  shouldShowInAppBanner: boolean;
} {
  if (Capacitor.isNativePlatform()) return { triggered: false, shouldShowInAppBanner: false };
  const settings = getReminderSettings();
  if (!settings.enabled) return { triggered: false, shouldShowInAppBanner: false };
  if (hasReminderBeenShownToday()) return { triggered: false, shouldShowInAppBanner: false };

  // Current Sri Lanka Time
  const now = new Date();
  const slTimeStr = now.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Colombo',
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });

  const [currentH, currentM] = slTimeStr.split(':').map(Number);
  const [targetH, targetM] = settings.time.split(':').map(Number);

  const currentMinutes = currentH * 60 + currentM;
  const targetMinutes = targetH * 60 + targetM;

  // If time has arrived or passed for today's reminder
  if (currentMinutes >= targetMinutes) {
    const title =
      lang === 'si'
        ? '🔔 HM Wallet - හවස මතක් කිරීම'
        : '🔔 HM Wallet - Evening Reminder';
    const body =
      lang === 'si'
        ? 'අද දවසේ ඔබගේ සියලුම ආදායම් සහ වියදම් සටහන් කළාද? දැන්ම ඇතුළත් කරන්න! 📝'
        : "Did you record all your income and expenses for today? Log them now! 📝";

    const sent = sendLocalNotification(title, body);
    markReminderShownToday();

    return {
      triggered: true,
      shouldShowInAppBanner: !sent, // Show in-app banner if OS notification was blocked
    };
  }

  return { triggered: false, shouldShowInAppBanner: false };
}
