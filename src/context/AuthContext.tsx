import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, GoogleAuthProvider, onAuthStateChanged,
  reauthenticateWithCredential, reauthenticateWithPopup, sendPasswordResetEmail, signInWithEmailAndPassword,
  signInWithPopup, signOut, type User,
} from 'firebase/auth'
import { auth } from '../lib/firebase'

interface AuthCtx {
  user: User | null
  loading: boolean
  signUp: (email: string, password: string) => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  google: () => Promise<void>
  logout: () => Promise<void>
  reset: (email: string) => Promise<void>
  reauth: (password?: string) => Promise<void>
  removeAccount: () => Promise<void>
}

const Ctx = createContext<AuthCtx | null>(null)

export function friendlyAuthError(e: unknown): string {
  const code = (e as { code?: string })?.code ?? ''
  const m: Record<string, string> = {
    'auth/invalid-credential': 'That email and password don\u2019t match. Please try again.',
    'auth/wrong-password': 'That email and password don\u2019t match. Please try again.',
    'auth/user-not-found': 'That email and password don\u2019t match. Please try again.',
    'auth/email-already-in-use': 'An account with this email already exists. Try signing in instead.',
    'auth/weak-password': 'Please choose a stronger password (at least 8 characters).',
    'auth/invalid-email': 'That email address doesn\u2019t look right.',
    'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
    'auth/popup-closed-by-user': 'Google sign-in was closed before finishing.',
    'auth/popup-blocked': 'Your browser blocked the Google sign-in window. Please allow pop-ups and retry.',
    'auth/network-request-failed': 'Network problem. Please check your connection.',
    'auth/requires-recent-login': 'For your security, please confirm your identity and try again.',
    'auth/operation-not-allowed': 'This sign-in method isn\u2019t enabled yet in Firebase Authentication.',
    'auth/unauthorized-domain': 'This domain isn\u2019t authorised in Firebase Authentication settings.',
  }
  return m[code] ?? 'Something went wrong. Please try again.'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); setLoading(false) }), [])

  const value: AuthCtx = {
    user, loading,
    signUp: async (e, p) => { await createUserWithEmailAndPassword(auth, e, p) },
    signIn: async (e, p) => { await signInWithEmailAndPassword(auth, e, p) },
    google: async () => { await signInWithPopup(auth, new GoogleAuthProvider()) },
    logout: () => signOut(auth),
    reset: (e) => sendPasswordResetEmail(auth, e),
    reauth: async (password) => {
      const u = auth.currentUser
      if (!u) return
      if (u.providerData.some((p) => p.providerId === 'google.com')) {
        await reauthenticateWithPopup(u, new GoogleAuthProvider())
      } else {
        await reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email ?? '', password ?? ''))
      }
    },
    removeAccount: async () => { if (auth.currentUser) await deleteUser(auth.currentUser) },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useAuth = () => {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth outside AuthProvider')
  return c
}
