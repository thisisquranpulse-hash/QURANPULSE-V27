'use client'

import { useEffect, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { AppShell } from '@/components/quranpulse/AppShell'
import { SplashScreen } from '@/components/quranpulse/SplashScreen'

const SPLASH_SEEN_KEY = 'qp_splash_seen'

export default function Home() {
  const [showSplash, setShowSplash] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const autostart = params.get('autostart') === '1'
    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let alreadySeen = false
    try {
      alreadySeen = window.sessionStorage.getItem(SPLASH_SEEN_KEY) === '1'
    } catch {
      alreadySeen = true
    }

    if (autostart || alreadySeen || prefersReduced) {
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
    }, 900)

    return () => {
      clearTimeout(showTimer)
      clearTimeout(hideTimer)
    }
  }, [])

  return (
    <MotionConfig reducedMotion="user">
      <div className="qp-shell qp-geometric-bg min-h-[100dvh]">
        <SplashScreen isVisible={showSplash} />
        <AppShell />
      </div>
    </MotionConfig>
  )
}
