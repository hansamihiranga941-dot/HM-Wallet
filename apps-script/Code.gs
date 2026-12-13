const SPREADSHEET_ID = '10qGoLjQPWbgMEBw38RRbK4j2KqyiTdj9Xn39--_QhWc';
const SHEET_NAME = 'Sheet1';
const ADMIN_EMAIL = 'hansamihiranga941@gmail.com';
const FIREBASE_API_KEY = 'AIzaSyB6XK--Qr2aei66jmQHVEyF2xljaBa2GG8';

function doGet() {
  return ContentService.createTextOutput('HM Wallet signup receiver is ready.');
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const identity = verifyFirebaseToken_(data.idToken);
    const email = String(data.email || '').trim().toLowerCase();
    if (!email || identity.email.toLowerCase() !== email) {
      throw new Error('Firebase account email does not match signup email.');
    }

    const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = spreadsheet.getSheetByName(SHEET_NAME) || spreadsheet.getSheets()[0];
    ensureHeaders_(sheet);
    const timestamp = Utilities.formatDate(new Date(), 'Asia/Colombo', 'yyyy-MM-dd HH:mm:ss');
    const age = ageFromBirthDate_(data.birthDate);

    lock.waitLock(10000);
    const row = sheet.getLastRow() + 1;
    sheet.getRange(row, 1, 1, 10).setValues([[
      timestamp,
      safeCell_(data.name, 100),
      email,
      safeCell_(data.phoneNumber, 24),
      safeCell_(data.authProvider || 'email/password', 32),
      age,
      safeCell_(data.birthDate, 16),
      Math.max(0, Number(data.monthlyBudgetLimit) || 0),
      safeCell_(data.device, 100),
      'Pending',
    ]]);
    lock.releaseLock();

    let notificationStatus = 'Sent';
    try {
      MailApp.sendEmail({
        to: ADMIN_EMAIL,
        subject: 'New HM Wallet signup',
        body: [
          'A new user registered with HM Wallet.',
          '',
          'Name: ' + safeCell_(data.name, 100),
          'Email: ' + email,
          'Date of birth: ' + safeCell_(data.birthDate, 16),
          'Phone: ' + safeCell_(data.phoneNumber, 24),
          'Sign-in method: ' + (String(data.authProvider || '').toLowerCase() === 'google' ? 'Google' : 'Email and password'),
          'Registered: ' + timestamp + ' (Sri Lanka time)',
          '',
          'Passwords are never collected or included in notifications.',
        ].join('\n'),
      });
    } catch (mailError) {
      notificationStatus = 'Failed: ' + String(mailError).slice(0, 150);
      console.error('Signup email notification failed:', mailError);
    }
    sheet.getRange(row, 10).setValue(notificationStatus);

    return json_({ status: 'success', row: row, notification: notificationStatus });
  } catch (error) {
    if (lock.hasLock()) lock.releaseLock();
    console.error('Signup receiver rejected a request:', error);
    return json_({ status: 'error', message: String(error).slice(0, 200) });
  }
}

// Run once from the Apps Script editor and approve the requested email scope.
function authorizeSignupNotifications() {
  return MailApp.getRemainingDailyQuota();
}

function verifyFirebaseToken_(idToken) {
  if (!idToken || typeof idToken !== 'string' || idToken.length > 5000) {
    throw new Error('A Firebase sign-in token is required.');
  }
  const response = UrlFetchApp.fetch(
    'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + encodeURIComponent(FIREBASE_API_KEY),
    {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({ idToken: idToken }),
      muteHttpExceptions: true,
    }
  );
  if (response.getResponseCode() !== 200) throw new Error('Firebase could not verify the signup session.');
  const result = JSON.parse(response.getContentText());
  if (!result.users || !result.users.length || !result.users[0].email) {
    throw new Error('The Firebase session has no verified account email.');
  }
  return result.users[0];
}

function ensureHeaders_(sheet) {
  const headers = [
    'Registered At', 'Full Name', 'Email', 'Phone Number', 'Sign-in Method', 'Age',
    'Birth Date', 'Monthly Budget Limit (LKR)', 'Device', 'Admin Email Notice',
  ];
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#d4edda');
    return;
  }
  sheet.getRange(1, 1, 1, 6).setValues([headers.slice(0, 6)]);
  sheet.getRange(1, 7, 1, 4).setValues([headers.slice(6)]);
  sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#d4edda');
}

function ageFromBirthDate_(value) {
  const match = String(value || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return '';
  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = Number(match[3]);
  const birth = new Date(year, month, day);
  if (birth.getFullYear() !== year || birth.getMonth() !== month || birth.getDate() !== day) return '';
  const today = new Date();
  let age = today.getFullYear() - year;
  if (today.getMonth() < month || (today.getMonth() === month && today.getDate() < day)) age -= 1;
  return age >= 0 && age <= 120 ? age : '';
}

function safeCell_(value, maxLength) {
  const text = String(value || '').slice(0, maxLength);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
