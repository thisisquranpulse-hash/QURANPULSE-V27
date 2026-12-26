'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Clock, ChevronRight, BookCheck, HeartHandshake, Shield } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { PRAYER_TIMES_KL } from '@/lib/quran-data'
import type { PrayerTimes } from '@/lib/jakim-service'

function CircularProgressRing({
  progress,
  size,
  strokeWidth,
}: {
  progress: number
  size: number
  strokeWidth: number
}) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (progress / 100) * circumference

  return (
    <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="var(--qp-border)"
        strokeWidth={strokeWidth}
        fill="none"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke="var(--qp-gold-solid)"
        strokeWidth={strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
      />
    </svg>
  )
}

export const PrayerCountdownCard = React.memo(function PrayerCountdownCard({
  mounted,
}: {
  mounted: boolean
}) {
  const selectedZone = useQuranPulseStore((s) => s.selectedZone)
  const cachedPrayerTimes = useQuranPulseStore((s) => s.cachedPrayerTimes)
  const setCachedPrayerTimes = useQuranPulseStore((s) => s.setCachedPrayerTimes)
  const setIbadahView = useQuranPulseStore((s) => s.setIbadahView)
  const setActiveTab = useQuranPulseStore((s) => s.setActiveTab)

  const [livePrayers, setLivePrayers] = useState<PrayerTimes | null>(null)
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 })

  // Fetch JAKIM prayer times with daily client cache
  useEffect(() => {
    if (!mounted) return
    const todayKey = new Date().toISOString().slice(0, 10)

    if (
      cachedPrayerTimes &&
      cachedPrayerTimes.zone === selectedZone &&
      cachedPrayerTimes.date === todayKey
    ) {
      const timer = setTimeout(() => {
        setLivePrayers(cachedPrayerTimes.data as PrayerTimes)
      }, 0)
      return () => clearTimeout(timer)
    }

    let cancelled = false
    async function fetchPrayers() {
      try {
        const res = await fetch(`/api/jakim/solat?zone=${selectedZone}`)
        if (res.ok) {
          const data = await res.json()
          if (!cancelled && data.success && data.data) {
            setLivePrayers(data.data)
            setCachedPrayerTimes({ zone: selectedZone, date: todayKey, data: data.data })
          }
        }
      } catch {
        // Fallback to local KL times
      }
    }
    void fetchPrayers()
    return () => {
      cancelled = true
    }
  }, [mounted, selectedZone, cachedPrayerTimes, setCachedPrayerTimes])

  // Isolated 1-second countdown interval (only re-renders this card, never HomeTab)
  useEffect(() => {
    if (!mounted) return

    const prayerList = livePrayers
      ? [
          { name: 'Subuh', time: livePrayers.fajr },
          { name: 'Syuruk', time: livePrayers.syuruk },
          { name: 'Zohor', time: livePrayers.dhuhr },
          { name: 'Asar', time: livePrayers.asr },
          { name: 'Maghrib', time: livePrayers.maghrib },
          { name: 'Isyak', time: livePrayers.isha },
        ]
      : PRAYER_TIMES_KL.map((p) => ({ name: p.nameMs, time: p.time }))

    const updateCountdown = () => {
      const now = new Date()
      const currentTotal = now.getHours() * 60 + now.getMinutes()
      let nextIdx = 0
      for (let i = 0; i < prayerList.length; i++) {
        const [h, m] = prayerList[i].time.split(':').map((v) => parseInt(v || '0', 10))
        if (currentTotal < h * 60 + m) {
          nextIdx = i
          break
        }
        if (i === prayerList.length - 1) nextIdx = 0
      }

      const [nextH, nextM] = prayerList[nextIdx].time.split(':').map((v) => parseInt(v || '0', 10))
      let diffMinutes = nextH * 60 + nextM - currentTotal
      if (diffMinutes < 0) diffMinutes += 24 * 60

      const hours = Math.floor(diffMinutes / 60)
      const minutes = diffMinutes % 60
      const seconds = 60 - now.getSeconds()
      setCountdown({ hours, minutes, seconds: seconds >= 60 ? 0 : seconds })
    }

    updateCountdown()
    const interval = setInterval(updateCountdown, 1000)
    return () => clearInterval(interval)
  }, [mounted, livePrayers])

  const nextPrayerInfo = useMemo(() => {
    if (!mounted) return { name: 'Subuh', time: '05:55' }
    const prayerList = livePrayers
      ? [
          { name: 'Subuh', time: livePrayers.fajr },
          { name: 'Syuruk', time: livePrayers.syuruk },
          { name: 'Zohor', time: livePrayers.dhuhr },
          { name: 'Asar', time: livePrayers.asr },
          { name: 'Maghrib', time: livePrayers.maghrib },
          { name: 'Isyak', time: livePrayers.isha },
        ]
      : PRAYER_TIMES_KL.map((p) => ({ name: p.nameMs, time: p.time }))

    const now = new Date()
    const currentTotal = now.getHours() * 60 + now.getMinutes()
    for (const p of prayerList) {
      const [h, m] = p.time.split(':').map((v) => parseInt(v || '0', 10))
      if (currentTotal < h * 60 + m) return p
    }
    return prayerList[0]
  }, [mounted, livePrayers])

  const prayerProgress =
    countdown.hours * 60 + countdown.minutes > 0
      ? Math.max(0, 100 - ((countdown.hours * 60 + countdown.minutes) / 180) * 100)
      : 0

  return (
    <section
      aria-label="Waktu solat seterusnya"
      className="qp-card-hero rounded-2xl p-4 sm:p-5 flex flex-col justify-between"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Clean unboxed metadata row */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--qp-ink-muted)' }}>
            <span style={{ color: 'var(--qp-accent)' }}>Solat Seterusnya</span>
            <span aria-hidden="true">·</span>
            <span>{selectedZone}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--qp-gold)' }}>
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              JAKIM
            </span>
          </div>

          <div className="flex items-baseline gap-2.5 mt-1.5">
            <h2 className="text-2xl font-bold tracking-tight" style={{ color: 'var(--qp-ink)' }}>
              {nextPrayerInfo.name}
            </h2>
            <span className="text-sm font-semibold tabular-nums" style={{ color: 'var(--qp-ink-secondary)' }}>
              {nextPrayerInfo.time}
            </span>
          </div>

          <div
            className="text-3xl font-bold mt-1 font-mono tabular-nums tracking-tight"
            style={{ color: 'var(--qp-gold)' }}
            aria-live="off"
          >
            {mounted
              ? `${String(countdown.hours).padStart(2, '0')}:${String(countdown.minutes).padStart(2, '0')}:${String(countdown.seconds).padStart(2, '0')}`
              : '--:--:--'}
          </div>
        </div>

        <div className="relative flex items-center justify-center shrink-0">
          <CircularProgressRing progress={prayerProgress} size={76} strokeWidth={5} />
          <div className="absolute flex items-center justify-center">
            <Clock className="h-5 w-5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* 44px minimum touch target shortcut buttons */}
      <div className="flex flex-wrap gap-2 mt-4">
        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold px-3.5 rounded-xl whitespace-nowrap qp-touch"
          style={{
            background: 'var(--qp-gold-solid)',
            color: 'var(--qp-gold-ink)',
          }}
          onClick={() => {
            setIbadahView('prayer')
            setActiveTab('ibadah')
          }}
        >
          <span>Waktu Solat</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold px-3.5 rounded-xl whitespace-nowrap qp-touch"
          style={{
            background: 'var(--qp-accent-bg)',
            color: 'var(--qp-ink)',
            border: '1px solid var(--qp-accent-border)',
          }}
          onClick={() => {
            setIbadahView('tracker')
            setActiveTab('ibadah')
          }}
        >
          <BookCheck className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
          <span>Rekod Solat</span>
        </button>

        <button
          type="button"
          className="inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold px-3.5 rounded-xl whitespace-nowrap qp-touch"
          style={{
            background: 'var(--qp-emerald-bg)',
            color: 'var(--qp-emerald)',
            border: '1px solid var(--qp-emerald-border)',
          }}
          onClick={() => {
            setIbadahView('amalan')
            setActiveTab('ibadah')
          }}
        >
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          <span>Al-Mathurat</span>
        </button>
      </div>
    </section>
  )
})
