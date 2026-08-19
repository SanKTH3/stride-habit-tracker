import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  browserLocalPersistence,
  getRedirectResult,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth'
import { auth, googleProvider, initializeFirebase } from '../lib/firebase'
import type { UserProfile } from '../types'

const DEMO_USER: UserProfile = {
  uid: 'local-demo',
  displayName: 'Alex',
  email: 'Offline mode',
  isDemo: true,
}

interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  configured: boolean
  configurationError: string | null
  authError: string | null
  signIn: () => Promise<void>
  continueAsGuest: () => void
  signOutUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function authErrorMessage(cause: unknown) {
  const code = typeof cause === 'object' && cause && 'code' in cause ? String(cause.code) : ''
  switch (code) {
    case 'auth/unauthorized-domain':
      return 'This website domain is not authorized in Firebase Authentication. Add it under Authentication → Settings → Authorized domains.'
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not enabled for this Firebase project. Enable Google under Authentication → Sign-in method.'
    case 'auth/popup-blocked':
      return 'The browser blocked the Google sign-in window. Allow popups for this site and try again.'
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled before it finished.'
    case 'auth/network-request-failed':
      return 'Google sign-in could not reach Firebase. Check your connection and try again.'
    default:
      return cause instanceof Error ? cause.message : 'Google sign-in could not be completed.'
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [configured, setConfigured] = useState(false)
  const [configurationError, setConfigurationError] = useState<string | null>(null)
  const [authError, setAuthError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let unsubscribe: (() => void) | undefined

    async function startAuthentication() {
      const result = await initializeFirebase()
      if (!active) return
      setConfigured(result.configured)
      setConfigurationError(result.error)

      const authInstance = auth
      if (!result.configured || !authInstance) {
        setLoading(false)
        return
      }

      try {
        await setPersistence(authInstance, browserLocalPersistence)
      } catch (cause) {
        if (active) setAuthError(authErrorMessage(cause))
      }
      if (!active) return

      unsubscribe = onAuthStateChanged(authInstance, (firebaseUser) => {
        if (!active) return
        setUser(firebaseUser ? {
          uid: firebaseUser.uid,
          displayName: firebaseUser.displayName || 'Friend',
          email: firebaseUser.email,
          photoURL: firebaseUser.photoURL,
        } : null)
        setLoading(false)
      }, (cause) => {
        if (!active) return
        setAuthError(authErrorMessage(cause))
        setLoading(false)
      })

      try {
        await getRedirectResult(authInstance)
      } catch (cause) {
        if (active) {
          setAuthError(authErrorMessage(cause))
          setLoading(false)
        }
      }
    }

    void startAuthentication()
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const signIn = useCallback(async () => {
    const authInstance = auth
    if (!authInstance) {
      setAuthError(configurationError || 'Cloud login is unavailable for this deployment.')
      return
    }

    setAuthError(null)
    try {
      if (window.matchMedia('(max-width: 720px)').matches) {
        await signInWithRedirect(authInstance, googleProvider)
      } else {
        await signInWithPopup(authInstance, googleProvider)
      }
    } catch (cause) {
      setAuthError(authErrorMessage(cause))
    }
  }, [configurationError])

  const continueAsGuest = useCallback(() => {
    setAuthError(null)
    setUser(DEMO_USER)
  }, [])

  const signOutUser = useCallback(async () => {
    setAuthError(null)
    if (user?.isDemo) {
      setUser(null)
      return
    }
    if (auth) {
      try {
        await signOut(auth)
      } catch (cause) {
        setAuthError(authErrorMessage(cause))
      }
    }
  }, [user])

  const value = useMemo(() => ({
    user,
    loading,
    configured,
    configurationError,
    authError,
    signIn,
    continueAsGuest,
    signOutUser,
  }), [user, loading, configured, configurationError, authError, signIn, continueAsGuest, signOutUser])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside AuthProvider')
  return value
}
