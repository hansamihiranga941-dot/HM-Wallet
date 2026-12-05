export type Language = 'si' | 'en' | 'es' | 'hi' | 'zh';

export const languageOptions: { code: Language; nativeName: string; flag: string }[] = [
  { code: 'si', nativeName: 'සිංහල', flag: '🇱🇰' },
  { code: 'en', nativeName: 'English', flag: '🇬🇧' },
  { code: 'es', nativeName: 'Español', flag: '🇪🇸' },
  { code: 'hi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'zh', nativeName: '中文（简体）', flag: '🇨🇳' },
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
    exportCsv: 'Excel / CSV බාගත කරන්න (UTF-8 සිංහල)',
    backupJson: 'සම්පූර්ණ JSON උපස්ථය බාගත කරන්න',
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
    exportCsv: 'Export Excel / CSV (UTF-8 Sinhala)',
    backupJson: 'Download Full JSON Backup',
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

// Additional offline language packs. UI text stays on the device; no financial
// records are sent to a translation service.
translations.es = {
  ...translations.en,
  appTitle: 'HM Wallet', appSubtitle: 'Gestión inteligente de gastos e ingresos', myAccount: 'Mi cuenta', logout: 'Cerrar sesión', themeToggle: 'Tema', themeDark: 'Modo oscuro', themeLight: 'Modo claro', languageToggle: 'Idioma', sinhala: 'Cingalés', english: 'Inglés', apkDownload: 'App Android (APK / PWA)', monthSelector: 'Seleccionar mes', allMonths: 'Todos los meses',
  tabDashboard: 'Inicio', tabTransactions: 'Movimientos', tabBudgets: 'Presupuestos y metas', tabAnalytics: 'Análisis', tabProfile: 'Ajustes',
  addTransaction: 'Nuevo movimiento', manageAccounts: 'Carteras y cuentas', edit: 'Editar', delete: 'Eliminar', undo: 'Deshacer', save: 'Guardar', cancel: 'Cancelar', search: 'Buscar…', filter: 'Filtrar', all: 'Todo',
  currentBalance: 'Saldo total', monthlyIncome: 'Ingresos del mes', monthlyExpense: 'Gastos del mes', netSavings: 'Ahorro neto', monthlyDeficit: 'Déficit mensual (gasto excesivo)', savingsRate: 'Tasa de ahorro', budgetLimit: 'Límite mensual', budgetSpent: 'Gastado hasta ahora', budgetRemaining: 'Restante', budgetExceeded: '¡Presupuesto superado!', budgetSafe: 'Dentro del límite', walletsAndAccounts: 'Saldos de cuentas y carteras', internalTransfer: 'Transferencia interna', recentRecords: 'Movimientos recientes', viewAll: 'Ver todo →',
  expense: 'Gasto', income: 'Ingreso', transfer: 'Transferencia', amount: 'Importe', category: 'Categoría', account: 'Cuenta / cartera', toAccount: 'Cuenta de destino', date: 'Fecha', note: 'Nota / descripción', paymentMethod: 'Método de pago', cash: 'Efectivo', card: 'Pago con tarjeta', online: 'En línea / cartera electrónica', attachReceipt: 'Adjuntar factura / recibo', recurringOption: 'Movimiento recurrente', quickAddAmounts: 'Importes rápidos', daily: 'Diario', weekly: 'Semanal', monthly: 'Mensual',
  transactionsTitle: 'Historial de movimientos', noTransactions: 'No se encontraron movimientos', noTransactionsDesc: 'Pulsa «Nuevo movimiento» para registrar tu primer ingreso, gasto o transferencia.', viewReceipt: 'Ver recibo', allTransactionsTitle: 'Todos los movimientos y transferencias', allTransactionsSubtitle: 'Filtra y administra por fecha, categoría, cuenta y tipo', budgetsTitle: 'Gestión del presupuesto', savingsGoalsTitle: 'Metas de ahorro', recurringRulesTitle: 'Movimientos recurrentes', monthlyBudgetTitle: 'Presupuesto mensual total', categoryBudgetsTitle: 'Presupuestos por categoría', setBudgetLimit: 'Cambiar límite', addGoal: 'Nueva meta de ahorro', addFunds: 'Añadir fondos', goalTarget: 'Objetivo', goalCurrent: 'Ahorrado', goalRemaining: 'Restante',
  analyticsTitle: 'Análisis financiero', kpiIncome: 'Ingresos totales', kpiExpense: 'Gastos totales', kpiSavings: 'Superávit neto', chartComparison: 'Comparación mensual', categoryBreakdown: 'Gastos por categoría', downloadPdfReport: 'Descargar informe PDF', profileTitle: 'Perfil y ajustes', userInfo: 'Información del usuario', preferences: 'Preferencias', dataManagement: 'Datos y copias de seguridad', exportCsv: 'Exportar Excel / CSV', backupJson: 'Descargar copia JSON', restoreJson: 'Restaurar JSON', resetDemoData: 'Restablecer datos de prueba', timeZoneLabel: 'Zona horaria', selectTimeZone: 'Seleccionar zona horaria',
  editAccount: 'Editar cuenta', deleteAccount: 'Eliminar cuenta', accountName: 'Nombre de la cuenta', accountBalance: 'Saldo', accountType: 'Tipo de cuenta', saveAccount: 'Guardar cuenta', confirmDeleteAccount: '¿Seguro que quieres eliminar esta cuenta? Debe quedar al menos una.', cashType: 'Efectivo', bankType: 'Cuenta bancaria', walletType: 'Cartera electrónica / tarjeta',
  eveningReminderTitle: 'Recordatorio diario por la tarde', eveningReminderDesc: 'Al instalar la APK de Android, recibirás una notificación para registrar tus gastos diarios.', enableReminder: 'Activar recordatorio vespertino', reminderTime: 'Hora del recordatorio', reminderStatusOn: 'Activado', reminderStatusOff: 'Desactivado', reminderTestNotification: 'Enviar notificación de prueba', reminderPromptBanner: '🔔 ¿Registraste los ingresos y gastos de hoy? ¡Anótalos ahora!', reminderPromptAction: 'Registrar ahora', dailyReminderApkOnly: '📱 Solo app Android', dailyReminderApkNote: 'Esta función se activa al instalar la APK en tu teléfono.',
  authWelcome: 'Bienvenido a HM Wallet', authSubtitle: 'Administra tus gastos, ingresos y ahorros diarios.', loginTab: 'Iniciar sesión', signupTab: 'Crear cuenta', fullName: '1. Nombre completo', applicantName: 'Correo electrónico', birthDate: '2. Fecha de nacimiento (DD / MM / AAAA)', emailAddress: '3. Correo electrónico', phoneNumber: '4. Número de teléfono', password: '5. Contraseña', confirmPassword: '6. Confirmar contraseña', showPassword: 'Mostrar contraseña', hidePassword: 'Ocultar contraseña', haveAccount: '¿Ya tienes cuenta? Inicia sesión', noAccount: '¿No tienes cuenta? Regístrate', onboardingBudgetTitle: 'Límite mensual total', onboardingBudgetDesc: 'Introduce tu límite de gastos mensual en la moneda elegida. Puedes omitirlo si no tienes un límite fijo.', saveBudgetLimit: 'Guardar límite', skip: 'Omitir (configurar después)',
};

translations.hi = {
  ...translations.en,
  appTitle: 'HM Wallet', appSubtitle: 'स्मार्ट खर्च और आय प्रबंधन', myAccount: 'मेरा खाता', logout: 'साइन आउट', themeToggle: 'थीम', themeDark: 'डार्क मोड', themeLight: 'लाइट मोड', languageToggle: 'भाषा', sinhala: 'सिंहली', english: 'अंग्रेज़ी', apkDownload: 'Android ऐप (APK / PWA)', monthSelector: 'महीना चुनें', allMonths: 'सभी महीने',
  tabDashboard: 'डैशबोर्ड', tabTransactions: 'लेन-देन', tabBudgets: 'बजट और लक्ष्य', tabAnalytics: 'विश्लेषण', tabProfile: 'सेटिंग्स',
  addTransaction: 'नया लेन-देन', manageAccounts: 'वॉलेट और खाते', edit: 'संपादित करें', delete: 'हटाएँ', undo: 'पूर्ववत करें', save: 'सहेजें', cancel: 'रद्द करें', search: 'खोजें…', filter: 'फ़िल्टर', all: 'सभी',
  currentBalance: 'कुल शेष राशि', monthlyIncome: 'मासिक आय', monthlyExpense: 'मासिक खर्च', netSavings: 'शुद्ध बचत', monthlyDeficit: 'मासिक घाटा (अधिक खर्च)', savingsRate: 'बचत दर', budgetLimit: 'मासिक बजट सीमा', budgetSpent: 'अब तक खर्च', budgetRemaining: 'बाकी राशि', budgetExceeded: 'बजट सीमा पार!', budgetSafe: 'सीमा के भीतर', walletsAndAccounts: 'वॉलेट और बैंक शेष', internalTransfer: 'आंतरिक ट्रांसफ़र', recentRecords: 'हाल के लेन-देन', viewAll: 'सभी देखें →',
  expense: 'खर्च', income: 'आय', transfer: 'ट्रांसफ़र', amount: 'राशि', category: 'श्रेणी', account: 'खाता / वॉलेट', toAccount: 'गंतव्य खाता', date: 'तारीख', note: 'नोट / विवरण', paymentMethod: 'भुगतान का तरीका', cash: 'नकद', card: 'कार्ड भुगतान', online: 'ऑनलाइन / ई-वॉलेट', attachReceipt: 'बिल / रसीद जोड़ें', recurringOption: 'बार-बार होने वाला लेन-देन', quickAddAmounts: 'त्वरित राशि विकल्प', daily: 'रोज़ाना', weekly: 'साप्ताहिक', monthly: 'मासिक',
  transactionsTitle: 'लेन-देन इतिहास', noTransactions: 'कोई लेन-देन नहीं मिला', noTransactionsDesc: 'पहली आय, खर्च या ट्रांसफ़र दर्ज करने के लिए “नया लेन-देन” चुनें।', viewReceipt: 'रसीद देखें', allTransactionsTitle: 'सभी लेन-देन और ट्रांसफ़र', allTransactionsSubtitle: 'तारीख, श्रेणी, खाते और प्रकार से रिकॉर्ड फ़िल्टर करें', budgetsTitle: 'बजट प्रबंधन', savingsGoalsTitle: 'बचत लक्ष्य', recurringRulesTitle: 'आवर्ती लेन-देन', monthlyBudgetTitle: 'कुल मासिक बजट', categoryBudgetsTitle: 'श्रेणीवार बजट', setBudgetLimit: 'सीमा बदलें', addGoal: 'नया बचत लक्ष्य', addFunds: 'राशि जोड़ें', goalTarget: 'लक्ष्य', goalCurrent: 'बचत', goalRemaining: 'बाकी',
  analyticsTitle: 'वित्तीय विश्लेषण', kpiIncome: 'कुल आय', kpiExpense: 'कुल खर्च', kpiSavings: 'शुद्ध अधिशेष', chartComparison: 'मासिक तुलना', categoryBreakdown: 'श्रेणी के अनुसार खर्च', downloadPdfReport: 'PDF रिपोर्ट डाउनलोड करें', profileTitle: 'प्रोफ़ाइल और सेटिंग्स', userInfo: 'उपयोगकर्ता जानकारी', preferences: 'प्राथमिकताएँ', dataManagement: 'डेटा और बैकअप', exportCsv: 'Excel / CSV निर्यात करें', backupJson: 'पूरा JSON बैकअप डाउनलोड करें', restoreJson: 'JSON बैकअप पुनर्स्थापित करें', resetDemoData: 'डेमो डेटा रीसेट करें', timeZoneLabel: 'समय क्षेत्र', selectTimeZone: 'समय क्षेत्र चुनें',
  editAccount: 'खाता संपादित करें', deleteAccount: 'खाता हटाएँ', accountName: 'खाते का नाम', accountBalance: 'शेष राशि', accountType: 'खाते का प्रकार', saveAccount: 'खाता सहेजें', confirmDeleteAccount: 'क्या आप यह खाता हटाना चाहते हैं? कम से कम एक खाता रखना होगा।', cashType: 'नकद', bankType: 'बैंक खाता', walletType: 'ई-वॉलेट / कार्ड',
  eveningReminderTitle: 'शाम का दैनिक रिमाइंडर', eveningReminderDesc: 'Android APK इंस्टॉल करने पर दैनिक खर्च दर्ज करने के लिए शाम की सूचना मिलेगी।', enableReminder: 'शाम का रिमाइंडर चालू करें', reminderTime: 'रिमाइंडर का समय', reminderStatusOn: 'चालू', reminderStatusOff: 'बंद', reminderTestNotification: 'परीक्षण सूचना भेजें', reminderPromptBanner: '🔔 क्या आपने आज की आय और खर्च दर्ज किए? अभी दर्ज करें!', reminderPromptAction: 'अभी दर्ज करें', dailyReminderApkOnly: '📱 केवल Android ऐप', dailyReminderApkNote: 'यह सुविधा फ़ोन में APK इंस्टॉल करने पर काम करती है।',
  authWelcome: 'HM Wallet में आपका स्वागत है', authSubtitle: 'अपने रोज़ाना खर्च, आय और बचत लक्ष्य समझदारी से संभालें।', loginTab: 'साइन इन', signupTab: 'साइन अप', fullName: '1. पूरा नाम', applicantName: 'ईमेल पता', birthDate: '2. जन्मतिथि (दिन / माह / वर्ष)', emailAddress: '3. ईमेल पता', phoneNumber: '4. फ़ोन नंबर', password: '5. पासवर्ड', confirmPassword: '6. पासवर्ड की पुष्टि करें', showPassword: 'पासवर्ड दिखाएँ', hidePassword: 'पासवर्ड छिपाएँ', haveAccount: 'पहले से खाता है? साइन इन करें', noAccount: 'खाता नहीं है? साइन अप करें', onboardingBudgetTitle: 'कुल मासिक बजट सीमा', onboardingBudgetDesc: 'चुनी गई मुद्रा में मासिक खर्च सीमा दर्ज करें। तय सीमा न हो तो छोड़ सकते हैं।', saveBudgetLimit: 'बजट सीमा सहेजें', skip: 'छोड़ें (बाद में सेट करें)',
};

translations.zh = {
  ...translations.en,
  appTitle: 'HM Wallet', appSubtitle: '智能管理日常收支', myAccount: '我的账户', logout: '退出登录', themeToggle: '主题', themeDark: '深色模式', themeLight: '浅色模式', languageToggle: '语言', sinhala: '僧伽罗语', english: '英语', apkDownload: 'Android 应用（APK / PWA）', monthSelector: '选择月份', allMonths: '所有月份',
  tabDashboard: '总览', tabTransactions: '交易记录', tabBudgets: '预算与目标', tabAnalytics: '分析', tabProfile: '设置',
  addTransaction: '新增交易', manageAccounts: '钱包与账户', edit: '编辑', delete: '删除', undo: '撤销', save: '保存', cancel: '取消', search: '搜索…', filter: '筛选', all: '全部',
  currentBalance: '总余额', monthlyIncome: '月收入', monthlyExpense: '月支出', netSavings: '净储蓄', monthlyDeficit: '月度赤字（超支）', savingsRate: '储蓄率', budgetLimit: '月度预算上限', budgetSpent: '已支出', budgetRemaining: '剩余', budgetExceeded: '已超出预算！', budgetSafe: '未超出预算', walletsAndAccounts: '钱包与银行余额', internalTransfer: '内部转账', recentRecords: '近期交易', viewAll: '查看全部 →',
  expense: '支出', income: '收入', transfer: '转账', amount: '金额', category: '类别', account: '账户 / 钱包', toAccount: '目标账户', date: '日期', note: '备注 / 说明', paymentMethod: '付款方式', cash: '现金', card: '银行卡付款', online: '在线 / 电子钱包', attachReceipt: '添加账单 / 收据', recurringOption: '重复交易', quickAddAmounts: '快捷金额', daily: '每天', weekly: '每周', monthly: '每月',
  transactionsTitle: '交易历史', noTransactions: '没有找到交易记录', noTransactionsDesc: '点击“新增交易”以记录第一笔收入、支出或转账。', viewReceipt: '查看收据', allTransactionsTitle: '所有交易与转账', allTransactionsSubtitle: '按日期、类别、账户和类型筛选记录', budgetsTitle: '预算管理', savingsGoalsTitle: '储蓄目标', recurringRulesTitle: '重复交易', monthlyBudgetTitle: '每月总预算', categoryBudgetsTitle: '分类预算', setBudgetLimit: '更改上限', addGoal: '新增储蓄目标', addFunds: '添加资金', goalTarget: '目标金额', goalCurrent: '已储蓄', goalRemaining: '剩余',
  analyticsTitle: '财务分析', kpiIncome: '总收入', kpiExpense: '总支出', kpiSavings: '净盈余', chartComparison: '月度对比', categoryBreakdown: '分类支出分布', downloadPdfReport: '下载 PDF 报告', profileTitle: '个人资料与设置', userInfo: '用户信息', preferences: '偏好设置', dataManagement: '数据管理与备份', exportCsv: '导出 Excel / CSV', backupJson: '下载完整 JSON 备份', restoreJson: '恢复 JSON 备份', resetDemoData: '重置演示数据', timeZoneLabel: '时区', selectTimeZone: '选择时区',
  editAccount: '编辑账户', deleteAccount: '删除账户', accountName: '账户名称', accountBalance: '余额', accountType: '账户类型', saveAccount: '保存账户', confirmDeleteAccount: '确定要删除此账户吗？至少需要保留一个账户。', cashType: '现金', bankType: '银行账户', walletType: '电子钱包 / 卡',
  eveningReminderTitle: '每日晚间提醒', eveningReminderDesc: '安装 Android APK 后，你会收到晚间通知来记录每日支出。', enableReminder: '开启晚间提醒', reminderTime: '提醒时间', reminderStatusOn: '已开启', reminderStatusOff: '已关闭', reminderTestNotification: '发送测试通知', reminderPromptBanner: '🔔 今天的收入和支出记录了吗？现在记下来吧！', reminderPromptAction: '立即记录', dailyReminderApkOnly: '📱 仅限 Android 应用', dailyReminderApkNote: '在手机上安装 APK 后，此功能会自动运行。',
  authWelcome: '欢迎使用 HM Wallet', authSubtitle: '轻松管理日常支出、收入和储蓄目标。', loginTab: '登录', signupTab: '注册', fullName: '1. 全名', applicantName: '电子邮件地址', birthDate: '2. 出生日期（日 / 月 / 年）', emailAddress: '3. 电子邮件地址', phoneNumber: '4. 电话号码', password: '5. 密码', confirmPassword: '6. 确认密码', showPassword: '显示密码', hidePassword: '隐藏密码', haveAccount: '已有账户？登录', noAccount: '还没有账户？注册', onboardingBudgetTitle: '每月总预算上限', onboardingBudgetDesc: '请用所选货币输入每月支出上限。没有固定上限时可以跳过。', saveBudgetLimit: '保存预算上限', skip: '跳过（稍后设置）',
};

export function getLanguage(): Language {
  try {
    const saved = localStorage.getItem('app_lang');
    if (saved && languageOptions.some((option) => option.code === saved)) return saved as Language;
  } catch {}
  return 'si';
}

export function setLanguage(lang: Language): void {
  try {
    localStorage.setItem('app_lang', lang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang === 'zh' ? 'zh-CN' : lang;
    }
  } catch {}
}
