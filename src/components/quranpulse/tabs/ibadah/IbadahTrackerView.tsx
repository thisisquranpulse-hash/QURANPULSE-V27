'use client'

import { useState, useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { motion } from 'framer-motion'
import { Check, Moon, ShieldCheck, CalendarDays, Plus, Minus, Sparkles } from 'lucide-react'
import { useQuranPulseStore, type PrayerKey } from '@/stores/quranpulse-store'

const PRAYERS: { key: PrayerKey; label: string; arabic: string }[] = [
  { key: 'subuh', label: 'Subuh', arabic: 'الفجر' },
  { key: 'zohor', label: 'Zohor', arabic: 'الظهر' },
  { key: 'asar', label: 'Asar', arabic: 'العصر' },
  { key: 'maghrib', label: 'Maghrib', arabic: 'المغرب' },
  { key: 'isyak', label: 'Isyak', arabic: 'العشاء' },
]

function getMalaysiaDateKey(offsetDays = 0): string {
  const target = new Date(Date.now() + offsetDays * 86400000)
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kuala_Lumpur' }).format(target)
}

function getMalaysiaShortDay(offsetDays: number): string {
  const target = new Date(Date.now() + offsetDays * 86400000)
  return new Intl.DateTimeFormat('ms-MY', { weekday: 'short', timeZone: 'Asia/Kuala_Lumpur' }).format(target)
}

export function IbadahTrackerView() {
  const {
    prayerLogs,
    togglePrayerLog,
    menstruationPause,
    setMenstruationPause,
    qadaFastingOwed,
    qadaFastingDone,
    setQadaFasting,
    addXp,
  } = useQuranPulseStore(
    useShallow((s) => ({
      prayerLogs: s.prayerLogs,
      togglePrayerLog: s.togglePrayerLog,
      menstruationPause: s.menstruationPause,
      setMenstruationPause: s.setMenstruationPause,
      qadaFastingOwed: s.qadaFastingOwed,
      qadaFastingDone: s.qadaFastingDone,
      setQadaFasting: s.setQadaFasting,
      addXp: s.addXp,
    }))
  )

  const [todayKey, setTodayKey] = useState('')
  const [recentDays, setRecentDays] = useState<Array<{ key: string; label: string }>>([])

  useEffect(() => {
    const timer = setTimeout(() => {
      setTodayKey(getMalaysiaDateKey(0))
      const days: Array<{ key: string; label: string }> = []
      for (let i = -6; i <= 0; i++) {
        days.push({ key: getMalaysiaDateKey(i), label: getMalaysiaShortDay(i) })
      }
      setRecentDays(days)
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  const todayLog = todayKey ? prayerLogs[todayKey] || {} : {}
  const completedCount = PRAYERS.filter((p) => Boolean(todayLog[p.key])).length
  const progressPct = Math.round((completedCount / PRAYERS.length) * 100)

  const handleTogglePrayer = (key: PrayerKey) => {
    if (!todayKey || menstruationPause) return
    const wasDone = Boolean(todayLog[key])
    togglePrayerLog(todayKey, key)
    if (!wasDone) addXp(10)
  }

  const remainingQada = Math.max(0, qadaFastingOwed - qadaFastingDone)
  const qadaPct = qadaFastingOwed > 0 ? Math.round((qadaFastingDone / qadaFastingOwed) * 100) : 0

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-6 space-y-4"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
    >
      {/* Daily Solat 5 Waktu Card */}
      <div
        className="rounded-2xl p-4"
        style={{
          background: 'linear-gradient(135deg, rgba(42,42,106,0.55), rgba(26,26,74,0.85))',
          border: '1px solid rgba(212,175,55,0.22)',
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-white">Rekod Solat Harian</h3>
            <p className="text-[11px]" style={{ color: 'rgba(204,204,204,0.55)' }}>
              {menstruationPause
                ? 'Mod Uzur / Haid aktif — rekod solat direhatkan tanpa hilang semangat'
                : `${completedCount} / 5 solat ditanda hari ini`}
            </p>
          </div>
          <div
            className="px-2.5 py-1 rounded-full text-xs font-bold"
            style={{
              background: completedCount === 5 ? 'rgba(34,197,94,0.18)' : 'rgba(212,175,55,0.15)',
              color: completedCount === 5 ? '#4ade80' : '#d4af37',
            }}
          >
            {menstruationPause ? 'Rehat' : `${progressPct}%`}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2 rounded-full overflow-hidden mb-3" style={{ background: 'rgba(74,74,166,0.2)' }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${menstruationPause ? 100 : progressPct}%`,
              background: menstruationPause
                ? 'linear-gradient(90deg, #ec4899, #a855f7)'
                : 'linear-gradient(90deg, #4a4aa6, #d4af37)',
            }}
          />
        </div>

        {/* 5 Prayer Buttons */}
        <div className="grid grid-cols-5 gap-2">
          {PRAYERS.map((prayer) => {
            const done = Boolean(todayLog[prayer.key])
            return (
              <button
                key={prayer.key}
                type="button"
                disabled={menstruationPause}
                onClick={() => handleTogglePrayer(prayer.key)}
                className="rounded-xl py-2.5 px-1 flex flex-col items-center gap-1 transition-all active:scale-95 disabled:opacity-45"
                style={{
                  background: done ? 'rgba(34,197,94,0.18)' : 'rgba(42,42,106,0.5)',
                  border: `1px solid ${done ? 'rgba(34,197,94,0.45)' : 'rgba(74,74,166,0.2)'}`,
                }}
              >
                <div
                  className="h-6 w-6 rounded-full flex items-center justify-center"
                  style={{
                    background: done ? '#22c55e' : 'rgba(74,74,166,0.25)',
                    color: done ? '#0d0d2e' : 'rgba(204,204,204,0.5)',
                  }}
                >
                  <Check className="h-3.5 w-3.5" />
                </div>
                <span className="text-[11px] font-semibold" style={{ color: done ? '#4ade80' : '#ffffff' }}>
                  {prayer.label}
                </span>
                <span className="text-[10px] font-arabic" style={{ color: 'rgba(204,204,204,0.45)' }}>
                  {prayer.arabic}
                </span>
              </button>
            )
          })}
        </div>

        {completedCount === 5 && !menstruationPause && (
          <div
            className="mt-3 rounded-xl px-3 py-2 flex items-center gap-2 text-xs"
            style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.25)', color: '#4ade80' }}
          >
            <Sparkles className="h-4 w-4 flex-shrink-0" />
            <span>Alhamdulillah! Lengkap 5 waktu hari ini. Semoga istiqamah.</span>
          </div>
        )}
      </div>

      {/* 7-Day Consistency Strip */}
      {recentDays.length > 0 && (
        <div
          className="rounded-2xl p-4"
          style={{ background: 'rgba(42,42,106,0.35)', border: '1px solid rgba(74,74,166,0.18)' }}
        >
          <div className="flex items-center gap-2 mb-3">
            <CalendarDays className="h-4 w-4" style={{ color: '#d4af37' }} />
            <h4 className="text-xs font-semibold text-white">Konsistensi 7 Hari Terakhir</h4>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {recentDays.map((day) => {
              const log = prayerLogs[day.key] || {}
              const count = PRAYERS.filter((p) => Boolean(log[p.key])).length
              const isToday = day.key === todayKey
              return (
                <div
                  key={day.key}
                  className="rounded-xl py-2 px-1 flex flex-col items-center gap-1"
                  style={{
                    background: isToday ? 'rgba(212,175,55,0.14)' : 'rgba(26,26,74,0.5)',
                    border: `1px solid ${isToday ? 'rgba(212,175,55,0.35)' : 'rgba(74,74,166,0.12)'}`,
                  }}
                >
                  <span className="text-[10px]" style={{ color: isToday ? '#d4af37' : 'rgba(204,204,204,0.5)' }}>
                    {day.label}
                  </span>
                  <div className="flex gap-0.5">
                    {PRAYERS.map((p) => (
                      <span
                        key={p.key}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          background: log[p.key] ? '#4ade80' : 'rgba(204,204,204,0.18)',
                        }}
                      />
                    ))}
                  </div>
                  <span className="text-[10px] font-semibold text-white">{count}/5</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Mod Haid / Uzur (Menstruation Pause) */}
      <div
        className="rounded-2xl p-4"
        style={{
          background: menstruationPause ? 'rgba(236,72,153,0.1)' : 'rgba(42,42,106,0.35)',
          border: `1px solid ${menstruationPause ? 'rgba(236,72,153,0.35)' : 'rgba(74,74,166,0.18)'}`,
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div
              className="h-9 w-9 rounded-xl flex items-center justify-center flex-shrink-0"
              style={{ background: 'rgba(236,72,153,0.16)', color: '#f472b6' }}
            >
              <Moon className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white">Mod Uzur / Haid (Muslimah)</h4>
              <p className="text-[11px] mt-0.5 leading-relaxed" style={{ color: 'rgba(204,204,204,0.6)' }}>
                Rehatkan semakan solat fardu tanpa menjejaskan rekod istiqamah. Anda masih boleh berzikir, berdoa, dan mendengar al-Quran.
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={menstruationPause}
            aria-label="Aktifkan Mod Uzur atau Haid"
            onClick={() => setMenstruationPause(!menstruationPause)}
            className="relative h-6 w-11 rounded-full flex-shrink-0 transition-colors"
            style={{ background: menstruationPause ? '#ec4899' : 'rgba(74,74,166,0.35)' }}
          >
            <span
              className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all"
              style={{ left: menstruationPause ? '22px' : '2px' }}
            />
          </button>
        </div>

        {menstruationPause && (
          <div className="mt-3 pt-3 flex items-center justify-between gap-2" style={{ borderTop: '1px solid rgba(236,72,153,0.2)' }}>
            <span className="text-[11px]" style={{ color: '#f9a8d4' }}>
              Bulan Ramadan? Tambah 1 hari ke rekod Puasa Qada&apos;:
            </span>
            <button
              type="button"
              onClick={() => setQadaFasting(qadaFastingOwed + 1, qadaFastingDone)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold"
              style={{ background: 'rgba(236,72,153,0.22)', color: '#fbcfe8', border: '1px solid rgba(236,72,153,0.35)' }}
            >
              +1 Hari Qada&apos;
            </button>
          </div>
        )}
      </div>

      {/* Penjejak Puasa Qada' */}
      <div
        className="rounded-2xl p-4"
        style={{ background: 'rgba(42,42,106,0.35)', border: '1px solid rgba(74,74,166,0.18)' }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="text-xs font-bold text-white">Penjejak Puasa Qada&apos; (Ganti)</h4>
            <p className="text-[11px]" style={{ color: 'rgba(204,204,204,0.55)' }}>
              {remainingQada === 0 && qadaFastingOwed > 0
                ? 'Tahniah! Semua hari puasa qada telah selesai diganti.'
                : `Baki perlu diganti: ${remainingQada} hari`}
            </p>
          </div>
          <span className="text-xs font-bold" style={{ color: '#d4af37' }}>
            {qadaFastingDone}/{qadaFastingOwed}
          </span>
        </div>

        {qadaFastingOwed > 0 && (
          <div className="h-2 rounded-full overflow-hidden mb-3" style={{ background: 'rgba(74,74,166,0.2)' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${qadaPct}%`, background: 'linear-gradient(90deg, #4a4aa6, #4ade80)' }}
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl p-3" style={{ background: 'rgba(26,26,74,0.55)', border: '1px solid rgba(74,74,166,0.15)' }}>
            <div className="text-[10px] mb-1.5" style={{ color: 'rgba(204,204,204,0.55)' }}>Jumlah Hari Qada&apos;</div>
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label="Kurangkan jumlah hari qada"
                onClick={() => setQadaFasting(Math.max(0, qadaFastingOwed - 1), qadaFastingDone)}
                className="h-7 w-7 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(74,74,166,0.25)', color: '#ffffff' }}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="text-base font-bold text-white">{qadaFastingOwed}</span>
              <button
                type="button"
                aria-label="Tambahkan jumlah hari qada"
                onClick={() => setQadaFasting(qadaFastingOwed + 1, qadaFastingDone)}
                className="h-7 w-7 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(74,74,166,0.25)', color: '#ffffff' }}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-xl p-3" style={{ background: 'rgba(26,26,74,0.55)', border: '1px solid rgba(34,197,94,0.2)' }}>
            <div className="text-[10px] mb-1.5" style={{ color: 'rgba(204,204,204,0.55)' }}>Telah Diganti</div>
            <div className="flex items-center justify-between">
              <button
                type="button"
                aria-label="Kurangkan hari telah diganti"
                onClick={() => setQadaFasting(qadaFastingOwed, Math.max(0, qadaFastingDone - 1))}
                className="h-7 w-7 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(34,197,94,0.18)', color: '#4ade80' }}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="text-base font-bold" style={{ color: '#4ade80' }}>{qadaFastingDone}</span>
              <button
                type="button"
                aria-label="Tambahkan hari telah diganti"
                onClick={() => setQadaFasting(qadaFastingOwed, Math.min(qadaFastingOwed, qadaFastingDone + 1))}
                className="h-7 w-7 rounded-lg flex items-center justify-center"
                style={{ background: 'rgba(34,197,94,0.18)', color: '#4ade80' }}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="flex items-center justify-center gap-1.5 text-[10px] py-1" style={{ color: 'rgba(204,204,204,0.45)' }}>
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
        <span>Semua rekod ibadah &amp; Mod Uzur disimpan secara peribadi di peranti anda sahaja.</span>
      </div>
    </motion.div>
  )
}
