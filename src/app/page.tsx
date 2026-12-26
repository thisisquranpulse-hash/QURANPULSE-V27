'use client'

import { useEffect, useState } from 'react'
import { AppShell } from '@/components/quranpulse/AppShell'
import { SplashScreen } from '@/components/quranpulse/SplashScreen'

const SPLASH_SEEN_KEY = 'qp_splash_seen'

export default function Home() {
  const [showSplash, setShowSplash] = useState(false)
  const [appReady, setAppReady] = useState(true)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const autostart = params.get('autostart') === '1'
    let alreadySeen = false
    try {
      alreadySeen = window.sessionStorage.getItem(SPLASH_SEEN_KEY) === '1'
    } catch {
      alreadySeen = true
    }

    if (autostart || alreadySeen) {
      return
    }

    try {
      window.sessionStorage.setItem(SPLASH_SEEN_KEY, '1')
    } catch {
      // Ignore restricted storage in sandboxed iframes
    }
    const showTimer = setTimeout(() => {
      setShowSplash(true)
    }, 0)
    const hideTimer = setTimeout(() => {
      setShowSplash(false)
      setAppReady(true)
    }, 1600)

    return () => {
      clearTimeout(showTimer)
      clearTimeout(hideTimer)
    }
  }, [])

  return (
    <div className="qp-shell qp-geometric-bg" style={{ background: '#1a1a4a', minHeight: '100dvh' }}>
      <SplashScreen isVisible={showSplash} />
      {appReady && <AppShell />}
    </div>
  )
}
