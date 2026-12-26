'use client'

import { useState, useEffect, useRef } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Home, BookOpen, Bot, Moon, GraduationCap,
  Sun, BookMarked, ShieldCheck, Download, Upload, X, Check,
  Cloud, LogIn, LogOut, RefreshCw,
} from 'lucide-react'
import { useQuranPulseStore, type ActiveTab, type AppTheme } from '@/stores/quranpulse-store'
import { HomeTab } from '@/components/quranpulse/tabs/HomeTab'
import { PWAInstallButton, OfflineIndicator } from '@/components/quranpulse/PWAInstallBanner'
import { FirebaseSyncProvider, useFirebaseAuth } from '@/components/quranpulse/FirebaseSyncProvider'

function TabLoadingSkeleton() {
  return (
    <div className="flex-1 px-4 py-6 lg:px-8 space-y-4" aria-busy="true" aria-label="Memuatkan paparan">
      <div className="qp-skeleton h-10 w-1/2 rounded-xl" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="qp-skeleton h-36 w-full rounded-2xl" />
        <div className="qp-skeleton h-36 w-full rounded-2xl" />
      </div>
      <div className="qp-skeleton h-44 w-full rounded-2xl" />
    </div>
  )
}

const QuranTab = dynamic(
  () => import('@/components/quranpulse/tabs/QuranTab').then((m) => m.QuranTab),
  { ssr: false, loading: () => <TabLoadingSkeleton /> }
)
const UstazAITab = dynamic(
  () => import('@/components/quranpulse/tabs/UstazAITab').then((m) => m.UstazAITab),
  { ssr: false, loading: () => <TabLoadingSkeleton /> }
)
const IbadahTab = dynamic(
  () => import('@/components/quranpulse/tabs/IbadahTab').then((m) => m.IbadahTab),
  { ssr: false, loading: () => <TabLoadingSkeleton /> }
)
const IqraTab = dynamic(
  () => import('@/components/quranpulse/tabs/IqraTab').then((m) => m.IqraTab),
  { ssr: false, loading: () => <TabLoadingSkeleton /> }
)

interface TabConfig {
  key: ActiveTab
  label: string
  subtitle: string
  icon: React.ReactNode
  isCenter?: boolean
}

const TABS: TabConfig[] = [
  { key: 'home', label: 'Utama', subtitle: 'Ringkasan harian', icon: <Home className="h-5 w-5" aria-hidden="true" /> },
  { key: 'quran', label: 'Quran', subtitle: 'Mushaf & Fahami', icon: <BookOpen className="h-5 w-5" aria-hidden="true" /> },
  { key: 'ustaz-ai', label: 'Ustaz AI', subtitle: 'Soal & Tadabbur', icon: <Bot className="h-5 w-5" aria-hidden="true" />, isCenter: true },
  { key: 'ibadah', label: 'Ibadah', subtitle: 'Solat & Amalan', icon: <Moon className="h-5 w-5" aria-hidden="true" /> },
  { key: 'iqra', label: 'Iqra', subtitle: 'Belajar 1–6', icon: <GraduationCap className="h-5 w-5" aria-hidden="true" /> },
]

const THEME_CYCLE: { id: AppTheme; label: string }[] = [
  { id: 'dark', label: 'Gelap' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'light', label: 'Terang' },
]

export function AppShell() {
  return (
    <FirebaseSyncProvider>
      <AppShellInner />
    </FirebaseSyncProvider>
  )
}

function AppShellInner() {
  // Atomic Zustand selectors prevent re-renders from unrelated state updates
  const activeTab = useQuranPulseStore((s) => s.activeTab)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)
  const appTheme = useQuranPulseStore((s) => s.appTheme)
  const setAppTheme = useQuranPulseStore((s) => s.setAppTheme)

  const { user, authReady, syncing, syncError, lastSyncedAt, signIn, signOutUser, syncNow } = useFirebaseAuth()
  const [showPrivacyModal, setShowPrivacyModal] = useState(false)
  const [backupNotice, setBackupNotice] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const closeModalBtnRef = useRef<HTMLButtonElement>(null)

  // Rehydrate persisted localStorage state strictly after React hydration
  useEffect(() => {
    void useQuranPulseStore.persist.rehydrate()
  }, [])

  // Sync theme classes to <html> so Tailwind dark:* and root tokens always stay aligned
  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('dark', 'qp-theme-dark', 'qp-theme-sepia', 'qp-theme-light')
    if (appTheme === 'light') {
      root.classList.add('qp-theme-light')
    } else if (appTheme === 'sepia') {
      root.classList.add('qp-theme-sepia')
    } else {
      root.classList.add('dark', 'qp-theme-dark')
    }
  }, [appTheme])

  // Modal keyboard accessibility: focus close button & dismiss on Escape
  useEffect(() => {
    if (!showPrivacyModal) return
    closeModalBtnRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowPrivacyModal(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showPrivacyModal])

  const cycleTheme = () => {
    const idx = THEME_CYCLE.findIndex((t) => t.id === appTheme)
    const next = THEME_CYCLE[(idx + 1) % THEME_CYCLE.length]
    setAppTheme(next.id)
  }

  const handleExportBackup = () => {
    try {
      const raw = window.localStorage.getItem('quranpulse-storage') || '{}'
      const blob = new Blob([raw], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `quranpulse-sandaran-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      setBackupNotice('Sandaran berjaya dimuat turun!')
      setTimeout(() => setBackupNotice(null), 3000)
    } catch {
      setBackupNotice('Gagal mengeksport sandaran.')
    }
  }

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const text = String(reader.result || '')
        const parsed = JSON.parse(text)
        if (!parsed || typeof parsed !== 'object' || !('state' in parsed)) {
          setBackupNotice('Format fail sandaran tidak sah.')
          return
        }
        window.localStorage.setItem('quranpulse-storage', JSON.stringify(parsed))
        void useQuranPulseStore.persist.rehydrate()
        setBackupNotice('Sandaran dipulihkan dengan jayanya!')
        setTimeout(() => setBackupNotice(null), 3000)
      } catch {
        setBackupNotice('Gagal membaca fail sandaran.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const renderTab = () => {
    switch (activeTab) {
      case 'home': return <HomeTab />
      case 'quran': return <div className="qp-legacy-scope flex flex-1 flex-col"><QuranTab /></div>
      case 'ustaz-ai': return <div className="qp-legacy-scope flex flex-1 flex-col"><UstazAITab /></div>
      case 'ibadah': return <div className="qp-legacy-scope flex flex-1 flex-col"><IbadahTab /></div>
      case 'iqra': return <div className="qp-legacy-scope flex flex-1 flex-col"><IqraTab /></div>
      default: return <HomeTab />
    }
  }

  const themeClass =
    appTheme === 'light'
      ? 'qp-theme-light'
      : appTheme === 'sepia'
        ? 'qp-theme-sepia'
        : 'qp-theme-dark'
  const currentThemeInfo = THEME_CYCLE.find((t) => t.id === appTheme) || THEME_CYCLE[0]

  const selectTab = (key: ActiveTab) => {
    setActiveTab(key)
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(3)
    }
  }

  return (
    <div
      className={`${themeClass} min-h-[100dvh] w-full transition-colors duration-200`}
      style={{ background: 'var(--qp-canvas)', color: 'var(--qp-ink)' }}
    >
      <OfflineIndicator />

      {/* Responsive Frame: Desktop Left Sidebar + Fluid Content | Mobile Single-Column + Bottom Nav */}
      <div className="qp-shell-inner mx-auto flex min-h-[100dvh] w-full max-w-[1440px]">
        {/* Desktop Sidebar Navigation (>= lg) */}
        <aside
          aria-label="Navigasi utama desktop"
          className="hidden lg:flex lg:w-64 lg:shrink-0 lg:flex-col lg:justify-between lg:sticky lg:top-0 lg:h-[100dvh] lg:px-4 lg:py-5"
          style={{
            background: 'var(--qp-canvas-subtle)',
            borderRight: '1px solid var(--qp-border)',
          }}
        >
          <div className="space-y-6">
            {/* Brand Wordmark */}
            <div className="px-2">
              <button
                type="button"
                onClick={() => selectTab('home')}
                className="text-left focus-visible:outline-none"
              >
                <span className="block text-xl font-bold tracking-tight" style={{ color: 'var(--qp-ink)' }}>
                  Quran<span style={{ color: 'var(--qp-gold)' }}>Pulse</span>
                </span>
                <span className="block text-xs mt-0.5" style={{ color: 'var(--qp-ink-muted)' }}>
                  Teman Mengaji Malaysia
                </span>
              </button>
            </div>

            {/* Primary Links */}
            <nav className="space-y-1" aria-label="Menu tab utama">
              {TABS.map((tab) => {
                const isActive = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => selectTab(tab.key)}
                    aria-current={isActive ? 'page' : undefined}
                    className="w-full min-h-[46px] flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors qp-touch"
                    style={{
                      background: isActive ? 'var(--qp-accent-bg)' : 'transparent',
                      color: isActive ? 'var(--qp-gold)' : 'var(--qp-ink-secondary)',
                      border: isActive ? '1px solid var(--qp-border-strong)' : '1px solid transparent',
                    }}
                  >
                    <span className="shrink-0">{tab.icon}</span>
                    <span className="min-w-0 flex-1">
                      <span
                        className="block text-sm font-semibold truncate"
                        style={{ color: isActive ? 'var(--qp-ink)' : 'var(--qp-ink-secondary)' }}
                      >
                        {tab.label}
                      </span>
                      <span className="block text-xs truncate" style={{ color: 'var(--qp-ink-muted)' }}>
                        {tab.subtitle}
                      </span>
                    </span>
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Desktop Sidebar Utility Footer */}
          <div className="space-y-2.5 pt-4" style={{ borderTop: '1px solid var(--qp-border)' }}>
            {/* Theme Selector */}
            <div
              className="grid grid-cols-3 gap-1 rounded-xl p-1"
              style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
              role="group"
              aria-label="Pilih tema paparan"
            >
              {THEME_CYCLE.map((t) => {
                const active = appTheme === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAppTheme(t.id)}
                    aria-pressed={active}
                    className="min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap"
                    style={{
                      background: active ? 'var(--qp-gold-solid)' : 'transparent',
                      color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-muted)',
                    }}
                  >
                    {t.label}
                  </button>
                )
              })}
            </div>

            {/* Cloud Sync & Privacy Card */}
            <button
              type="button"
              onClick={() => setShowPrivacyModal(true)}
              className="w-full min-h-[44px] flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-colors qp-touch"
              style={{
                background: 'var(--qp-emerald-bg)',
                color: 'var(--qp-emerald)',
                border: '1px solid var(--qp-emerald-border)',
              }}
            >
              <span className="flex items-center gap-2 min-w-0">
                {user ? <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" /> : <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />}
                <span className="truncate">
                  {user
                    ? syncing
                      ? 'Menyegerak...'
                      : `${user.displayName?.split(' ')[0] || 'Akaun'} · Awan`
                    : 'Privasi & Awan'}
                </span>
              </span>
            </button>

            {authReady && !user && (
              <button
                type="button"
                onClick={() => void signIn()}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors qp-touch"
                style={{
                  background: 'var(--qp-accent-bg)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-accent-border)',
                }}
              >
                <LogIn className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span>Log Masuk Google</span>
              </button>
            )}
          </div>
        </aside>

        {/* Right / Main Workspace Column */}
        <div className="relative flex flex-1 min-w-0 flex-col">
          {/* Mobile / Tablet Compact Top Bar (< lg) — non-sticky so fixed mobile chrome stays <= 9% */}
          <header
            className="flex lg:hidden items-center justify-between gap-2 px-3 sm:px-5 py-2"
            style={{ borderBottom: '1px solid var(--qp-border)' }}
          >
            <button
              type="button"
              onClick={() => setShowPrivacyModal(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap shrink-0 qp-touch"
              style={{
                background: 'var(--qp-emerald-bg)',
                color: 'var(--qp-emerald)',
                border: '1px solid var(--qp-emerald-border)',
              }}
              aria-label="Buka tetapan privasi, segerak awan dan sandaran"
            >
              {user ? <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" /> : <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />}
              <span className="truncate max-w-[125px]">
                {user
                  ? syncing
                    ? 'Menyegerak...'
                    : `${user.displayName?.split(' ')[0] || 'Akaun'} · Awan`
                  : 'Bebas Iklan'}
              </span>
            </button>

            <div className="flex items-center gap-1.5">
              {authReady && !user && (
                <button
                  type="button"
                  onClick={() => void signIn()}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap shrink-0 qp-touch"
                  style={{
                    background: 'var(--qp-accent-bg)',
                    color: 'var(--qp-ink)',
                    border: '1px solid var(--qp-accent-border)',
                  }}
                >
                  <LogIn className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                  <span>Log Masuk</span>
                </button>
              )}
              <PWAInstallButton />
              <button
                type="button"
                onClick={cycleTheme}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold whitespace-nowrap shrink-0 qp-touch"
                style={{
                  background: 'var(--qp-gold-bg)',
                  color: 'var(--qp-gold)',
                  border: '1px solid var(--qp-gold-border)',
                }}
                aria-label={`Tukar tema paparan (kini ${currentThemeInfo.label})`}
              >
                {appTheme === 'dark' ? (
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                ) : appTheme === 'sepia' ? (
                  <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{currentThemeInfo.label}</span>
              </button>
            </div>
          </header>

          {/* Main Content Area */}
          <main className="flex flex-1 flex-col w-full max-w-5xl mx-auto pb-24 lg:pb-8">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeTab}
                className="flex flex-1 flex-col"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {renderTab()}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      {/* Accessible Privacy, Cloud Sync & Backup Dialog */}
      <AnimatePresence>
        {showPrivacyModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={() => setShowPrivacyModal(false)}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="privacy-modal-title"
              className="w-full max-w-md rounded-2xl p-5 shadow-2xl"
              style={{
                background: 'var(--qp-surface-solid)',
                border: '1px solid var(--qp-border-strong)',
                color: 'var(--qp-ink)',
              }}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5" style={{ color: 'var(--qp-emerald)' }} aria-hidden="true" />
                  <h2 id="privacy-modal-title" className="text-base font-bold">
                    Privasi &amp; Sandaran Data
                  </h2>
                </div>
                <button
                  ref={closeModalBtnRef}
                  type="button"
                  onClick={() => setShowPrivacyModal(false)}
                  aria-label="Tutup dialog privasi"
                  className="qp-touch-target rounded-xl"
                  style={{ color: 'var(--qp-ink-muted)' }}
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>

              <div
                className="rounded-xl p-3.5 mb-3.5 text-xs space-y-1.5"
                style={{ background: 'var(--qp-emerald-bg)', border: '1px solid var(--qp-emerald-border)' }}
              >
                <p className="font-semibold" style={{ color: 'var(--qp-emerald)' }}>
                  Janji Privasi QuranPulse
                </p>
                <p className="leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                  100% bebas iklan, tiada penjejakan pihak ketiga, dan data anda dilindungi oleh peraturan keselamatan Firestore khusus untuk akaun anda sahaja.
                </p>
              </div>

              {/* Firebase Cloud Sync Section */}
              <div
                className="rounded-xl p-3.5 mb-3.5 space-y-2.5"
                style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Cloud className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                    <span className="text-xs font-bold">Segerak Awan (Firebase)</span>
                  </div>
                  {lastSyncedAt && (
                    <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--qp-emerald)' }}>
                      Segerak: {lastSyncedAt}
                    </span>
                  )}
                </div>

                {user ? (
                  <div className="space-y-2.5">
                    <div className="text-xs" style={{ color: 'var(--qp-ink-secondary)' }}>
                      Log masuk sebagai <span className="font-semibold" style={{ color: 'var(--qp-ink)' }}>{user.displayName || user.email}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => void syncNow()}
                        disabled={syncing}
                        className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold disabled:opacity-50 qp-touch"
                        style={{
                          background: 'var(--qp-gold-bg)',
                          color: 'var(--qp-gold)',
                          border: '1px solid var(--qp-gold-border)',
                        }}
                      >
                        <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
                        <span>{syncing ? 'Menyegerak...' : 'Segerak Kini'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void signOutUser()}
                        className="min-h-[44px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold qp-touch"
                        style={{
                          background: 'var(--qp-rose-bg)',
                          color: 'var(--qp-rose)',
                          border: '1px solid var(--qp-rose-border)',
                        }}
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        <span>Log Keluar</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                      Log masuk Google untuk simpan kemajuan Khatam, Rekod Solat, Jurnal Tadabbur &amp; Profil Anak secara automatik merentas peranti.
                    </p>
                    <button
                      type="button"
                      onClick={() => void signIn()}
                      className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs font-semibold qp-touch"
                      style={{ background: 'var(--qp-gold-solid)', color: 'var(--qp-gold-ink)' }}
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>Log Masuk Dengan Google</span>
                    </button>
                  </div>
                )}

                {syncError && (
                  <p role="alert" className="text-xs" style={{ color: 'var(--qp-rose)' }}>
                    {syncError}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs font-semibold qp-touch"
                  style={{
                    background: 'var(--qp-gold-bg)',
                    color: 'var(--qp-gold)',
                    border: '1px solid var(--qp-gold-border)',
                  }}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Muat Turun Sandaran Offline (JSON)</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs font-semibold qp-touch"
                  style={{
                    background: 'var(--qp-accent-bg)',
                    color: 'var(--qp-ink)',
                    border: '1px solid var(--qp-accent-border)',
                  }}
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Pulihkan Daripada Fail Sandaran</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  className="hidden"
                  onChange={handleImportBackup}
                />
              </div>

              {backupNotice && (
                <div
                  role="status"
                  aria-live="polite"
                  className="mt-3 flex items-center gap-1.5 text-xs font-medium"
                  style={{ color: 'var(--qp-emerald)' }}
                >
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>{backupNotice}</span>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile / Tablet Fixed Bottom Navigation (< lg) — compact 64px height (< 8% of 812px viewport) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden"
        style={{
          background: 'var(--qp-surface-nav)',
          backdropFilter: 'blur(16px)',
          WebkitBackdropFilter: 'blur(16px)',
          borderTop: '1px solid var(--qp-border)',
        }}
      >
        <div
          className="mx-auto grid max-w-xl grid-cols-5 items-center px-1 pt-1"
          style={{ paddingBottom: 'max(6px, env(safe-area-inset-bottom))' }}
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => selectTab(tab.key)}
                aria-current={isActive ? 'page' : undefined}
                className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 transition-colors qp-touch"
                style={{
                  color: isActive ? 'var(--qp-gold)' : 'var(--qp-ink-muted)',
                  background: isActive ? 'var(--qp-gold-bg)' : 'transparent',
                }}
              >
                {tab.icon}
                <span className="text-[11px] font-semibold leading-tight whitespace-nowrap">
                  {tab.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
