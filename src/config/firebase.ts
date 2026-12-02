import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore';

/**
 * Konfigurasi tunggal Firebase Project (`urea1b-project-database`).
 * Koleksi Kas Grup C terisolasi penuh dan berdampingan aman dengan `diloc_master_parameter`.
 */
export const firebaseConfig = {
  apiKey:
    import.meta.env.VITE_FIREBASE_API_KEY ||
    'AIzaSyDtjaf21KYBUIqjhQUa9g0JLKrAhn65PzE',
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    'urea1b-project-database.firebaseapp.com',
  projectId:
    import.meta.env.VITE_FIREBASE_PROJECT_ID || 'urea1b-project-database',
  storageBucket:
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ||
    'urea1b-project-database.firebasestorage.app',
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '81558545497',
  appId:
    import.meta.env.VITE_FIREBASE_APP_ID ||
    '1:81558545497:web:2c9d7ac351065fd012bd48',
};

export const COLLECTIONS = {
  TRANSACTIONS: 'kas_grup_c_transactions',
  CATEGORIES: 'kas_grup_c_categories',
} as const;

/**
 * SHA-256 hash untuk verifikasi PIN Admin rahasia (`170057`).
 */
export const ADMIN_PIN_HASH =
  '77b63095699fdda6c5090377b807e3e5e04cbc508c8bf371d91458112dc1b1da';

/**
 * Nilai `adminHash` wajib pada seluruh operasi tulis, update, soft-delete,
 * dan writeBatch migrasi di koleksi `kas_grup_c_transactions` & `kas_grup_c_categories`.
 */
export const ADMIN_HASH =
  'd4fdc4eb5d38f2f92a899bc433a9686716ed8ce3b6fe224eafed9c693c81cbd6';

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.projectId &&
      firebaseConfig.apiKey &&
      firebaseConfig.appId &&
      !firebaseConfig.apiKey.includes('DummyKeyReplace')
  );
}

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp {
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  return appInstance;
}

export function getFirestoreDb(): Firestore {
  if (dbInstance) return dbInstance;

  const app = getFirebaseApp();
  try {
    dbInstance = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  } catch {
    dbInstance = getFirestore(app);
  }
  return dbInstance;
}
