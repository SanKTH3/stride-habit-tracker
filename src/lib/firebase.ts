import { initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app'
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth'
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'

const environmentConfig: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
}

const REQUIRED_CONFIG_KEYS = ['apiKey', 'authDomain', 'projectId', 'appId'] as const

export function isCompleteFirebaseConfig(config: Partial<FirebaseOptions> | null | undefined): config is FirebaseOptions {
  return Boolean(config && REQUIRED_CONFIG_KEYS.every((key) => {
    const value = config[key]
    return typeof value === 'string' && value.trim().length > 0 && !value.startsWith('your-')
  }))
}

async function fetchRuntimeConfig(path: string): Promise<FirebaseOptions | null> {
  try {
    const response = await fetch(path, { cache: 'no-store', headers: { Accept: 'application/json' } })
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return null
    const config = await response.json() as Partial<FirebaseOptions>
    return isCompleteFirebaseConfig(config) ? config : null
  } catch {
    return null
  }
}

async function resolveFirebaseConfig(): Promise<FirebaseOptions | null> {
  if (isCompleteFirebaseConfig(environmentConfig)) return environmentConfig
  if (typeof window === 'undefined' || import.meta.env.DEV) return null

  // Firebase Hosting exposes its associated web-app configuration here. The
  // second URL also supports runtime configuration on other static hosts.
  return await fetchRuntimeConfig('/__/firebase/init.json')
    ?? await fetchRuntimeConfig('/firebase-config.json')
}

export interface FirebaseInitialization {
  configured: boolean
  error: string | null
}

let app: FirebaseApp | null = null
let initialization: Promise<FirebaseInitialization> | null = null
export let isFirebaseConfigured = false
export let auth: Auth | null = null
export let db: Firestore | null = null

export function initializeFirebase(): Promise<FirebaseInitialization> {
  if (initialization) return initialization

  initialization = (async () => {
    const config = await resolveFirebaseConfig()
    if (!config) {
      return {
        configured: false,
        error: 'Cloud login is not configured for this deployment. Add the Firebase web configuration to your hosting environment, then rebuild and redeploy.',
      }
    }

    try {
      app = initializeApp(config)
      auth = getAuth(app)
      try {
        db = initializeFirestore(app, {
          localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
        })
      } catch {
        db = getFirestore(app)
      }
      isFirebaseConfigured = true
      return { configured: true, error: null }
    } catch (cause) {
      return {
        configured: false,
        error: cause instanceof Error ? `Firebase could not start: ${cause.message}` : 'Firebase could not start for this deployment.',
      }
    }
  })()

  return initialization
}

export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
