import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  getDocs,
  getDoc,
  onSnapshot,
  query,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { Account, RegisteredUserRecord, RecurringRule, SavingsGoal, Transaction, UserAccount } from '../types/finance.ts';

/**
 * Sanitizes any object before saving to Firestore.
 * Strips all `undefined` fields recursively so Firestore never throws
 * "Unsupported field value: undefined".
 */
export function sanitizeForFirestore<T extends Record<string, any>>(obj: T): Record<string, any> {
  const clean: Record<string, any> = {};
  for (const key of Object.keys(obj)) {
    const val = obj[key];
    if (val !== undefined) {
      if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
        clean[key] = sanitizeForFirestore(val);
      } else if (Array.isArray(val)) {
        clean[key] = val.map((item) =>
          item !== null && typeof item === 'object' ? sanitizeForFirestore(item) : item
        );
      } else {
        clean[key] = val;
      }
    }
  }
  return clean;
}

export interface SyncedWalletData {
  user: UserAccount | null;
  accounts?: Account[];
  goals?: SavingsGoal[];
  recurringRules?: RecurringRule[];
  fromCache: boolean;
}

/**
 * Saves user profile into Firestore.
 */
export async function saveUserToFirestore(
  user: UserAccount,
  additionalData?: { accounts?: Account[]; goals?: SavingsGoal[]; recurringRules?: RecurringRule[] }
): Promise<void> {
  const path = `users/${user.id}`;
  try {
    const userDocRef = doc(db, 'users', user.id);
    const payload = sanitizeForFirestore({
      id: user.id,
      name: user.name,
      email: user.email,
      birthDate: user.birthDate || '',
      phoneNumber: user.phoneNumber || '',
      age: user.age ?? null,
      photoDataUrl: user.photoDataUrl || '',
      registeredAt: user.registeredAt,
      monthlyBudgetLimit: user.monthlyBudgetLimit ?? 0,
      monthlyIncomeLimit: user.monthlyIncomeLimit ?? 0,
      categoryBudgets: user.categoryBudgets || {},
      currency: user.currency || 'LKR',
      language: user.language || 'si',
      theme: user.theme || 'dark',
      timeZone: user.timeZone || 'Asia/Colombo',
      reminderEnabled: user.reminderEnabled ?? false,
      reminderTime: user.reminderTime || '18:00',
      googleSheetId: user.googleSheetId || '',
      googleSheetUrl: user.googleSheetUrl || '',
      ...(additionalData?.accounts ? { accounts: additionalData.accounts } : {}),
      ...(additionalData?.goals ? { goals: additionalData.goals } : {}),
      ...(additionalData?.recurringRules ? { recurringRules: additionalData.recurringRules } : {}),
    });
    await setDoc(userDocRef, payload, { merge: true });
  } catch (error) {
    console.error('Error saving user to Firestore:', error);
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/** Save data shared by the signed-in user across web and Android devices. */
export async function saveWalletDataToFirestore(
  userId: string,
  data: { accounts: Account[]; goals: SavingsGoal[]; recurringRules: RecurringRule[] }
): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    const cleanData = sanitizeForFirestore(data);
    await setDoc(userRef, cleanData, { merge: true });
  } catch (error) {
    console.error('Error saving wallet data to Firestore:', error);
    handleFirestoreError(error, OperationType.WRITE, `users/${userId}`);
  }
}

/**
 * Directly fetches all user cloud data (profile, accounts, goals, recurring rules, and transactions).
 * Essential for instantaneous synchronization when logging in from phone or mobile APK.
 */
export async function fetchCloudUserData(userId: string): Promise<{
  profile: UserAccount | null;
  accounts: Account[];
  goals: SavingsGoal[];
  recurringRules: RecurringRule[];
  transactions: Transaction[];
}> {
  try {
    const userSnap = await getDoc(doc(db, 'users', userId));
    let profile: UserAccount | null = null;
    let accounts: Account[] = [];
    let goals: SavingsGoal[] = [];
    let recurringRules: RecurringRule[] = [];

    if (userSnap.exists()) {
      const data = userSnap.data();
      profile = data as UserAccount;
      if (Array.isArray(data.accounts)) accounts = data.accounts as Account[];
      if (Array.isArray(data.goals)) goals = data.goals as SavingsGoal[];
      if (Array.isArray(data.recurringRules)) recurringRules = data.recurringRules as RecurringRule[];
    }

    const txSnap = await getDocs(collection(db, 'users', userId, 'transactions'));
    const transactions: Transaction[] = [];
    txSnap.forEach((docSnap) => {
      transactions.push(docSnap.data() as Transaction);
    });

    transactions.sort((a, b) => {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return (b.createdAt || 0) - (a.createdAt || 0);
    });

    return { profile, accounts, goals, recurringRules, transactions };
  } catch (error) {
    console.warn('Direct fetch from Firestore encountered an error:', error);
    throw error;
  }
}

/** Listen for profile and wallet updates made on another device. */
export function subscribeToWalletData(
  userId: string,
  onData: (data: SyncedWalletData) => void,
  onError?: (error: Error) => void
): () => void {
  return onSnapshot(
    doc(db, 'users', userId),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (!snapshot.exists()) return;
      const data = snapshot.data();
      onData({
        user: data as UserAccount,
        accounts: Array.isArray(data.accounts) ? (data.accounts as Account[]) : undefined,
        goals: Array.isArray(data.goals) ? (data.goals as SavingsGoal[]) : undefined,
        recurringRules: Array.isArray(data.recurringRules) ? (data.recurringRules as RecurringRule[]) : undefined,
        fromCache: snapshot.metadata.fromCache,
      });
    },
    (error) => {
      console.error('Firestore wallet listener failed:', error);
      onError?.(error);
    }
  );
}

export async function getUserFromFirestore(userId: string): Promise<UserAccount | null> {
  try {
    const snapshot = await getDoc(doc(db, 'users', userId));
    return snapshot.exists() ? (snapshot.data() as UserAccount) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${userId}`);
    return null;
  }
}

/**
 * Subscribes to real-time transactions for the current user in Firestore.
 */
export function subscribeToUserTransactions(
  userId: string,
  onData: (transactions: Transaction[], fromCache: boolean) => void,
  onError?: (error: Error) => void
): () => void {
  const path = `users/${userId}/transactions`;
  const q = query(collection(db, 'users', userId, 'transactions'));

  return onSnapshot(
    q,
    { includeMetadataChanges: true },
    (snapshot) => {
      const items: Transaction[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as Transaction);
      });
      // Sort newest first
      items.sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
      onData(items, snapshot.metadata.fromCache);
    },
    (err) => {
      console.error('Firestore transaction listener failed:', err);
      if (onError) onError(err);
    }
  );
}

/**
 * Adds or updates a single transaction in Firestore.
 * Automatically strips undefined fields so Firestore never rejects the call.
 */
export async function saveTransactionToFirestore(
  userId: string,
  transaction: Transaction
): Promise<void> {
  const path = `users/${userId}/transactions/${transaction.id}`;
  try {
    const docRef = doc(db, 'users', userId, 'transactions', transaction.id);
    const cleanTx = sanitizeForFirestore(transaction);
    await setDoc(docRef, cleanTx, { merge: true });
  } catch (error) {
    console.error('Error saving transaction to Firestore:', error);
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/**
 * Deletes a single transaction from Firestore.
 */
export async function deleteTransactionFromFirestore(
  userId: string,
  transactionId: string
): Promise<void> {
  const path = `users/${userId}/transactions/${transactionId}`;
  try {
    const docRef = doc(db, 'users', userId, 'transactions', transactionId);
    await deleteDoc(docRef);
  } catch (error) {
    console.error('Error deleting transaction from Firestore:', error);
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Subscribes to real-time registered members directory in Firestore.
 */
export function subscribeToRegisteredMembers(
  onData: (members: RegisteredUserRecord[]) => void
): () => void {
  const path = 'registered_members';
  const q = query(collection(db, path));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: RegisteredUserRecord[] = [];
      snapshot.forEach((docSnap) => {
        items.push(docSnap.data() as RegisteredUserRecord);
      });
      if (items.length > 0) {
        onData(items);
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

/**
 * Saves a registered member into Firestore.
 */
export async function saveMemberToFirestore(
  member: RegisteredUserRecord
): Promise<void> {
  const path = `registered_members/${member.id}`;
  try {
    const docRef = doc(db, 'registered_members', member.id);
    const cleanMember = sanitizeForFirestore(member);
    await setDoc(docRef, cleanMember, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
