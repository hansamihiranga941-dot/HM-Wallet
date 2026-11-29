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
    ['දිනය (Date)', 'වර්ගය (Type)', 'කාණ්ඩය (Category)', 'විස්තරය (Description)', 'මුදල (රු. LKR)', 'ගෙවීම් ක්‍රමය (Method)'],
  ];

  const memberHeaders = [
    ['අංකය (#)', 'සම්පූර්ණ නම (Name)', 'විද්‍යුත් තැපෑල (Email)', 'ලියාපදිංචි දිනය (Registered)', 'අවසන් ක්‍රියාකාරී (Last Active)', 'වාර්තා ගණන (Transactions)', 'තත්ත්වය (Status)'],
  ];

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/ගනුදෙනු වාර්තා!A1:F1?valueInputOption=USER_ENTERED`,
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
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/ලියාපදිංචි වූවන්!A1:G1?valueInputOption=USER_ENTERED`,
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
  const rows = transactions.map((t) => {
    const catMeta = CATEGORIES[t.category];
    const typeLabel = t.type === 'income' ? 'ආදායම (Income)' : 'වියදම (Expense)';
    const catLabel = catMeta ? catMeta.nameSi : t.category;
    return [
      t.date,
      typeLabel,
      catLabel,
      t.description || catLabel,
      t.amount,
      t.paymentMethod === 'cash' ? 'මුදල් (Cash)' : t.paymentMethod === 'card' ? 'කාඩ්පත් (Card)' : 'Online',
    ];
  });

  const allValues = [
    ['දිනය (Date)', 'වර්ගය (Type)', 'කාණ්ඩය (Category)', 'විස්තරය (Description)', 'මුදල (රු. LKR)', 'ගෙවීම් ක්‍රමය (Method)'],
    ...rows,
  ];

  // Clear and update
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/ගනුදෙනු වාර්තා!A1:F${allValues.length}?valueInputOption=USER_ENTERED`,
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
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/ලියාපදිංචි වූවන්!A1:G${allValues.length}?valueInputOption=USER_ENTERED`,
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
