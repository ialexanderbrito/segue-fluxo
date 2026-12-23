import { initializeApp, type FirebaseApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  indexedDBLocalPersistence,
  initializeAuth,
  inMemoryPersistence,
  setPersistence,
  signInAnonymously,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getUrlTvOverride, isSmartTvUserAgent } from './tvDetection';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const recaptchaSiteKey = import.meta.env.VITE_FIREBASE_RECAPTCHA_SITE_KEY;

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId
);

export class FirebaseTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FirebaseTimeoutError';
  }
}

export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutMessage: string
): Promise<T> {
  let timerId: number | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = window.setTimeout(() => {
      reject(new FirebaseTimeoutError(timeoutMessage));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
    }
  });
}

let app: FirebaseApp | null = null;
let appCheck: AppCheck | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;

const isTvBrowser = isSmartTvUserAgent() || getUrlTvOverride() === true;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);

  // Em Smart TVs (Samsung Tizen / The Frame, LG webOS, etc.), o script do
  // reCAPTCHA Enterprise/v3 trava indefinidamente (nunca resolve o token),
  // bloqueando signInAnonymously e Firestore para sempre. Por isso pulamos o
  // App Check via reCAPTCHA em navegadores de TV.
  if (recaptchaSiteKey && typeof window !== 'undefined' && !isTvBrowser) {
    try {
      if (
        import.meta.env.DEV &&
        import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN
      ) {
        (
          self as unknown as {
            FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean;
          }
        ).FIREBASE_APPCHECK_DEBUG_TOKEN =
          import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN === 'true'
            ? true
            : import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN;
      }

      const useV3 = import.meta.env.VITE_FIREBASE_APPCHECK_PROVIDER === 'v3';
      appCheck = initializeAppCheck(app, {
        provider: useV3
          ? new ReCaptchaV3Provider(recaptchaSiteKey)
          : new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
    } catch (err) {
      console.warn('Falha ao inicializar Firebase App Check:', err);
    }
  }

  // Em Smart TVs (Samsung Tizen, LG webOS, etc.), o armazenamento do navegador
  // (IndexedDB/localStorage) pode travar ou bloquear o signInAnonymously.
  // Como cada sessão na TV abre uma nova sala, usar persistência em memória
  // garante autenticação imediata sem travamentos.
  try {
    auth = initializeAuth(app, {
      persistence: isTvBrowser
        ? inMemoryPersistence
        : [
            indexedDBLocalPersistence,
            browserLocalPersistence,
            browserSessionPersistence,
            inMemoryPersistence,
          ],
    });
  } catch {
    auth = getAuth(app);
  }

  // Em Smart TVs (especialmente Samsung Tizen / The Frame), o transporte
  // WebChannel padrão do Firestore frequentemente trava sem responder.
  // Forçar long polling em TVs (e auto-detectar nos demais) evita travamentos.
  try {
    db = initializeFirestore(
      app,
      isTvBrowser
        ? { experimentalForceLongPolling: true }
        : { experimentalAutoDetectLongPolling: true }
    );
  } catch {
    db = getFirestore(app);
  }
}

export async function ensureAnonymousAuth(timeoutMs = 15000): Promise<string> {
  if (!auth) {
    throw new Error('Firebase não configurado.');
  }
  if (auth.currentUser) {
    return auth.currentUser.uid;
  }

  try {
    const cred = await withTimeout(
      signInAnonymously(auth),
      timeoutMs,
      'A autenticação demorou demais para responder. Verifique a conexão da TV e tente novamente.'
    );
    return cred.user.uid;
  } catch (err) {
    // Fallback para persistência em memória caso o armazenamento do navegador da TV esteja bloqueado
    if (!(err instanceof FirebaseTimeoutError)) {
      try {
        await setPersistence(auth, inMemoryPersistence);
        const cred = await withTimeout(
          signInAnonymously(auth),
          timeoutMs,
          'A autenticação demorou demais para responder. Verifique a conexão e tente novamente.'
        );
        return cred.user.uid;
      } catch {
        // propaga o erro original abaixo
      }
    }
    throw err;
  }
}

export function formatFirebaseError(err: unknown, fallback: string): string {
  if (err instanceof FirebaseTimeoutError) {
    return err.message;
  }
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code.includes('network-request-failed') || code.includes('unavailable')) {
    return 'Sem conexão com o servidor. Verifique o Wi-Fi da TV e tente novamente.';
  }
  if (code.includes('permission-denied') || code.includes('app-check')) {
    return 'Acesso bloqueado pela verificação de segurança. Recarregue a página e tente novamente.';
  }
  if (code.includes('operation-not-allowed')) {
    return 'Login anônimo não está habilitado no Firebase.';
  }
  return fallback;
}

export { appCheck, auth, db };
