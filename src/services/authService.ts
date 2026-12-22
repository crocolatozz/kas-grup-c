import {
  indexedDBLocalPersistence,
  browserLocalPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  type Auth,
} from 'firebase/auth';
import { ADMIN_EMAIL, getFirebaseApp, isFirebaseConfigured } from '../config/firebase';

let authInstance: Auth | null = null;

function getAdminAuth(): Auth {
  if (!authInstance) {
    authInstance = initializeAuth(getFirebaseApp(), {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
    });
  }
  return authInstance;
}

/** Memantau sesi Admin yang tersimpan permanen di perangkat (tetap terbaca saat offline). */
export function subscribeAdminSession(onChange: (isAdmin: boolean) => void): () => void {
  if (!isFirebaseConfigured()) return () => undefined;
  return onAuthStateChanged(getAdminAuth(), (user) => {
    onChange(user?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());
  });
}

/** Login Admin memakai PIN. Mengembalikan pesan error siap tampil, atau null bila berhasil. */
export async function signInAdmin(pin: string): Promise<string | null> {
  try {
    await signInWithEmailAndPassword(getAdminAuth(), ADMIN_EMAIL, pin);
    return null;
  } catch (err) {
    switch ((err as { code?: string }).code) {
      case 'auth/invalid-credential':
      case 'auth/invalid-login-credentials':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'PIN salah. Periksa kembali PIN Admin.';
      case 'auth/too-many-requests':
        return 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.';
      case 'auth/network-request-failed':
        return 'Butuh koneksi internet untuk membuka mode Admin.';
      default:
        return 'Login Admin belum tersedia. Periksa pengaturan Firebase Authentication.';
    }
  }
}
