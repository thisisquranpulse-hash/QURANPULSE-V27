export interface QuranVocabWord {
  id: string
  arabic: string
  transliteration: string
  meaningMs: string
  meaningEn: string
  category: 'al-fatihah' | 'surah-lazim' | 'kekerapan-tinggi'
  frequency: number
  exampleRef: string
}

export const QURAN_VOCAB_LIST: QuranVocabWord[] = [
  // Al-Fatihah (14 perkataan teras)
  { id: 'v-bismi', arabic: 'بِسْمِ', transliteration: 'Bismi', meaningMs: 'Dengan nama', meaningEn: 'In the name of', category: 'al-fatihah', frequency: 22, exampleRef: 'Al-Fatihah 1:1' },
  { id: 'v-allah', arabic: 'ٱللَّهِ', transliteration: 'Allah', meaningMs: 'Allah (Tuhan Yang Esa)', meaningEn: 'Allah', category: 'al-fatihah', frequency: 2699, exampleRef: 'Al-Fatihah 1:1' },
  { id: 'v-rahman', arabic: 'ٱلرَّحْمَـٰنِ', transliteration: 'Ar-Rahman', meaningMs: 'Yang Maha Pemurah', meaningEn: 'The Most Gracious', category: 'al-fatihah', frequency: 57, exampleRef: 'Al-Fatihah 1:1' },
  { id: 'v-rahim', arabic: 'ٱلرَّحِيمِ', transliteration: 'Ar-Rahim', meaningMs: 'Yang Maha Mengasihani', meaningEn: 'The Most Merciful', category: 'al-fatihah', frequency: 114, exampleRef: 'Al-Fatihah 1:1' },
  { id: 'v-hamdu', arabic: 'ٱلْحَمْدُ', transliteration: 'Al-Hamdu', meaningMs: 'Segala puji', meaningEn: 'All praise', category: 'al-fatihah', frequency: 43, exampleRef: 'Al-Fatihah 1:2' },
  { id: 'v-rabb', arabic: 'رَبِّ', transliteration: 'Rabbi', meaningMs: 'Tuhan / Pemelihara', meaningEn: 'Lord / Sustainer', category: 'al-fatihah', frequency: 970, exampleRef: 'Al-Fatihah 1:2' },
  { id: 'v-alamin', arabic: 'ٱلْعَـٰلَمِينَ', transliteration: 'Al-Alamin', meaningMs: 'Sekalian alam', meaningEn: 'All the worlds', category: 'al-fatihah', frequency: 73, exampleRef: 'Al-Fatihah 1:2' },
  { id: 'v-malik', arabic: 'مَـٰلِكِ', transliteration: 'Maliki', meaningMs: 'Yang Menguasai / Pemilik', meaningEn: 'Master / Sovereign', category: 'al-fatihah', frequency: 48, exampleRef: 'Al-Fatihah 1:4' },
  { id: 'v-yawm', arabic: 'يَوْمِ', transliteration: 'Yawmi', meaningMs: 'Hari', meaningEn: 'Day', category: 'al-fatihah', frequency: 405, exampleRef: 'Al-Fatihah 1:4' },
  { id: 'v-din', arabic: 'ٱلدِّينِ', transliteration: 'Ad-Din', meaningMs: 'Pembalasan / Agama', meaningEn: 'Judgment / Religion', category: 'al-fatihah', frequency: 92, exampleRef: 'Al-Fatihah 1:4' },
  { id: 'v-nabudu', arabic: 'نَعْبُدُ', transliteration: 'Na\'budu', meaningMs: 'Kami sembah', meaningEn: 'We worship', category: 'al-fatihah', frequency: 143, exampleRef: 'Al-Fatihah 1:5' },
  { id: 'v-nastain', arabic: 'نَسْتَعِينُ', transliteration: 'Nasta\'in', meaningMs: 'Kami mohon pertolongan', meaningEn: 'We seek help', category: 'al-fatihah', frequency: 11, exampleRef: 'Al-Fatihah 1:5' },
  { id: 'v-ihdina', arabic: 'ٱهْدِنَا', transliteration: 'Ihdina', meaningMs: 'Tunjukilah kami', meaningEn: 'Guide us', category: 'al-fatihah', frequency: 163, exampleRef: 'Al-Fatihah 1:6' },
  { id: 'v-sirat', arabic: 'ٱلصِّرَٰطَ', transliteration: 'As-Sirat', meaningMs: 'Jalan', meaningEn: 'The path', category: 'al-fatihah', frequency: 45, exampleRef: 'Al-Fatihah 1:6' },
  { id: 'v-mustaqim', arabic: 'ٱلْمُسْتَقِيمَ', transliteration: 'Al-Mustaqim', meaningMs: 'Yang lurus', meaningEn: 'The straight', category: 'al-fatihah', frequency: 37, exampleRef: 'Al-Fatihah 1:6' },

  // Surah Lazim (Al-Ikhlas, Al-Falaq, An-Nas, Al-Asr, Al-Kauthar)
  { id: 'v-qul', arabic: 'قُلْ', transliteration: 'Qul', meaningMs: 'Katakanlah', meaningEn: 'Say', category: 'surah-lazim', frequency: 332, exampleRef: 'Al-Ikhlas 112:1' },
  { id: 'v-huwa', arabic: 'هُوَ', transliteration: 'Huwa', meaningMs: 'Dia', meaningEn: 'He', category: 'surah-lazim', frequency: 526, exampleRef: 'Al-Ikhlas 112:1' },
  { id: 'v-ahad', arabic: 'أَحَدٌ', transliteration: 'Ahad', meaningMs: 'Yang Maha Esa', meaningEn: 'The One', category: 'surah-lazim', frequency: 85, exampleRef: 'Al-Ikhlas 112:1' },
  { id: 'v-samad', arabic: 'ٱلصَّمَدُ', transliteration: 'As-Samad', meaningMs: 'Tempat bergantung segala sesuatu', meaningEn: 'The Eternal Refuge', category: 'surah-lazim', frequency: 1, exampleRef: 'Al-Ikhlas 112:2' },
  { id: 'v-audzu', arabic: 'أَعُوذُ', transliteration: 'A\'udzu', meaningMs: 'Aku berlindung', meaningEn: 'I seek refuge', category: 'surah-lazim', frequency: 17, exampleRef: 'Al-Falaq 113:1' },
  { id: 'v-syarr', arabic: 'شَرِّ', transliteration: 'Syarri', meaningMs: 'Kejahatan / keburukan', meaningEn: 'Evil / harm', category: 'surah-lazim', frequency: 30, exampleRef: 'Al-Falaq 113:2' },
  { id: 'v-khalaq', arabic: 'خَلَقَ', transliteration: 'Khalaqa', meaningMs: 'Dia ciptakan', meaningEn: 'He created', category: 'surah-lazim', frequency: 248, exampleRef: 'Al-Falaq 113:2' },
  { id: 'v-nas', arabic: 'ٱلنَّاسِ', transliteration: 'An-Nas', meaningMs: 'Manusia', meaningEn: 'Mankind', category: 'surah-lazim', frequency: 241, exampleRef: 'An-Nas 114:1' },
  { id: 'v-insan', arabic: 'ٱلْإِنسَـٰنَ', transliteration: 'Al-Insan', meaningMs: 'Manusia', meaningEn: 'Human being', category: 'surah-lazim', frequency: 65, exampleRef: 'Al-Asr 103:2' },
  { id: 'v-khusr', arabic: 'خُسْرٍ', transliteration: 'Khusrin', meaningMs: 'Kerugian', meaningEn: 'Loss', category: 'surah-lazim', frequency: 65, exampleRef: 'Al-Asr 103:2' },
  { id: 'v-salihat', arabic: 'ٱلصَّـٰلِحَـٰتِ', transliteration: 'As-Salihat', meaningMs: 'Amal soleh', meaningEn: 'Righteous deeds', category: 'surah-lazim', frequency: 62, exampleRef: 'Al-Asr 103:3' },
  { id: 'v-haqq', arabic: 'بِٱلْحَقِّ', transliteration: 'Bil-Haqq', meaningMs: 'Dengan kebenaran', meaningEn: 'With truth', category: 'surah-lazim', frequency: 287, exampleRef: 'Al-Asr 103:3' },
  { id: 'v-sabr', arabic: 'بِٱلصَّبْرِ', transliteration: 'Bis-Sabr', meaningMs: 'Dengan kesabaran', meaningEn: 'With patience', category: 'surah-lazim', frequency: 103, exampleRef: 'Al-Asr 103:3' },

  // Kekerapan Tinggi Al-Quran (Paling kerap berulang dalam 30 Juz)
  { id: 'v-inna', arabic: 'إِنَّ', transliteration: 'Inna', meaningMs: 'Sesungguhnya', meaningEn: 'Indeed / Verily', category: 'kekerapan-tinggi', frequency: 1682, exampleRef: 'Al-Asr 103:2' },
  { id: 'v-alladzina', arabic: 'ٱلَّذِينَ', transliteration: 'Alladzina', meaningMs: 'Orang-orang yang', meaningEn: 'Those who', category: 'kekerapan-tinggi', frequency: 1080, exampleRef: 'Al-Fatihah 1:7' },
  { id: 'v-amanu', arabic: 'ءَامَنُوا۟', transliteration: 'Amanu', meaningMs: 'Mereka beriman', meaningEn: 'They believed', category: 'kekerapan-tinggi', frequency: 537, exampleRef: 'Al-Baqarah 2:3' },
  { id: 'v-ardh', arabic: 'ٱلْأَرْضِ', transliteration: 'Al-Ardh', meaningMs: 'Bumi', meaningEn: 'The earth', category: 'kekerapan-tinggi', frequency: 461, exampleRef: 'Al-Baqarah 2:11' },
  { id: 'v-samawat', arabic: 'ٱلسَّمَـٰوَٰتِ', transliteration: 'As-Samawat', meaningMs: 'Langit-langit', meaningEn: 'The heavens', category: 'kekerapan-tinggi', frequency: 310, exampleRef: 'Al-Baqarah 2:33' },
  { id: 'v-ilm', arabic: 'عَلِيمٌ', transliteration: 'Alimun', meaningMs: 'Maha Mengetahui', meaningEn: 'All-Knowing', category: 'kekerapan-tinggi', frequency: 382, exampleRef: 'Al-Baqarah 2:29' },
  { id: 'v-kitab', arabic: 'ٱلْكِتَـٰبُ', transliteration: 'Al-Kitab', meaningMs: 'Kitab (Al-Quran)', meaningEn: 'The Book', category: 'kekerapan-tinggi', frequency: 260, exampleRef: 'Al-Baqarah 2:2' },
  { id: 'v-huda', arabic: 'هُدًى', transliteration: 'Hudan', meaningMs: 'Petunjuk', meaningEn: 'Guidance', category: 'kekerapan-tinggi', frequency: 144, exampleRef: 'Al-Baqarah 2:2' },
  { id: 'v-salat', arabic: 'ٱلصَّلَوٰةَ', transliteration: 'As-Solah', meaningMs: 'Solat', meaningEn: 'Prayer', category: 'kekerapan-tinggi', frequency: 99, exampleRef: 'Al-Baqarah 2:3' },
  { id: 'v-zakat', arabic: 'ٱلزَّكَوٰةَ', transliteration: 'Az-Zakah', meaningMs: 'Zakat', meaningEn: 'Charity / Zakat', category: 'kekerapan-tinggi', frequency: 32, exampleRef: 'Al-Baqarah 2:43' },
  { id: 'v-jannah', arabic: 'جَنَّـٰتٍ', transliteration: 'Jannatin', meaningMs: 'Syurga-syurga', meaningEn: 'Gardens of Paradise', category: 'kekerapan-tinggi', frequency: 147, exampleRef: 'Al-Baqarah 2:25' },
  { id: 'v-nar', arabic: 'ٱلنَّارَ', transliteration: 'An-Nar', meaningMs: 'Api neraka', meaningEn: 'The Fire', category: 'kekerapan-tinggi', frequency: 145, exampleRef: 'Al-Baqarah 2:24' },
  { id: 'v-qalb', arabic: 'قُلُوبِهِم', transliteration: 'Qulubihim', meaningMs: 'Hati-hati mereka', meaningEn: 'Their hearts', category: 'kekerapan-tinggi', frequency: 132, exampleRef: 'Al-Baqarah 2:7' },
  { id: 'v-rahmat', arabic: 'رَحْمَتِهِۦ', transliteration: 'Rahmatihi', meaningMs: 'Rahmat-Nya', meaningEn: 'His mercy', category: 'kekerapan-tinggi', frequency: 114, exampleRef: 'Al-Baqarah 2:105' },
  { id: 'v-taqwa', arabic: 'لِلْمُتَّقِينَ', transliteration: 'Lil-Muttaqin', meaningMs: 'Bagi orang yang bertakwa', meaningEn: 'For the God-conscious', category: 'kekerapan-tinggi', frequency: 258, exampleRef: 'Al-Baqarah 2:2' },
  { id: 'v-maghfirah', arabic: 'غَفُورٌ', transliteration: 'Ghafurun', meaningMs: 'Maha Pengampun', meaningEn: 'Most Forgiving', category: 'kekerapan-tinggi', frequency: 91, exampleRef: 'Al-Baqarah 2:173' },
  { id: 'v-syukur', arabic: 'تَشْكُرُونَ', transliteration: 'Tasykurun', meaningMs: 'Kamu bersyukur', meaningEn: 'You are grateful', category: 'kekerapan-tinggi', frequency: 75, exampleRef: 'Al-Baqarah 2:52' },
]

export function normalizeArabicKey(word: string): string {
  return word
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
}

const VOCAB_LOOKUP = new Map<string, QuranVocabWord>(
  QURAN_VOCAB_LIST.map((item) => [normalizeArabicKey(item.arabic), item])
)

export function lookupQuranWord(arabicWord: string): QuranVocabWord | null {
  const normalized = normalizeArabicKey(arabicWord)
  if (!normalized) return null
  const exact = VOCAB_LOOKUP.get(normalized)
  if (exact) return exact
  // Try stripping common Arabic prefixes (و، ف، ب، ل، ك)
  if (normalized.length > 2 && ['و', 'ف', 'ب', 'ل', 'ك'].includes(normalized[0])) {
    const stripped = VOCAB_LOOKUP.get(normalized.slice(1))
    if (stripped) return stripped
  }
  return null
}

export function buildVocabQuizOptions(
  target: QuranVocabWord,
  pool: QuranVocabWord[] = QURAN_VOCAB_LIST
): string[] {
  const distractors = pool
    .filter((w) => w.id !== target.id && w.meaningMs !== target.meaningMs)
    .map((w) => w.meaningMs)
  const uniqueDistractors: string[] = []
  for (const d of distractors) {
    if (!uniqueDistractors.includes(d)) uniqueDistractors.push(d)
    if (uniqueDistractors.length === 3) break
  }
  // Deterministic rotation based on id hash so UI doesn't jitter during render
  const hash = target.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)
  const combined = [target.meaningMs, ...uniqueDistractors]
  const shift = hash % combined.length
  return [...combined.slice(shift), ...combined.slice(0, shift)]
}
