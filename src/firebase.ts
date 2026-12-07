import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  Firestore,
  FirestoreSettings,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import appletFirebaseConfig from '../firebase-applet-config.json';

const env =
  typeof import.meta !== 'undefined' && (import.meta as { env?: Record<string, string | undefined> }).env
    ? (import.meta as { env: Record<string, string | undefined> }).env
    : {};

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || appletFirebaseConfig.apiKey,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || appletFirebaseConfig.authDomain,
  projectId: env.VITE_FIREBASE_PROJECT_ID || appletFirebaseConfig.projectId,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || appletFirebaseConfig.storageBucket,
  messagingSenderId:
    env.VITE_FIREBASE_MESSAGING_SENDER_ID || appletFirebaseConfig.messagingSenderId,
  appId: env.VITE_FIREBASE_APP_ID || appletFirebaseConfig.appId,
  firestoreDatabaseId:
    env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || appletFirebaseConfig.firestoreDatabaseId,
};

const app = initializeApp(firebaseConfig);
const databaseId = firebaseConfig.firestoreDatabaseId?.trim() || '';
const isFirefoxBrowser =
  typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent);

let dbInstance: Firestore;
try {
  if (typeof window !== 'undefined') {
    const settings: FirestoreSettings = isFirefoxBrowser
      ? { experimentalForceLongPolling: true }
      : { experimentalAutoDetectLongPolling: true };
    dbInstance = databaseId
      ? initializeFirestore(app, settings, databaseId)
      : initializeFirestore(app, settings);
  } else {
    dbInstance = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
  }
} catch {
  dbInstance = databaseId ? getFirestore(app, databaseId) : getFirestore(app);
}

export const db = dbInstance;
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (typeof window === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;

  if (!firebaseConfig.projectId || !firebaseConfig.apiKey) {
    console.error('Please check your Firebase configuration.');
    return;
  }

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('the client is offline')) {
      return;
    }

    // Verifikasi apakah konfigurasi database valid via endpoint REST sebelum melaporkan error konfigurasi
    try {
      const dbSegment = encodeURIComponent(databaseId || '(default)');
      const res = await fetch(
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
          firebaseConfig.projectId
        )}/databases/${dbSegment}/documents/test/connection`,
        {
          headers: { 'x-goog-api-key': firebaseConfig.apiKey },
        }
      );
      if (res.status === 200 || res.status === 404) {
        // Konfigurasi valid; hanya transport streaming SDK yang terhambat jaringan/ekstensi browser
        console.warn(
          'Koneksi streaming Firestore terhambat jaringan/ekstensi browser; mode long-polling & cache lokal tetap aktif.'
        );
        return;
      }
      console.error('Please check your Firebase configuration.');
    } catch {
      console.warn(
        'Tidak dapat menjangkau server Firestore dari sesi browser ini. Periksa jaringan atau ekstensi pemblokir.'
      );
    }
  }
}

void testConnection();
