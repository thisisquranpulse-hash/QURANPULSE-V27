// ─── Server-Side JAKIM myHadith Data Service ──────────────────────────────
// Calls https://myhadith.islam.gov.my directly via lightweight fetch()
// with in-memory TTL caching and resilient timeouts (no browser needed).

import {
  MYHADITH_BASE_URL,
  MYHADITH_COLLECTIONS,
  MYHADITH_STATUSES,
  extractHadithSearchKeywords,
  parseHadithDetailHtml,
  parseIlmuDetailHtml,
  parseIlmuListHtml,
  parseManhalDetailHtml,
  parseManhalListHtml,
  parseSearchCardsHtml,
  parseSearchTotalCount,
  shouldQueryMyHadith,
  type IlmuDetail,
  type IlmuKind,
  type IlmuSummary,
  type ManhalDetail,
  type ManhalSummary,
  type MyHadithDetail,
  type MyHadithSearchResult,
  type MyHadithSummary,
} from './myhadith-parser'

interface CacheEntry<T> {
  value: T
  expiresAt: number
}

const cache = new Map<string, CacheEntry<unknown>>()

function getCached<T>(key: string): T | null {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    cache.delete(key)
    return null
  }
  return entry.value as T
}

function setCached<T>(key: string, value: T, ttlMs: number): T {
  // Keep cache bounded
  if (cache.size > 400) {
    const oldestKey = cache.keys().next().value
    if (oldestKey) cache.delete(oldestKey)
  }
  cache.set(key, { value, expiresAt: Date.now() + ttlMs })
  return value
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 7000
): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; QuranPulse/1.0)',
        ...(options.headers || {}),
      },
      cache: 'no-store',
    })
  } finally {
    clearTimeout(timer)
  }
}

// Static resilient fallback so UI never looks empty if upstream JAKIM is temporarily down
const FALLBACK_HADITHS: MyHadithSummary[] = [
  {
    id: 1125,
    title: 'Setiap Amalan Bergantung pada Niat',
    arabicExcerpt: 'إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى',
    malayExcerpt:
      'Sesungguhnya setiap amalan itu bergantung pada niat, dan sesungguhnya setiap orang akan memperoleh berdasarkan apa yang diniatkannya.',
    collection: 'Sahih Al-Bukhari',
    perawi: 'Umar bin al-Khattab RA',
    status: 'Sahih',
    sourceUrl: `${MYHADITH_BASE_URL}/hadith/1125`,
  },
  {
    id: 942,
    title: 'Kelebihan Menuntut Ilmu dan Memudahkan Urusan',
    arabicExcerpt: 'مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ طَرِيقًا إِلَى الْجَنَّةِ',
    malayExcerpt:
      'Sesiapa yang menempuh jalan untuk mencari ilmu, nescaya Allah memudahkan baginya jalan menuju ke syurga.',
    collection: 'Sahih Muslim',
    perawi: 'Abu Hurairah RA',
    status: 'Sahih',
    sourceUrl: `${MYHADITH_BASE_URL}/hadith/942`,
  },
]

const TTL_30M = 30 * 60 * 1000
const TTL_6H = 6 * 60 * 60 * 1000
const TTL_24H = 24 * 60 * 60 * 1000

export interface GroundingSnippet {
  title: string
  summary: string
  collection?: string
  status?: string
  url: string
  kind: 'hadith' | 'manhal'
}

export const myhadithService = {
  getCollections() {
    return MYHADITH_COLLECTIONS
  },

  getStatuses() {
    return MYHADITH_STATUSES
  },

  async searchHadith(params: {
    keyword?: string
    koleksiId?: number
    statusId?: number
    page?: number
  }): Promise<MyHadithSearchResult> {
    const keyword = (params.keyword || '').trim().slice(0, 120)
    const koleksiId = params.koleksiId && params.koleksiId > 0 ? params.koleksiId : undefined
    const statusId = params.statusId && params.statusId > 0 ? params.statusId : undefined
    const page = Math.max(1, Math.min(100, params.page || 1))

    const cacheKey = `search:${keyword.toLowerCase()}:${koleksiId || ''}:${statusId || ''}:${page}`
    const cached = getCached<MyHadithSearchResult>(cacheKey)
    if (cached) return cached

    const qs = new URLSearchParams()
    if (keyword) qs.set('search', keyword)
    if (koleksiId) qs.set('koleksi_id', String(koleksiId))
    if (statusId) qs.set('status_id', String(statusId))
    if (page > 1) qs.set('page', String(page))

    const url = `${MYHADITH_BASE_URL}/search${qs.toString() ? `?${qs.toString()}` : ''}`

    try {
      if (page === 1) {
        const res = await fetchWithTimeout(url)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const html = await res.text()
        const items = parseSearchCardsHtml(html)
        const total = parseSearchTotalCount(html) || items.length
        const hasNextPage = /data-next-page="[^"]+page=2/i.test(html) || total > items.length

        return setCached(
          cacheKey,
          { items, total, page, hasNextPage, source: 'myhadith-jakim' },
          TTL_30M
        )
      }

      // Page 2+: use lightweight AJAX JSON endpoint
      const res = await fetchWithTimeout(url, {
        headers: {
          'X-Requested-With': 'XMLHttpRequest',
          Accept: 'application/json',
        },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = (await res.json()) as { html?: string; nextPageUrl?: string | null }
      const items = parseSearchCardsHtml(json.html || '')

      return setCached(
        cacheKey,
        {
          items,
          total: items.length,
          page,
          hasNextPage: Boolean(json.nextPageUrl),
          source: 'myhadith-jakim',
        },
        TTL_30M
      )
    } catch {
      return {
        items: page === 1 ? FALLBACK_HADITHS : [],
        total: FALLBACK_HADITHS.length,
        page,
        hasNextPage: false,
        source: 'fallback',
      }
    }
  },

  async getHadithDetail(id: number): Promise<MyHadithDetail | null> {
    const cacheKey = `hadith:${id}`
    const cached = getCached<MyHadithDetail>(cacheKey)
    if (cached) return cached

    try {
      const res = await fetchWithTimeout(`${MYHADITH_BASE_URL}/hadith/${id}`)
      if (!res.ok) return null
      const html = await res.text()
      const parsed = parseHadithDetailHtml(html, id)
      return setCached(cacheKey, parsed, TTL_24H)
    } catch {
      return null
    }
  },

  async getManhalList(): Promise<ManhalSummary[]> {
    const cacheKey = 'manhal:list'
    const cached = getCached<ManhalSummary[]>(cacheKey)
    if (cached) return cached

    try {
      const [r1, r2] = await Promise.all([
        fetchWithTimeout(`${MYHADITH_BASE_URL}/manhal?page=1`),
        fetchWithTimeout(`${MYHADITH_BASE_URL}/manhal?page=2`),
      ])
      const all: ManhalSummary[] = []
      for (const r of [r1, r2]) {
        if (!r.ok) continue
        const items = parseManhalListHtml(await r.text())
        for (const item of items) {
          if (!all.some((x) => x.id === item.id)) all.push(item)
        }
      }
      if (all.length > 0) return setCached(cacheKey, all, TTL_6H)
      return []
    } catch {
      return []
    }
  },

  async getManhalDetail(id: number): Promise<ManhalDetail | null> {
    const cacheKey = `manhal:${id}`
    const cached = getCached<ManhalDetail>(cacheKey)
    if (cached) return cached

    try {
      const res = await fetchWithTimeout(`${MYHADITH_BASE_URL}/manhal/${id}`)
      if (!res.ok) return null
      const parsed = parseManhalDetailHtml(await res.text(), id)
      return setCached(cacheKey, parsed, TTL_24H)
    } catch {
      return null
    }
  },

  async getIlmuList(kind: IlmuKind): Promise<IlmuSummary[]> {
    const cacheKey = `ilmu:${kind}:list`
    const cached = getCached<IlmuSummary[]>(cacheKey)
    if (cached) return cached

    const pathPrefix = kind === 'jenis' ? 'jenis-hadith' : 'glosari'
    const maxPages = kind === 'jenis' ? 2 : 5

    try {
      const responses = await Promise.all(
        Array.from({ length: maxPages }, (_, idx) =>
          fetchWithTimeout(`${MYHADITH_BASE_URL}/${pathPrefix}?page=${idx + 1}`).catch(() => null)
        )
      )
      const all: IlmuSummary[] = []
      for (const r of responses) {
        if (!r || !r.ok) continue
        const items = parseIlmuListHtml(await r.text(), kind)
        for (const item of items) {
          if (!all.some((x) => x.id === item.id)) all.push(item)
        }
      }
      if (all.length > 0) return setCached(cacheKey, all, TTL_24H)
      return []
    } catch {
      return []
    }
  },

  async getIlmuDetail(kind: IlmuKind, id: number): Promise<IlmuDetail | null> {
    const cacheKey = `ilmu:${kind}:${id}`
    const cached = getCached<IlmuDetail>(cacheKey)
    if (cached) return cached

    const pathPrefix = kind === 'jenis' ? 'jenis-hadith' : 'glosari'
    try {
      const res = await fetchWithTimeout(`${MYHADITH_BASE_URL}/${pathPrefix}/${id}`)
      if (!res.ok) return null
      const parsed = parseIlmuDetailHtml(await res.text(), id, kind)
      return setCached(cacheKey, parsed, TTL_24H)
    } catch {
      return null
    }
  },

  /**
   * Fast authoritative grounding lookup for Ustaz AI.
   * Bounded to <= 2.5s so chat latency is never harmed.
   */
  async searchForGrounding(userQuestion: string): Promise<GroundingSnippet[]> {
    if (!shouldQueryMyHadith(userQuestion)) return []
    const keywords = extractHadithSearchKeywords(userQuestion)
    if (!keywords) return []

    const cacheKey = `grounding:${keywords}`
    const cached = getCached<GroundingSnippet[]>(cacheKey)
    if (cached) return cached

    const snippets: GroundingSnippet[] = []
    const terms = keywords.split(/\s+/).filter(Boolean)

    try {
      const timeoutGuard = new Promise<null>((resolve) => setTimeout(() => resolve(null), 2600))

      const fetchWork = (async () => {
        const [searchRes, manhalList] = await Promise.all([
          this.searchHadith({ keyword: terms[0], page: 1 }).catch(() => null),
          this.getManhalList().catch(() => []),
        ])

        // 1. Match relevant Manhal (semakan hadis viral/isu semasa) first
        const matchedManhal = manhalList.filter((m) => {
          const hay = `${m.title} ${m.excerpt}`.toLowerCase()
          return terms.some((t) => hay.includes(t))
        })

        for (const m of matchedManhal.slice(0, 2)) {
          snippets.push({
            title: m.title,
            summary: m.excerpt || 'Artikel rujukan rasmi Manhal JAKIM.',
            url: m.sourceUrl,
            kind: 'manhal',
          })
        }

        // 2. Add top hadith results from JAKIM myHadith
        if (searchRes && searchRes.source === 'myhadith-jakim') {
          for (const h of searchRes.items.slice(0, 3 - snippets.length)) {
            snippets.push({
              title: h.title,
              summary: h.malayExcerpt || h.arabicExcerpt,
              collection: h.collection || undefined,
              status: h.status || undefined,
              url: h.sourceUrl,
              kind: 'hadith',
            })
          }
        }
        return snippets
      })()

      const result = await Promise.race([fetchWork, timeoutGuard])
      if (result && result.length > 0) {
        return setCached(cacheKey, result, TTL_30M)
      }
      return []
    } catch {
      return []
    }
  },
}
