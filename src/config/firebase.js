/**
 * Konfigurasi & kerangka inisialisasi Firebase (Auth & Cloud Firestore).
 *
 * Catatan:
 * - Membaca variabel lingkungan dari `.env` dengan prefix `VITE_FIREBASE_...`.
 * - Belum melakukan pemanggilan jaringan aktif pada tahap kerangka awal.
 * - Sesuai kebijakan "Zero-Upload" di docs/CONTEXT.md, Firebase Storage sengaja
 *   tidak diinisialisasi pada fase awal.
 */

import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

/**
 * Mengecek apakah variabel minimal Firebase sudah terisi di `.env`.
 * @returns {boolean}
 */
export function isFirebaseConfigured() {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.authDomain &&
      firebaseConfig.projectId &&
      firebaseConfig.appId
  );
}

let app = null;
let auth = null;
let db = null;
let googleProvider = null;

/**
 * Menginisialisasi instance Firebase Auth & Firestore secara aman (lazy/idempotent).
 * Akan mengembalikan null jika `.env` belum dikonfigurasi.
 */
export function initFirebase() {
  if (!isFirebaseConfigured()) {
    return { app: null, auth: null, db: null, googleProvider: null };
  }

  app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  googleProvider = new GoogleAuthProvider();

  return { app, auth, db, googleProvider };
}

export { app, auth, db, googleProvider };
