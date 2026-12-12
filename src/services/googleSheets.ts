import { RegisteredUserRecord, Transaction } from '../types/finance.ts';
import { CATEGORIES } from '../utils/categories.ts';

export interface GoogleSheetMeta {
  id: string;
  url: string;
  title: string;
  lastSyncedAt?: string;
}

/**
 * Searches user Google Drive for an existing expense spreadsheet or creates a new one.
 */
export async function createOrGetSpreadsheet(
  accessToken: string,
  title: string = 'මගේ මුදල් පාලනය - ආදායම් හා වියදම් වාර්තා'
): Promise<GoogleSheetMeta> {
  // 1. Search existing files on Drive
  try {
    const searchRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=name='${encodeURIComponent(
        title
      )}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false&fields=files(id,name,webViewLink)`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );

    if (searchRes.ok) {
      const searchData = await searchRes.json();
      if (searchData.files && searchData.files.length > 0) {
        const found = searchData.files[0];
        return {
          id: found.id,
          url: found.webViewLink || `https://docs.google.com/spreadsheets/d/${found.id}/edit`,
          title: found.name,
          lastSyncedAt: new Date().toLocaleTimeString('si-LK'),
        };
      }
    }
  } catch (err) {
    console.warn('Drive search error, falling back to creation', err);
  }

  // 2. Create new Google Sheet with two pre-formatted tabs
  const payload = {
    properties: {
      title,
    },
    sheets: [
      {
        properties: {
          title: 'ගනුදෙනු වාර්තා',
          gridProperties: { rowCount: 100, columnCount: 10, frozenRowCount: 1 },
        },
      },
      {
        properties: {
          title: 'ලියාපදිංචි වූවන්',
          gridProperties: { rowCount: 100, columnCount: 10, frozenRowCount: 1 },
        },
      },
    ],
  };

  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Google Sheet නිර්මාණය කිරීම අසාර්ථක විය: ${errText}`);
  }

  const sheetData = await createRes.json();
  const spreadsheetId = sheetData.spreadsheetId;
  const spreadsheetUrl =
    sheetData.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  // Write default headers to both sheets
  await initializeSheetHeaders(accessToken, spreadsheetId);

  return {
    id: spreadsheetId,
    url: spreadsheetUrl,
    title,
    lastSyncedAt: new Date().toLocaleTimeString('si-LK'),
  };
}

/**
 * Initializes header rows in the newly created spreadsheet.
 */
async function initializeSheetHeaders(accessToken: string, spreadsheetId: string) {
  const transactionHeaders = [
    ['දිනය (Date)', 'වර්ගය (Type)', 'කාණ්ඩය (Category)', 'විස්තරය (Description)', 'මුදල (Amount)', 'ගෙවීම් ක්‍රමය (Method)', 'රිසිට්පත (Receipt)'],
  ];

  const memberHeaders = [
    ['අංකය (#)', 'සම්පූර්ණ නම (Name)', 'විද්‍යුත් තැපෑල (Email)', 'ලියාපදිංචි දිනය (Registered)', 'අවසන් ක්‍රියාකාරී (Last Active)', 'වාර්තා ගණන (Transactions)', 'තත්ත්වය (Status)'],
  ];

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/ගනුදෙනු වාර්තා!A1:G1?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: transactionHeaders }),
    }
  );

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/ලියාපදිංචි වූවන්!A1:G1?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: memberHeaders }),
    }
  );
}

/**
 * Fully synchronizes transactions into the Google Sheet.
 */
export async function syncTransactionsToGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  transactions: Transaction[]
) {
  const enrichedTransactions = await Promise.all(transactions.map(async (t) => {
    const catMeta = CATEGORIES[t.category];
    const typeLabel = t.type === 'income' ? 'ආදායම (Income)' : t.type === 'expense' ? 'වියදම (Expense)' : 'හුවමාරුව (Transfer)';
    const catLabel = catMeta ? catMeta.nameSi : t.category;
    const receiptLink = t.receiptUrl ? await ensurePrivateDriveReceipt(accessToken, t.id, t.receiptUrl) : '';
    const enriched = receiptLink && t.receiptDriveUrl !== receiptLink ? { ...t, receiptDriveUrl: receiptLink } : t;
    return { transaction: enriched, row: [
      t.date,
      typeLabel,
      catLabel,
      t.description || catLabel,
      t.amount,
      t.paymentMethod === 'cash' ? 'මුදල් (Cash)' : t.paymentMethod === 'card' ? 'කාඩ්පත් (Card)' : 'Online',
      receiptLink,
    ] };
  }));
  const rows = enrichedTransactions.map((item) => item.row);

  const allValues = [
    ['දිනය (Date)', 'වර්ගය (Type)', 'කාණ්ඩය (Category)', 'විස්තරය (Description)', 'මුදල (Amount)', 'ගෙවීම් ක්‍රමය (Method)', 'රිසිට්පත (private Drive link)'],
    ...rows,
  ];

  // Clear and update
  // Fail visibly if the export was rejected; silently returning made web exports look complete when they were not.
  // The body contains only the user's own sheet rows and private Drive receipt URLs.
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/ගනුදෙනු වාර්තා!A1:G${allValues.length}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ values: allValues }),
    }
  );
  if (!response.ok) throw new Error(`Google Sheets sync failed (${response.status}).`);
  return enrichedTransactions.map((item) => item.transaction);
}

async function ensurePrivateDriveReceipt(accessToken: string, transactionId: string, dataUrl: string): Promise<string> {
  if (!dataUrl.startsWith('data:image/')) return '';
  const safeId = transactionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  const query = encodeURIComponent(`appProperties has { key='hmWalletTransactionId' and value='${safeId}' } and trashed=false`);
  const search = await fetch(`https://www.googleapis.com/drive/v3/files?q=${query}&pageSize=1&fields=files(id,webViewLink)`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!search.ok) throw new Error(`Could not look up the private receipt in Drive (${search.status}).`);
  const found = (await search.json()).files?.[0];
  if (found?.id) return found.webViewLink || `https://drive.google.com/file/d/${found.id}/view`;

  const [header, encoded = ''] = dataUrl.split(',', 2);
  const mimeType = /^data:(image\/[a-zA-Z0-9.+-]+);base64$/.exec(header)?.[1];
  if (!mimeType) return '';
  const binary = atob(encoded);
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  const boundary = `hmwallet_${safeId}`;
  const metadata = JSON.stringify({
    name: `HM Wallet receipt ${safeId}.${mimeType.split('/')[1] || 'jpg'}`,
    mimeType,
    appProperties: { hmWalletTransactionId: safeId },
  });
  const multipart = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
    `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    bytes,
    `\r\n--${boundary}--`,
  ], { type: `multipart/related; boundary=${boundary}` });
  const upload = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,webViewLink', {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': `multipart/related; boundary=${boundary}` },
    body: multipart,
  });
  if (!upload.ok) throw new Error(`Could not upload the receipt privately to Drive (${upload.status}).`);
  const saved = await upload.json();
  return saved.webViewLink || `https://drive.google.com/file/d/${saved.id}/view`;
}

/**
 * Fully synchronizes members into the Google Sheet.
 */
export async function syncMembersToGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  members: RegisteredUserRecord[]
) {
  const rows = members.map((m, idx) => [
    idx + 1,
    m.name,
    m.email,
    m.registeredDate,
    m.lastActive,
    m.transactionCount,
    m.status,
  ]);

  const allValues = [
    ['අංකය (#)', 'සම්පූර්ණ නම (Name)', 'විද්‍යුත් තැපෑල (Email)', 'ලියාපදිංචි දිනය (Registered)', 'අවසන් ක්‍රියාකාරී (Last Active)', 'වාර්තා ගණන (Transactions)', 'තත්ත්වය (Status)'],
    ...rows,
  ];

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/ලියාපදිංචි වූවන්!A1:G${allValues.length}?valueInputOption=RAW`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ values: allValues }),
    }
  );
}
