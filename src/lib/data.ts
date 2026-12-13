import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  limit,
} from 'firebase/firestore';
import { getFirebase } from './firebase';
import type { Shares } from './split';

export interface Household {
  id: string;
  name: string;
  currency: string;
  inviteCode: string;
  memberIds: string[];
  members: Record<string, { name: string }>;
}

export type EntryKind = 'expense' | 'settlement';

export interface Expense {
  id: string;
  kind: EntryKind;
  title: string;
  amountCents: number;
  paidBy: string;
  shares: Shares;
  date: string; // YYYY-MM-DD
  category?: string | null;
  createdBy: string;
}

export type ExpenseInput = Omit<Expense, 'id' | 'createdBy'>;

export const CATEGORIES = ['Groceries', 'Rent', 'Utilities', 'Eating out', 'Transport', 'Home', 'Other'];

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I

function newInviteCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  return code;
}

export function todayISO(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Create a household with the current user as the first member, plus an invite code for the partner. */
export async function createHousehold(uid: string, yourName: string, householdName: string, currency: string) {
  const { db } = getFirebase();
  const householdRef = doc(collection(db, 'households'));
  const inviteCode = newInviteCode();
  const batch = writeBatch(db);
  batch.set(householdRef, {
    name: householdName,
    currency,
    inviteCode,
    memberIds: [uid],
    members: { [uid]: { name: yourName } },
    createdAt: serverTimestamp(),
  });
  batch.set(doc(db, 'invites', inviteCode), { householdId: householdRef.id });
  await batch.commit();
  return householdRef.id;
}

/** Join a household with the code your partner shared. */
export async function joinHousehold(uid: string, yourName: string, code: string) {
  const { db } = getFirebase();
  const invite = await getDoc(doc(db, 'invites', code.trim().toUpperCase()));
  if (!invite.exists()) throw new Error('That invite code was not found. Check it and try again.');
  const householdId = invite.data().householdId as string;
  await updateDoc(doc(db, 'households', householdId), {
    memberIds: arrayUnion(uid),
    [`members.${uid}`]: { name: yourName },
  });
  return householdId;
}

/** Listen for the household this user belongs to (or null if none yet). */
export function watchMyHousehold(uid: string, cb: (h: Household | null) => void, onError: (e: Error) => void) {
  const { db } = getFirebase();
  const q = query(collection(db, 'households'), where('memberIds', 'array-contains', uid), limit(1));
  return onSnapshot(
    q,
    (snap) => {
      const d = snap.docs[0];
      cb(d ? ({ id: d.id, ...d.data() } as Household) : null);
    },
    onError,
  );
}

export function watchExpenses(householdId: string, cb: (items: Expense[]) => void, onError: (e: Error) => void) {
  const { db } = getFirebase();
  return onSnapshot(
    collection(db, 'households', householdId, 'expenses'),
    (snap) => {
      const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Expense);
      // Newest first. Small data set, so sorting on the phone is fine.
      items.sort((a, b) => b.date.localeCompare(a.date));
      cb(items);
    },
    onError,
  );
}

// Writes are not awaited by the screens: Firestore applies them locally at once
// and syncs in the background, so the app keeps working with a weak connection.
export function addExpense(householdId: string, uid: string, input: ExpenseInput) {
  const { db } = getFirebase();
  return addDoc(collection(db, 'households', householdId, 'expenses'), {
    ...input,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export function updateExpense(householdId: string, id: string, input: ExpenseInput) {
  const { db } = getFirebase();
  return updateDoc(doc(db, 'households', householdId, 'expenses', id), {
    ...input,
    updatedAt: serverTimestamp(),
  });
}

export function deleteExpense(householdId: string, id: string) {
  const { db } = getFirebase();
  return deleteDoc(doc(db, 'households', householdId, 'expenses', id));
}
