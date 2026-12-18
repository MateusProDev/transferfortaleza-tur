import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAnalytics, isSupported } from 'firebase/analytics';
import { getAuth, GoogleAuthProvider, sendPasswordResetEmail, signInWithPopup, signInWithEmailAndPassword, signOut, onAuthStateChanged, type User } from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
};

const hasValidFirebaseConfig = () => {
  const values = [
    firebaseConfig.apiKey,
    firebaseConfig.authDomain,
    firebaseConfig.projectId,
    firebaseConfig.storageBucket,
    firebaseConfig.messagingSenderId,
    firebaseConfig.appId,
  ];
  return values.every((value) => {
    if (typeof value !== 'string') return false;
    const normalized = value.trim();
    return normalized.length > 0 && !normalized.startsWith('your_') && !normalized.startsWith('replace_') && !normalized.includes('example');
  });
};

const app = hasValidFirebaseConfig() ? (getApps().length ? getApp() : initializeApp(firebaseConfig)) : null;

export const auth = app ? getAuth(app) : null;
export const analytics = app && typeof window !== 'undefined'
  ? isSupported()
      .then((supported) => supported ? getAnalytics(app) : null)
      .catch((error: unknown) => {
        console.error('Error initializing Firebase Analytics:', error);
        return null;
      })
  : Promise.resolve(null);
export const googleProvider = new GoogleAuthProvider();

googleProvider.setCustomParameters({
  prompt: 'select_account',
});

export async function signInWithGoogle() {
  if (!auth) {
    throw new Error('Firebase Auth não está configurado. Verifique as variáveis NEXT_PUBLIC_FIREBASE_*');
  }

  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signInWithEmail(email: string, password: string) {
  if (!auth) {
    throw new Error('Firebase Auth não está configurado. Verifique as variáveis NEXT_PUBLIC_FIREBASE_*');
  }

  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
}

export async function sendAdminPasswordReset(email: string) {
  if (!auth) {
    throw new Error('Firebase Auth não está configurado. Verifique as variáveis NEXT_PUBLIC_FIREBASE_*');
  }

  const continueUrl = typeof window === 'undefined'
    ? undefined
    : new URL('/login', window.location.origin).toString();

  await sendPasswordResetEmail(
    auth,
    email.trim().toLowerCase(),
    continueUrl
      ? { url: continueUrl, handleCodeInApp: false }
      : undefined,
  );
}

export async function logoutAdmin() {
  if (!auth) return;
  await signOut(auth);
}

export function subscribeToAdminAuth(callback: (user: User | null) => void) {
  if (!auth) {
    callback(null);
    return () => undefined;
  }

  return onAuthStateChanged(auth, callback);
}

export async function getCurrentAdminIdToken(forceRefresh = false) {
  if (!auth || !auth.currentUser) return null;
  return auth.currentUser.getIdToken(forceRefresh);
}

export async function getFreshAdminIdToken() {
  const firebaseAuth = auth;
  if (!firebaseAuth) return null;

  let user = firebaseAuth.currentUser;
  if (!user) {
    user = await new Promise<User | null>((resolve, reject) => {
      let completed = false;
      let unsubscribe: () => void = () => {};
      const finish = (value: User | null) => {
        completed = true;
        unsubscribe();
        resolve(value);
      };

      unsubscribe = onAuthStateChanged(
        firebaseAuth,
        finish,
        (error) => {
          completed = true;
          unsubscribe();
          reject(error);
        },
      );
      if (completed) unsubscribe();
    });
  }

  return user ? user.getIdToken(true) : null;
}
