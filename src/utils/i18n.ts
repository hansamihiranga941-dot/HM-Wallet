export type Language = 'si' | 'en';

export const languageOptions: { code: Language; nativeName: string; flag: string }[] = [
  { code: 'si', nativeName: 'සිංහල', flag: '🇱🇰' },
  { code: 'en', nativeName: 'English', flag: '🇬🇧' },
];

export interface Translations {
  // App Header & Branding
  appTitle: string;
  appSubtitle: string;
  myAccount: string;
  logout: string;
  themeToggle: string;
  themeDark: string;
  themeLight: string;
  languageToggle: string;
  sinhala: string;
  english: string;
  apkDownload: string;
  monthSelector: string;
  allMonths: string;

  // Tabs
  tabDashboard: string;
  tabTransactions: string;
  tabBudgets: string;
  tabAnalytics: string;
  tabProfile: string;

  // Actions
  addTransaction: string;
  manageAccounts: string;
  edit: string;
  delete: string;
  undo: string;
  save: string;
  cancel: string;
  search: string;
  filter: string;
  all: string;

  // Summary Cards
  currentBalance: string;
  monthlyIncome: string;
  monthlyExpense: string;
  netSavings: string;
  monthlyDeficit: string;
  savingsRate: string;
  budgetLimit: string;
  budgetSpent: string;
  budgetRemaining: string;
  budgetExceeded: string;
  budgetSafe: string;
  walletsAndAccounts: string;
  internalTransfer: string;
  recentRecords: string;
  viewAll: string;

  // Transaction Types & Fields
  expense: string;
  income: string;
  transfer: string;
  amount: string;
  category: string;
  account: string;
  toAccount: string;
  date: string;
  note: string;
  paymentMethod: string;
  cash: string;
  card: string;
  online: string;
  attachReceipt: string;
  recurringOption: string;
  quickAddAmounts: string;
  daily: string;
  weekly: string;
  monthly: string;

  // Transaction List
  transactionsTitle: string;
  noTransactions: string;
  noTransactionsDesc: string;
  viewReceipt: string;
  allTransactionsTitle: string;
  allTransactionsSubtitle: string;

  // Budgets & Goals
  budgetsTitle: string;
  savingsGoalsTitle: string;
  recurringRulesTitle: string;
  monthlyBudgetTitle: string;
  categoryBudgetsTitle: string;
  setBudgetLimit: string;
  addGoal: string;
  addFunds: string;
  goalTarget: string;
  goalCurrent: string;
  goalRemaining: string;

  // Analytics
  analyticsTitle: string;
  kpiIncome: string;
  kpiExpense: string;
  kpiSavings: string;
  chartComparison: string;
  categoryBreakdown: string;
  downloadPdfReport: string;

  // Profile & Settings
  profileTitle: string;
  userInfo: string;
  preferences: string;
  dataManagement: string;
  exportCsv: string;
  backupJson: string;
  restoreJson: string;
  resetDemoData: string;
  timeZoneLabel: string;
  selectTimeZone: string;

  // Accounts Management
  editAccount: string;
  deleteAccount: string;
  accountName: string;
  accountBalance: string;
  accountType: string;
  saveAccount: string;
  confirmDeleteAccount: string;
  cashType: string;
  bankType: string;
  walletType: string;

  // Reminders
  eveningReminderTitle: string;
  eveningReminderDesc: string;
  enableReminder: string;
  reminderTime: string;
  reminderStatusOn: string;
  reminderStatusOff: string;
  reminderTestNotification: string;
  reminderPromptBanner: string;
  reminderPromptAction: string;
  dailyReminderApkOnly: string;
  dailyReminderApkNote: string;

  // Auth Screen
  authWelcome: string;
  authSubtitle: string;
  loginTab: string;
  signupTab: string;
  fullName: string;
  applicantName: string;
  birthDate: string;
  emailAddress: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
  showPassword: string;
  hidePassword: string;
  haveAccount: string;
  noAccount: string;

  // Onboarding Budget Modal
  onboardingBudgetTitle: string;
  onboardingBudgetDesc: string;
  saveBudgetLimit: string;
  skip: string;
}

export const translations = {
  si: {
    appTitle: 'HM Wallet',
    appSubtitle: 'ස්මාර්ට් වියදම් සහ ආදායම් කළමනාකරණය',
    myAccount: 'මගේ ගිණුම',
    logout: 'පිටවීම',
    themeToggle: 'තේමාව',
    themeDark: 'කළු තේමාව',
    themeLight: 'සුදු තේමාව',
    languageToggle: 'භාෂාව',
    sinhala: 'සිංහල',
    english: 'English',
    apkDownload: 'Android App (APK / PWA)',
    monthSelector: 'මාසය තෝරන්න',
    allMonths: 'සියලුම මාස',

    tabDashboard: 'පාලන පුවරුව',
    tabTransactions: 'ගනුදෙනු',
    tabBudgets: 'අයවැය සහ ඉතුරුම්',
    tabAnalytics: 'විශ්ලේෂණ',
    tabProfile: 'සැකසුම්',

    addTransaction: 'නව ගනුදෙනුවක්',
    manageAccounts: 'පසුම්බි සහ ගිණුම්',
    edit: 'වෙනස් කරන්න',
    delete: 'මකන්න',
    undo: 'නැවත ලබාගන්න (Undo)',
    save: 'සුරකින්න',
    cancel: 'අවලංගු කරන්න',
    search: 'සොයන්න...',
    filter: 'පෙරහන',
    all: 'සියල්ල',

    currentBalance: 'සම්පූර්ණ ශේෂය',
    monthlyIncome: 'මාසික ආදායම',
    monthlyExpense: 'මාසික වියදම',
    netSavings: 'ශුද්ධ ඉතුරුව',
    monthlyDeficit: 'මාසික හිඟය (අධික වියදම)',
    savingsRate: 'ඉතුරුම් අනුපාතය',
    budgetLimit: 'මාසික අයවැය සීමාව',
    budgetSpent: 'වියදම් කළ මුදල',
    budgetRemaining: 'ඉතිරි සීමාව',
    budgetExceeded: 'අයවැය ඉක්මවා ඇත!',
    budgetSafe: 'සීමාව තුළ පවතී',
    walletsAndAccounts: 'පසුම්බි සහ බැංකු ශේෂයන්',
    internalTransfer: 'අභ්‍යන්තර මුදල් මාරු කිරීම',
    recentRecords: 'මෑත ගනුදෙනු වාර්තා',
    viewAll: 'සියල්ල බලන්න →',

    expense: 'වියදම',
    income: 'ආදායම',
    transfer: 'මුදල් මාරුව',
    amount: 'මුදල (රු.)',
    category: 'කාණ්ඩය',
    account: 'ගිණුම / පසුම්බිය',
    toAccount: 'ලැබෙන ගිණුම',
    date: 'දිනය',
    note: 'සටහන / විස්තරය',
    paymentMethod: 'ගෙවීම් ක්‍රමය',
    cash: 'අතැති මුදල් (Cash)',
    card: 'කාඩ්පත් (Card)',
    online: 'Online / Wallet',
    attachReceipt: 'රිසිට්පත් ඡායාරූපය',
    recurringOption: 'නැවත නැවත සිදුවන ගනුදෙනුවක් (Recurring)',
    quickAddAmounts: 'ක්ෂණික මුදල් ප්‍රමාණයන්',
    daily: 'දිනපතා',
    weekly: 'සතිපතා',
    monthly: 'මාසිකව',

    transactionsTitle: 'ගනුදෙනු ඉතිහාසය',
    noTransactions: 'කිසිදු ගනුදෙනුවක් නොමැත',
    noTransactionsDesc: 'ඔබගේ පළමු ආදායම හෝ වියදම ඇතුළත් කිරීමට "නව ගනුදෙනුවක්" බොත්තම ඔබන්න.',
    viewReceipt: 'රිසිට්පත බලන්න',
    allTransactionsTitle: 'සියලු ආදායම්, වියදම් හා හුවමාරු වාර්තා',
    allTransactionsSubtitle: 'දිනය, කාණ්ඩය, පසුම්බිය සහ වර්ගය අනුව සෙවීම හා කළමනාකරණය',

    budgetsTitle: 'අයවැය කළමනාකරණය',
    savingsGoalsTitle: 'ඉතුරුම් අරමුණු (Savings Goals)',
    recurringRulesTitle: 'ස්වයංක්‍රීය ගනුදෙනු (Recurring)',
    monthlyBudgetTitle: 'සමස්ත මාසික අයවැය සීමාව',
    categoryBudgetsTitle: 'කාණ්ඩ අනුව අයවැය සීමාවන්',
    setBudgetLimit: 'සීමාව වෙනස් කරන්න',
    addGoal: 'නව ඉතුරුම් ඉලක්කයක්',
    addFunds: 'මුදල් එක් කරන්න',
    goalTarget: 'ඉලක්කය',
    goalCurrent: 'දැනට එකතු වූ මුදල',
    goalRemaining: 'ඉතිරි ප්‍රමාණය',

    analyticsTitle: 'මූල්‍ය විශ්ලේෂණය',
    kpiIncome: 'ලැබුණු ආදායම්',
    kpiExpense: 'දැරූ වියදම්',
    kpiSavings: 'ශුද්ධ ලාභය / ඉතුරුව',
    chartComparison: 'මාසික සංසන්දනය',
    categoryBreakdown: 'වියදම් කාණ්ඩ වර්ගීකරණය',
    downloadPdfReport: 'PDF වාර්තාව බාගත කරන්න',

    profileTitle: 'පරිශීලක පැතිකඩ සහ සැකසුම්',
    userInfo: 'පරිශීලක තොරතුරු',
    preferences: 'භාවිත අභිරුචි',
    dataManagement: 'දත්ත කළමනාකරණය හා උපස්ථ (Backup)',
    exportCsv: 'Excel / CSV Share කරන්න (UTF-8 සිංහල)',
    backupJson: 'සම්පූර්ණ JSON උපස්ථය Share කරන්න',
    restoreJson: 'JSON උපස්ථය නැවත ලබාගන්න',
    resetDemoData: 'නිරූපණ දත්ත යළි පිහිටුවන්න',
    timeZoneLabel: 'වේලා කලාපය',
    selectTimeZone: 'වේලා කලාපය තෝරන්න',

    editAccount: 'ගිණුම සංස්කරණය කරන්න',
    deleteAccount: 'ගිණුම මකන්න',
    accountName: 'ගිණුමේ නම',
    accountBalance: 'ශේෂය (රුපියල්)',
    accountType: 'ගිණුම් වර්ගය',
    saveAccount: 'ගිණුම සුරකින්න',
    confirmDeleteAccount: 'මෙම ගිණුම මකා දැමීමට ඔබට විශ්වාසද? අවම වශයෙන් එක් ගිණුමක් තිබිය යුතුය.',
    cashType: 'අතැති මුදල් (Cash)',
    bankType: 'බැංකු ගිණුම (Bank)',
    walletType: 'e-Wallet / කාඩ්පත්',

    eveningReminderTitle: 'දිනපතා හවස මතක් කිරීම (Daily Reminder)',
    eveningReminderDesc: 'Android app එකෙහි APK එක හරහා ස්ථාපනය කළ විට දිනපතා තෝරාගත් වේලාවට වියදම් සටහන් කිරීමට මතක් කිරීමේ පණිවිඩයක් ලැබේ.',
    enableReminder: 'හවස මතක් කිරීම් සක්‍රිය කරන්න',
    reminderTime: 'මතක් කළ යුතු වේලාව',
    reminderStatusOn: 'ක්‍රියාත්මකයි',
    reminderStatusOff: 'අක්‍රියයි',
    reminderTestNotification: 'පරීක්ෂණ නිවේදනයක් එවන්න',
    reminderPromptBanner: '🔔 අද දවසේ ඔබගේ වියදම් හා ආදායම් සටහන් කළාද? දැන්ම ඇතුළත් කරන්න!',
    reminderPromptAction: 'සටහන් කරන්න',
    dailyReminderApkOnly: '📱 Android APK / Mobile App සඳහා පමණි',
    dailyReminderApkNote: 'මෙම පහසුකම ඔබගේ Android දුරකථනයේ APK එක ස්ථාපනය කළ පසු ස්වයංක්‍රීයව ක්‍රියාත්මක වේ.',

    authWelcome: 'මගේ මුදල් පාලනය වෙත සාදරයෙන් පිළිගනිමු',
    authSubtitle: 'ඔබේ එදිනෙදා වියදම්, ආදායම් හා ඉතුරුම් නිවැරදිව පාලනය කරගන්න.',
    loginTab: 'ඇතුල් වන්න (Sign In)',
    signupTab: 'ලියාපදිංචි වන්න (Sign Up)',
    fullName: '1. සම්පූර්ණ නම',
    applicantName: 'Email ලිපිනය',
    birthDate: '2. උපන්දිනය (දිනය / මාසය / අවුරුද්ද)',
    emailAddress: '3. විද්‍යුත් තැපෑල (Email Address)',
    phoneNumber: '4. දුරකථන අංකය (උදා: 0771234567)',
    password: '5. මුරපදය (Password)',
    confirmPassword: '6. මුරපදය තහවුරු කරන්න (Confirm Password)',
    showPassword: 'මුරපදය පෙන්වන්න',
    hidePassword: 'මුරපදය සඟවන්න',
    haveAccount: 'දැනටමත් ගිණුමක් තිබේද? ඇතුල් වන්න',
    noAccount: 'නව ගිණුමක් සාදාගන්න (Sign up)',

    onboardingBudgetTitle: 'සමස්ත මාසික අයවැය සීමාව (Monthly Budget Limit)',
    onboardingBudgetDesc: 'ඔබගේ තෝරාගත් මුදල් ඒකකයෙන් මාසික වියදම් සීමාව ඇතුළත් කරන්න. සීමාවක් නොමැති නම් මඟහැරිය හැක.',
    saveBudgetLimit: 'අයවැය සීමාව සුරකින්න',
    skip: 'මඟහරින්න (Skip / පසුව සකසන්න)',
  },
  en: {
    appTitle: 'HM Wallet',
    appSubtitle: 'Smart Expense & Income Management',
    myAccount: 'My Account',
    logout: 'Sign Out',
    themeToggle: 'Theme',
    themeDark: 'Dark Mode',
    themeLight: 'Bright Mode',
    languageToggle: 'Language',
    sinhala: 'සිංහල',
    english: 'English',
    apkDownload: 'Android App (APK / PWA)',
    monthSelector: 'Select Month',
    allMonths: 'All Months',

    tabDashboard: 'Dashboard',
    tabTransactions: 'Transactions',
    tabBudgets: 'Budgets & Goals',
    tabAnalytics: 'Analytics',
    tabProfile: 'Settings',

    addTransaction: 'New Transaction',
    manageAccounts: 'Wallets & Accounts',
    edit: 'Edit',
    delete: 'Delete',
    undo: 'Undo',
    save: 'Save',
    cancel: 'Cancel',
    search: 'Search...',
    filter: 'Filter',
    all: 'All',

    currentBalance: 'Total Balance',
    monthlyIncome: 'Monthly Income',
    monthlyExpense: 'Monthly Expense',
    netSavings: 'Net Savings',
    monthlyDeficit: 'Monthly Deficit (Overspent)',
    savingsRate: 'Savings Rate',
    budgetLimit: 'Monthly Budget Limit',
    budgetSpent: 'Spent so far',
    budgetRemaining: 'Remaining',
    budgetExceeded: 'Budget Exceeded!',
    budgetSafe: 'Within Safe Limit',
    walletsAndAccounts: 'Wallets & Bank Balances',
    internalTransfer: 'Internal Transfer',
    recentRecords: 'Recent Transactions',
    viewAll: 'View All →',

    expense: 'Expense',
    income: 'Income',
    transfer: 'Transfer',
    amount: 'Amount (LKR)',
    category: 'Category',
    account: 'Account / Wallet',
    toAccount: 'Destination Account',
    date: 'Date',
    note: 'Note / Description',
    paymentMethod: 'Payment Method',
    cash: 'Cash in Hand',
    card: 'Card Payment',
    online: 'Online / e-Wallet',
    attachReceipt: 'Attach Bill / Receipt',
    recurringOption: 'Recurring Transaction',
    quickAddAmounts: 'Quick Amount Presets',
    daily: 'Daily',
    weekly: 'Weekly',
    monthly: 'Monthly',

    transactionsTitle: 'Transaction History',
    noTransactions: 'No transactions found',
    noTransactionsDesc: 'Click "New Transaction" to log your first income, expense, or transfer.',
    viewReceipt: 'View Receipt',
    allTransactionsTitle: 'All Transactions & Transfers',
    allTransactionsSubtitle: 'Filter and manage records by date, category, account, and type',

    budgetsTitle: 'Budget Management',
    savingsGoalsTitle: 'Savings Goals',
    recurringRulesTitle: 'Recurring Transactions',
    monthlyBudgetTitle: 'Overall Monthly Budget',
    categoryBudgetsTitle: 'Category-specific Budgets',
    setBudgetLimit: 'Change Limit',
    addGoal: 'New Savings Goal',
    addFunds: 'Add Funds',
    goalTarget: 'Target',
    goalCurrent: 'Saved',
    goalRemaining: 'Remaining',

    analyticsTitle: 'Financial Analytics',
    kpiIncome: 'Total Inflow',
    kpiExpense: 'Total Outflow',
    kpiSavings: 'Net Surplus',
    chartComparison: 'Monthly Comparison',
    categoryBreakdown: 'Category Expense Distribution',
    downloadPdfReport: 'Download PDF Report',

    profileTitle: 'User Profile & Settings',
    userInfo: 'User Information',
    preferences: 'Preferences',
    dataManagement: 'Data Management & Backup',
    exportCsv: 'Share Excel / CSV (UTF-8 Sinhala)',
    backupJson: 'Share Full JSON Backup',
    restoreJson: 'Restore JSON Backup',
    resetDemoData: 'Reset Demo Data',
    timeZoneLabel: 'Time Zone',
    selectTimeZone: 'Select Time Zone',

    editAccount: 'Edit Account',
    deleteAccount: 'Delete Account',
    accountName: 'Account Name',
    accountBalance: 'Balance (LKR)',
    accountType: 'Account Type',
    saveAccount: 'Save Account',
    confirmDeleteAccount: 'Are you sure you want to delete this account? At least one account must remain.',
    cashType: 'Cash in Hand',
    bankType: 'Bank Account',
    walletType: 'e-Wallet / Card',

    eveningReminderTitle: 'Daily Evening Reminder',
    eveningReminderDesc: 'When installed as an Android APK, you will receive an automated evening notification to record your daily expenses.',
    enableReminder: 'Enable Evening Reminder',
    reminderTime: 'Reminder Time',
    reminderStatusOn: 'Enabled',
    reminderStatusOff: 'Disabled',
    reminderTestNotification: 'Send Test Notification',
    reminderPromptBanner: '🔔 Did you record today\'s expenses and income? Log them now!',
    reminderPromptAction: 'Log Now',
    dailyReminderApkOnly: '📱 Android APK / Mobile App Only',
    dailyReminderApkNote: 'This feature works automatically once installed as an Android APK on your phone.',

    authWelcome: 'Welcome to My Money Control',
    authSubtitle: 'Smartly manage your daily expenses, earnings, and savings goals.',
    loginTab: 'Sign In',
    signupTab: 'Sign Up',
    fullName: '1. Full Name',
    applicantName: 'Email address',
    birthDate: '2. Date of Birth (DD / MM / YYYY)',
    emailAddress: '3. Email Address',
    phoneNumber: '4. Phone Number (e.g., 0771234567)',
    password: '5. Password',
    confirmPassword: '6. Confirm Password',
    showPassword: 'Show Password',
    hidePassword: 'Hide Password',
    haveAccount: 'Already have an account? Sign In',
    noAccount: "Don't have an account? Sign Up",

    onboardingBudgetTitle: 'Overall Monthly Budget Limit',
    onboardingBudgetDesc: 'Enter a monthly spending limit in your selected currency. You can skip if you do not have a fixed limit.',
    saveBudgetLimit: 'Save Budget Limit',
    skip: 'Skip (Set Later)',
  },
} as Record<Language, Translations>;

export function getLanguage(): Language {
  try {
    const saved = localStorage.getItem('app_lang');
    if (saved && languageOptions.some((option) => option.code === saved)) return saved as Language;
  } catch {}
  return 'si';
}

export function normalizeLanguage(value: unknown): Language {
  return value === 'en' ? 'en' : 'si';
}

export function setLanguage(lang: Language): void {
  try {
    localStorage.setItem('app_lang', lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'si' ? 'si-LK' : 'en';
    }
  } catch {}
}
