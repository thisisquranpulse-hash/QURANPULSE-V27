'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import {
  Search,
  BookOpen,
  ShieldCheck,
  GraduationCap,
  Bookmark,
  ChevronLeft,
  ExternalLink,
  Copy,
  Check,
  Sparkles,
  Loader2,
  X,
  RefreshCw,
  Shuffle,
  Eye,
} from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { useQuranPulseStore } from '@/stores/quranpulse-store'
import {
  MYHADITH_COLLECTIONS,
  MYHADITH_STATUSES,
  type MyHadithSummary,
  type MyHadithDetail,
  type ManhalSummary,
  type ManhalDetail,
  type IlmuSummary,
  type IlmuDetail,
  type IlmuKind,
} from '@/lib/myhadith-parser'
import { HADITH_COLLECTION } from './types'

type HadithSubTab = 'jakim' | 'manhal' | 'ilmu' | 'pilihan'

const QUICK_TOPICS = ['Niat', 'Solat', 'Puasa', 'Jumaat', 'Doa', 'Akhlak']
const SAVED_HADITH_KEY = 'quranpulse-saved-myhadith'

function getStatusColors(status: string): { bg: string; text: string; border: string } {
  const s = status.toLowerCase()
  if (s.includes('sahih')) {
    return {
      bg: 'var(--qp-emerald-soft)',
      text: 'var(--qp-emerald)',
      border: 'rgba(16, 185, 129, 0.3)',
    }
  }
  if (s.includes('hasan')) {
    return {
      bg: 'var(--qp-gold-soft)',
      text: 'var(--qp-gold)',
      border: 'rgba(212, 175, 55, 0.35)',
    }
  }
  if (s.includes('dhaif') || s.includes('daif') || s.includes('maudhu')) {
    return {
      bg: 'rgba(239, 68, 68, 0.14)',
      text: '#ef4444',
      border: 'rgba(239, 68, 68, 0.3)',
    }
  }
  return {
    bg: 'var(--qp-accent-soft)',
    text: 'var(--qp-accent)',
    border: 'var(--qp-border)',
  }
}

export function HadithView() {
  const { setActiveTab, setUstazDraftPrompt, addXp } = useQuranPulseStore(
    useShallow((s) => ({
      setActiveTab: s.setActiveTab,
      setUstazDraftPrompt: s.setUstazDraftPrompt,
      addXp: s.addXp,
    }))
  )

  const [subTab, setSubTab] = useState<HadithSubTab>('jakim')

  // ─── Carian myHadith JAKIM State ─────────────────────────────────────────
  const [keyword, setKeyword] = useState('')
  const [submittedKeyword, setSubmittedKeyword] = useState('')
  const [koleksiId, setKoleksiId] = useState<string>('')
  const [statusId, setStatusId] = useState<string>('')
  const [results, setResults] = useState<MyHadithSummary[]>([])
  const [totalResults, setTotalResults] = useState<number>(584)
  const [page, setPage] = useState<number>(1)
  const [hasNextPage, setHasNextPage] = useState<boolean>(false)
  const [isLoadingSearch, setIsLoadingSearch] = useState<boolean>(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [dataSource, setDataSource] = useState<'myhadith-jakim' | 'fallback'>('myhadith-jakim')

  // Hadith Detail Reader State
  const [selectedHadith, setSelectedHadith] = useState<MyHadithDetail | null>(null)
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  // Saved myHadith Bookmarks (localStorage)
  const [savedHadiths, setSavedHadiths] = useState<MyHadithSummary[]>([])

  // ─── Manhal (Semakan Hadis) State ────────────────────────────────────────
  const [manhalItems, setManhalItems] = useState<ManhalSummary[]>([])
  const [manhalFilter, setManhalFilter] = useState('')
  const [isLoadingManhal, setIsLoadingManhal] = useState(false)
  const [selectedManhal, setSelectedManhal] = useState<ManhalDetail | null>(null)
  const [isLoadingManhalDetail, setIsLoadingManhalDetail] = useState(false)

  // ─── Ilmu & Glosari State ────────────────────────────────────────────────
  const [ilmuKind, setIlmuKind] = useState<IlmuKind>('jenis')
  const [ilmuCache, setIlmuCache] = useState<Record<IlmuKind, IlmuSummary[]>>({
    jenis: [],
    glosari: [],
  })
  const [ilmuFilter, setIlmuFilter] = useState('')
  const [isLoadingIlmu, setIsLoadingIlmu] = useState(false)
  const [selectedIlmu, setSelectedIlmu] = useState<IlmuDetail | null>(null)
  const [isLoadingIlmuDetail, setIsLoadingIlmuDetail] = useState(false)

  // ─── Offline Curated Hadis Hari Ini State ────────────────────────────────
  const [curatedIdx, setCuratedIdx] = useState(0)

  // Hydrate saved hadiths & daily curated index on client
  useEffect(() => {
    const dayOfYear = Math.floor(
      (Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / (1000 * 60 * 60 * 24)
    )
    const timer = setTimeout(() => {
      setCuratedIdx(dayOfYear % HADITH_COLLECTION.length)
      try {
        const raw = localStorage.getItem(SAVED_HADITH_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed)) setSavedHadiths(parsed)
        }
      } catch {
        // Ignore storage errors
      }
    }, 0)
    return () => clearTimeout(timer)
  }, [])

  const toggleSaveHadith = useCallback((item: MyHadithSummary) => {
    setSavedHadiths((prev) => {
      const exists = prev.some((h) => h.id === item.id)
      const next = exists ? prev.filter((h) => h.id !== item.id) : [item, ...prev].slice(0, 60)
      try {
        localStorage.setItem(SAVED_HADITH_KEY, JSON.stringify(next))
      } catch {
        // Ignore quota errors
      }
      return next
    })
  }, [])

  const isSaved = useCallback(
    (id: number) => savedHadiths.some((h) => h.id === id),
    [savedHadiths]
  )

  // ─── Fetch Carian myHadith ───────────────────────────────────────────────
  const fetchSearch = useCallback(
    async (opts: { kw: string; kol: string; st: string; pg: number; append?: boolean }) => {
      setIsLoadingSearch(true)
      setSearchError(null)
      try {
        const qs = new URLSearchParams()
        if (opts.kw.trim()) qs.set('keyword', opts.kw.trim())
        if (opts.kol) qs.set('koleksi_id', opts.kol)
        if (opts.st) qs.set('status_id', opts.st)
        if (opts.pg > 1) qs.set('page', String(opts.pg))

        const res = await fetch(`/api/jakim/myhadith/search?${qs.toString()}`)
        const data = await res.json()
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Gagal memuatkan data myHadith JAKIM')
        }

        const incoming: MyHadithSummary[] = Array.isArray(data.items) ? data.items : []
        setResults((prev) =>
          opts.append
            ? [...prev, ...incoming.filter((x) => !prev.some((p) => p.id === x.id))]
            : incoming
        )
        if (!opts.append) {
          setTotalResults(typeof data.total === 'number' ? data.total : incoming.length)
        }
        setPage(opts.pg)
        setHasNextPage(Boolean(data.hasNextPage))
        setDataSource(data.source === 'fallback' ? 'fallback' : 'myhadith-jakim')
      } catch (err) {
        setSearchError(err instanceof Error ? err.message : 'Ralat sambungan ke myHadith JAKIM')
      } finally {
        setIsLoadingSearch(false)
      }
    },
    []
  )

  // Initial load & filter reactivity for JAKIM tab
  useEffect(() => {
    if (subTab !== 'jakim') return
    const timer = setTimeout(() => {
      void fetchSearch({ kw: submittedKeyword, kol: koleksiId, st: statusId, pg: 1, append: false })
    }, 0)
    return () => clearTimeout(timer)
  }, [subTab, submittedKeyword, koleksiId, statusId, fetchSearch])

  const openHadithDetail = useCallback(
    async (id: number) => {
      setIsLoadingDetail(true)
      setDetailError(null)
      try {
        const res = await fetch(`/api/jakim/myhadith/hadith?id=${id}`)
        const data = await res.json()
        if (!res.ok || !data.success || !data.data) {
          throw new Error(data.error || 'Butiran hadis tidak tersedia buat masa ini.')
        }
        setSelectedHadith(data.data as MyHadithDetail)
        addXp(5)
      } catch (err) {
        setDetailError(err instanceof Error ? err.message : 'Gagal memuatkan butiran hadis.')
      } finally {
        setIsLoadingDetail(false)
      }
    },
    [addXp]
  )

  // ─── Fetch Manhal List & Detail ──────────────────────────────────────────
  useEffect(() => {
    if (subTab !== 'manhal' || manhalItems.length > 0) return
    let cancelled = false
    const timer = setTimeout(() => {
      if (cancelled) return
      setIsLoadingManhal(true)
      fetch('/api/jakim/myhadith/manhal')
        .then((r) => r.json())
        .then((data) => {
          if (!cancelled && data.success && Array.isArray(data.items)) {
            setManhalItems(data.items)
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setIsLoadingManhal(false)
        })
    }, 0)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [subTab, manhalItems.length])

  const openManhalDetail = useCallback(
    async (id: number) => {
      setIsLoadingManhalDetail(true)
      try {
        const res = await fetch(`/api/jakim/myhadith/manhal?id=${id}`)
        const data = await res.json()
        if (res.ok && data.success && data.data) {
          setSelectedManhal(data.data as ManhalDetail)
          addXp(5)
        }
      } finally {
        setIsLoadingManhalDetail(false)
      }
    },
    [addXp]
  )

  // ─── Fetch Ilmu & Glosari List & Detail ──────────────────────────────────
  useEffect(() => {
    if (subTab !== 'ilmu' || ilmuCache[ilmuKind].length > 0) return
    let cancelled = false
    const timer = setTimeout(() => {
      if (cancelled) return
      setIsLoadingIlmu(true)
      fetch(`/api/jakim/myhadith/ilmu?kind=${ilmuKind}`)
        .then((r) => r.json())
        .then((data) => {
          if (!cancelled && data.success && Array.isArray(data.items)) {
            setIlmuCache((prev) => ({ ...prev, [ilmuKind]: data.items }))
          }
        })
        .catch(() => {})
        .finally(() => {
          if (!cancelled) setIsLoadingIlmu(false)
        })
    }, 0)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [subTab, ilmuKind, ilmuCache])

  const openIlmuDetail = useCallback(async (kind: IlmuKind, id: number) => {
    setIsLoadingIlmuDetail(true)
    try {
      const res = await fetch(`/api/jakim/myhadith/ilmu?kind=${kind}&id=${id}`)
      const data = await res.json()
      if (res.ok && data.success && data.data) {
        setSelectedIlmu(data.data as IlmuDetail)
      }
    } finally {
      setIsLoadingIlmuDetail(false)
    }
  }, [])

  // ─── Handoff to Ustaz AI & Copy Helpers ──────────────────────────────────
  const askUstazAbout = useCallback(
    (prompt: string) => {
      setUstazDraftPrompt(prompt)
      setActiveTab('ustaz-ai')
    },
    [setUstazDraftPrompt, setActiveTab]
  )

  const handleCopyText = useCallback((id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {})
    setCopiedId(id)
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000)
  }, [])

  const filteredManhal = useMemo(() => {
    const q = manhalFilter.trim().toLowerCase()
    if (!q) return manhalItems
    return manhalItems.filter(
      (m) => m.title.toLowerCase().includes(q) || m.excerpt.toLowerCase().includes(q)
    )
  }, [manhalItems, manhalFilter])

  const filteredIlmu = useMemo(() => {
    const list = ilmuCache[ilmuKind] || []
    const q = ilmuFilter.trim().toLowerCase()
    if (!q) return list
    return list.filter(
      (item) => item.title.toLowerCase().includes(q) || item.excerpt.toLowerCase().includes(q)
    )
  }, [ilmuCache, ilmuKind, ilmuFilter])

  const curatedHadith = HADITH_COLLECTION[curatedIdx] || HADITH_COLLECTION[0]

  // ─── Detail Views (Hadith / Manhal / Ilmu) ───────────────────────────────
  if (selectedHadith) {
    const badge = getStatusColors(selectedHadith.metadata.status || 'Sahih')
    const summaryItem: MyHadithSummary = {
      id: selectedHadith.id,
      title: selectedHadith.title,
      arabicExcerpt: selectedHadith.matanArabic.slice(0, 140),
      malayExcerpt: selectedHadith.maksudMs.slice(0, 180),
      collection: selectedHadith.metadata.koleksi,
      perawi: selectedHadith.metadata.perawi,
      status: selectedHadith.metadata.status,
      sourceUrl: selectedHadith.sourceUrl,
    }
    const bookmarked = isSaved(selectedHadith.id)

    return (
      <div className="qp-scroll mx-auto w-full max-w-4xl flex-1 overflow-y-auto px-4 pb-8 md:px-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedHadith(null)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold transition-colors"
            style={{
              background: 'var(--qp-surface)',
              color: 'var(--qp-accent)',
              border: '1px solid var(--qp-border)',
            }}
          >
            <ChevronLeft className="h-4 w-4" />
            Kembali ke Senarai
          </button>

          <a
            href={selectedHadith.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            style={{
              background: 'var(--qp-emerald-soft)',
              color: 'var(--qp-emerald)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
            }}
          >
            myHadith JAKIM
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <article
          className="rounded-2xl p-5 md:p-6"
          style={{
            background: 'var(--qp-surface)',
            border: '1px solid var(--qp-border)',
          }}
        >
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-lg font-bold leading-snug md:text-xl" style={{ color: 'var(--qp-ink)' }}>
              {selectedHadith.title}
            </h2>
            {selectedHadith.metadata.status && (
              <span
                className="rounded-lg px-2.5 py-1 text-xs font-bold"
                style={{
                  background: badge.bg,
                  color: badge.text,
                  border: `1px solid ${badge.border}`,
                }}
              >
                {selectedHadith.metadata.status}
              </span>
            )}
          </div>

          {selectedHadith.matanArabic && (
            <section
              className="mb-5 rounded-xl p-4 md:p-5"
              style={{
                background: 'var(--qp-surface-elevated)',
                border: '1px solid var(--qp-border)',
              }}
            >
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--qp-gold)' }}>
                Matan Hadis
              </h3>
              <p
                className="font-arabic text-right text-xl leading-[2.25] md:text-2xl"
                style={{ color: 'var(--qp-ink)', direction: 'rtl' }}
              >
                {selectedHadith.matanArabic}
              </p>
            </section>
          )}

          {selectedHadith.maksudMs && (
            <section className="mb-5">
              <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--qp-accent)' }}>
                Maksud Hadis
              </h3>
              <p className="whitespace-pre-line text-sm leading-relaxed md:text-[15px]" style={{ color: 'var(--qp-ink)' }}>
                {selectedHadith.maksudMs}
              </p>
            </section>
          )}

          {selectedHadith.takhrij && (
            <section
              className="mb-5 rounded-xl p-4"
              style={{
                background: 'var(--qp-surface-elevated)',
                border: '1px solid var(--qp-border)',
              }}
            >
              <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--qp-emerald)' }}>
                Takhrij Hadis
              </h3>
              <p className="whitespace-pre-line text-xs leading-relaxed md:text-sm" style={{ color: 'var(--qp-ink-secondary)' }}>
                {selectedHadith.takhrij}
              </p>
            </section>
          )}

          {selectedHadith.penghayatan && (
            <section className="mb-5">
              <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--qp-gold)' }}>
                Penghayatan &amp; Pengajaran
              </h3>
              <p className="whitespace-pre-line text-sm leading-relaxed" style={{ color: 'var(--qp-ink-secondary)' }}>
                {selectedHadith.penghayatan}
              </p>
            </section>
          )}

          {/* Metadata Grid */}
          <dl
            className="mb-5 grid grid-cols-1 gap-2.5 rounded-xl p-4 sm:grid-cols-2"
            style={{
              background: 'var(--qp-surface-elevated)',
              border: '1px solid var(--qp-border)',
            }}
          >
            {[
              ['Koleksi', selectedHadith.metadata.koleksi],
              ['Nombor Hadis', selectedHadith.metadata.nomborHadith],
              ['Kitab', selectedHadith.metadata.kitab],
              ['Bab', selectedHadith.metadata.bab],
              ['Perawi', selectedHadith.metadata.perawi],
              ['Status Kesahihan', selectedHadith.metadata.status],
            ]
              .filter(([, val]) => Boolean(val))
              .map(([label, val]) => (
                <div key={label}>
                  <dt className="text-xs font-medium" style={{ color: 'var(--qp-ink-muted)' }}>
                    {label}
                  </dt>
                  <dd className="text-xs font-semibold md:text-sm" style={{ color: 'var(--qp-ink)' }}>
                    {val}
                  </dd>
                </div>
              ))}
          </dl>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                handleCopyText(
                  `h-${selectedHadith.id}`,
                  `${selectedHadith.title}\n\n${selectedHadith.matanArabic}\n\n${selectedHadith.maksudMs}\n\nSumber: myHadith JAKIM (${selectedHadith.sourceUrl})`
                )
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
              style={{
                background: 'var(--qp-surface-elevated)',
                color: 'var(--qp-ink)',
                border: '1px solid var(--qp-border)',
              }}
            >
              {copiedId === `h-${selectedHadith.id}` ? (
                <>
                  <Check className="h-4 w-4" style={{ color: 'var(--qp-emerald)' }} />
                  Disalin
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  Salin Hadis
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleSaveHadith(summaryItem)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
              style={{
                background: bookmarked ? 'var(--qp-gold-soft)' : 'var(--qp-surface-elevated)',
                color: bookmarked ? 'var(--qp-gold)' : 'var(--qp-ink)',
                border: `1px solid ${bookmarked ? 'rgba(212,175,55,0.4)' : 'var(--qp-border)'}`,
              }}
            >
              <Bookmark className="h-4 w-4" fill={bookmarked ? 'currentColor' : 'none'} />
              {bookmarked ? 'Tersimpan' : 'Simpan'}
            </button>

            <button
              type="button"
              onClick={() =>
                askUstazAbout(
                  `Terangkan pengajaran dan cara mengamalkan hadis "${selectedHadith.title}" (${selectedHadith.metadata.koleksi || 'myHadith JAKIM'}) dalam kehidupan seharian.`
                )
              }
              className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold sm:flex-none"
              style={{
                background: '#3730a3',
                color: '#ffffff',
              }}
            >
              <Sparkles className="h-4 w-4" />
              Tanya Ustaz AI
            </button>
          </div>
        </article>
      </div>
    )
  }

  if (selectedManhal) {
    return (
      <div className="qp-scroll mx-auto w-full max-w-4xl flex-1 overflow-y-auto px-4 pb-8 md:px-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedManhal(null)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold"
            style={{
              background: 'var(--qp-surface)',
              color: 'var(--qp-accent)',
              border: '1px solid var(--qp-border)',
            }}
          >
            <ChevronLeft className="h-4 w-4" />
            Semua Artikel Manhal
          </button>

          <a
            href={selectedManhal.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            style={{
              background: 'var(--qp-emerald-soft)',
              color: 'var(--qp-emerald)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
            }}
          >
            Sumber JAKIM
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <article
          className="rounded-2xl p-5 md:p-6"
          style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
        >
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--qp-emerald)' }}>
            <ShieldCheck className="h-4 w-4" />
            Semakan &amp; Rujukan Ilmiah Manhal JAKIM
            {selectedManhal.views && (
              <span className="ml-auto inline-flex items-center gap-1" style={{ color: 'var(--qp-ink-muted)' }}>
                <Eye className="h-3.5 w-3.5" /> {selectedManhal.views}
              </span>
            )}
          </div>
          <h2 className="mb-4 text-lg font-bold leading-snug md:text-xl" style={{ color: 'var(--qp-ink)' }}>
            {selectedManhal.title}
          </h2>
          <div className="space-y-3 text-sm leading-relaxed md:text-[15px]" style={{ color: 'var(--qp-ink-secondary)' }}>
            {selectedManhal.paragraphs.length > 0 ? (
              selectedManhal.paragraphs.map((p, idx) => (
                <p
                  key={idx}
                  className={/[\u0600-\u06FF]{8,}/.test(p) ? 'font-arabic text-right text-lg leading-[2.1]' : ''}
                  style={{
                    color: /[\u0600-\u06FF]{8,}/.test(p) ? 'var(--qp-ink)' : 'var(--qp-ink-secondary)',
                    direction: /[\u0600-\u06FF]{8,}/.test(p) ? 'rtl' : 'ltr',
                  }}
                >
                  {p}
                </p>
              ))
            ) : (
              <p>Sila buka pautan rasmi JAKIM di atas untuk membaca teks penuh artikel ini.</p>
            )}
          </div>

          <div className="mt-5 pt-4" style={{ borderTop: '1px solid var(--qp-border)' }}>
            <button
              type="button"
              onClick={() =>
                askUstazAbout(`Ringkaskan kesimpulan hukum dan kesahihan hadis bagi tajuk "${selectedManhal.title}".`)
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-bold"
              style={{ background: '#3730a3', color: '#ffffff' }}
            >
              <Sparkles className="h-4 w-4" />
              Minta Ustaz AI Ringkaskan
            </button>
          </div>
        </article>
      </div>
    )
  }

  if (selectedIlmu) {
    return (
      <div className="qp-scroll mx-auto w-full max-w-4xl flex-1 overflow-y-auto px-4 pb-8 md:px-6">
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSelectedIlmu(null)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold"
            style={{
              background: 'var(--qp-surface)',
              color: 'var(--qp-accent)',
              border: '1px solid var(--qp-border)',
            }}
          >
            <ChevronLeft className="h-4 w-4" />
            Kembali ke Ilmu &amp; Glosari
          </button>

          <a
            href={selectedIlmu.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            style={{
              background: 'var(--qp-emerald-soft)',
              color: 'var(--qp-emerald)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
            }}
          >
            Sumber JAKIM
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <article
          className="rounded-2xl p-5 md:p-6"
          style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
        >
          <div className="mb-1 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--qp-gold)' }}>
            {selectedIlmu.kind === 'jenis' ? 'Klasifikasi Mustalah Hadis' : 'Glosari Istilah Hadis'}
          </div>
          <h2 className="mb-4 text-lg font-bold md:text-xl" style={{ color: 'var(--qp-ink)' }}>
            {selectedIlmu.title}
          </h2>
          <div className="space-y-4">
            {selectedIlmu.sections.map((sec, idx) => (
              <div
                key={idx}
                className="rounded-xl p-4"
                style={{ background: 'var(--qp-surface-elevated)', border: '1px solid var(--qp-border)' }}
              >
                {sec.heading && (
                  <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--qp-accent)' }}>
                    {sec.heading}
                  </h3>
                )}
                <p className="whitespace-pre-line text-sm leading-relaxed" style={{ color: 'var(--qp-ink)' }}>
                  {sec.body}
                </p>
              </div>
            ))}
          </div>
        </article>
      </div>
    )
  }

  // ─── Main List Shell ─────────────────────────────────────────────────────
  return (
    <div className="qp-scroll mx-auto w-full max-w-5xl flex-1 overflow-y-auto px-4 pb-8 md:px-6">
      {/* Banner Header */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold md:text-lg" style={{ color: 'var(--qp-ink)' }}>
            Rujukan Hadis Rasmi (myHadith JAKIM)
          </h2>
          <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
            Pangkalan data hadis sahih, semakan hadis viral Manhal &amp; glosari ilmu hadis Malaysia
          </p>
        </div>
        <a
          href="https://myhadith.islam.gov.my/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold"
          style={{
            background: 'var(--qp-emerald-soft)',
            color: 'var(--qp-emerald)',
            border: '1px solid rgba(16, 185, 129, 0.25)',
          }}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          myhadith.islam.gov.my
        </a>
      </div>

      {/* Sub-tab Switcher */}
      <div
        role="tablist"
        aria-label="Bahagian Rujukan Hadis"
        className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {(
          [
            { id: 'jakim', label: 'Carian JAKIM', icon: Search },
            { id: 'manhal', label: 'Semakan (Manhal)', icon: ShieldCheck },
            { id: 'ilmu', label: 'Ilmu & Glosari', icon: GraduationCap },
            { id: 'pilihan', label: `Pilihan (${savedHadiths.length})`, icon: BookOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon
          const active = subTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(tab.id)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors"
              style={{
                background: active ? '#3730a3' : 'var(--qp-surface)',
                color: active ? '#ffffff' : 'var(--qp-ink-secondary)',
                border: `1px solid ${active ? '#3730a3' : 'var(--qp-border)'}`,
              }}
            >
              <Icon className="h-4 w-4 flex-shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Loading overlay indicator when fetching detail */}
      {(isLoadingDetail || isLoadingManhalDetail || isLoadingIlmuDetail) && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 flex items-center justify-center gap-2 rounded-xl p-3 text-xs font-semibold"
          style={{ background: 'var(--qp-accent-soft)', color: 'var(--qp-accent)' }}
        >
          <Loader2 className="h-4 w-4 animate-spin" />
          Memuatkan butiran penuh daripada portal myHadith JAKIM...
        </div>
      )}

      {detailError && (
        <div
          role="alert"
          className="mb-4 flex items-center justify-between rounded-xl p-3 text-xs"
          style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)' }}
        >
          <span>{detailError}</span>
          <button type="button" aria-label="Tutup ralat" onClick={() => setDetailError(null)} className="p-1">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ─── SUB-TAB 1: CARIAN MYHADITH JAKIM ────────────────────────────── */}
      {subTab === 'jakim' && (
        <div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setSubmittedKeyword(keyword)
            }}
            className="mb-3 rounded-2xl p-3.5"
            style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
          >
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                  style={{ color: 'var(--qp-ink-muted)' }}
                />
                <input
                  type="search"
                  aria-label="Cari hadis JAKIM mengikut kata kunci"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Cari hadis... cth: niat, solat, puasa, ibu bapa"
                  className="min-h-[44px] w-full rounded-xl pl-9 pr-9 text-sm outline-none"
                  style={{
                    background: 'var(--qp-surface-elevated)',
                    color: 'var(--qp-ink)',
                    border: '1px solid var(--qp-border)',
                  }}
                />
                {keyword && (
                  <button
                    type="button"
                    aria-label="Kosongkan carian"
                    onClick={() => {
                      setKeyword('')
                      setSubmittedKeyword('')
                    }}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg"
                    style={{ color: 'var(--qp-ink-muted)' }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl px-4 text-xs font-bold"
                style={{ background: 'var(--qp-gold)', color: '#111827' }}
              >
                Cari
              </button>
            </div>

            {/* Filters Row */}
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <select
                aria-label="Tapis mengikut koleksi kitab"
                value={koleksiId}
                onChange={(e) => setKoleksiId(e.target.value)}
                className="min-h-[44px] rounded-xl px-3 text-xs font-medium outline-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                <option value="">Semua Koleksi (13 Kitab Utama)</option>
                {MYHADITH_COLLECTIONS.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.shortName} (~{c.approxCount})
                  </option>
                ))}
              </select>

              <select
                aria-label="Tapis mengikut status kesahihan"
                value={statusId}
                onChange={(e) => setStatusId(e.target.value)}
                className="min-h-[44px] rounded-xl px-3 text-xs font-medium outline-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                <option value="">Semua Status Kesahihan</option>
                {MYHADITH_STATUSES.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    Status: {s.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Topic Chips */}
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                Topik pantas:
              </span>
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => {
                    setKeyword(topic)
                    setSubmittedKeyword(topic)
                  }}
                  className="min-h-[34px] rounded-lg px-2.5 text-xs font-medium transition-colors"
                  style={{
                    background:
                      submittedKeyword.toLowerCase() === topic.toLowerCase()
                        ? '#3730a3'
                        : 'var(--qp-surface-elevated)',
                    color:
                      submittedKeyword.toLowerCase() === topic.toLowerCase()
                        ? '#ffffff'
                        : 'var(--qp-ink-secondary)',
                    border: `1px solid ${
                      submittedKeyword.toLowerCase() === topic.toLowerCase() ? '#3730a3' : 'var(--qp-border)'
                    }`,
                  }}
                >
                  {topic}
                </button>
              ))}
            </div>
          </form>

          {/* Status Bar */}
          <div className="mb-3 flex items-center justify-between text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
            <span className="tabular-nums font-medium">
              {isLoadingSearch && results.length === 0
                ? 'Menyemak pangkalan data myHadith JAKIM...'
                : `${totalResults.toLocaleString()} hadis ditemui${dataSource === 'fallback' ? ' (mod sandaran)' : ''}`}
            </span>
            {(submittedKeyword || koleksiId || statusId) && (
              <button
                type="button"
                onClick={() => {
                  setKeyword('')
                  setSubmittedKeyword('')
                  setKoleksiId('')
                  setStatusId('')
                }}
                className="font-semibold underline"
                style={{ color: 'var(--qp-accent)' }}
              >
                Set Semula Tapisan
              </button>
            )}
          </div>

          {searchError && (
            <div
              role="alert"
              className="mb-3 flex items-center justify-between rounded-xl p-3 text-xs"
              style={{ background: 'rgba(239,68,68,0.12)', color: '#ef4444' }}
            >
              <span>{searchError}</span>
              <button
                type="button"
                onClick={() =>
                  void fetchSearch({ kw: submittedKeyword, kol: koleksiId, st: statusId, pg: 1, append: false })
                }
                className="inline-flex items-center gap-1 font-semibold underline"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Cuba lagi
              </button>
            </div>
          )}

          {isLoadingSearch && results.length === 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-44 animate-pulse rounded-2xl"
                  style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                />
              ))}
            </div>
          ) : results.length === 0 ? (
            <div
              className="rounded-2xl p-8 text-center"
              style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
            >
              <p className="text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>
                Tiada hadis sepadan ditemui
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                Cuba kata kunci yang lebih ringkas atau kosongkan penapis koleksi/status.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {results.map((item) => {
                  const badge = getStatusColors(item.status)
                  const bookmarked = isSaved(item.id)
                  return (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between rounded-2xl p-4 transition-colors"
                      style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                    >
                      <div>
                        <div className="mb-2 flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => void openHadithDetail(item.id)}
                            className="text-left text-sm font-bold leading-snug hover:underline"
                            style={{ color: 'var(--qp-ink)' }}
                          >
                            {item.title}
                          </button>
                          <button
                            type="button"
                            aria-label={bookmarked ? `Buang simpanan ${item.title}` : `Simpan ${item.title}`}
                            onClick={() => toggleSaveHadith(item)}
                            className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg"
                            style={{
                              background: bookmarked ? 'var(--qp-gold-soft)' : 'var(--qp-surface-elevated)',
                              color: bookmarked ? 'var(--qp-gold)' : 'var(--qp-ink-muted)',
                            }}
                          >
                            <Bookmark className="h-4 w-4" fill={bookmarked ? 'currentColor' : 'none'} />
                          </button>
                        </div>

                        {item.arabicExcerpt && (
                          <p
                            className="mb-2 line-clamp-2 font-arabic text-right text-base leading-[1.9]"
                            style={{ color: 'var(--qp-ink-secondary)', direction: 'rtl' }}
                          >
                            {item.arabicExcerpt}
                          </p>
                        )}

                        {item.malayExcerpt && (
                          <p className="mb-3 line-clamp-3 text-xs leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
                            {item.malayExcerpt}
                          </p>
                        )}
                      </div>

                      <div
                        className="flex items-center justify-between gap-2 pt-2.5"
                        style={{ borderTop: '1px solid var(--qp-border)' }}
                      >
                        <div className="min-w-0">
                          {item.collection && (
                            <div className="truncate text-xs font-semibold" style={{ color: 'var(--qp-accent)' }}>
                              {item.collection}
                            </div>
                          )}
                          {item.perawi && (
                            <div className="truncate text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                              {item.perawi}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-shrink-0 items-center gap-2">
                          {item.status && (
                            <span
                              className="rounded-md px-2 py-0.5 text-xs font-bold"
                              style={{
                                background: badge.bg,
                                color: badge.text,
                                border: `1px solid ${badge.border}`,
                              }}
                            >
                              {item.status}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => void openHadithDetail(item.id)}
                            className="min-h-[38px] rounded-lg px-3 text-xs font-bold"
                            style={{
                              background: 'var(--qp-accent-soft)',
                              color: 'var(--qp-accent)',
                            }}
                          >
                            Baca Penuh
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {hasNextPage && (
                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    disabled={isLoadingSearch}
                    onClick={() =>
                      void fetchSearch({
                        kw: submittedKeyword,
                        kol: koleksiId,
                        st: statusId,
                        pg: page + 1,
                        append: true,
                      })
                    }
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl px-6 text-xs font-bold"
                    style={{
                      background: 'var(--qp-surface)',
                      color: 'var(--qp-accent)',
                      border: '1px solid var(--qp-border)',
                    }}
                  >
                    {isLoadingSearch ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" /> Memuatkan...
                      </>
                    ) : (
                      'Muat Lebih Banyak Hadis'
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* ─── SUB-TAB 2: SEMAKAN HADIS VIRAL (MANHAL JAKIM) ───────────────── */}
      {subTab === 'manhal' && (
        <div>
          <div
            className="mb-3 rounded-2xl p-3.5"
            style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
          >
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--qp-emerald)' }}>
              <ShieldCheck className="h-4 w-4" />
              Artikel Pencerahan &amp; Semakan Isu Hadis Semasa JAKIM
            </div>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: 'var(--qp-ink-muted)' }}
              />
              <input
                type="search"
                aria-label="Tapis artikel Manhal"
                value={manhalFilter}
                onChange={(e) => setManhalFilter(e.target.value)}
                placeholder="Tapis isu... cth: Rejab, Azan, Sahur, Ramadhan, Katak"
                className="min-h-[44px] w-full rounded-xl pl-9 pr-3 text-sm outline-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              />
            </div>
          </div>

          {isLoadingManhal ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-36 animate-pulse rounded-2xl"
                  style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                />
              ))}
            </div>
          ) : filteredManhal.length === 0 ? (
            <div
              className="rounded-2xl p-8 text-center text-xs"
              style={{ background: 'var(--qp-surface)', color: 'var(--qp-ink-muted)', border: '1px solid var(--qp-border)' }}
            >
              Tiada artikel Manhal sepadan ditemui.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredManhal.map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => void openManhalDetail(article.id)}
                  className="flex flex-col justify-between rounded-2xl p-4 text-left transition-colors"
                  style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                >
                  <div>
                    <h3 className="mb-2 text-sm font-bold leading-snug" style={{ color: 'var(--qp-ink)' }}>
                      {article.title}
                    </h3>
                    {article.excerpt && (
                      <p className="mb-3 line-clamp-3 text-xs leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
                        {article.excerpt}
                      </p>
                    )}
                  </div>
                  <div
                    className="flex items-center justify-between pt-2.5 text-xs"
                    style={{ borderTop: '1px solid var(--qp-border)' }}
                  >
                    <span className="inline-flex items-center gap-1" style={{ color: 'var(--qp-ink-muted)' }}>
                      <Eye className="h-3.5 w-3.5" /> {article.views || 'JAKIM'}
                    </span>
                    <span className="font-bold" style={{ color: 'var(--qp-emerald)' }}>
                      Baca Kupasan →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── SUB-TAB 3: ILMU MUSTALAH HADIS & GLOSARI ────────────────────── */}
      {subTab === 'ilmu' && (
        <div>
          <div
            className="mb-3 rounded-2xl p-3.5"
            style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
          >
            <div className="mb-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => setIlmuKind('jenis')}
                className="min-h-[44px] flex-1 rounded-xl px-3 text-xs font-bold"
                style={{
                  background: ilmuKind === 'jenis' ? 'var(--qp-gold)' : 'var(--qp-surface-elevated)',
                  color: ilmuKind === 'jenis' ? '#111827' : 'var(--qp-ink-secondary)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                10 Jenis Hadith
              </button>
              <button
                type="button"
                onClick={() => setIlmuKind('glosari')}
                className="min-h-[44px] flex-1 rounded-xl px-3 text-xs font-bold"
                style={{
                  background: ilmuKind === 'glosari' ? 'var(--qp-gold)' : 'var(--qp-surface-elevated)',
                  color: ilmuKind === 'glosari' ? '#111827' : 'var(--qp-ink-secondary)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                43 Glosari Istilah
              </button>
            </div>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: 'var(--qp-ink-muted)' }}
              />
              <input
                type="search"
                aria-label="Cari istilah ilmu hadis"
                value={ilmuFilter}
                onChange={(e) => setIlmuFilter(e.target.value)}
                placeholder="Cari istilah... cth: Sahih, Qudsi, Isnad, Matan, Mursal"
                className="min-h-[44px] w-full rounded-xl pl-9 pr-3 text-sm outline-none"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              />
            </div>
          </div>

          {isLoadingIlmu ? (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-28 animate-pulse rounded-2xl"
                  style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {filteredIlmu.map((item) => (
                <button
                  key={`${item.kind}-${item.id}`}
                  type="button"
                  onClick={() => void openIlmuDetail(item.kind, item.id)}
                  className="flex flex-col justify-between rounded-2xl p-4 text-left transition-colors"
                  style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                >
                  <div>
                    <h3 className="mb-1.5 text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
                      {item.title}
                    </h3>
                    {item.excerpt && (
                      <p className="line-clamp-2 text-xs leading-relaxed" style={{ color: 'var(--qp-ink-muted)' }}>
                        {item.excerpt}
                      </p>
                    )}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span style={{ color: 'var(--qp-ink-muted)' }}>
                      {item.views ? `${item.views} tontonan` : 'Glosari JAKIM'}
                    </span>
                    <span className="font-bold" style={{ color: 'var(--qp-accent)' }}>
                      Lihat Definisi →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── SUB-TAB 4: HADIS HARI INI (OFFLINE) & SIMPANAN ──────────────── */}
      {subTab === 'pilihan' && (
        <div className="space-y-5">
          {/* Curated Daily Hadith Card */}
          <section
            className="rounded-2xl p-5"
            style={{
              background: 'var(--qp-surface)',
              border: '1px solid var(--qp-border)',
              borderLeft: '4px solid var(--qp-gold)',
            }}
          >
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--qp-gold)' }}>
                Hadis Pilihan Hari Ini · #{curatedHadith.id}
              </span>
              <span className="text-xs tabular-nums" style={{ color: 'var(--qp-ink-muted)' }}>
                {curatedIdx + 1} / {HADITH_COLLECTION.length}
              </span>
            </div>
            <p className="text-sm leading-relaxed md:text-[15px]" style={{ color: 'var(--qp-ink)' }}>
              &ldquo;{curatedHadith.text}&rdquo;
            </p>
            <div className="mt-3 pt-3" style={{ borderTop: '1px solid var(--qp-border)' }}>
              <div className="text-xs font-semibold" style={{ color: 'var(--qp-accent)' }}>
                {curatedHadith.source}
              </div>
              <div className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                Perawi: {curatedHadith.narrator}
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setCuratedIdx((prev) => (prev - 1 + HADITH_COLLECTION.length) % HADITH_COLLECTION.length)
                }
                className="min-h-[44px] rounded-xl px-4 text-xs font-semibold"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                ← Sebelum
              </button>
              <button
                type="button"
                onClick={() => setCuratedIdx((prev) => (prev + 1) % HADITH_COLLECTION.length)}
                className="min-h-[44px] rounded-xl px-4 text-xs font-semibold"
                style={{
                  background: 'var(--qp-surface-elevated)',
                  color: 'var(--qp-ink)',
                  border: '1px solid var(--qp-border)',
                }}
              >
                Seterusnya →
              </button>
              <button
                type="button"
                onClick={() => setCuratedIdx(Math.floor(Math.random() * HADITH_COLLECTION.length))}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                style={{
                  background: 'var(--qp-accent-soft)',
                  color: 'var(--qp-accent)',
                }}
              >
                <Shuffle className="h-3.5 w-3.5" /> Rawak
              </button>
            </div>
          </section>

          {/* Saved myHadith Bookmarks */}
          <section>
            <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-bold" style={{ color: 'var(--qp-ink)' }}>
              <Bookmark className="h-4 w-4" style={{ color: 'var(--qp-gold)' }} />
              Hadis myHadith Disimpan ({savedHadiths.length})
            </h3>
            {savedHadiths.length === 0 ? (
              <div
                className="rounded-2xl p-6 text-center text-xs"
                style={{ background: 'var(--qp-surface)', color: 'var(--qp-ink-muted)', border: '1px solid var(--qp-border)' }}
              >
                Belum ada hadis disimpan. Tekan ikon penanda buku pada mana-mana hadis di tab Carian JAKIM untuk simpan di sini.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {savedHadiths.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-2xl p-3.5"
                    style={{ background: 'var(--qp-surface)', border: '1px solid var(--qp-border)' }}
                  >
                    <button
                      type="button"
                      onClick={() => void openHadithDetail(item.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <div className="truncate text-sm font-semibold" style={{ color: 'var(--qp-ink)' }}>
                        {item.title}
                      </div>
                      <div className="truncate text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
                        {item.collection || 'myHadith JAKIM'} {item.status ? `· ${item.status}` : ''}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Buang ${item.title}`}
                      onClick={() => toggleSaveHadith(item)}
                      className="flex h-10 w-10 items-center justify-center rounded-lg"
                      style={{ color: 'var(--qp-gold)', background: 'var(--qp-gold-soft)' }}
                    >
                      <Bookmark className="h-4 w-4" fill="currentColor" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
