import { onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { watchExpenses, watchMyHousehold, type Expense, type Household } from './data';
import { getFirebase, isFirebaseConfigured } from './firebase';

interface Session {
  ready: boolean;
  error: string | null;
  uid: string | null;
  household: Household | null;
  expenses: Expense[];
}

const SessionContext = createContext<Session>({
  ready: false,
  error: null,
  uid: null,
  household: null,
  expenses: [],
});

export function useSession() {
  return useContext(SessionContext);
}

/**
 * Signs the phone in anonymously (no email or password needed), then keeps the
 * household and its expenses in sync live.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [uid, setUid] = useState<string | null>(null);
  const [household, setHousehold] = useState<Household | null>(null);
  const [householdLoaded, setHouseholdLoaded] = useState(false);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [error, setError] = useState<string | null>(
    isFirebaseConfigured ? null : 'Firebase is not set up yet. Add your keys to .env.local (see README).',
  );

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const { auth } = getFirebase();
    return onAuthStateChanged(auth, (user) => {
      if (user) setUid(user.uid);
      else signInAnonymously(auth).catch((e) => setError(e.message));
    });
  }, []);

  useEffect(() => {
    if (!uid) return;
    return watchMyHousehold(
      uid,
      (h) => {
        setHousehold(h);
        setHouseholdLoaded(true);
      },
      (e) => setError(e.message),
    );
  }, [uid]);

  const householdId = household?.id;
  useEffect(() => {
    if (!householdId) {
      setExpenses([]);
      return;
    }
    return watchExpenses(householdId, setExpenses, (e) => setError(e.message));
  }, [householdId]);

  return (
    <SessionContext.Provider value={{ ready: householdLoaded, error, uid, household, expenses }}>
      {children}
    </SessionContext.Provider>
  );
}
