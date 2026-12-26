/**
 * Maps Hijaiyah letter names (Malay/transliterated) and Arabic single characters
 * to native MP3 audio assets stored in /public/audio/hijaiyah/.
 */
const HIJAIYAH_AUDIO_MAP: Record<string, string> = {
  // By Latin/Malay letter name (lowercase)
  alif: '/audio/hijaiyah/alif.mp3',
  ba: '/audio/hijaiyah/ba.mp3',
  ta: '/audio/hijaiyah/ta.mp3',
  tsa: '/audio/hijaiyah/tsa.mp3',
  tha: '/audio/hijaiyah/tsa.mp3',
  jim: '/audio/hijaiyah/jim.mp3',
  ha: '/audio/hijaiyah/ha.mp3',
  kho: '/audio/hijaiyah/kho.mp3',
  kha: '/audio/hijaiyah/kho.mp3',
  dal: '/audio/hijaiyah/dal.mp3',
  dzal: '/audio/hijaiyah/dzal.mp3',
  dhal: '/audio/hijaiyah/dzal.mp3',
  ra: '/audio/hijaiyah/ro.mp3',
  ro: '/audio/hijaiyah/ro.mp3',
  zai: '/audio/hijaiyah/zai.mp3',
  zay: '/audio/hijaiyah/zai.mp3',
  syin: '/audio/hijaiyah/syin.mp3',
  shin: '/audio/hijaiyah/syin.mp3',
  shod: '/audio/hijaiyah/sod.mp3',
  sod: '/audio/hijaiyah/sod.mp3',
  sad: '/audio/hijaiyah/sod.mp3',
  dhod: '/audio/hijaiyah/dhod.mp3',
  dad: '/audio/hijaiyah/dhod.mp3',
  tho: '/audio/hijaiyah/tho.mp3',
  ta_marbutah: '/audio/hijaiyah/ta.mp3',
  zho: '/audio/hijaiyah/zho.mp3',
  za: '/audio/hijaiyah/zho.mp3',
  ain: '/audio/hijaiyah/ain.mp3',
  ghoin: '/audio/hijaiyah/ghain.mp3',
  ghain: '/audio/hijaiyah/ghain.mp3',
  fa: '/audio/hijaiyah/fa.mp3',
  qof: '/audio/hijaiyah/qof.mp3',
  qaf: '/audio/hijaiyah/qof.mp3',
  kaf: '/audio/hijaiyah/kaf.mp3',
  lam: '/audio/hijaiyah/lam.mp3',
  mim: '/audio/hijaiyah/mim.mp3',
  nun: '/audio/hijaiyah/nun.mp3',
  wau: '/audio/hijaiyah/wau.mp3',
  waw: '/audio/hijaiyah/wau.mp3',
  haa: '/audio/hijaiyah/haa.mp3',
  ya: '/audio/hijaiyah/ya.mp3',

  // By Arabic character
  'ا': '/audio/hijaiyah/alif.mp3',
  'أ': '/audio/hijaiyah/alif.mp3',
  'ب': '/audio/hijaiyah/ba.mp3',
  'ت': '/audio/hijaiyah/ta.mp3',
  'ث': '/audio/hijaiyah/tsa.mp3',
  'ج': '/audio/hijaiyah/jim.mp3',
  'ح': '/audio/hijaiyah/ha.mp3',
  'خ': '/audio/hijaiyah/kho.mp3',
  'د': '/audio/hijaiyah/dal.mp3',
  'ذ': '/audio/hijaiyah/dzal.mp3',
  'ر': '/audio/hijaiyah/ro.mp3',
  'ز': '/audio/hijaiyah/zai.mp3',
  'ش': '/audio/hijaiyah/syin.mp3',
  'ص': '/audio/hijaiyah/sod.mp3',
  'ض': '/audio/hijaiyah/dhod.mp3',
  'ط': '/audio/hijaiyah/tho.mp3',
  'ظ': '/audio/hijaiyah/zho.mp3',
  'ع': '/audio/hijaiyah/ain.mp3',
  'غ': '/audio/hijaiyah/ghain.mp3',
  'ف': '/audio/hijaiyah/fa.mp3',
  'ق': '/audio/hijaiyah/qof.mp3',
  'ك': '/audio/hijaiyah/kaf.mp3',
  'ل': '/audio/hijaiyah/lam.mp3',
  'م': '/audio/hijaiyah/mim.mp3',
  'ن': '/audio/hijaiyah/nun.mp3',
  'و': '/audio/hijaiyah/wau.mp3',
  'ه': '/audio/hijaiyah/haa.mp3',
  'ي': '/audio/hijaiyah/ya.mp3',
}

/**
 * Resolves a local native Hijaiyah MP3 URL if the input matches a known
 * single Hijaiyah letter name or Arabic glyph. Returns null otherwise so
 * callers can fall back to Gemini TTS.
 */
export function resolveHijaiyahAudioUrl(text: string): string | null {
  if (!text) return null
  const trimmed = text.trim()
  if (HIJAIYAH_AUDIO_MAP[trimmed]) {
    return HIJAIYAH_AUDIO_MAP[trimmed]
  }
  const normalized = trimmed.toLowerCase().replace(/['`’]/g, '')
  return HIJAIYAH_AUDIO_MAP[normalized] ?? null
}
