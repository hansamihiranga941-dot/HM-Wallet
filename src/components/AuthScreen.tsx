import React, { useState } from 'react';
import {
  Lock,
  Mail,
  User,
  Phone,
  Calendar,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  Sun,
  Moon,
  Globe,
  DollarSign,
  SkipForward,
} from 'lucide-react';
import { UserAccount } from '../types/finance.ts';
import { RecurringRule } from '../types/finance.ts';
import {
  getStoredUsers,
  saveStoredUsers,
  setActiveUser,
  getEmptyDefaultAccounts,
  getUserAccounts,
  saveUserAccounts,
  saveUserTransactions,
  saveUserGoals,
  saveUserRecurringRules,
  migrateLocalUserId,
} from '../utils/storage.ts';
import {
  generateId,
  generateSalt,
  hashPassword,
  isValidEmail,
  isValidPhoneNumber,
  validatePassword,
} from '../utils/security.ts';
import { sendSignupToAdminSheet } from '../services/adminSheetWebhook.ts';
import { Language, translations } from '../utils/i18n.ts';
import { getSriLankaDate } from '../utils/finance.ts';
import { nextMonthlySalaryDate } from '../utils/recurringDates.ts';
import { createEmailPasswordUser, sendFirebasePasswordResetEmail, signInEmailPasswordUser } from '../lib/firebase.ts';
import {
  saveUserToFirestore,
  getUserFromFirestore,
  fetchCloudUserData,
  saveWalletDataToFirestore,
} from '../services/firestoreSync.ts';

interface AuthScreenProps {
  onLoginSuccess: (user: UserAccount, accessToken?: string | null) => void;
  lang: Language;
  onToggleLang: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLoginSuccess,
  lang,
  onToggleLang,
  theme,
  onToggleTheme,
}) => {
  const t = translations[lang];

  // Active tab: 'signin' | 'signup'
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');

  // Sign In fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Sign Up fields
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState(''); // YYYY-MM-DD from input[type="date"]
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Feedback states
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Onboarding Budget Modal after Sign Up
  const [pendingSignupUser, setPendingSignupUser] = useState<{
    user: UserAccount;
    password: string;
    formattedBirthDate: string;
  } | null>(null);
  const [onboardingBudgetStr, setOnboardingBudgetStr] = useState('');
  const [salarySetupChoice, setSalarySetupChoice] = useState<'yes' | 'no'>('no');
  const [salaryAmountStr, setSalaryAmountStr] = useState('');
  const [salaryDayStr, setSalaryDayStr] = useState('25');
  const [salaryAccountType, setSalaryAccountType] = useState<'cash' | 'bank'>('bank');
  const [onboardingError, setOnboardingError] = useState('');
  const [isCompletingSignup, setIsCompletingSignup] = useState(false);
  const handleForgotPassword = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    const resetEmail = loginIdentifier.trim().toLowerCase();
    if (!isValidEmail(resetEmail)) {
      setErrorMsg(lang === 'si' ? 'Reset link එක යැවීමට වලංගු Email එකක් ඇතුළත් කරන්න.' : 'Enter a valid email address to request a reset link.');
      return;
    }
    try {
      await sendFirebasePasswordResetEmail(resetEmail);
      setSuccessMsg(lang === 'si'
        ? 'ගිණුමක් තිබේ නම් reset link එක email එකට යවා ඇත. Inbox සහ Spam පරීක්ෂා කරන්න. පැරණි password එක නැවත ලබාගත නොහැක; link එකෙන් අලුත් එකක් සකසන්න.'
        : 'If an account exists for this email, a reset link was sent. Check Inbox and Spam. Old passwords cannot be retrieved; use the link to set a new one.');
    } catch (error) {
      console.error('Password reset link could not be sent:', error);
      setErrorMsg(lang === 'si'
        ? 'Reset email එක යැවිය නොහැකි විය. නැවත උත්සාහ කරන්න; තවමත් ගැටලුවක් නම් 076-1788245 අමතන්න.'
        : 'Could not send the reset email. Please try again. If the problem continues, call 076-1788245.');
    }
  };

  const whatsappSupportUrl = `https://wa.me/94761788245?text=${encodeURIComponent(
    lang === 'si'
      ? 'HM Wallet ගිණුමේ මුරපදය නැවත සකස් කිරීමට උදව් අවශ්‍යයි. මගේ ලියාපදිංචි Email ලිපිනය ලබා දෙන්නම්.'
      : 'I need help resetting my HM Wallet password. I can provide my registered email address.'
  )}`;

  // Format YYYY-MM-DD to DD/MM/YYYY {දිනය/මාසය/අවුරුද්ද}
  const formatBirthDate = (isoDate: string): string => {
    if (!isoDate) return '';
    const parts = isoDate.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`; // DD/MM/YYYY
    }
    return isoDate;
  };

  // Sign In Handler
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const trimmedInput = loginIdentifier.trim().toLowerCase();
    if (!trimmedInput) {
      setErrorMsg(
        lang === 'si'
          ? 'කරුණාකර ඔබගේ Email ලිපිනය ඇතුළත් කරන්න.'
          : 'Please enter your email address.'
      );
      return;
    }

    if (!loginPassword) {
      setErrorMsg(
        lang === 'si'
          ? 'කරුණාකර ඔබගේ මුරපදය (Password) ඇතුළත් කරන්න.'
          : 'Please enter your password.'
      );
      return;
    }

    const users = getStoredUsers();
    // Sign in uses the registered email address and password.
    const existing = users.find((u) => u.user.email.trim().toLowerCase() === trimmedInput);
    try {
      const credential = await signInEmailPasswordUser(trimmedInput, loginPassword);
      const uid = credential.user.uid;
      setSuccessMsg(lang === 'si' ? 'පිවිසුම සාර්ථකයි! දත්ත Cloud එකෙන් ලබාගනිමින් පවතී...' : 'Signed in! Syncing data from cloud...');

      // Directly fetch user cloud data (profile, accounts, transactions, goals)
      let cloudData: Awaited<ReturnType<typeof fetchCloudUserData>>;
      try {
        cloudData = await fetchCloudUserData(uid);
      } catch (cloudError) {
        console.error('Signed in, but cloud data could not be fetched:', cloudError);
        setErrorMsg(lang === 'si'
          ? 'පිවිසුම සාර්ථකයි. නමුත් Cloud දත්ත ලබාගත නොහැකි විය; Internet/Firebase rules පරීක්ෂා කරන්න.'
          : 'Signed in, but cloud data could not be loaded. Check the internet and Firebase rules.');
        cloudData = { profile: null, accounts: [], goals: [], recurringRules: [], transactions: [] };
      }

      let profile: UserAccount = cloudData.profile || existing?.user || {
        id: uid,
        name: credential.user.displayName || trimmedInput.split('@')[0],
        email: trimmedInput,
        registeredAt: credential.user.metadata.creationTime || new Date().toISOString(),
        authProvider: 'firebase-password',
      };
      profile = { ...profile, id: uid, email: trimmedInput, authProvider: 'firebase-password' };

      if (existing && existing.user.id !== uid) migrateLocalUserId(existing.user.id, uid);

      // Hydrate local storage with cloud accounts, transactions, goals, rules
      if (cloudData.accounts && cloudData.accounts.length > 0) {
        saveUserAccounts(uid, cloudData.accounts);
      } else {
        const localAccounts = getUserAccounts(uid);
        if (localAccounts.length === 0) {
          const defaultAccounts = getEmptyDefaultAccounts(uid);
          saveUserAccounts(uid, defaultAccounts);
          void saveWalletDataToFirestore(uid, { accounts: defaultAccounts, goals: [], recurringRules: [] }).catch(() => {});
        }
      }

      if (cloudData.transactions && cloudData.transactions.length > 0) {
        saveUserTransactions(uid, cloudData.transactions);
      }

      if (cloudData.goals && cloudData.goals.length > 0) {
        saveUserGoals(uid, cloudData.goals);
      }

      if (cloudData.recurringRules && cloudData.recurringRules.length > 0) {
        saveUserRecurringRules(uid, cloudData.recurringRules);
      }

      saveStoredUsers(users.filter((entry) => entry.user.email.trim().toLowerCase() !== trimmedInput).concat({ user: profile }));
      await saveUserToFirestore(profile).catch(() => {});
      setActiveUser(profile);
      setTimeout(() => onLoginSuccess(profile!), 300);
      return;
    } catch (error: any) {
      if (!['auth/user-not-found', 'auth/invalid-credential', 'auth/invalid-login-credentials'].includes(error?.code)) {
        setErrorMsg(lang === 'si' ? 'Email හෝ password වැරදියි.' : 'Email or password is incorrect.');
        return;
      }
    }

    if (!existing || existing.user.authProvider === 'firebase-password') {
      setErrorMsg(
        lang === 'si'
          ? 'මෙම Email ලිපිනයට ගිණුමක් හමු නොවීය. කරුණාකර පළමුව ලියාපදිංචි වන්න.'
          : 'No account found with this email. Please sign up first.'
      );
      return;
    }

    const hashedAttempt = await hashPassword(loginPassword, existing.salt || 'default-salt');
    const isValid =
      existing.passwordHash === hashedAttempt ||
      (existing.user.authProvider === 'demo' && loginPassword === 'password123');

    if (!isValid) {
      setErrorMsg(
        lang === 'si'
          ? 'ඇතුළත් කළ මුරපදය (Password) වැරදියි. කරුණාකර නැවත පරීක්ෂා කර බලන්න.'
          : 'Incorrect password. Please verify and try again.'
      );
      return;
    }

    // Move legacy local-only accounts into Firebase Auth after proving the existing password.
    if (existing.user.authProvider !== 'demo') {
      try {
        const firebaseUser = await createEmailPasswordUser(trimmedInput, loginPassword, existing.user.name);
        const migrated = { ...existing.user, id: firebaseUser.uid, authProvider: 'firebase-password' };
        migrateLocalUserId(existing.user.id, firebaseUser.uid);
        saveStoredUsers(users.filter((entry) => entry.user.email.trim().toLowerCase() !== trimmedInput).concat({ user: migrated }));
        await saveUserToFirestore(migrated).catch(() => {});
        setActiveUser(migrated);
        setSuccessMsg(lang === 'si' ? 'ගිණුම ආරක්ෂිත sign-in එකකට යාවත්කාලීන කළා.' : 'Your account was upgraded to secure sign-in.');
        setTimeout(() => onLoginSuccess(migrated), 400);
        return;
      } catch (error: any) {
        setErrorMsg(error?.code === 'auth/email-already-in-use'
          ? (lang === 'si' ? 'මෙම Email එක Firebase හි පවතී. Forgot password link එකෙන් password එක නැවත සකසන්න.' : 'This email already has a Firebase account. Use the forgot password link to reset it.')
          : (lang === 'si' ? 'ගිණුම යාවත්කාලීන කළ නොහැකි විය. නැවත උත්සාහ කරන්න.' : 'Could not upgrade this account. Please try again.'));
        return;
      }
    }

    setActiveUser(existing.user);
    setSuccessMsg(
      lang === 'si' ? 'සාර්ථකව පිවිසෙන ලදී! දත්ත පූරණය වෙමින් පවතී...' : 'Successfully signed in! Loading data...'
    );

    setTimeout(() => {
      onLoginSuccess(existing.user);
    }, 400);
  };

  // Sign Up Handler
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    // 1. Validate Name
    const cleanName = name.trim();
    if (!cleanName) {
      setErrorMsg(lang === 'si' ? 'කරුණාකර සම්පූර්ණ නම ඇතුළත් කරන්න.' : 'Please enter your full name.');
      return;
    }

    // 2. Validate Birth Date
    if (!birthDate) {
      setErrorMsg(
        lang === 'si'
          ? 'කරුණාකර උපන්දිනය (දිනය/මාසය/අවුරුද්ද) තෝරන්න.'
          : 'Please select your date of birth (DD/MM/YYYY).'
      );
      return;
    }

    // 3. Validate Email
    const cleanEmail = email.trim().toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      setErrorMsg(
        lang === 'si'
          ? 'කරුණාකර වලංගු විද්‍යුත් තැපැල් (Email) ලිපිනයක් ඇතුළත් කරන්න (උදා: user@example.com).'
          : 'Please enter a valid email address (e.g. user@example.com).'
      );
      return;
    }

    // 4. Validate Phone Number
    const rawPhone = phoneNumber.replace(/[\s()-]/g, '');
    const cleanPhone = rawPhone.startsWith('+94') ? `0${rawPhone.slice(3)}` : rawPhone.startsWith('94') ? `0${rawPhone.slice(2)}` : rawPhone;
    if (!isValidPhoneNumber(cleanPhone)) {
      setErrorMsg(
        lang === 'si'
          ? 'කරුණාකර වලංගු ශ්‍රී ලාංකික දුරකථන අංකයක් ඇතුළත් කරන්න (උදා: 0771234567).'
          : 'Please enter a valid phone number (e.g., 0771234567).'
      );
      return;
    }

    // Firebase Auth is the authoritative source for duplicate email checks.
    // Do not let stale device-local records prevent users from registering again.

    // 5. Validate Password
    const pwCheck = validatePassword(password);
    if (!pwCheck.valid) {
      setErrorMsg(lang === 'si' ? pwCheck.messageSi : pwCheck.messageEn);
      return;
    }

    // 6. Confirm Password Match
    if (password !== confirmPassword) {
      setErrorMsg(
        lang === 'si' ? 'තහවුරු කළ මුරපදය නොගැළපේ. කරුණාකර සමාන මුරපදයක් ඇතුළත් කරන්න.' : 'Passwords do not match.'
      );
      return;
    }

    const formattedDOB = formatBirthDate(birthDate);

    const newUser: UserAccount = {
      id: generateId('usr'),
      name: cleanName,
      birthDate: formattedDOB,
      email: cleanEmail,
      phoneNumber: cleanPhone,
      registeredAt: new Date().toISOString(),
      monthlyBudgetLimit: 0,
      authProvider: 'password',
    };

    // Open Onboarding Budget prompt so the user can define or skip monthly budget limit
    setPendingSignupUser({
      user: newUser,
      password,
      formattedBirthDate: formattedDOB,
    });
  };

  // Complete Registration with chosen or skipped budget limit
  const handleCompleteRegistration = async (
    budgetLimit: number,
    salary?: { amount: number; day: number; accountType: 'cash' | 'bank' }
  ) => {
    if (!pendingSignupUser || isCompletingSignup) return;
    setIsCompletingSignup(true);

    const { user, password: signupPassword, formattedBirthDate } = pendingSignupUser;
    let finalUser: UserAccount;
    let signupIdToken = '';
    try {
      const firebaseUser = await createEmailPasswordUser(user.email, signupPassword, user.name);
      signupIdToken = await firebaseUser.getIdToken().catch((error) => {
        console.warn('Could not get a Firebase token for the signup notification:', error);
        return '';
      });
      finalUser = { ...user, id: firebaseUser.uid, monthlyBudgetLimit: budgetLimit, authProvider: 'firebase-password' };
      const localMatch = getStoredUsers().find((entry) => entry.user.email.trim().toLowerCase() === user.email);
      if (localMatch && localMatch.user.id !== firebaseUser.uid) {
        // Keep this device's existing balances and transactions when the same
        // email registers again after the Firebase project was corrected.
        migrateLocalUserId(localMatch.user.id, firebaseUser.uid);
      }

      // Start new accounts at zero so a scheduled salary is added to a real zero balance.
      const defaultAccounts = getEmptyDefaultAccounts(firebaseUser.uid);
      saveUserAccounts(firebaseUser.uid, defaultAccounts);

      const salaryRules: RecurringRule[] = salary ? [{
        id: `salary-${firebaseUser.uid}`,
        userId: firebaseUser.uid,
        type: 'income',
        amount: salary.amount,
        category: 'salary',
        description: lang === 'si' ? 'මාසික වැටුප' : 'Monthly salary',
        paymentMethod: salary.accountType === 'cash' ? 'cash' : 'online',
        accountId: `acc-${salary.accountType}-${firebaseUser.uid}`,
        frequency: 'monthly',
        dayOfMonth: salary.day,
        nextDueDate: nextMonthlySalaryDate(getSriLankaDate(), salary.day),
        active: true,
      }] : [];
      saveUserRecurringRules(firebaseUser.uid, salaryRules);

      // Save user profile AND initial accounts to Firestore
      void saveUserToFirestore(finalUser, { accounts: defaultAccounts, goals: [], recurringRules: salaryRules }).catch((error) =>
        console.warn('Profile sync to Firestore failed after account creation:', error)
      );
    } catch (error: any) {
      console.error('Firebase account creation failed:', error);
      setErrorMsg(error?.code === 'auth/email-already-in-use'
        ? (lang === 'si' ? 'මෙම Email එක දැනටමත් භාවිතා වේ. Sign In කරන්න.' : 'This email is already in use. Please sign in.')
        : (lang === 'si' ? 'ගිණුම සෑදිය නොහැකි විය. නැවත උත්සාහ කරන්න.' : 'Could not create your account. Please try again.'));
      setIsCompletingSignup(false);
      return;
    }
    saveStoredUsers(
      getStoredUsers()
        .filter((entry) => entry.user.email.trim().toLowerCase() !== finalUser.email)
        .concat({ user: finalUser })
    );

    setActiveUser(finalUser);

    // Dispatch directly to Hansa's private Google Sheet (hansamihiranga941@gmail.com)
    void sendSignupToAdminSheet({
      idToken: signupIdToken,
      name: finalUser.name,
      birthDate: formattedBirthDate,
      email: finalUser.email,
      phoneNumber: finalUser.phoneNumber,
      registeredDate: finalUser.registeredAt,
      monthlyBudgetLimit: budgetLimit,
      authProvider: 'password',
    }).catch((error) => console.warn('Google Sheet signup delivery failed:', error));

    setPendingSignupUser(null);
    setSuccessMsg(
      lang === 'si'
        ? 'ලියාපදිංචිය සාර්ථකයි! පාලන පුවරුව වෙත පිවිසෙමින් පවතී...'
        : 'Registration successful! Entering dashboard...'
    );
    setIsCompletingSignup(false);

    setTimeout(() => {
      onLoginSuccess(finalUser);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4 selection:bg-indigo-500/30 selection:text-indigo-200 transition-colors">
      {/* Top Utility Controls (Language & Theme Switchers) */}
      <div className="w-full max-w-md flex items-center justify-between mb-4 px-2">
        {/* Language Switcher */}
        <button
          onClick={onToggleLang}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-sm hover:border-indigo-500 transition-all"
        >
          <Globe className="w-3.5 h-3.5 text-indigo-500" />
          <span>{lang === 'si' ? '🇬🇧 English' : '🇱🇰 සිංහල'}</span>
        </button>

        {/* Theme Switcher */}
        <button
          onClick={onToggleTheme}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-sm hover:border-indigo-500 transition-all"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>{t.themeLight}</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-indigo-500" />
              <span>{t.themeDark}</span>
            </>
          )}
        </button>
      </div>

      <div className="w-full max-w-md bg-white dark:bg-slate-900/95 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl transition-all">
        {/* Branding & Title */}
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src="/hm-wallet-logo.jpg"
            alt="HM Wallet logo"
            className="w-24 h-24 rounded-2xl object-contain bg-slate-950 shadow-lg shadow-indigo-500/25 mb-3.5"
          />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {t.appTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t.authSubtitle}
          </p>
        </div>

        {/* 2 Tabs: Sign In | Sign Up */}
        <div className="grid grid-cols-2 gap-1.5 p-1 mb-5 bg-slate-100 dark:bg-slate-950 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              setActiveTab('signin');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`py-2 px-3 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === 'signin'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.loginTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('signup');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className={`py-2 px-3 text-center text-xs font-bold rounded-xl transition-all ${
              activeTab === 'signup'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.signupTab}
          </button>
        </div>

        {/* Error / Success Feedback */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* TAB 1: SIGN IN (Email and Password) */}
        {activeTab === 'signin' && (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.applicantName}
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.password}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPassword(!showLoginPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                  title={showLoginPassword ? t.hidePassword : t.showPassword}
                >
                  {showLoginPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end -mt-2">
              <a href={whatsappSupportUrl} target="_blank" rel="noopener noreferrer" className="min-h-11 px-1 inline-flex items-center text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                {lang === 'si' ? 'මුරපදය අමතකද?' : 'Forgot password?'}
              </a>
            </div>
            <p className="-mt-2 text-center text-[10px] leading-4 text-slate-500 dark:text-slate-400">
              <span>{lang === 'si' ? 'WhatsApp හරහා උදව් ඉල්ලන්න. නැත්නම් ' : 'Need help on WhatsApp? Or '}</span>
              <button type="button" onClick={handleForgotPassword} className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                {lang === 'si' ? 'Email reset link එකක් ගන්න' : 'send a reset email'}
              </button>
              <span>{lang === 'si' ? ' පුළුවන්. පැරණි password එක නැවත ලබාගත නොහැක.' : '. Old passwords cannot be retrieved.'}</span>
            </p>

            <button
              type="submit"
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2"
            >
              <span>{t.loginTab}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* TAB 2: SIGN UP (Exact 6 fields requested by user) */}
        {activeTab === 'signup' && (
          <form onSubmit={handleSignUp} className="space-y-3.5">
            {/* 1. Full Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.fullName}
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder={lang === 'si' ? 'හංස මිහිරංග' : 'Hansa Mihiranga'}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>
            </div>

            {/* 2. Birth Date (Calendar Picker DD/MM/YYYY) */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.birthDate}
                </label>
                {birthDate && (
                  <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400 font-bold">
                    {formatBirthDate(birthDate)}
                  </span>
                )}
              </div>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                <input
                  type="date"
                  lang="en-GB"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  max={new Date().toISOString().slice(0, 10)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 cursor-pointer"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {lang === 'si' ? 'කැලැන්ඩරයෙන් දිනය/මාසය/අවුරුද්ද තෝරන්න' : 'Select Day/Month/Year from calendar'}
              </p>
            </div>

            {/* 3. Email Address */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.emailAddress}
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>
            </div>

            {/* 4. Phone Number */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.phoneNumber}
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  maxLength={12}
                  minLength={10}
                  placeholder="0771234567"
                  value={phoneNumber}
                  onChange={(e) => {
                    const input = e.target.value.replace(/[^\d+]/g, '');
                    const max = input.startsWith('+94') ? 12 : input.startsWith('94') ? 11 : 10;
                    setPhoneNumber(input.slice(0, max));
                  }}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>
            </div>

            {/* 5. Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.password}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showSignupPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPassword(!showSignupPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                  title={showSignupPassword ? t.hidePassword : t.showPassword}
                >
                  {showSignupPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* 6. Confirm Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.confirmPassword}
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1"
                  title={showConfirmPassword ? t.hidePassword : t.showPassword}
                >
                  {showConfirmPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full mt-3 py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2"
            >
              <span>{t.signupTab}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Switch tab helper */}
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-center">
          <button
            type="button"
            onClick={() => {
              setActiveTab(activeTab === 'signin' ? 'signup' : 'signin');
              setErrorMsg('');
              setSuccessMsg('');
            }}
            className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
          >
            {activeTab === 'signin' ? t.noAccount : t.haveAccount}
          </button>
        </div>
      </div>

      {/* ONBOARDING BUDGET LIMIT MODAL (Asked right after Sign Up) */}
      {pendingSignupUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-2xl text-slate-900 dark:text-slate-100 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <DollarSign size={24} />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {t.onboardingBudgetTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {t.onboardingBudgetDesc}
                </p>
              </div>
            </div>

            <div className="pt-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t.budgetLimit} ({lang === 'si' ? 'රු.' : 'LKR'})
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  {lang === 'si' ? 'රු.' : 'LKR'}
                </span>
                <input
                  type="number"
                  min="0"
                  step="500"
                  placeholder={lang === 'si' ? 'සීමාවක් නැත්නම් හිස්ව තබන්න' : 'Leave empty if you have no limit'}
                  value={onboardingBudgetStr}
                  onChange={(e) => setOnboardingBudgetStr(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-base font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <section className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {lang === 'si' ? 'ඔබට මාසික වැටුපක් ලැබෙනවාද?' : 'Do you receive a monthly salary?'}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {lang === 'si' ? 'වැටුපක් නැත්නම් “නැහැ” තෝරන්න හෝ Skip කරන්න.' : 'Choose “No” or skip if you do not receive a salary.'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  aria-pressed={salarySetupChoice === 'yes'}
                  onClick={() => { setSalarySetupChoice('yes'); setOnboardingError(''); }}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${salarySetupChoice === 'yes' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'}`}
                >
                  {lang === 'si' ? 'ඔව්, වැටුපක් ලැබෙනවා' : 'Yes, I receive salary'}
                </button>
                <button
                  type="button"
                  aria-pressed={salarySetupChoice === 'no'}
                  onClick={() => { setSalarySetupChoice('no'); setOnboardingError(''); }}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${salarySetupChoice === 'no' ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'}`}
                >
                  {lang === 'si' ? 'නැහැ / Skip' : 'No salary / Skip'}
                </button>
              </div>

              {salarySetupChoice === 'yes' && (
                <div className="space-y-3 rounded-2xl bg-slate-50 dark:bg-slate-950/70 p-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      {lang === 'si' ? 'මාසික වැටුප' : 'Monthly salary'} ({lang === 'si' ? 'රු.' : 'LKR'})
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="1000000000"
                      step="1000"
                      inputMode="decimal"
                      value={salaryAmountStr}
                      onChange={(e) => { setSalaryAmountStr(e.target.value); setOnboardingError(''); }}
                      className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      placeholder={lang === 'si' ? 'උදා: 75000' : 'Example: 75000'}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      {lang === 'si' ? 'වැටුප ලැබෙන මාසයේ දිනය (1–31)' : 'Payday each month (1–31)'}
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      step="1"
                      inputMode="numeric"
                      value={salaryDayStr}
                      onChange={(e) => { setSalaryDayStr(e.target.value); setOnboardingError(''); }}
                      className="w-full rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-2.5 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      {lang === 'si' ? 'වැටුප එකතු විය යුතු තැන' : 'Add salary to'}
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {(['cash', 'bank'] as const).map((type) => (
                        <button
                          key={type}
                          type="button"
                          aria-pressed={salaryAccountType === type}
                          onClick={() => setSalaryAccountType(type)}
                          className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${salaryAccountType === type ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'}`}
                        >
                          {type === 'cash' ? (lang === 'si' ? 'Cash / මුදල්' : 'Cash') : (lang === 'si' ? 'Bank / බැංකුව' : 'Bank account')}
                        </button>
                      ))}
                    </div>
                  </div>
                  <p className="text-[11px] leading-4 text-slate-500 dark:text-slate-400">
                    {lang === 'si' ? 'නියමිත දවසේ app එක විවෘතව තිබේ නම් එදිනමත්, නැත්නම් ඊළඟ වර app එක විවෘත කළ විටත්, වැටුප තෝරාගත් ශේෂයට ආදායමක් ලෙස එක්වේ. එම දිනය මාසයක නොමැති නම් මාසයේ අවසන් දිනය යොදාගනී.' : 'If the app is open on payday, salary is added that day; otherwise it is added the next time the app opens. If the chosen date does not exist in a month, that month’s final day is used.'}
                  </p>
                </div>
              )}
              {onboardingError && <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">{onboardingError}</p>}
            </section>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const val = parseFloat(onboardingBudgetStr);
                  let salary: { amount: number; day: number; accountType: 'cash' | 'bank' } | undefined;
                  if (salarySetupChoice === 'yes') {
                    const amount = Number(salaryAmountStr);
                    const day = Number(salaryDayStr);
                    if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000000) {
                      setOnboardingError(lang === 'si' ? 'කරුණාකර වලංගු මාසික වැටුප් මුදලක් ඇතුළත් කරන්න.' : 'Enter a valid monthly salary amount.');
                      return;
                    }
                    if (!Number.isInteger(day) || day < 1 || day > 31) {
                      setOnboardingError(lang === 'si' ? 'වැටුප් දිනය 1 සිට 31 දක්වා තෝරන්න.' : 'Choose a payday from 1 to 31.');
                      return;
                    }
                    salary = { amount, day, accountType: salaryAccountType };
                  }
                  setOnboardingError('');
                  handleCompleteRegistration(isNaN(val) ? 0 : Math.max(0, val), salary);
                }}
                disabled={isCompletingSignup}
                className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition-all flex items-center justify-center gap-1.5"
              >
                <span>{isCompletingSignup ? (lang === 'si' ? 'සුරකිමින්...' : 'Saving...') : t.saveBudgetLimit}</span>
                <ArrowRight size={14} />
              </button>
              <button
                type="button"
                onClick={() => handleCompleteRegistration(0)}
                disabled={isCompletingSignup}
                className="py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold transition-all flex items-center justify-center gap-1.5"
              >
                <SkipForward size={14} />
                <span>{t.skip}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
