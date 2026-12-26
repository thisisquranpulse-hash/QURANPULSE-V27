'use client'

import { Bookmark } from 'lucide-react'
import { type SurahInfo } from '@/lib/quran-data'

interface QuranSurahListProps {
  filteredSurahs: SurahInfo[]
  openSurah: (id: number) => void
  isSurahBookmarked: (id: number) => boolean
  toggleSurahBookmark: (id: number) => void
}

export function QuranSurahList({
  filteredSurahs,
  openSurah,
  isSurahBookmarked,
  toggleSurahBookmark,
}: QuranSurahListProps) {
  if (filteredSurahs.length === 0) {
    return (
      <div className="text-center py-10">
        <p className="text-sm" style={{ color: 'var(--qp-ink-muted)' }}>
          Tiada surah ditemui
        </p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
      {filteredSurahs.map((surah) => {
        const bookmarked = isSurahBookmarked(surah.id)
        return (
          <div
            key={surah.id}
            className="qp-list-item-virtual qp-card flex items-center justify-between gap-2 rounded-2xl p-2 pl-3 transition-colors"
          >
            <button
              type="button"
              onClick={() => openSurah(surah.id)}
              className="flex flex-1 min-w-0 min-h-[52px] items-center justify-between gap-3 text-left rounded-xl px-1 py-1 qp-touch"
              aria-label={`Buka Surah ${surah.id} ${surah.nameMs}, ${surah.versesCount} ayat`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold tabular-nums"
                  style={{ background: 'var(--qp-accent-bg)', color: 'var(--qp-accent)' }}
                >
                  {surah.id}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate" style={{ color: 'var(--qp-ink)' }}>
                    {surah.nameMs}
                  </div>
                  <div
                    className="flex items-center gap-1.5 mt-0.5 text-xs tabular-nums"
                    style={{ color: 'var(--qp-ink-muted)' }}
                  >
                    <span>{surah.versesCount} ayat</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className="font-medium"
                      style={{
                        color: surah.revelationType === 'Meccan' ? 'var(--qp-gold)' : 'var(--qp-accent)',
                      }}
                    >
                      {surah.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyyah'}
                    </span>
                  </div>
                </div>
              </div>
              <span
                className="text-lg font-arabic shrink-0"
                style={{ color: 'var(--qp-ink-secondary)' }}
                lang="ar"
              >
                {surah.name}
              </span>
            </button>

            <button
              type="button"
              aria-pressed={bookmarked}
              aria-label={bookmarked ? `Buang tanda Surah ${surah.nameMs}` : `Tanda Surah ${surah.nameMs}`}
              className="qp-touch-target shrink-0 rounded-xl qp-touch"
              style={{
                color: bookmarked ? 'var(--qp-gold)' : 'var(--qp-ink-muted)',
              }}
              onClick={() => toggleSurahBookmark(surah.id)}
            >
              <Bookmark
                className="h-4 w-4"
                fill={bookmarked ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
          </div>
        )
      })}
    </div>
  )
}
