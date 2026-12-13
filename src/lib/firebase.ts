import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  sendSignInLinkToEmail,
  isSignInWithEmailLink,
  signInWithEmailLink,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  updateProfile,
  EmailAuthProvider,
  linkWithCredential,
  getAdditionalUserInfo,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDocFromServer,
  Firestore,
} from 'firebase/firestore';
import firebaseConfigRaw from '../../firebase-applet-config.json';

const firebaseConfig = firebaseConfigRaw as {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  storageBucket?: string;
  messagingSenderId?: string;
  measurementId?: string;
  oAuthClientId?: string;
  firestoreDatabaseId?: string;
};

// Initialize Firebase app once
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Keep previously read finance records available when the Android app is offline.
// Firestore syncs the persistent cache when the connection returns.
const firestoreSettings = {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
};

export const db: Firestore = (() => {
  try {
    return firebaseConfig.firestoreDatabaseId
      ? initializeFirestore(app, firestoreSettings, firebaseConfig.firestoreDatabaseId)
      : initializeFirestore(app, firestoreSettings);
  } catch (error) {
    // Some restricted browsers disable IndexedDB; keep online use available there.
    console.warn('Persistent Firestore cache is unavailable; using the default cache.', error);
    return firebaseConfig.firestoreDatabaseId
      ? getFirestore(app, firebaseConfig.firestoreDatabaseId)
      : getFirestore(app);
  }
})();

// Initialize Auth
export const auth = getAuth(app);

// Keep normal sign-in limited to identity. Requesting Drive/Sheets scopes here
// triggers Google's unverified-app warning for every user, even those who only
// want to sign in. Spreadsheet access should be requested only from an explicit
// export action after the OAuth app is verified.
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const facebookProvider = new FacebookAuthProvider();
facebookProvider.addScope('email');
facebookProvider.setCustomParameters({ display: 'popup' });

/** Passwordless Firebase sign-in. Firebase emails a secure link, not a numeric OTP. */
export const sendEmailSignInLink = (email: string) => sendSignInLinkToEmail(auth, email, {
  url: `${window.location.origin}${window.location.pathname}`,
  handleCodeInApp: true,
});

export const isEmailSignInLink = () => isSignInWithEmailLink(auth, window.location.href);

export const completeEmailSignInLink = (email: string) =>
  signInWithEmailLink(auth, email, window.location.href);

export const createEmailPasswordUser = async (email: string, password: string, displayName: string) => {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  // Auth account creation is the critical step. A profile-name update must not
  // leave a valid new account stranded on the signup budget screen.
  await updateProfile(credential.user, { displayName }).catch((error) => {
    console.warn('Firebase Auth account created, but display name could not be saved:', error);
  });
  return credential.user;
};

export const signInEmailPasswordUser = (email: string, password: string) =>
  signInWithEmailAndPassword(auth, email, password);

export const reauthenticateCurrentUser = async (password?: string) => {
  const user = auth.currentUser;
  if (!user) throw new Error('No signed-in account is available to unlock this session.');
  const providers = user.providerData.map((provider) => provider.providerId);
  if (providers.includes('password')) {
    if (!password || !user.email) throw new Error('A password is required to unlock this account.');
    return reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  }
  if (providers.includes('google.com')) return reauthenticateWithPopup(user, new GoogleAuthProvider());
  if (providers.includes('facebook.com')) return reauthenticateWithPopup(user, new FacebookAuthProvider());
  throw new Error('This sign-in provider cannot reauthenticate in the current browser.');
};

export const sendFirebasePasswordResetEmail = (email: string) =>
  sendPasswordResetEmail(auth, email, {
    // Firebase's action handler returns users to the live web app. Capacitor's
    // capacitor://localhost origin is not a valid Firebase continue URL.
    url: 'https://hmwallet.web.app/',
    handleCodeInApp: false,
  });

export const setPasswordForCurrentEmailLinkUser = async (email: string, password: string) => {
  if (!auth.currentUser || auth.currentUser.email?.toLowerCase() !== email.toLowerCase()) {
    throw new Error('Verified Firebase email-link session is missing.');
  }
  const credential = EmailAuthProvider.credential(email, password);
  return linkWithCredential(auth.currentUser, credential);
};

// In-memory access token cache (NEVER stored in localStorage or sessionStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;
let isGoogleSignInFlowActive = false;

export const beginGoogleSignInFlow = () => { isGoogleSignInFlowActive = true; };
export const finishGoogleSignInFlow = () => { isGoogleSignInFlowActive = false; };

export const initAuth = (
  onAuthSuccess?: (user: User, token: string | null) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (isGoogleSignInFlowActive) return;
      if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: User; accessToken: string | null; isNewUser: boolean } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, googleProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    cachedAccessToken = credential?.accessToken || null;
    return {
      user: result.user,
      accessToken: cachedAccessToken,
      isNewUser: getAdditionalUserInfo(result)?.isNewUser ?? false,
    };
  } catch (error: any) {
    console.error('Sign in with Google error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const facebookSignIn = async (): Promise<{ user: User; isNewUser: boolean }> => {
  try {
    const result = await signInWithPopup(auth, facebookProvider);
    return {
      user: result.user,
      isNewUser: getAdditionalUserInfo(result)?.isNewUser ?? false,
    };
  } catch (error) {
    console.error('Sign in with Facebook error:', error);
    throw error;
  }
};

export const getCachedAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
};

export const firebaseLogout = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};

// Error logging handler compliant with FirestoreErrorInfo
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Test connection on boot
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase Firestore is offline or still connecting.');
      return false;
    }
    return true;
  }
}
