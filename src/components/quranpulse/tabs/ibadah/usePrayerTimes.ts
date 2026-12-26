'use client'

import { useState, useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { PRAYER_TIMES_KL, getCurrentPrayerIndex } from '@/lib/quran-data'
import type { PrayerTimes, JakimZone } from './types'
import { jakimService } from '@/lib/jakim-service'

function getMalaysiaDateKey(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }).format(new Date())
}

export function usePrayerTimes() {
  const { prayerZone, setPrayerZone, cachedPrayerTimes, setCachedPrayerTimes } = useQuranPulseStore(
    useShallow((s) => ({
      prayerZone: s.prayerZone,
      setPrayerZone: s.setPrayerZone,
      cachedPrayerTimes: s.cachedPrayerTimes,
      setCachedPrayerTimes: s.setCachedPrayerTimes,
    }))
  )
  const [livePrayers, setLivePrayers] = useState<PrayerTimes | null>(null)
  const [loading, setLoading] = useState(true)
  const [zones] = useState<JakimZone[]>(() => jakimService.getZones())
  const [showZonePicker, setShowZonePicker] = useState(false)
  const [currentPrayerIdx, setCurrentPrayerIdx] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPrayerIdx(getCurrentPrayerIndex())
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function fetchPrayers() {
      const todayKey = getMalaysiaDateKey()
      if (
        cachedPrayerTimes &&
        cachedPrayerTimes.zone === prayerZone &&
        cachedPrayerTimes.date === todayKey
      ) {
        if (!cancelled) {
          setLivePrayers({
            zone: prayerZone,
            date: cachedPrayerTimes.data.date || todayKey,
            hijriDate: cachedPrayerTimes.data.hijri || '',
            fajr: cachedPrayerTimes.data.fajr,
            syuruk: cachedPrayerTimes.data.syuruk,
            dhuhr: cachedPrayerTimes.data.dhuhr,
            asr: cachedPrayerTimes.data.asr,
            maghrib: cachedPrayerTimes.data.maghrib,
            isha: cachedPrayerTimes.data.isha,
          })
          setLoading(false)
        }
        return
      }

      setLoading(true)
      try {
        const res = await fetch(`/api/jakim/solat?zone=${prayerZone}`)
        if (res.ok) {
          const data = await res.json()
          if (data.success && data.data && !cancelled) {
            setLivePrayers(data.data)
            setCachedPrayerTimes({
              zone: prayerZone,
              date: todayKey,
              data: {
                fajr: data.data.fajr,
                syuruk: data.data.syuruk,
                dhuhr: data.data.dhuhr,
                asr: data.data.asr,
                maghrib: data.data.maghrib,
                isha: data.data.isha,
                zone: prayerZone,
                date: data.data.date,
                hijri: data.data.hijriDate || data.data.hijri,
              },
            })
          }
        }
      } catch {
        // Fallback to static data
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void fetchPrayers()
    return () => {
      cancelled = true
    }
  }, [prayerZone, cachedPrayerTimes, setCachedPrayerTimes])

  const prayerList = livePrayers ? [
    { name: 'Subuh', nameMs: 'Subuh', time: livePrayers.fajr, icon: '🌅' },
    { name: 'Syuruk', nameMs: 'Syuruk', time: livePrayers.syuruk, icon: '☀️' },
    { name: 'Zohor', nameMs: 'Zohor', time: livePrayers.dhuhr, icon: '🌞' },
    { name: 'Asar', nameMs: 'Asar', time: livePrayers.asr, icon: '🌤️' },
    { name: 'Maghrib', nameMs: 'Maghrib', time: livePrayers.maghrib, icon: '🌅' },
    { name: 'Isyak', nameMs: 'Isyak', time: livePrayers.isha, icon: '🌙' },
  ] : PRAYER_TIMES_KL.map(p => ({ name: p.name, nameMs: p.nameMs, time: p.time, icon: p.icon }))

  const currentZone = zones.find(z => z.code === prayerZone)
  const zonesByState = zones.reduce<Record<string, JakimZone[]>>((acc, z) => {
    if (!acc[z.stateMs]) acc[z.stateMs] = []
    acc[z.stateMs].push(z)
    return acc
  }, {})

  return {
    prayerZone,
    setPrayerZone,
    livePrayers,
    loading,
    zones,
    showZonePicker,
    setShowZonePicker,
    currentPrayerIdx,
    prayerList,
    currentZone,
    zonesByState,
  }
}
