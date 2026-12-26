'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import { Loader2, BookOpen, ExternalLink, RefreshCw } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import { IbadahHeader } from './ibadah/IbadahHeader'
import type { KhutbahEntry } from './ibadah/types'

function SubViewSkeleton() {
  return (
    <div className="flex-1 px-4 py-5 space-y-3" aria-busy="true">
      <div className="qp-skeleton h-28 w-full rounded-2xl" />
      <div className="qp-skeleton h-24 w-full rounded-2xl" />
    </div>
  )
}

const PrayerTimesView = dynamic(() => import('./ibadah/PrayerTimesView').then((m) => m.PrayerTimesView), { ssr: false, loading: () => <SubViewSkeleton /> })
const IbadahTrackerView = dynamic(() => import('./ibadah/IbadahTrackerView').then((m) => m.IbadahTrackerView), { ssr: false, loading: () => <SubViewSkeleton /> })
const AmalanMalaysiaView = dynamic(() => import('./ibadah/AmalanMalaysiaView').then((m) => m.AmalanMalaysiaView), { ssr: false, loading: () => <SubViewSkeleton /> })
const QiblaView = dynamic(() => import('./ibadah/QiblaView').then((m) => m.QiblaView), { ssr: false, loading: () => <SubViewSkeleton /> })
const TasbihView = dynamic(() => import('./ibadah/TasbihView').then((m) => m.TasbihView), { ssr: false, loading: () => <SubViewSkeleton /> })
const KalendarView = dynamic(() => import('./ibadah/KalendarView').then((m) => m.KalendarView), { ssr: false, loading: () => <SubViewSkeleton /> })
const HadithView = dynamic(() => import('./ibadah/HadithView').then((m) => m.HadithView), { ssr: false, loading: () => <SubViewSkeleton /> })

export function IbadahTab() {
  const activeView = useQuranPulseStore((s) => s.ibadahView)
  const setActiveView = useQuranPulseStore((s) => s.setIbadahView)

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <IbadahHeader activeView={activeView} onViewChange={setActiveView} />

      {activeView === 'prayer' && <PrayerTimesView />}
      {activeView === 'tracker' && <IbadahTrackerView />}
      {activeView === 'amalan' && <AmalanMalaysiaView />}
      {activeView === 'qibla' && <QiblaView />}
      {activeView === 'tasbih' && <TasbihView />}
      {activeView === 'kalendar' && <KalendarView />}
      {activeView === 'hadith' && <HadithView />}
      {activeView === 'khutbah' && <KhutbahView />}
    </div>
  )
}

function KhutbahView() {
  const [khutbahList, setKhutbahList] = useState<KhutbahEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const loadKhutbahData = async () => {
    const res = await fetch('/api/jakim/khutbah')
    if (!res.ok) throw new Error('Failed')
    const json = await res.json()
    const items: KhutbahEntry[] = Array.isArray(json.data)
      ? json.data
      : Array.isArray(json.khutbah)
        ? json.khutbah
        : []
    return items
  }

  const handleRefresh = async () => {
    setLoading(true)
    setError(false)
    try {
      const items = await loadKhutbahData()
      setKhutbahList(items)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    loadKhutbahData()
      .then((items) => {
        if (!cancelled) {
          setKhutbahList(items)
          setError(false)
        }
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div className="qp-scroll flex-1 overflow-y-auto px-4 pb-6 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-white">Khutbah Jumaat JAKIM</h3>
          <p className="text-[11px]" style={{ color: 'rgba(204,204,204,0.55)' }}>
            Rujukan teks khutbah rasmi Jabatan Kemajuan Islam Malaysia
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          className="p-2 rounded-xl"
          style={{ background: 'rgba(74,74,166,0.2)', color: '#d4af37' }}
          title="Muat semula khutbah"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading && (
        <div className="py-12 text-center">
          <Loader2 className="h-6 w-6 animate-spin mx-auto" style={{ color: '#d4af37' }} />
          <p className="text-xs mt-2" style={{ color: 'rgba(204,204,204,0.55)' }}>
            Memuatkan senarai khutbah JAKIM...
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl p-5 text-center" style={{ background: 'rgba(42,42,106,0.35)', border: '1px solid rgba(74,74,166,0.2)' }}>
          <p className="text-xs text-white mb-2">Gagal memuatkan data khutbah buat sementara waktu.</p>
          <a
            href="https://www.islam.gov.my/ms/e-khutbah"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold"
            style={{ color: '#d4af37' }}
          >
            Buka e-Khutbah JAKIM <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      {!loading && !error && khutbahList.length === 0 && (
        <div className="rounded-2xl p-5 text-center" style={{ background: 'rgba(42,42,106,0.35)', border: '1px solid rgba(74,74,166,0.2)' }}>
          <BookOpen className="h-7 w-7 mx-auto mb-2" style={{ color: '#d4af37' }} />
          <p className="text-xs text-white">Tiada entri khutbah baharu buat masa ini.</p>
          <a
            href="https://www.islam.gov.my/ms/e-khutbah"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold mt-2"
            style={{ color: '#d4af37' }}
          >
            Layari Portal e-Khutbah JAKIM <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      {!loading && khutbahList.length > 0 && (
        <div className="space-y-2.5">
          {khutbahList.map((entry, idx) => (
            <div
              key={entry.id || entry.title || idx}
              className="rounded-2xl p-4"
              style={{ background: 'rgba(42,42,106,0.38)', border: '1px solid rgba(74,74,166,0.18)' }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold text-white leading-snug">{entry.titleMs || entry.title}</h4>
                  <p className="text-[10px] mt-1" style={{ color: '#d4af37' }}>
                    {entry.date} {entry.source ? `· ${entry.source}` : ''}
                  </p>
                </div>
                {entry.contentUrl && (
                  <a
                    href={entry.contentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1"
                    style={{ background: 'rgba(212,175,55,0.15)', color: '#d4af37' }}
                  >
                    Buka <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
              {entry.title && entry.titleMs && entry.title !== entry.titleMs && (
                <p className="text-[11px] mt-1.5 leading-relaxed" style={{ color: 'rgba(204,204,204,0.65)' }}>
                  {entry.title}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
