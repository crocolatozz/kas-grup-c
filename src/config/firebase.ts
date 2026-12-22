import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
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
 * Email akun Admin tunggal di Firebase Authentication; PIN menjadi password-nya.
 * Bukan rahasia: izin tulis ditentukan UID akun ini di Firestore Rules (lihat README).
 */
export const ADMIN_EMAIL: string =
  import.meta.env.VITE_ADMIN_EMAIL || 'admin-kas-grup-c@example.com';

// Nama khusus agar sesi login tidak bercampur dengan app Firebase lain di origin yang sama
const APP_INSTANCE_NAME = 'kas-grup-c';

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
    appInstance =
      getApps().find((app) => app.name === APP_INSTANCE_NAME) ??
      initializeApp(firebaseConfig, APP_INSTANCE_NAME);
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
