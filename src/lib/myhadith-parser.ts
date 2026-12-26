// ─── Pure HTML Parsers & Domain Types for JAKIM myHadith ──────────────────
// Zero network I/O — 100% deterministic and unit-testable.

export const MYHADITH_BASE_URL = 'https://myhadith.islam.gov.my'

export interface MyHadithCollection {
  id: number
  name: string
  shortName: string
  approxCount: number
}

export interface MyHadithStatus {
  id: number
  label: string
}

export const MYHADITH_COLLECTIONS: MyHadithCollection[] = [
  { id: 88, name: 'Sahih Al-Bukhari', shortName: 'Bukhari', approxCount: 150 },
  { id: 92, name: 'Sunan At-Tirmidzi', shortName: 'Tirmidzi', approxCount: 147 },
  { id: 89, name: 'Sunan An-Nasaie', shortName: 'Nasaie', approxCount: 101 },
  { id: 93, name: 'Sunan Ibnu Majah', shortName: 'Ibnu Majah', approxCount: 97 },
  {
    id: 932,
    name: 'Himpunan 40 Hadis Imam al-Nawawi + Ibn Rajab al-Hanbali',
    shortName: 'Hadis 40 Nawawi',
    approxCount: 50,
  },
  { id: 90, name: 'Sahih Muslim', shortName: 'Muslim', approxCount: 12 },
  { id: 91, name: 'Sunan Abu Dawud', shortName: 'Abu Dawud', approxCount: 11 },
  { id: 934, name: 'SATU HARI SATU SUNNAH', shortName: '1 Hari 1 Sunnah', approxCount: 5 },
  { id: 935, name: 'Menelusuri Sunnah Hari Jumaat', shortName: 'Sunnah Jumaat', approxCount: 5 },
  { id: 914, name: 'Musnad Ahmad', shortName: 'Musnad Ahmad', approxCount: 1 },
  { id: 927, name: 'Sunan Ad-Darimi', shortName: 'Ad-Darimi', approxCount: 1 },
  { id: 931, name: 'Himpunan Hadith-Hadith Sahih Siri 1', shortName: 'Sahih Siri 1', approxCount: 1 },
]

export const MYHADITH_STATUSES: MyHadithStatus[] = [
  { id: 1, label: 'Sahih' },
  { id: 2, label: 'Hasan' },
  { id: 5, label: 'Dhaif' },
  { id: 4, label: 'Maudhu' },
]

export interface MyHadithSummary {
  id: number
  title: string
  arabicExcerpt: string
  malayExcerpt: string
  collection: string
  perawi: string
  status: string
  sourceUrl: string
}

export interface MyHadithSearchResult {
  items: MyHadithSummary[]
  total: number
  page: number
  hasNextPage: boolean
  source: 'myhadith-jakim' | 'fallback'
}

export interface MyHadithMetadata {
  nomborHadith: string
  koleksi: string
  kitab: string
  bab: string
  perawi: string
  status: string
  tarikh: string
}

export interface MyHadithDetail {
  id: number
  title: string
  matanArabic: string
  maksudMs: string
  takhrij: string
  penghayatan: string
  metadata: MyHadithMetadata
  sourceUrl: string
}

export interface ManhalSummary {
  id: number
  title: string
  excerpt: string
  views: string
  sourceUrl: string
}

export interface ManhalDetail {
  id: number
  title: string
  views: string
  paragraphs: string[]
  sourceUrl: string
}

export type IlmuKind = 'jenis' | 'glosari'

export interface IlmuSummary {
  id: number
  kind: IlmuKind
  title: string
  excerpt: string
  views: string
  sourceUrl: string
}

export interface IlmuDetail {
  id: number
  kind: IlmuKind
  title: string
  views: string
  sections: Array<{ heading?: string; body: string }>
  sourceUrl: string
}

// ─── HTML Entity & Text Utilities ──────────────────────────────────────────

const NAMED_ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#039;': "'",
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&ndash;': '–',
  '&mdash;': '—',
  '&lsquo;': '‘',
  '&rsquo;': '’',
  '&ldquo;': '“',
  '&rdquo;': '”',
  '&hellip;': '…',
}

export function decodeHtmlEntities(input: string): string {
  if (!input) return ''
  return input
    .replace(/&(?:amp|lt|gt|quot|#0?39|apos|nbsp|ndash|mdash|lsquo|rsquo|ldquo|rdquo|hellip);/g, (m) => NAMED_ENTITIES[m] ?? m)
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec)
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : ''
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16)
      return Number.isFinite(code) && code > 0 ? String.fromCodePoint(code) : ''
    })
}

export function stripHtmlToText(html: string): string {
  if (!html) return ''
  const withoutBlocks = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
  return decodeHtmlEntities(withoutBlocks)
    .replace(/[ \t\r]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export function stripHtmlInline(html: string): string {
  if (!html) return ''
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/\s+/g, ' ')
    .trim()
}

export function extractHtmlParagraphs(html: string): string[] {
  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
  const text = stripHtmlToText(cleaned)
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
}

// ─── Search Results Parser ─────────────────────────────────────────────────

export function parseSearchTotalCount(html: string): number {
  const text = stripHtmlInline(html)
  const match =
    text.match(/([\d,]+)\s+Hadith\s+Ditemui/i) ||
    text.match(/daripada\s+([\d,]+)\s+hadith/i)
  if (!match) return 0
  return parseInt(match[1].replace(/,/g, ''), 10) || 0
}

export function parseSearchCardsHtml(html: string): MyHadithSummary[] {
  if (!html) return []
  const items: MyHadithSummary[] = []
  const chunks = html.split(/<div[^>]*class="[^"]*\bhadith-card\b[^"]*"[^>]*>/i).slice(1)

  for (const chunk of chunks) {
    const linkMatch = chunk.match(/href="(?:https?:\/\/[^"]*)?\/hadith\/(\d+)"/i)
    if (!linkMatch) continue
    const id = parseInt(linkMatch[1], 10)
    if (!Number.isFinite(id)) continue

    const titleMatch = chunk.match(/class="[^"]*hadith-title[^"]*"[^>]*>([\s\S]*?)<\/a>/i)
    const arabicMatch = chunk.match(/class="[^"]*arabic-text[^"]*"[^>]*>([\s\S]*?)<\/div>/i)
    const malayMatch = chunk.match(/class="[^"]*malay-text[^"]*"[^>]*>([\s\S]*?)<\/div>/i)
    const sourceMatch = chunk.match(/class="[^"]*hadith-source[^"]*"[^>]*>([\s\S]*?)<\/div>/i)
    const perawiMatch = chunk.match(/Perawi\s*:\s*([^<\n]+)/i)
    const statusMatch = chunk.match(/class="[^"]*status-badge[^"]*"[^>]*>([\s\S]*?)<\/span>/i)

    const title = stripHtmlInline(titleMatch?.[1] || `Hadis #${id}`)
    const arabicExcerpt = stripHtmlInline(arabicMatch?.[1] || '')
    const malayExcerpt = stripHtmlInline(malayMatch?.[1] || '')
    const collection = stripHtmlInline(sourceMatch?.[1] || '').replace(/^Koleksi\s*:\s*/i, '').trim()
    const perawi = stripHtmlInline(perawiMatch?.[1] || '').trim()
    const status = stripHtmlInline(statusMatch?.[1] || '').trim()

    if (!items.some((x) => x.id === id)) {
      items.push({
        id,
        title,
        arabicExcerpt,
        malayExcerpt,
        collection,
        perawi,
        status,
        sourceUrl: `${MYHADITH_BASE_URL}/hadith/${id}`,
      })
    }
  }

  return items
}

// ─── Hadith Detail Parser ──────────────────────────────────────────────────

export function parseHadithDetailHtml(html: string, id: number): MyHadithDetail {
  const main = (html.match(/<main[\s\S]*?<\/main>/i)?.[0] || html).replace(/<style[\s\S]*?<\/style>/gi, '')

  const titleMatch = main.match(/class="[^"]*hadith-card-title[^"]*"[^>]*>([\s\S]*?)<\/h2>/i)
  const title = stripHtmlInline(titleMatch?.[1] || `Hadis #${id}`)

  // Extract Matan up to the next content-section / section-title so nested <div>s never truncate
  const matanMatch = main.match(
    /class="[^"]*arabic-text[^"]*"[^>]*>([\s\S]*?)(?=<div[^>]*class="[^"]*content-section|<h3[^>]*class="[^"]*section-title|<\/main>|$)/i
  )
  const matanArabic = stripHtmlInline(matanMatch?.[1] || '')

  // Extract Maksud + embedded Takhrij up to the next content-section / Penghayatan / share block
  const transMatch = main.match(
    /class="[^"]*translation-text[^"]*"[^>]*>([\s\S]*?)(?=<div[^>]*class="[^"]*content-section|<h3[^>]*class="[^"]*section-title|Kongsikan\s+Hadith|<div[^>]*class="[^"]*(?:share|social|col-lg-4)[^"]*"|<\/main>|$)/i
  )
  const rawTranslation = stripHtmlToText(transMatch?.[1] || '')

  // Split Takhrij if embedded inside Maksud Hadith
  let maksudMs = rawTranslation
  let takhrij = ''
  const takhrijIdx = rawTranslation.search(/Takhrij\s+Hadi(?:s|th)\s*:/i)
  if (takhrijIdx !== -1) {
    maksudMs = rawTranslation.slice(0, takhrijIdx).trim()
    takhrij = rawTranslation.slice(takhrijIdx).replace(/^Takhrij\s+Hadi(?:s|th)\s*:\s*/i, '').trim()
  }

  // Penghayatan section: capture after "Penghayatan Hadith" heading until share buttons or card end
  let penghayatan = ''
  const penghayatanSection = main.match(
    /Penghayatan\s+Hadi(?:s|th)[\s\S]*?<\/h3>([\s\S]*?)(?:Kongsikan\s+Hadith|<div[^>]*class="[^"]*(?:share|social|col-lg-4)[^"]*"|<\/section>|<\/main>|$)/i
  )
  if (penghayatanSection) {
    penghayatan = stripHtmlToText(penghayatanSection[1])
      .replace(/Baca\s+Seterusnya\s*$/i, '')
      .trim()
  }

  // Extract Maklumat Hadith sidebar items
  const infoMap: Record<string, string> = {}
  const infoItems = main.matchAll(
    /<div[^>]*class="[^"]*info-item[^"]*"[^>]*>[\s\S]*?class="[^"]*info-label[^"]*"[^>]*>([\s\S]*?)<\/span>[\s\S]*?class="[^"]*info-value[^"]*"[^>]*>([\s\S]*?)<\/(?:span|div|a)>/gi
  )
  for (const m of infoItems) {
    const key = stripHtmlInline(m[1]).toLowerCase()
    const val = stripHtmlInline(m[2])
    if (key && val) infoMap[key] = val
  }

  // Fallback regex for sidebar labels if structure varies slightly
  const pickInfo = (labelRegex: RegExp, mapKey: string): string => {
    if (infoMap[mapKey]) return infoMap[mapKey]
    const m = main.match(new RegExp(`<span[^>]*class="[^"]*info-label[^"]*"[^>]*>\\s*${labelRegex.source}\\s*<\\/span>\\s*<[^>]+>([\\s\\S]*?)<\\/(?:span|div|a|p)>`, 'i'))
    return m ? stripHtmlInline(m[1]) : ''
  }

  const metadata: MyHadithMetadata = {
    nomborHadith: pickInfo(/Nombor\s+Hadith/i, 'nombor hadith'),
    koleksi: pickInfo(/Koleksi/i, 'koleksi'),
    kitab: pickInfo(/Kitab/i, 'kitab'),
    bab: pickInfo(/Bab/i, 'bab'),
    perawi: pickInfo(/Perawi/i, 'perawi'),
    status: pickInfo(/Status\s+Kesahihan/i, 'status kesahihan'),
    tarikh: pickInfo(/Tarikh\s+Penerbitan/i, 'tarikh penerbitan'),
  }

  return {
    id,
    title,
    matanArabic,
    maksudMs,
    takhrij,
    penghayatan,
    metadata,
    sourceUrl: `${MYHADITH_BASE_URL}/hadith/${id}`,
  }
}

// ─── Manhal (Rujukan / Semakan Hadis) Parser ───────────────────────────────

export function parseManhalListHtml(html: string): ManhalSummary[] {
  const main = (html.match(/<main[\s\S]*?<\/main>/i)?.[0] || html).replace(/<style[\s\S]*?<\/style>/gi, '')
  const items: ManhalSummary[] = []
  const chunks = main.split(/<div[^>]*class="[^"]*\bcard\b[^"]*"[^>]*>/i).slice(1)

  for (const chunk of chunks) {
    const linkMatch = chunk.match(/href="(?:https?:\/\/[^"]*)?\/manhal\/(\d+)"[^>]*>([\s\S]*?)<\/a>/i)
    if (!linkMatch) continue
    const id = parseInt(linkMatch[1], 10)
    if (!Number.isFinite(id) || items.some((x) => x.id === id)) continue

    const title = stripHtmlInline(linkMatch[2])
    const excerptMatch = chunk.match(/class="[^"]*text-muted[^"]*flex-grow-1[^"]*"[^>]*>([\s\S]*?)<\/div>/i)
    const viewsMatch = chunk.match(/fa-eye[^>]*><\/i>\s*([\d,]+)/i)

    items.push({
      id,
      title: title || `Artikel Manhal #${id}`,
      excerpt: stripHtmlInline(excerptMatch?.[1] || ''),
      views: viewsMatch?.[1] || '',
      sourceUrl: `${MYHADITH_BASE_URL}/manhal/${id}`,
    })
  }
  return items
}

export function parseManhalDetailHtml(html: string, id: number): ManhalDetail {
  const main = (html.match(/<main[\s\S]*?<\/main>/i)?.[0] || html).replace(/<style[\s\S]*?<\/style>/gi, '')
  const titleMatch = main.match(/class="[^"]*manhal-card-title[^"]*"[^>]*>([\s\S]*?)<\/h2>/i)
  const viewsMatch = main.match(/([\d,]+)\s*Tontonan/i)
  const bodyMatch = main.match(/id="manhalContent"[^>]*>([\s\S]*?)<\/div>\s*(?:<div[^>]*class="[^"]*(?:share|social|card-footer|mt-)|<\/div>)/i)
  const fallbackBody = main.match(/id="manhalContent"[^>]*>([\s\S]*?)(?:Kongsikan|<div[^>]*class="[^"]*col-lg-4)/i)

  const rawBody = bodyMatch?.[1] || fallbackBody?.[1] || ''
  return {
    id,
    title: stripHtmlInline(titleMatch?.[1] || `Artikel Manhal #${id}`),
    views: viewsMatch?.[1] || '',
    paragraphs: extractHtmlParagraphs(rawBody),
    sourceUrl: `${MYHADITH_BASE_URL}/manhal/${id}`,
  }
}

// ─── Ilmu Hadis (Jenis Hadith & Glosari) Parser ────────────────────────────

export function parseIlmuListHtml(html: string, kind: IlmuKind): IlmuSummary[] {
  const main = (html.match(/<main[\s\S]*?<\/main>/i)?.[0] || html).replace(/<style[\s\S]*?<\/style>/gi, '')
  const pathPrefix = kind === 'jenis' ? 'jenis-hadith' : 'glosari'
  const items: IlmuSummary[] = []
  const chunks = main.split(/<div[^>]*class="[^"]*\bcard\b[^"]*"[^>]*>/i).slice(1)

  for (const chunk of chunks) {
    const linkMatch = chunk.match(
      new RegExp(`href="(?:https?:\\/\\/[^"]*)?\\/${pathPrefix}\\/(\\d+)"[^>]*>([\\s\\S]*?)<\\/a>`, 'i')
    )
    if (!linkMatch) continue
    const id = parseInt(linkMatch[1], 10)
    if (!Number.isFinite(id) || items.some((x) => x.id === id)) continue

    const title = stripHtmlInline(linkMatch[2])
    const excerptMatch = chunk.match(/class="[^"]*text-muted[^"]*flex-grow-1[^"]*"[^>]*>([\s\S]*?)<\/div>/i)
    const viewsMatch = chunk.match(/fa-eye[^>]*><\/i>\s*([\d,]+)/i)

    items.push({
      id,
      kind,
      title: title || `Istilah #${id}`,
      excerpt: stripHtmlInline(excerptMatch?.[1] || ''),
      views: viewsMatch?.[1] || '',
      sourceUrl: `${MYHADITH_BASE_URL}/${pathPrefix}/${id}`,
    })
  }
  return items
}

export function parseIlmuDetailHtml(html: string, id: number, kind: IlmuKind): IlmuDetail {
  const main = (html.match(/<main[\s\S]*?<\/main>/i)?.[0] || html).replace(/<style[\s\S]*?<\/style>/gi, '')
  const pathPrefix = kind === 'jenis' ? 'jenis-hadith' : 'glosari'
  const titleMatch = main.match(/class="[^"]*summary-info[^"]*"[^>]*>[\s\S]*?<h2[^>]*>([\s\S]*?)<\/h2>/i)
  const viewsMatch = main.match(/([\d,]+)\s*Tontonan/i)
  const contentId = kind === 'jenis' ? 'jenisContent' : 'glosariContent'

  const contentBlock =
    main.match(new RegExp(`id="${contentId}"[^>]*>([\\s\\S]*?)(?:Kongsikan|<div[^>]*class="[^"]*(?:col-lg-4|share-buttons|back-btn))`, 'i'))?.[1] ||
    ''

  const sections: Array<{ heading?: string; body: string }> = []

  if (kind === 'glosari') {
    const defBlocks = contentBlock.split(/<div[^>]*class="[^"]*definition-section[^"]*"[^>]*>/i).slice(1)
    for (const block of defBlocks) {
      const labelMatch = block.match(/class="[^"]*definition-label[^"]*"[^>]*>([\s\S]*?)<\/div>/i)
      const heading = stripHtmlInline(labelMatch?.[1] || '')
      const bodyRaw = labelMatch ? block.slice(block.indexOf(labelMatch[0]) + labelMatch[0].length) : block
      const body = stripHtmlToText(bodyRaw)
      if (body) sections.push({ heading: heading || undefined, body })
    }
  }

  if (sections.length === 0) {
    const body = stripHtmlToText(contentBlock)
    if (body) sections.push({ body })
  }

  return {
    id,
    kind,
    title: stripHtmlInline(titleMatch?.[1] || `Istilah #${id}`),
    views: viewsMatch?.[1] || '',
    sections,
    sourceUrl: `${MYHADITH_BASE_URL}/${pathPrefix}/${id}`,
  }
}

// ─── Ustaz AI Grounding Keyword Extractor ──────────────────────────────────

const MALAY_STOPWORDS = new Set([
  'apa', 'apakah', 'adakah', 'bagaimana', 'boleh', 'bolehkah', 'cara', 'dan', 'atau',
  'yang', 'di', 'ke', 'dari', 'daripada', 'untuk', 'pada', 'dalam', 'dengan', 'ini',
  'itu', 'adalah', 'ialah', 'tentang', 'mengenai', 'pasal', 'saya', 'aku', 'kita',
  'kami', 'anda', 'awak', 'ustaz', 'ustazah', 'tolong', 'terangkan', 'jelaskan',
  'nyatakan', 'berikan', 'semak', 'kesahihan', 'status', 'hukum', 'hadis', 'hadith',
  'nabi', 'rasulullah', 'saw', 'allah', 'swt', 'islam', 'dalam', 'jika', 'bila',
  'ketika', 'sebab', 'kenapa', 'mengapa', 'berapa', 'siapa', 'mana', 'tidak', 'tak',
  'ya', 'sila', 'mohon', 'ceritakan', 'maksud', 'makna', 'dalil', 'sahih', 'palsu',
  'dhaif', 'hasan', 'viral', 'betul', 'benar', 'benarkah',
])

export function shouldQueryMyHadith(message: string): boolean {
  const lower = message.toLowerCase()
  return /\b(hadis|hadith|sunnah|riwayat|bukhari|muslim|tirmidzi|tirmizi|nawawi|sahih|dhaif|maudhu|palsu|sanad|matan|perawi|rejab|ramadhan|ramadan|puasa|azan|solat|doa|niat|zikir|sedekah|ibu bapa|jumaat|sahur|syafaat|wuduk|taubat|akhlak|marah|katak|kelawar|karim)\b/i.test(
    lower
  )
}

export function extractHadithSearchKeywords(message: string): string {
  const tokens = message
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !MALAY_STOPWORDS.has(w))
  return tokens.slice(0, 3).join(' ').trim()
}
