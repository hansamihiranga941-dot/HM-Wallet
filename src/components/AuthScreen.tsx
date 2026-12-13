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
  Globe,
  DollarSign,
  SkipForward,
} from 'lucide-react';
import { Capacitor } from '@capacitor/core';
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
  getUserGoals,
  getUserRecurringRules,
  migrateLocalUserId,
} from '../utils/storage.ts';
import {
  generateId,
  generateSalt,
  hashPassword,
  isValidEmail,
  validatePassword,
} from '../utils/security.ts';
import { sendSignupToAdminSheet } from '../services/adminSheetWebhook.ts';
import { Language, languageOptions, translations } from '../utils/i18n.ts';
import { getSriLankaDate } from '../utils/finance.ts';
import { getCurrencyForCountry, getCurrencyName, getSupportedCurrencies, setCurrency } from '../utils/currency.ts';
import { nextMonthlySalaryDate } from '../utils/recurringDates.ts';
import { isAppleMobileDevice } from '../utils/device.ts';
import { isValidInternationalPhone, normalizeInternationalPhone, PHONE_COUNTRIES } from '../utils/phoneCountries.ts';
import { createEmailPasswordUser, sendFirebasePasswordResetEmail, signInEmailPasswordUser, googleSignIn, beginGoogleSignInFlow, finishGoogleSignInFlow } from '../lib/firebase.ts';
import {
  saveUserToFirestore,
  saveWalletDataToFirestore,
  fetchCloudUserData,
} from '../services/firestoreSync.ts';

interface AuthScreenProps {
  onLoginSuccess: (user: UserAccount, accessToken?: string | null) => void;
  lang: Language;
  onToggleLang: () => void;
  onChangeLanguage: (language: Language) => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onLoginSuccess,
  lang,
  onToggleLang,
  onChangeLanguage,
}) => {
  const t = translations[lang];

  // Active tab: 'signin' | 'signup'
  const [activeTab, setActiveTab] = useState<'signin' | 'signup'>('signin');

  // Sign In fields
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [socialLoading, setSocialLoading] = useState<'google' | null>(null);

  // Sign Up fields
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState(''); // YYYY-MM-DD from input[type="date"]
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneCountryIso, setPhoneCountryIso] = useState('LK');
  const [customPhoneDialCode, setCustomPhoneDialCode] = useState('');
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
    password?: string;
    formattedBirthDate: string;
    authProvider?: 'password' | 'google';
    idToken?: string;
    accessToken?: string | null;
  } | null>(null);
  const [pendingGoogleProfile, setPendingGoogleProfile] = useState<{ user: UserAccount; accessToken: string | null; idToken: string } | null>(null);
  const [googleProfileName, setGoogleProfileName] = useState('');
  const [googleBirthDate, setGoogleBirthDate] = useState('');
  const [googlePhoneNumber, setGooglePhoneNumber] = useState('');
  const [googleProfileError, setGoogleProfileError] = useState('');
  const [onboardingBudgetStr, setOnboardingBudgetStr] = useState('');
  const [onboardingCurrency, setOnboardingCurrency] = useState('LKR');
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

  const handleGoogleSignIn = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setSocialLoading('google');
    beginGoogleSignInFlow();
    let waitingForSetup = false;
    try {
      const result = await googleSignIn();
      if (!result) throw new Error('Social sign-in was cancelled.');
      const socialUser = result.user;
      const accessToken = result.accessToken || null;
      const emailAddress = socialUser.email?.trim().toLowerCase();
      if (!emailAddress) throw new Error('email-required');

      const users = getStoredUsers();
      const existing = users.find((entry) => entry.user.email.trim().toLowerCase() === emailAddress);
      if (existing && existing.user.id !== socialUser.uid) migrateLocalUserId(existing.user.id, socialUser.uid);

      const profile: UserAccount = {
        ...(existing?.user || {} as UserAccount),
        id: socialUser.uid,
        name: socialUser.displayName || existing?.user.name || emailAddress.split('@')[0],
        email: emailAddress,
        registeredAt: existing?.user.registeredAt || socialUser.metadata.creationTime || new Date().toISOString(),
        authProvider: 'google',
        ...(socialUser.photoURL ? { photoDataUrl: socialUser.photoURL } : {}),
      };
      const cloudData = await fetchCloudUserData(socialUser.uid).catch(() => null);
      const savedProfile = cloudData?.profile;
      const mergedProfile = { ...profile, ...(savedProfile || {}), id: socialUser.uid, email: emailAddress, authProvider: 'google' as const };
      // A brand-new Firebase Google account must complete the same profile and
      // preferences setup even if this browser has an older local profile.
      const needsGoogleSignupSetup = result.isNewUser
        || !savedProfile
        || !mergedProfile.birthDate
        || !mergedProfile.phoneNumber;
      if (needsGoogleSignupSetup) {
        waitingForSetup = true;
        setPendingGoogleProfile({ user: mergedProfile, accessToken, idToken: await socialUser.getIdToken() });
        setGoogleProfileName(mergedProfile.name || socialUser.displayName || '');
        setGoogleBirthDate('');
        setGooglePhoneNumber('');
        setGoogleProfileError('');
        return;
      }

      if (!savedProfile) {
        const existingAccounts = getUserAccounts(socialUser.uid);
        const initialAccounts = existingAccounts.length ? existingAccounts : getEmptyDefaultAccounts(socialUser.uid);
        if (!existingAccounts.length) saveUserAccounts(socialUser.uid, initialAccounts);
        await saveUserToFirestore(mergedProfile, {
          accounts: initialAccounts,
          goals: getUserGoals(result.user.uid),
          recurringRules: getUserRecurringRules(result.user.uid),
        });
      }

      saveStoredUsers(users.filter((entry) => entry.user.email.trim().toLowerCase() !== emailAddress).concat({ user: mergedProfile }));
      setActiveUser(mergedProfile);
      setSuccessMsg(lang === 'si' ? 'සාර්ථකව පිවිසුණා. ඔබේ දත්ත sync කරමින් පවතී.' : 'Signed in. Syncing your data.');
      finishGoogleSignInFlow();
      onLoginSuccess(mergedProfile, accessToken);
    } catch (error: any) {
      console.error('Google sign-in failed:', error);
      if (error?.message === 'email-required') {
        setErrorMsg(lang === 'si' ? 'මෙම ගිණුමෙන් Email ලිපිනය ලබාගත නොහැක. Email/password පිවිසුම භාවිත කරන්න.' : 'This account did not provide an email address. Please use email and password sign-in.');
      } else if (error?.code === 'auth/operation-not-allowed' || error?.code === 'auth/configuration-not-found') {
        setErrorMsg(lang === 'si'
          ? 'Google පිවිසුම Firebase Console හි සක්‍රිය කළ යුතුයි.'
          : 'Google sign-in must be enabled in Firebase Console.');
      } else if (error?.code === 'auth/unauthorized-domain') {
        setErrorMsg(lang === 'si' ? `මෙම වෙබ් ලිපිනය Firebase Authentication > Settings > Authorized domains තුළ එක් කරන්න: ${window.location.hostname}` : `Add ${window.location.hostname} under Firebase Authentication > Settings > Authorized domains.`);
      } else if (error?.code === 'auth/popup-blocked' || error?.code === 'auth/web-storage-unsupported') {
        setErrorMsg(lang === 'si' ? 'Browser popup හෝ sign-in storage අවහිර කර ඇත. Browser අවසර සකසා නැවත උත්සාහ කරන්න.' : 'The browser blocked the sign-in popup or OAuth storage. Allow it and try again.');
      } else if (error?.code === 'auth/account-exists-with-different-credential') {
        setErrorMsg(lang === 'si' ? 'මෙම Email එකට වෙනත් පිවිසුම් ක්‍රමයක් තිබේ. මුල් ක්‍රමය භාවිත කරන්න.' : 'This email already uses another sign-in method. Use the original method.');
      } else {
        const code = typeof error?.code === 'string' ? ` (${error.code})` : '';
        setErrorMsg(lang === 'si' ? `Google ගිණුමෙන් පිවිසිය නොහැකි විය. Firebase provider/domain සැකසුම් පරීක්ෂා කරන්න${code}.` : `Could not sign in with Google. Check Firebase provider/domain settings${code}.`);
      }
    } finally {
      if (!waitingForSetup) finishGoogleSignInFlow();
      setSocialLoading(null);
    }
  };

  const continueGoogleProfileSetup = () => {
    if (!pendingGoogleProfile) return;
    const cleanName = googleProfileName.trim();
    const dial = PHONE_COUNTRIES.find((country) => country.iso === phoneCountryIso)?.dialCode || '+94';
    const cleanPhone = normalizeInternationalPhone(dial, googlePhoneNumber);
    if (!cleanName || !googleBirthDate || !isValidInternationalPhone(cleanPhone)) {
      setGoogleProfileError(lang === 'si' ? 'සම්පූර්ණ නම, උපන්දිනය සහ වලංගු දුරකථන අංකයක් ඇතුළත් කරන්න.' : 'Enter your full name, date of birth, and a valid phone number.');
      return;
    }
    const formattedBirthDate = formatBirthDate(googleBirthDate);
    const updatedUser = { ...pendingGoogleProfile.user, name: cleanName, birthDate: formattedBirthDate, phoneNumber: cleanPhone, authProvider: 'google' as const };
    setName(cleanName);
    setPendingSignupUser({ user: updatedUser, formattedBirthDate, authProvider: 'google', idToken: pendingGoogleProfile.idToken, accessToken: pendingGoogleProfile.accessToken });
    setPendingGoogleProfile(null);
    setOnboardingCurrency(getCurrencyForCountry(phoneCountryIso) || 'LKR');
    setOnboardingBudgetStr('');
    setSalarySetupChoice('no');
  };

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
      setSuccessMsg(lang === 'si' ? 'පිවිසුම සාර්ථකයි! Cloud sync සම්බන්ධ කරමින් පවතී...' : 'Signed in! Connecting cloud sync...');

      // Keep local data immediately available. The app's Firestore listeners
      // perform the single initial cloud read and then deliver changed records.
      let profile: UserAccount = existing?.user || {
        id: uid,
        name: credential.user.displayName || trimmedInput.split('@')[0],
        email: trimmedInput,
        registeredAt: credential.user.metadata.creationTime || new Date().toISOString(),
        authProvider: 'firebase-password',
      };
      profile = { ...profile, id: uid, email: trimmedInput, authProvider: 'firebase-password' };

      if (existing && existing.user.id !== uid) migrateLocalUserId(existing.user.id, uid);

      saveStoredUsers(users.filter((entry) => entry.user.email.trim().toLowerCase() !== trimmedInput).concat({ user: profile }));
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
    const isValid = existing.passwordHash === hashedAttempt;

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
    const selectedPhoneCountry = PHONE_COUNTRIES.find((country) => country.iso === phoneCountryIso) || PHONE_COUNTRIES[0];
    const dialCode = phoneCountryIso === 'OTHER' ? (customPhoneDialCode.startsWith('+') ? customPhoneDialCode : `+${customPhoneDialCode}`) : selectedPhoneCountry.dialCode;
    const cleanPhone = normalizeInternationalPhone(dialCode, phoneNumber);
    if (!isValidInternationalPhone(cleanPhone)) {
      setErrorMsg(
        lang === 'si'
          ? 'රටේ කේතය තෝරා වලංගු දුරකථන අංකයක් ඇතුළත් කරන්න.'
          : 'Choose a country code and enter a valid phone number.'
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

    const { user, password: signupPassword, formattedBirthDate, authProvider, idToken: googleIdToken, accessToken: googleAccessToken } = pendingSignupUser;
    let finalUser: UserAccount;
    let signupIdToken = '';
    try {
      const firebaseUser = authProvider === 'google' ? null : await createEmailPasswordUser(user.email, signupPassword || '', user.name);
      signupIdToken = googleIdToken || await firebaseUser!.getIdToken().catch((error) => {
        console.warn('Could not get a Firebase token for the signup notification:', error);
        return '';
      });
      finalUser = { ...user, id: firebaseUser?.uid || user.id, monthlyBudgetLimit: budgetLimit, language: lang, currency: onboardingCurrency, authProvider: authProvider === 'google' ? 'google' : 'firebase-password' };
      setCurrency(onboardingCurrency);
      const localMatch = getStoredUsers().find((entry) => entry.user.email.trim().toLowerCase() === user.email);
      if (firebaseUser && localMatch && localMatch.user.id !== firebaseUser.uid) {
        // Keep this device's existing balances and transactions when the same
        // email registers again after the Firebase project was corrected.
        migrateLocalUserId(localMatch.user.id, firebaseUser.uid);
      }

      // Start new accounts at zero so a scheduled salary is added to a real zero balance.
      const defaultAccounts = authProvider === 'google' && getUserAccounts(finalUser.id).length ? getUserAccounts(finalUser.id) : getEmptyDefaultAccounts(finalUser.id);
      if (!getUserAccounts(finalUser.id).length) saveUserAccounts(finalUser.id, defaultAccounts);

      const salaryRules: RecurringRule[] = salary ? [{
        id: `salary-${finalUser.id}`,
        userId: finalUser.id,
        type: 'income',
        amount: salary.amount,
        category: 'salary',
        description: lang === 'si' ? 'මාසික වැටුප' : 'Monthly salary',
        paymentMethod: salary.accountType === 'cash' ? 'cash' : 'online',
        accountId: `acc-${salary.accountType}-${finalUser.id}`,
        frequency: 'monthly',
        dayOfMonth: salary.day,
        nextDueDate: nextMonthlySalaryDate(getSriLankaDate(), salary.day),
        active: true,
      }] : [];
      saveUserRecurringRules(finalUser.id, salaryRules);

      // Save user profile AND initial accounts to Firestore
      await saveUserToFirestore(finalUser, { accounts: defaultAccounts, goals: getUserGoals(finalUser.id), recurringRules: salaryRules.length ? salaryRules : getUserRecurringRules(finalUser.id) });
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
    await sendSignupToAdminSheet({
      idToken: signupIdToken,
      name: finalUser.name,
      birthDate: formattedBirthDate,
      email: finalUser.email,
      phoneNumber: finalUser.phoneNumber,
      registeredDate: finalUser.registeredAt,
      monthlyBudgetLimit: budgetLimit,
      authProvider: authProvider === 'google' ? 'google' : 'password',
    }).catch((error) => console.warn('Google Sheet signup delivery failed:', error));

    setPendingSignupUser(null);
    setSuccessMsg(
      lang === 'si'
        ? 'ලියාපදිංචිය සාර්ථකයි! පාලන පුවරුව වෙත පිවිසෙමින් පවතී...'
        : 'Registration successful! Entering dashboard...'
    );
    setIsCompletingSignup(false);
    if (authProvider === 'google') finishGoogleSignInFlow();

    setTimeout(() => {
      onLoginSuccess(finalUser, authProvider === 'google' ? googleAccessToken : null);
    }, 500);
  };

  return (
    <div className="hm-auth-scene relative min-h-dvh overflow-x-hidden overflow-y-auto bg-slate-50 dark:bg-slate-950 flex flex-col justify-center items-center p-4 sm:p-6 selection:bg-indigo-500/30 selection:text-indigo-200 transition-colors">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="hm-auth-glow hm-auth-glow-a" />
        <div className="hm-auth-glow hm-auth-glow-b" />
        <div className="hm-auth-grid" />
      </div>
      <div className="relative z-10 w-full max-w-6xl">
      {/* Top Utility Controls (Language & Theme Switchers) */}
      <div className="w-full flex items-center justify-between mb-4 px-1 sm:px-2">
        {/* Language Switcher */}
        <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-sm">
          <Globe className="w-3.5 h-3.5 text-indigo-500" />
          <select aria-label={lang === 'si' ? 'භාෂාව තෝරන්න' : 'Choose language'} value={lang} onChange={(event) => onChangeLanguage(event.target.value as Language)} className="max-w-36 bg-transparent outline-none">
            {languageOptions.map((option) => <option key={option.code} value={option.code}>{option.flag} {option.nativeName}</option>)}
          </select>
        </label>

      </div>

      <div className="grid md:grid-cols-[0.9fr_1.1fr] items-center gap-7 lg:gap-12">
      <section className="hidden md:block text-center md:text-left px-3 lg:px-8" aria-label="HM Wallet introduction">
        <div className="hm-wallet-stage mx-auto md:mx-0 mb-9">
          <div className="hm-wallet-orbit hm-wallet-orbit-one" />
          <div className="hm-wallet-orbit hm-wallet-orbit-two" />
          <div className="hm-wallet-platform" />
          <div className="hm-wallet-logo-card">
            <img src="/hm-wallet-logo.jpg" alt="HM Wallet" className="h-full w-full rounded-[1.65rem] object-cover" />
          </div>
          <div className="hm-wallet-light hm-wallet-light-one" />
          <div className="hm-wallet-light hm-wallet-light-two" />
        </div>
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.28em] text-indigo-500 dark:text-cyan-300">HM NEXA · PERSONAL FINANCE</p>
        <h2 className="text-4xl lg:text-5xl font-black leading-tight tracking-tight text-slate-900 dark:text-white">
          {lang === 'si' ? <>ඔබේ මුදල්.<br /><span className="bg-gradient-to-r from-fuchsia-500 via-indigo-500 to-cyan-400 bg-clip-text text-transparent">ඔබේ පාලනය.</span></> : <>Your money.<br /><span className="bg-gradient-to-r from-fuchsia-500 via-indigo-500 to-cyan-400 bg-clip-text text-transparent">Your control.</span></>}
        </h2>
        <p className="mt-4 max-w-md text-sm leading-7 text-slate-600 dark:text-slate-300">
          {lang === 'si' ? 'ආදායම්, වියදම් සහ ඉතුරුම් එකම තැනකින් පහසුවෙන් කළමනාකරණය කරන්න.' : 'Manage income, expenses, and savings together in one clear, easy-to-use place.'}
        </p>
        <div className="mt-7 flex flex-wrap justify-center md:justify-start gap-2">
          {[lang === 'si' ? 'සජීවී දත්ත සමමුහුර්තය' : 'Live data sync', lang === 'si' ? 'සිංහල · English' : 'Sinhala · English', lang === 'si' ? 'ඔබේම අයවැය' : 'Your own budget'].map((item) => (
            <span key={item} className="rounded-full border border-slate-200/80 bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-slate-600 shadow-sm backdrop-blur dark:border-white/10 dark:bg-white/5 dark:text-slate-300">{item}</span>
          ))}
        </div>
      </section>

      <div className="w-full max-w-xl mx-auto bg-white/90 dark:bg-slate-900/80 border border-slate-200/80 dark:border-white/10 rounded-[2rem] p-5 sm:p-8 lg:p-9 shadow-[0_28px_90px_-35px_rgba(79,70,229,0.32)] backdrop-blur-2xl transition-all">
        {/* Branding & Title */}
        <div className="flex flex-col items-center text-center mb-6">
          <img
            src="/hm-wallet-logo.jpg"
            alt="HM Wallet logo"
            className="hm-auth-logo w-24 h-24 rounded-[1.4rem] object-contain bg-slate-950 shadow-lg shadow-indigo-500/25 mb-3.5"
          />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            {t.appTitle}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {t.authSubtitle}
          </p>
        </div>

        {!Capacitor.isNativePlatform() && isAppleMobileDevice() && (
          <div className="mb-5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 p-3 text-center text-xs text-slate-700 dark:text-slate-200">
            <div className="font-bold">{lang === 'si' ? 'iPhone / iPad සඳහා HM Wallet එක්කරගන්න' : 'Add HM Wallet on iPhone / iPad'}</div>
            <p className="mt-1">{lang === 'si' ? 'Safari වලින් මෙම වෙබ් අඩවිය විවෘත කර Share බොත්තම තට්ටු කර “Add to Home Screen” තෝරන්න.' : 'Open this website in Safari, tap Share, then choose “Add to Home Screen”.'}</p>
          </div>
        )}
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
          <>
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
              <button type="button" onClick={handleForgotPassword} className="min-h-11 px-1 inline-flex items-center text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
                {lang === 'si' ? 'Email reset link එකක් ගන්න' : 'Get an email reset link'}
              </button>
            </div>

            <button
              type="submit"
              className="w-full mt-2 py-3 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold text-sm shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2"
            >
              <span>{t.loginTab}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-3 text-[10px] font-medium text-slate-400"><span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" /><span>{lang === 'si' ? 'නැතිනම්' : 'OR CONTINUE WITH'}</span><span className="h-px flex-1 bg-slate-200 dark:bg-slate-800" /></div>
            <div className="grid grid-cols-1 gap-2">
              <button type="button" disabled={Boolean(socialLoading)} onClick={() => void handleGoogleSignIn()} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:hover:bg-slate-800">
                <span className="mr-2 font-black text-blue-500">G</span>{socialLoading === 'google' ? (lang === 'si' ? 'සම්බන්ධ වෙමින්…' : 'Connecting…') : 'Google'}
              </button>
            </div>
          </div>
          </>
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
              <div className="relative flex overflow-hidden rounded-xl border border-slate-200 bg-slate-50 transition focus-within:ring-2 focus-within:ring-indigo-500/50 dark:border-slate-800 dark:bg-slate-950/70">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-500" />
                <select
                  aria-label={lang === 'si' ? 'රට සහ දුරකථන කේතය' : 'Country and calling code'}
                  value={phoneCountryIso}
                  onChange={(e) => {
                    const countryIso = e.target.value;
                    setPhoneCountryIso(countryIso);
                    const suggestedCurrency = getCurrencyForCountry(countryIso);
                    if (suggestedCurrency) setOnboardingCurrency(suggestedCurrency);
                  }}
                  className={`${phoneCountryIso === 'OTHER' ? 'w-[53%]' : 'w-[58%]'} min-w-0 appearance-none border-r border-slate-200 bg-transparent py-2 pl-10 pr-1 text-[10px] font-semibold text-slate-800 outline-none dark:border-slate-800 dark:text-slate-200 sm:text-xs`}
                >
                  {PHONE_COUNTRIES.map((country) => <option key={country.iso} value={country.iso} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">{country.flag} {country.name} ({country.dialCode})</option>)}
                  <option value="OTHER" className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white">🌐 {lang === 'si' ? 'වෙනත් රටක්' : 'Other country'}</option>
                </select>
                <span aria-hidden="true" className="pointer-events-none absolute left-[2.55rem] top-1/2 -translate-y-1/2 text-sm">{PHONE_COUNTRIES.find((country) => country.iso === phoneCountryIso)?.flag || '🌐'}</span>
                {phoneCountryIso === 'OTHER' && (
                  <input
                    type="text"
                    inputMode="tel"
                    aria-label={lang === 'si' ? 'රටේ ඇමතුම් කේතය' : 'Country calling code'}
                    placeholder="+999"
                    value={customPhoneDialCode}
                    onChange={(e) => setCustomPhoneDialCode(e.target.value.replace(/[^\d+]/g, '').slice(0, 5))}
                    className="w-[22%] min-w-0 border-r border-slate-200 bg-transparent px-2 text-sm text-slate-900 outline-none dark:border-slate-800 dark:text-white"
                  />
                )}
                <input
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  maxLength={15}
                  minLength={7}
                  aria-label={lang === 'si' ? 'දුරකථන අංකය' : 'Phone number'}
                  placeholder={lang === 'si' ? 'දුරකථන අංකය' : 'Phone number'}
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value.replace(/\D/g, '').slice(0, 14));
                  }}
                  className="w-full min-w-0 bg-transparent px-3 py-2 text-sm tracking-wide text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
                />
              </div>
              <p className="mt-1 text-[10px] text-slate-400">{lang === 'si' ? 'තෝරාගත් රටේ කේතය සමඟ අංකය සුරැකේ.' : 'Saved with the selected country calling code.'}</p>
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
      </div>
      </div>

      {pendingGoogleProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-labelledby="google-profile-title">
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-white">
            <div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-indigo-500/10 text-indigo-500"><User size={22} /></div><div><h2 id="google-profile-title" className="font-bold">{lang === 'si' ? 'ඔබේ ලියාපදිංචිය සම්පූර්ණ කරන්න' : 'Complete your registration'}</h2><p className="text-xs text-slate-500">{lang === 'si' ? 'Google ගිණුමෙන් පසු අවශ්‍ය විස්තර ඇතුළත් කරන්න.' : 'Add the details needed after Google sign-in.'}</p></div></div>
            <label className="block text-xs font-semibold">{t.fullName}<input autoComplete="name" value={googleProfileName} onChange={(e) => setGoogleProfileName(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm dark:border-slate-700 dark:bg-slate-950" /></label>
            <label className="block text-xs font-semibold">{t.birthDate}<input type="date" value={googleBirthDate} onChange={(e) => setGoogleBirthDate(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm dark:border-slate-700 dark:bg-slate-950" /></label>
            <label className="block text-xs font-semibold">{t.phoneNumber}<div className="mt-1.5 flex gap-2"><select aria-label={lang === 'si' ? 'රටේ කේතය' : 'Country calling code'} value={phoneCountryIso} onChange={(e) => setPhoneCountryIso(e.target.value)} className="max-w-[45%] rounded-xl border border-slate-200 bg-slate-50 px-2 text-xs dark:border-slate-700 dark:bg-slate-950">{PHONE_COUNTRIES.map((country) => <option key={country.iso} value={country.iso}>{country.flag} {country.name} ({country.dialCode})</option>)}</select><input type="tel" autoComplete="tel-national" inputMode="tel" value={googlePhoneNumber} onChange={(e) => setGooglePhoneNumber(e.target.value)} className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm dark:border-slate-700 dark:bg-slate-950" /></div></label>
            {googleProfileError && <p role="alert" className="text-xs text-rose-600">{googleProfileError}</p>}
            <button type="button" onClick={continueGoogleProfileSetup} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white">{lang === 'si' ? 'ඊළඟට' : 'Continue'}<ArrowRight size={16} /></button>
          </div>
        </div>
      )}

      {/* ONBOARDING BUDGET LIMIT MODAL (Asked right after Sign Up) */}
      {pendingSignupUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-7 shadow-2xl text-slate-900 dark:text-slate-100 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <DollarSign size={24} />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {lang === 'si' ? 'ලියාපදිංචි සැකසුම්' : 'Sign-up preferences'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {lang === 'si'
                    ? 'ඔබගේ මාසික ආදායම සහ වියදම් සීමාව තෝරාගත් මුදල් ඒකකයෙන් සකසන්න. අවශ්‍ය නැති පියවර මඟහැරිය හැක.'
                    : 'Set your monthly income and spending limit in the selected currency. Skip any step you do not need.'}
                </p>
              </div>
            </div>

            <div className="order-1 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {lang === 'si' ? '1. භාෂාව' : '1. Language'}
                <select value={lang} onChange={(e) => onChangeLanguage(e.target.value as Language)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950">
                  {languageOptions.map((option) => <option key={option.code} value={option.code}>{`${option.code === lang ? '✓ ' : ''}${option.flag} ${option.nativeName}`}</option>)}
                </select>
              </label>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {lang === 'si' ? '2. මුදල් ඒකකය' : '2. Currency'}
                <select value={onboardingCurrency} onChange={(e) => setOnboardingCurrency(e.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950">
                  {getSupportedCurrencies().map((code) => <option key={code} value={code}>{`${code === onboardingCurrency ? '✓ ' : ''}${code} · ${getCurrencyName(code, lang === 'si' ? 'si' : 'en')}`}</option>)}
                </select>
                <span className="mt-1 block text-[10px] font-normal text-slate-500">{lang === 'si' ? 'මුදල් අගයන් ස්වයංක්‍රීයව පරිවර්තනය නොවේ.' : 'Amounts are not converted automatically.'}</span>
              </label>
            </div>
            <div className="order-4 pt-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {lang === 'si' ? '4. මාසික වියදම් සීමාව' : '4. Monthly expense limit'} ({onboardingCurrency})
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                  {onboardingCurrency}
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

            <section className="order-3 border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3">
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
                      {lang === 'si' ? '3. මාසික ආදායම / වැටුප' : '3. Monthly income / salary'} ({onboardingCurrency})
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
              {onboardingError && <p role="alert" className="order-5 text-xs font-medium text-rose-600 dark:text-rose-400">{onboardingError}</p>}
            </section>

            <div className="order-6 flex flex-col sm:flex-row gap-2 pt-2">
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
