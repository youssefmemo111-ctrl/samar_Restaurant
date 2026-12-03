import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString, VALIDATION_LIMITS } from '../lib/validation';
import type { Language } from '../i18n';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  signInWithGoogle: (preferredLang?: Language) => Promise<User | null>;
  logout: () => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextValue | null>(null);

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async (preferredLang: Language = 'ar'): Promise<User | null> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const loggedUser = result.user;
      if (loggedUser) {
        const userPath = `users/${loggedUser.uid}`;
        try {
          await setDoc(
            doc(db, 'users', loggedUser.uid),
            {
              uid: clampString(loggedUser.uid, VALIDATION_LIMITS.UID_MAX),
              displayName: clampString(loggedUser.displayName || 'Guest', VALIDATION_LIMITS.NAME_MAX),
              email: clampString(loggedUser.email || 'user@example.com', 160),
              preferredLang,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, userPath);
        }
      }
      return loggedUser;
    } catch (err) {
      console.error('Google Sign-In error:', err);
      throw err;
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <FirebaseContext.Provider value={{ user, authReady, signInWithGoogle, logout }}>
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext);
  if (!ctx) {
    throw new Error('useFirebase must be used inside FirebaseProvider');
  }
  return ctx;
}
