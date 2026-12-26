'use client'

import React, { createContext, useContext, useEffect, useState, useRef, useCallback } from 'react'
import { onAuthStateChanged, type User } from 'firebase/auth'
import { auth, signInWithGoogle, logOut } from '@/lib/firebase'
import { buildProfilePayload, pullUserCloudState, pushUserCloudState } from '@/lib/firebase-sync'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

interface FirebaseAuthContextValue {
  user: User | null
  authReady: boolean
  syncing: boolean
  syncError: string | null
  lastSyncedAt: string | null
  signIn: () => Promise<void>
  signOutUser: () => Promise<void>
  syncNow: () => Promise<void>
}

const FirebaseAuthContext = createContext<FirebaseAuthContextValue>({
  user: null,
  authReady: false,
  syncing: false,
  syncError: null,
  lastSyncedAt: null,
  signIn: async () => {},
  signOutUser: async () => {},
  syncNow: async () => {},
})

export function useFirebaseAuth() {
  return useContext(FirebaseAuthContext)
}

class FirebaseErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'Ralat tidak dijangka.' }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6" style={{ background: '#0d0d2e', color: '#ffffff' }}>
          <div className="max-w-md rounded-2xl p-5 text-center space-y-3" style={{ background: 'rgba(42,42,106,0.5)', border: '1px solid rgba(212,175,55,0.3)' }}>
            <h2 className="text-base font-bold" style={{ color: '#d4af37' }}>Ralat Segerak Awan</h2>
            <p className="text-xs" style={{ color: 'rgba(204,204,204,0.75)' }}>
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 rounded-xl text-xs font-semibold"
              style={{ background: '#d4af37', color: '#0d0d2e' }}
            >
              Cuba Semula
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

function getTimeLabel(): string {
  return new Intl.DateTimeFormat('ms-MY', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kuala_Lumpur',
  }).format(new Date())
}

function computeSyncFingerprint(uid: string): string {
  const s = useQuranPulseStore.getState()
  return JSON.stringify({
    p: buildProfilePayload(uid, 'Pengguna'),
    j: s.tadabburJournal.slice(0, 15).map((e) => e.id),
    c: s.childProfiles.slice(0, 10).map((c) => `${c.id}:${c.iqraBook}:${c.completedPages.length}`),
    l: Object.entries(s.prayerLogs)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7),
  })
}

export function FirebaseSyncProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState<string | null>(null)
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)

  const hydratingRef = useRef(false)
  const lastFingerprintRef = useRef<string>('')
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const runSync = useCallback(async (activeUser: User) => {
    setSyncing(true)
    setSyncError(null)
    try {
      await pushUserCloudState(activeUser)
      lastFingerprintRef.current = computeSyncFingerprint(activeUser.uid)
      setLastSyncedAt(getTimeLabel())
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyegerak data awan.'
      if (msg.includes('Quota exceeded')) {
        setSyncError('Had kuota harian Firestore telah dicapai. Kuota akan ditetapkan semula esok.')
      } else {
        setSyncError('Segerak awan tergendala sementara. Data tempatan anda kekal selamat.')
      }
    } finally {
      setSyncing(false)
    }
  }, [])

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser)
      setAuthReady(true)

      if (!nextUser) {
        lastFingerprintRef.current = ''
        return
      }

      if (nextUser.displayName) {
        const currentName = useQuranPulseStore.getState().userName
        if (!currentName || currentName === 'Pengguna') {
          useQuranPulseStore.getState().setUserName(nextUser.displayName.slice(0, 80))
        }
      }

      // Gate: pull existing cloud data once on login, then initialize profile if new
      hydratingRef.current = true
      setSyncing(true)
      setSyncError(null)
      try {
        const hadCloudProfile = await pullUserCloudState(nextUser)
        if (!hadCloudProfile) {
          await pushUserCloudState(nextUser)
        }
        lastFingerprintRef.current = computeSyncFingerprint(nextUser.uid)
        setLastSyncedAt(getTimeLabel())
      } catch (err) {
        const msg = err instanceof Error ? err.message : ''
        if (msg.includes('Quota exceeded')) {
          setSyncError('Had kuota harian Firestore telah dicapai.')
        } else {
          setSyncError('Tidak dapat memuatkan data awan buat masa ini.')
        }
      } finally {
        hydratingRef.current = false
        setSyncing(false)
      }
    })
    return () => unsubscribe()
  }, [])

  // Debounced auto-sync on Zustand mutations (only when authenticated & after initial hydration)
  useEffect(() => {
    if (!authReady || !user) return

    const unsubStore = useQuranPulseStore.subscribe(() => {
      if (hydratingRef.current) return
      const nextFp = computeSyncFingerprint(user.uid)
      if (nextFp === lastFingerprintRef.current) return

      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
      debounceTimerRef.current = setTimeout(() => {
        void runSync(user)
      }, 2500)
    })

    return () => {
      unsubStore()
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current)
    }
  }, [authReady, user, runSync])

  const signIn = useCallback(async () => {
    setSyncError(null)
    try {
      await signInWithGoogle()
    } catch (err) {
      const code = (err as { code?: string })?.code
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setSyncError('Log masuk Google gagal. Sila benarkan tetingkap pop-up pelayar anda.')
      }
    }
  }, [])

  const signOutUser = useCallback(async () => {
    setSyncError(null)
    await logOut()
    setLastSyncedAt(null)
  }, [])

  const syncNow = useCallback(async () => {
    if (!user) return
    await runSync(user)
  }, [user, runSync])

  return (
    <FirebaseErrorBoundary>
      <FirebaseAuthContext.Provider
        value={{
          user,
          authReady,
          syncing,
          syncError,
          lastSyncedAt,
          signIn,
          signOutUser,
          syncNow,
        }}
      >
        {children}
      </FirebaseAuthContext.Provider>
    </FirebaseErrorBoundary>
  )
}
