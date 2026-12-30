import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

function readViteEnv(key: string): string {
  if (typeof import.meta === 'undefined') return '';
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  return (env?.[key] ?? '').trim();
}

export const firebaseConfig = {
  apiKey: readViteEnv('VITE_FIREBASE_API_KEY'),
  authDomain: readViteEnv('VITE_FIREBASE_AUTH_DOMAIN') || 'exam-atlas-1d2f7.firebaseapp.com',
  projectId: readViteEnv('VITE_FIREBASE_PROJECT_ID') || 'exam-atlas-1d2f7',
  storageBucket: readViteEnv('VITE_FIREBASE_STORAGE_BUCKET') || 'exam-atlas-1d2f7.firebasestorage.app',
  messagingSenderId: readViteEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: readViteEnv('VITE_FIREBASE_APP_ID'),
};

export const isFirebaseConfigured = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId);

export function getFirebaseConfigError(): string | null {
  if (isFirebaseConfigured) return null;
  const missing: string[] = [];
  if (!firebaseConfig.apiKey) missing.push('VITE_FIREBASE_API_KEY');
  if (!firebaseConfig.appId) missing.push('VITE_FIREBASE_APP_ID');
  return `auth/configuration-not-found: Firebase Auth is not configured (${missing.join(', ')} missing for project "${firebaseConfig.projectId}"). Add your Web App keys from Firebase Console to Secrets / .env and reload.`;
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

if (isFirebaseConfigured) {
  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export { app, auth, db };
