'use client'

import React from 'react'
import {
  Search, BookOpen, Bookmark, Mic, X,
  Clock, Star, Trophy, Target, Grid3X3, Brain,
} from 'lucide-react'
import type { ReadingMode, FilterType } from './types'

interface QuranHeaderProps {
  readingMode: ReadingMode
  setReadingMode: (mode: ReadingMode) => void
  setView: (view: 'list' | 'reader') => void
  searchQuery: string
  setSearchQuery: (q: string) => void
  showSearch: boolean
  setShowSearch: (v: boolean) => void
  filter: FilterType
  setFilter: (f: FilterType) => void
  dailyGoal: 5 | 10 | 20 | 30
  setDailyGoal: (g: 5 | 10 | 20 | 30) => void
  dailyGoalProgress: number
  pagesReadToday: number
  versesRead: number
  totalQuranVerses: number
  khatamJuzCount: number
  streak: number
  showStatsBar: boolean
}

const MODE_TABS: { key: ReadingMode; label: string; icon: React.ReactNode }[] = [
  { key: 'surah', label: 'Surah', icon: <BookOpen className="h-4 w-4" aria-hidden="true" /> },
  { key: 'vocab', label: 'Fahami', icon: <Star className="h-4 w-4" aria-hidden="true" /> },
  { key: 'juz', label: 'Juz', icon: <Grid3X3 className="h-4 w-4" aria-hidden="true" /> },
  { key: 'bookmarks', label: 'Tanda', icon: <Bookmark className="h-4 w-4" aria-hidden="true" /> },
  { key: 'hafazan', label: 'Hafazan', icon: <Brain className="h-4 w-4" aria-hidden="true" /> },
  { key: 'recite', label: 'Baca', icon: <Mic className="h-4 w-4" aria-hidden="true" /> },
]

export function QuranHeader({
  readingMode,
  setReadingMode,
  setView,
  searchQuery,
  setSearchQuery,
  setShowSearch,
  filter,
  setFilter,
  dailyGoal,
  setDailyGoal,
  dailyGoalProgress,
  pagesReadToday,
  versesRead,
  totalQuranVerses,
  khatamJuzCount,
  streak,
  showStatsBar,
}: QuranHeaderProps) {
  const goalPct = Math.min((dailyGoalProgress / dailyGoal) * 100, 100)
  const khatamPct = Math.round((versesRead / totalQuranVerses) * 100)

  return (
    <>
      {/* Mode Tabs */}
      <div
        role="tablist"
        aria-label="Mod bacaan Al-Quran"
        className="flex gap-1.5 mb-3 overflow-x-auto pb-1"
        style={{ scrollbarWidth: 'none' }}
      >
        {MODE_TABS.map((tab) => {
          const active = readingMode === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={active}
              className="flex min-h-[44px] items-center gap-1.5 px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors qp-touch"
              style={{
                background: active ? 'var(--qp-gold-solid)' : 'var(--qp-surface)',
                color: active ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                border: `1px solid ${active ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
              }}
              onClick={() => {
                setReadingMode(tab.key)
                setView('list')
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Search Bar */}
      <div className="relative mb-3">
        <Search
          className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none"
          style={{ color: 'var(--qp-ink-muted)' }}
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Cari ayat, surah atau terjemahan"
          placeholder="Cari ayat, surah, terjemahan..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value)
            if (e.target.value.length >= 2) setShowSearch(true)
          }}
          onFocus={() => {
            if (searchQuery.length >= 2) setShowSearch(true)
          }}
          className="w-full min-h-[46px] rounded-xl pl-10 pr-24 py-2.5 text-sm outline-none"
          style={{
            background: 'var(--qp-surface)',
            border: '1px solid var(--qp-border)',
            color: 'var(--qp-ink)',
          }}
        />
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
          <button
            type="button"
            aria-label="Cari ayat dengan suara"
            className="qp-touch-target rounded-lg qp-touch"
            style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)' }}
            onClick={async () => {
              try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
                const mediaRecorder = new MediaRecorder(stream)
                const chunks: BlobPart[] = []
                mediaRecorder.ondataavailable = (e) => chunks.push(e.data)
                mediaRecorder.onstop = async () => {
                  const blob = new Blob(chunks, { type: 'audio/webm' })
                  const reader = new FileReader()
                  reader.onloadend = async () => {
                    const base64 = (reader.result as string).split(',')[1]
                    try {
                      const res = await fetch('/api/asr', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ audioBase64: base64 }),
                      })
                      const data = await res.json()
                      if (data.success && data.text) setSearchQuery(data.text)
                    } catch {
                      /* ignore */
                    }
                  }
                  reader.readAsDataURL(blob)
                  stream.getTracks().forEach((t) => t.stop())
                }
                mediaRecorder.start()
                setTimeout(() => mediaRecorder.stop(), 5000)
              } catch {
                /* mic not available */
              }
            }}
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
          </button>
          {searchQuery && (
            <button
              type="button"
              aria-label="Kosongkan carian"
              className="qp-touch-target rounded-lg"
              style={{ color: 'var(--qp-ink-muted)' }}
              onClick={() => {
                setSearchQuery('')
                setShowSearch(false)
              }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Stats Bar */}
      {showStatsBar && (
        <div className="space-y-2.5 mb-3">
          <div className="qp-card rounded-2xl p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-1.5">
                <Target className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span className="text-xs font-bold" style={{ color: 'var(--qp-ink)' }}>
                  Sasaran Harian
                </span>
              </div>
              <div className="flex items-center gap-1" role="group" aria-label="Pilih sasaran muka surat harian">
                {([5, 10, 20, 30] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    aria-pressed={dailyGoal === g}
                    className="min-h-[36px] min-w-[36px] px-2.5 rounded-lg text-xs font-semibold tabular-nums transition-colors"
                    style={{
                      background: dailyGoal === g ? 'var(--qp-gold-solid)' : 'var(--qp-surface-elevated)',
                      color: dailyGoal === g ? 'var(--qp-gold-ink)' : 'var(--qp-ink-secondary)',
                      border: `1px solid ${dailyGoal === g ? 'var(--qp-gold-solid)' : 'var(--qp-border)'}`,
                    }}
                    onClick={() => setDailyGoal(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
            <div
              className="h-2 rounded-full overflow-hidden"
              style={{ background: 'var(--qp-surface-elevated)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${goalPct}%`, background: 'var(--qp-gold-solid)' }}
              />
            </div>
            <div className="flex justify-between mt-1.5 text-xs tabular-nums">
              <span style={{ color: 'var(--qp-ink-muted)' }}>
                {dailyGoalProgress}/{dailyGoal} muka
              </span>
              <span
                className="font-semibold"
                style={{ color: dailyGoalProgress >= dailyGoal ? 'var(--qp-emerald)' : 'var(--qp-gold)' }}
              >
                {dailyGoalProgress >= dailyGoal ? 'Tercapai!' : `${Math.round(goalPct)}%`}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="qp-card rounded-xl p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Trophy className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                  Khatam
                </span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--qp-surface-elevated)' }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${khatamPct}%`, background: 'var(--qp-gold-solid)' }}
                />
              </div>
              <div className="text-xs mt-1 tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
                {khatamJuzCount}/30 Juz · {khatamPct}%
              </div>
            </div>

            <div className="qp-card rounded-xl p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Star className="h-3.5 w-3.5" style={{ color: 'var(--qp-accent)' }} aria-hidden="true" />
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-accent)' }}>
                  Hari Ini
                </span>
              </div>
              <div className="text-base font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                {pagesReadToday}
              </div>
              <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                muka dibaca
              </div>
            </div>

            <div className="qp-card rounded-xl p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Clock className="h-3.5 w-3.5" style={{ color: 'var(--qp-gold)' }} aria-hidden="true" />
                <span className="text-xs font-semibold" style={{ color: 'var(--qp-gold)' }}>
                  Streak
                </span>
              </div>
              <div className="text-base font-bold tabular-nums" style={{ color: 'var(--qp-ink)' }}>
                {streak} hari
              </div>
              <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                berturut-turut
              </div>
            </div>
          </div>

          {/* Filter buttons */}
          <div className="flex gap-2" role="group" aria-label="Tapis jenis surah">
            {(['all', 'meccan', 'medinan'] as FilterType[]).map((f) => {
              const active = filter === f
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={active}
                  className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition-colors qp-touch"
                  style={{
                    background: active ? 'var(--qp-accent-bg)' : 'var(--qp-surface)',
                    color: active ? 'var(--qp-accent)' : 'var(--qp-ink-secondary)',
                    border: `1px solid ${active ? 'var(--qp-accent-border)' : 'var(--qp-border)'}`,
                  }}
                  onClick={() => setFilter(f)}
                >
                  {f === 'all' ? 'Semua' : f === 'meccan' ? 'Makkiyah' : 'Madaniyyah'}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </>
  )
}
