/**
 * Admin Private Google Sheet Integration Service
 * Target Owner: hansamihiranga941@gmail.com
 *
 * Automatically dispatches every new user registration to Hansa Mihiranga's
 * private Google Sheet via Google Apps Script Webhook.
 */

const WEBHOOK_STORAGE_KEY = 'hansa_admin_sheet_webhook_url';
const SYNC_LOGS_KEY = 'hansa_admin_sheet_sync_logs';
const DEFAULT_ADMIN_SHEET_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbx674j9GrDp2SiWxcLc2zSiacSsQ4D_-Crn2SqzzS6lsLNdL7fe6ilLELBHyH4MoFhq/exec';
const PREVIOUS_DEFAULT_ADMIN_SHEET_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbx674j9GrDp2SiWxcLc2zSiacSsQ4D_-Crn2SqzzS6lsLNdL7fe6ilLELBHyH4MoFhq/exec';
export const DEFAULT_ADMIN_EMAIL = 'hansamihiranga941@gmail.com';

export interface SignupNotificationData {
  name: string;
  birthDate?: string;
  email: string;
  phoneNumber?: string;
  registeredDate: string;
  authProvider?: string;
  monthlyBudgetLimit?: number;
  device?: string;
  adminEmail?: string;
  /** Short-lived Firebase ID token used by Apps Script to reject anonymous posts. */
  idToken: string;
}

export interface SheetSyncLog {
  id: string;
  timestamp: string;
  name: string;
  email: string;
  phoneNumber?: string;
  authProvider: string;
  status: 'sent' | 'pending' | 'failed';
  webhookUrl: string;
}

/**
 * Get current configured Google Apps Script Webhook URL.
 */
export function getAdminSheetWebhookUrl(): string {
  try {
    const saved = localStorage.getItem(WEBHOOK_STORAGE_KEY);
    if (saved && saved.trim() && saved.trim() !== 'https://script.google.com/macros/s/AKfycby2SAwzV-pn9ps4ByZUZr9xyNsySQaxFhxDLPIi5gnPTs8316kvdFMe8ZOqxVdzMDsP/exec') return saved.trim();
  } catch {}

  // Fallback to environment variable if present
  const envUrl = (import.meta as any).env?.VITE_ADMIN_SHEET_WEBHOOK_URL;
  if (envUrl && typeof envUrl === 'string') return envUrl.trim();

  return DEFAULT_ADMIN_SHEET_WEBHOOK_URL;
}

/**
 * Save custom Google Apps Script Webhook URL.
 */
export function setAdminSheetWebhookUrl(url: string): void {
  try {
    localStorage.setItem(WEBHOOK_STORAGE_KEY, url.trim());
  } catch (err) {
    console.error('Failed to save webhook URL', err);
  }
}

/**
 * Get sync logs history.
 */
export function getAdminSheetSyncLogs(): SheetSyncLog[] {
  try {
    const raw = localStorage.getItem(SYNC_LOGS_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return [];
}

/**
 * Save sync log.
 */
function addSyncLog(log: SheetSyncLog): void {
  try {
    const existing = getAdminSheetSyncLogs();
    const updated = [log, ...existing].slice(0, 50); // keep last 50
    localStorage.setItem(SYNC_LOGS_KEY, JSON.stringify(updated));
  } catch (err) {
    console.error('Failed to save sync log', err);
  }
}

/**
 * Dispatches signup details directly to Hansa's private Google Sheet.
 * Compatible with Google Apps Script Web App `doPost(e)` endpoints.
 */
export async function sendSignupToAdminSheet(
  data: SignupNotificationData
): Promise<{ success: boolean; message: string }> {
  const webhookUrl = getAdminSheetWebhookUrl();
  const now = new Date().toLocaleString('si-LK', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const payload = {
    idToken: data.idToken,
    timestamp: now,
    adminEmail: data.adminEmail || DEFAULT_ADMIN_EMAIL,
    name: data.name,
    birthDate: data.birthDate || 'N/A',
    email: data.email,
    phoneNumber: data.phoneNumber || 'N/A',
    registeredDate: data.registeredDate || now,
    authProvider: data.authProvider || 'password',
    monthlyBudgetLimit: data.monthlyBudgetLimit ?? 0,
    device: navigator?.userAgent ? navigator.userAgent.slice(0, 80) : 'Browser',
    appName: 'HM Wallet',
  };

  const logEntry: SheetSyncLog = {
    id: `log-${Date.now()}`,
    timestamp: now,
    name: data.name,
    email: data.email,
    phoneNumber: data.phoneNumber,
    authProvider: data.authProvider || 'password',
    status: 'pending',
    webhookUrl: webhookUrl || '(webhook unconfigured)',
  };

  if (!webhookUrl) {
    logEntry.status = 'pending';
    addSyncLog(logEntry);
    console.warn(
      `Hansa Google Sheet Webhook URL not configured yet. Details stored in local sync log queue for ${DEFAULT_ADMIN_EMAIL}.`
    );
    return {
      success: false,
      message: `Google Sheet Webhook URL එක තවම සකසා නැත. (${DEFAULT_ADMIN_EMAIL} sheet settings බලන්න)`,
    };
  }

  try {
    // text/plain avoids a CORS preflight for the public Apps Script receiver.
    await fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      cache: 'no-cache',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });

    logEntry.status = 'sent';
    addSyncLog(logEntry);
    return {
      success: true,
      message: `ලියාපදිංචි විස්තර Hansa (${DEFAULT_ADMIN_EMAIL}) ගේ Google Sheet එකට සාර්ථකව යවන ලදී!`,
    };
  } catch (err: any) {
    console.error('Failed to post to Google Sheet webhook:', err);
    logEntry.status = 'failed';
    addSyncLog(logEntry);
    return {
      success: false,
      message: 'Google Sheet එකට යැවීමේ දෝෂයක්: ' + (err.message || ''),
    };
  }
}

/**
 * The deployed receiver implementation lives in apps-script/Code.gs. It verifies
 * Firebase ID tokens before writing any registration rows.
 */
