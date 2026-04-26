// ─────────────────────────────────────────────────────────────────────────────
// MAVERICKS — Firebase Initialization
// Uses Firebase JS SDK v10 (modular) — works without native modules
// ─────────────────────────────────────────────────────────────────────────────

import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  Firestore,
  enableNetwork,
  disableNetwork,
} from 'firebase/firestore';
import { getAuth, Auth, signInAnonymously } from 'firebase/auth';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? '',
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? '',
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ?? '',
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '',
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID ?? '',
};

// Prevent duplicate initialization across hot-reloads
let app: FirebaseApp;
if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApps()[0];
}

export const db: Firestore = getFirestore(app);
export const auth: Auth = getAuth(app);

/** Sign in anonymously to get a stable userId */
export async function initFirebaseAuth(): Promise<string | null> {
  try {
    if (auth.currentUser) return auth.currentUser.uid;
    const credential = await signInAnonymously(auth);
    return credential.user.uid;
  } catch (err) {
    console.warn('[Firebase] Anonymous auth failed:', err);
    return null;
  }
}

/** Pause Firestore when offline to avoid queued-write accumulation */
export async function setFirestoreOnline(online: boolean) {
  try {
    if (online) {
      await enableNetwork(db);
    } else {
      await disableNetwork(db);
    }
  } catch (_) {
    // silently ignore — not critical
  }
}

export default app;
