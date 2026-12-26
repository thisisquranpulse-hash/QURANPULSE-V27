'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Sunrise, Sunset, BookOpen, Calculator, ExternalLink, Check, RotateCcw, ShieldCheck } from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

type AmalanSection = 'mathurat' | 'yasin' | 'zakat' | 'halal'

interface MathuratItem {
  id: string
  title: string
  arabic: string
  rumi: string
  meaningMs: string
  repeat: number
  time: 'both' | 'pagi' | 'petang'
}

const MATHURAT_ITEMS: MathuratItem[] = [
  {
    id: 'm-taawuz',
    title: 'Ta’awuz & Al-Fatihah',
    arabic: 'أَعُوذُ بِاللَّهِ السَّمِيعِ الْعَلِيمِ مِنَ الشَّيْطَانِ الرَّجِيمِ ۝ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    rumi: "A'uzubillahis-sami'il-'alimi minasy-syaitanir-rajim. Bismillahirrahmanirrahim.",
    meaningMs: 'Aku berlindung dengan Allah Yang Maha Mendengar lagi Maha Mengetahui daripada syaitan yang direjam.',
    repeat: 1,
    time: 'both',
  },
  {
    id: 'm-kursi',
    title: 'Ayat Al-Kursi (Al-Baqarah: 255)',
    arabic: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ',
    rumi: 'Allahu la ilaha illa huwal-hayyul-qayyum, la ta’khuzuhu sinatun wa la naum...',
    meaningMs: 'Allah, tiada Tuhan melainkan Dia, Yang Tetap Hidup, Yang Kekal selama-lamanya mentadbir sekalian makhluk-Nya.',
    repeat: 1,
    time: 'both',
  },
  {
    id: 'm-pagi',
    title: 'Zikir Masuk Waktu Pagi',
    arabic: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا شَرِيكَ لَهُ، لَا إِلَٰهَ إِلَّا هُوَ وَإِلَيْهِ النُّشُورُ',
    rumi: 'Asbahna wa asbahal-mulku lillahi wal-hamdulillahi la syarika lah, la ilaha illa huwa wa ilaihin-nusyur.',
    meaningMs: 'Kami berpagi dan kerajaan seluruhnya milik Allah serta segala puji bagi Allah. Tiada sekutu bagi-Nya dan kepada-Nya kami kembali.',
    repeat: 3,
    time: 'pagi',
  },
  {
    id: 'm-petang',
    title: 'Zikir Masuk Waktu Petang',
    arabic: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ، لَا شَرِيكَ لَهُ، لَا إِلَٰهَ إِلَّا هُوَ وَإِلَيْهِ الْمَصِيرُ',
    rumi: 'Amsaina wa amsal-mulku lillahi wal-hamdulillahi la syarika lah, la ilaha illa huwa wa ilaihil-masir.',
    meaningMs: 'Kami berada di waktu petang dan segala kerajaan milik Allah serta segala puji bagi-Nya. Kepada-Nya tempat kembali.',
    repeat: 3,
    time: 'petang',
  },
  {
    id: 'm-redha',
    title: 'Doa Redha Dengan Islam',
    arabic: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ نَبِيًّا وَرَسُولًا',
    rumi: 'Raditu billahi rabba, wa bil-islami dina, wa bi Muhammadin nabiyyan wa rasula.',
    meaningMs: 'Aku redha Allah sebagai Tuhanku, Islam sebagai agamaku, dan Nabi Muhammad SAW sebagai Nabi dan Rasulku.',
    repeat: 3,
    time: 'both',
  },
  {
    id: 'm-pelindung',
    title: 'Doa Perlindungan Daripada Mudarat',
    arabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    rumi: 'Bismillahil-lazi la yadurru ma’asmihi syai’un fil-ardi wa la fis-sama’i wa huwas-sami’ul-‘alim.',
    meaningMs: 'Dengan nama Allah yang tidak memudaratkan sesuatu pun di bumi dan di langit dengan nama-Nya, dan Dia Maha Mendengar lagi Maha Mengetahui.',
    repeat: 3,
    time: 'both',
  },
  {
    id: 'm-sayyidul',
    title: 'Sayyidul Istighfar',
    arabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي',
    rumi: 'Allahumma anta rabbi la ilaha illa anta khalaqtani wa ana ‘abduka... faghfir li.',
    meaningMs: 'Ya Allah, Engkaulah Tuhanku, tiada Tuhan melainkan Engkau yang menciptakanku dan aku hamba-Mu... ampunilah dosaku.',
    repeat: 1,
    time: 'both',
  },
  {
    id: 'm-qul',
    title: '3 Qul (Al-Ikhlas, Al-Falaq, An-Nas)',
    arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    rumi: 'Qul huwallahu ahad... Qul a’uzu birabbil-falaq... Qul a’uzu birabbin-nas...',
    meaningMs: 'Dibaca 3 kali pagi dan petang sebagai benteng diri sebagaimana sunnah Rasulullah SAW.',
    repeat: 3,
    time: 'both',
  },
]

const TAHLIL_STEPS = [
  { step: '1. Al-Fatihah (Hadiah Pahala)', arabic: 'إِلَى حَضْرَةِ النَّبِيِّ الْمُصْطَفَى ﷺ ... الْفَاتِحَةُ', note: 'Baca Surah Al-Fatihah sekali.' },
  { step: '2. Surah Al-Ikhlas (3x)', arabic: 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ', note: 'Disusuli takbir & tahlil ringkas.' },
  { step: '3. Al-Falaq & An-Nas (1x)', arabic: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ... قُلْ أَعُوذُ بِرَبِّ النَّاسِ', note: 'Baca lengkap kedua-dua surah.' },
  { step: '4. Istighfar & Tahlil', arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ (٣×) ۝ لَا إِلَٰهَ إِلَّا اللَّهُ (٣٣×)', note: 'Disambung selawat ke atas Nabi SAW.' },
  { step: '5. Doa Arwah Ringkas', arabic: 'اللَّهُمَّ اغْفِرْ لَهُمْ وَارْحَمْهُمْ وَعَافِهِمْ وَاعْفُ عَنْهُمْ', note: 'Ya Allah, ampunilah mereka, rahmatilah mereka, sejahterakanlah mereka dan maafkanlah kesalahan mereka.' },
]

export function AmalanMalaysiaView() {
  const { setLastRead, setActiveTab, setQuranInitialMode, addXp } = useQuranPulseStore(
    useShallow((s) => ({
      setLastRead: s.setLastRead,
      setActiveTab: s.setActiveTab,
      setQuranInitialMode: s.setQuranInitialMode,
      addXp: s.addXp,
    }))
  )
  const [section, setSection] = useState<AmalanSection>('mathurat')
  const [mathuratPeriod, setMathuratPeriod] = useState<'pagi' | 'petang'>('pagi')
  const [counts, setCounts] = useState<Record<string, number>>({})

  // Zakat Malaysia Calculator State
  const [zakatType, setZakatType] = useState<'pendapatan' | 'simpanan'>('pendapatan')
  const [monthlyIncome, setMonthlyIncome] = useState('4500')
  const [annualDeductions, setAnnualDeductions] = useState('18000')
  const [savingsAmount, setSavingsAmount] = useState('30000')
  const [nisabAmount, setNisabAmount] = useState('24000')

  const filteredMathurat = MATHURAT_ITEMS.filter(
    (item) => item.time === 'both' || item.time === mathuratPeriod
  )

  const handleTapWirid = (item: MathuratItem) => {
    const current = counts[item.id] || 0
    if (current >= item.repeat) return
    const next = current + 1
    setCounts((prev) => ({ ...prev, [item.id]: next }))
    if (next === item.repeat) addXp(5)
  }

  const completedWirid = filteredMathurat.filter((item) => (counts[item.id] || 0) >= item.repeat).length

  // Zakat calculation
  const nisabVal = Math.max(0, Number(nisabAmount) || 0)
  const zakatBase =
    zakatType === 'pendapatan'
      ? Math.max(0, (Number(monthlyIncome) || 0) * 12 - (Number(annualDeductions) || 0))
      : Math.max(0, Number(savingsAmount) || 0)
  const isWajibZakat = zakatBase >= nisabVal && zakatBase > 0
  const zakatAnnual = isWajibZakat ? zakatBase * 0.025 : 0
  const zakatMonthly = zakatAnnual / 12

  const openSurahYasin = () => {
    setLastRead(36, 1)
    setQuranInitialMode('surah')
    setActiveTab('quran')
  }

  return (
    <motion.div
      className="qp-scroll flex-1 overflow-y-auto px-4 pb-6 space-y-4"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
    >
      {/* Section Switcher */}
      <div className="grid grid-cols-4 gap-1.5">
        {([
          { id: 'mathurat', label: 'Al-Mathurat' },
          { id: 'yasin', label: 'Yasin & Tahlil' },
          { id: 'zakat', label: 'Zakat MY' },
          { id: 'halal', label: 'Halal JAKIM' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className="py-2 px-1.5 rounded-xl text-[11px] font-semibold transition-all"
            style={{
              background: section === tab.id ? 'rgba(212,175,55,0.18)' : 'rgba(42,42,106,0.45)',
              border: `1px solid ${section === tab.id ? 'rgba(212,175,55,0.45)' : 'rgba(74,74,166,0.15)'}`,
              color: section === tab.id ? '#d4af37' : 'rgba(204,204,204,0.7)',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. AL-MATHURAT */}
      {section === 'mathurat' && (
        <div className="space-y-3">
          <div
            className="rounded-2xl p-3.5 flex items-center justify-between gap-2"
            style={{ background: 'rgba(42,42,106,0.4)', border: '1px solid rgba(74,74,166,0.2)' }}
          >
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setMathuratPeriod('pagi')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                style={{
                  background: mathuratPeriod === 'pagi' ? 'rgba(212,175,55,0.2)' : 'rgba(26,26,74,0.5)',
                  color: mathuratPeriod === 'pagi' ? '#d4af37' : 'rgba(204,204,204,0.6)',
                }}
              >
                <Sunrise className="h-3.5 w-3.5" /> Pagi
              </button>
              <button
                type="button"
                onClick={() => setMathuratPeriod('petang')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold"
                style={{
                  background: mathuratPeriod === 'petang' ? 'rgba(212,175,55,0.2)' : 'rgba(26,26,74,0.5)',
                  color: mathuratPeriod === 'petang' ? '#d4af37' : 'rgba(204,204,204,0.6)',
                }}
              >
                <Sunset className="h-3.5 w-3.5" /> Petang
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold" style={{ color: '#4ade80' }}>
                {completedWirid}/{filteredMathurat.length}
              </span>
              <button
                type="button"
                onClick={() => setCounts({})}
                className="p-1.5 rounded-lg"
                style={{ background: 'rgba(74,74,166,0.2)', color: 'rgba(204,204,204,0.6)' }}
                title="Set semula bacaan"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {filteredMathurat.map((item) => {
            const count = counts[item.id] || 0
            const done = count >= item.repeat
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTapWirid(item)}
                className="w-full text-left rounded-2xl p-4 transition-all active:scale-[0.99]"
                style={{
                  background: done ? 'rgba(34,197,94,0.1)' : 'rgba(42,42,106,0.35)',
                  border: `1px solid ${done ? 'rgba(34,197,94,0.35)' : 'rgba(74,74,166,0.16)'}`,
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold" style={{ color: done ? '#4ade80' : '#d4af37' }}>
                    {item.title}
                  </span>
                  <span
                    className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold"
                    style={{
                      background: done ? 'rgba(34,197,94,0.2)' : 'rgba(212,175,55,0.15)',
                      color: done ? '#4ade80' : '#d4af37',
                    }}
                  >
                    {done ? <Check className="h-3 w-3" /> : null}
                    {count}/{item.repeat}x
                  </span>
                </div>
                <p className="text-right font-arabic text-xl leading-[2.2] text-white" dir="rtl">
                  {item.arabic}
                </p>
                <p className="text-[11px] italic mt-1.5" style={{ color: '#a5a5ef' }}>
                  {item.rumi}
                </p>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'rgba(204,204,204,0.65)' }}>
                  {item.meaningMs}
                </p>
              </button>
            )
          })}
        </div>
      )}

      {/* 2. YASIN & TAHLIL */}
      {section === 'yasin' && (
        <div className="space-y-3">
          <div
            className="rounded-2xl p-4"
            style={{
              background: 'linear-gradient(135deg, rgba(74,74,166,0.35), rgba(212,175,55,0.12))',
              border: '1px solid rgba(212,175,55,0.3)',
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold" style={{ color: '#d4af37' }}>Surah Yasin (Surah 36 · 83 Ayat)</div>
                <p className="text-right font-arabic text-2xl text-white mt-1" dir="rtl">
                  يس ۝ وَالْقُرْآنِ الْحَكِيمِ
                </p>
                <p className="text-[11px] mt-1" style={{ color: 'rgba(204,204,204,0.65)' }}>
                  Buka teks penuh Surah Yasin dengan audio qari &amp; terjemahan Bahasa Melayu.
                </p>
              </div>
              <button
                type="button"
                onClick={openSurahYasin}
                className="flex-shrink-0 px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                style={{ background: '#d4af37', color: '#0d0d2e' }}
              >
                <BookOpen className="h-3.5 w-3.5" /> Baca Yasin
              </button>
            </div>
          </div>

          <div className="text-xs font-bold text-white px-1">Susunan Tahlil Ringkas Malaysia</div>
          {TAHLIL_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl p-4"
              style={{ background: 'rgba(42,42,106,0.35)', border: '1px solid rgba(74,74,166,0.18)' }}
            >
              <div className="text-xs font-semibold mb-1.5" style={{ color: '#d4af37' }}>
                {item.step}
              </div>
              <p className="text-right font-arabic text-lg leading-[2.1] text-white" dir="rtl">
                {item.arabic}
              </p>
              <p className="text-[11px] mt-1.5" style={{ color: 'rgba(204,204,204,0.65)' }}>
                {item.note}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* 3. KALKULATOR ZAKAT MALAYSIA */}
      {section === 'zakat' && (
        <div className="space-y-3">
          <div
            className="rounded-2xl p-4 space-y-3"
            style={{ background: 'rgba(42,42,106,0.4)', border: '1px solid rgba(74,74,166,0.22)' }}
          >
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4" style={{ color: '#d4af37' }} />
              <h3 className="text-sm font-bold text-white">Kalkulator Zakat Malaysia (2.5%)</h3>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'pendapatan', label: 'Zakat Pendapatan' },
                { id: 'simpanan', label: 'Zakat Simpanan' },
              ] as const).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setZakatType(t.id)}
                  className="py-2 rounded-xl text-xs font-semibold"
                  style={{
                    background: zakatType === t.id ? 'rgba(212,175,55,0.2)' : 'rgba(26,26,74,0.6)',
                    color: zakatType === t.id ? '#d4af37' : 'rgba(204,204,204,0.65)',
                    border: `1px solid ${zakatType === t.id ? 'rgba(212,175,55,0.4)' : 'rgba(74,74,166,0.15)'}`,
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {zakatType === 'pendapatan' ? (
              <div className="space-y-2.5">
                <label className="block">
                  <span className="text-[11px] block mb-1" style={{ color: 'rgba(204,204,204,0.7)' }}>
                    Pendapatan Kasar Bulanan (RM)
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(e.target.value)}
                    className="w-full rounded-xl px-3 py-2 text-sm text-white outline-none"
                    style={{ background: 'rgba(26,26,74,0.75)', border: '1px solid rgba(74,74,166,0.3)' }}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] block mb-1" style={{ color: 'rgba(204,204,204,0.7)' }}>
                    Tolakan Had Kifayah &amp; KWSP Tahunan (RM)
                  </span>
                  <input
                    type="number"
                    min="0"
                    value={annualDeductions}
                    onChange={(e) => setAnnualDeductions(e.target.value)}
                    className="w-full rounded-xl px-3 py-2 text-sm text-white outline-none"
                    style={{ background: 'rgba(26,26,74,0.75)', border: '1px solid rgba(74,74,166,0.3)' }}
                  />
                </label>
              </div>
            ) : (
              <label className="block">
                <span className="text-[11px] block mb-1" style={{ color: 'rgba(204,204,204,0.7)' }}>
                  Baki Simpanan Cukup Haul Setahun (RM)
                </span>
                <input
                  type="number"
                  min="0"
                  value={savingsAmount}
                  onChange={(e) => setSavingsAmount(e.target.value)}
                  className="w-full rounded-xl px-3 py-2 text-sm text-white outline-none"
                  style={{ background: 'rgba(26,26,74,0.75)', border: '1px solid rgba(74,74,166,0.3)' }}
                />
              </label>
            )}

            <label className="block">
              <span className="text-[11px] block mb-1" style={{ color: 'rgba(204,204,204,0.7)' }}>
                Kadar Nisab Semasa Negeri Anda (RM · anggaran 85g emas)
              </span>
              <input
                type="number"
                min="0"
                value={nisabAmount}
                onChange={(e) => setNisabAmount(e.target.value)}
                className="w-full rounded-xl px-3 py-2 text-sm text-white outline-none"
                style={{ background: 'rgba(26,26,74,0.75)', border: '1px solid rgba(74,74,166,0.3)' }}
              />
            </label>

            {/* Result Card */}
            <div
              className="rounded-xl p-3.5"
              style={{
                background: isWajibZakat ? 'rgba(34,197,94,0.12)' : 'rgba(212,175,55,0.08)',
                border: `1px solid ${isWajibZakat ? 'rgba(34,197,94,0.3)' : 'rgba(212,175,55,0.22)'}`,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: isWajibZakat ? '#4ade80' : '#d4af37' }}>
                  {isWajibZakat ? 'Wajib Zakat (Melepasi Nisab)' : 'Belum Mencapai Nisab'}
                </span>
                <span className="text-[11px]" style={{ color: 'rgba(204,204,204,0.6)' }}>
                  Baki Layak: RM {zakatBase.toLocaleString('ms-MY', { maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between">
                <div>
                  <div className="text-[10px]" style={{ color: 'rgba(204,204,204,0.55)' }}>Anggaran Zakat Tahunan (2.5%)</div>
                  <div className="text-xl font-bold text-white">
                    RM {zakatAnnual.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
                {zakatType === 'pendapatan' && isWajibZakat && (
                  <div className="text-right">
                    <div className="text-[10px]" style={{ color: 'rgba(204,204,204,0.55)' }}>Potongan Bulanan</div>
                    <div className="text-sm font-bold" style={{ color: '#d4af37' }}>
                      RM {zakatMonthly.toLocaleString('ms-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/bln
                    </div>
                  </div>
                )}
              </div>
              <p className="text-[10px] mt-2" style={{ color: 'rgba(204,204,204,0.5)' }}>
                Anggaran rujukan sahaja. Sila sahkan kadar nisab rasmi negeri melalui PPZ-MAIWP atau Lembaga Zakat negeri anda.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 4. SEMAKAN HALAL JAKIM */}
      {section === 'halal' && (
        <div className="space-y-3">
          <div
            className="rounded-2xl p-4 space-y-3"
            style={{ background: 'rgba(42,42,106,0.4)', border: '1px solid rgba(34,197,94,0.25)' }}
          >
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              <div>
                <h3 className="text-sm font-bold text-white">Direktori Semakan Halal Rasmi JAKIM</h3>
                <p className="text-[11px]" style={{ color: 'rgba(204,204,204,0.6)' }}>
                  Semak status pensijilan halal produk, premis makanan &amp; badan pensijilan luar negara yang diiktiraf JAKIM.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href="https://myehalal.halal.gov.my/portal-halal/v1/"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl p-3 flex items-center justify-between gap-2 transition-opacity hover:opacity-90"
                style={{ background: 'rgba(34,197,94,0.14)', border: '1px solid rgba(34,197,94,0.35)' }}
              >
                <div>
                  <div className="text-xs font-bold text-emerald-300">Portal Rasmi MYeHALAL</div>
                  <div className="text-[10px]" style={{ color: 'rgba(204,204,204,0.65)' }}>Semak produk &amp; premis halal Malaysia</div>
                </div>
                <ExternalLink className="h-4 w-4 text-emerald-300 flex-shrink-0" />
              </a>

              <a
                href="https://www.islam.gov.my"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl p-3 flex items-center justify-between gap-2 transition-opacity hover:opacity-90"
                style={{ background: 'rgba(212,175,55,0.12)', border: '1px solid rgba(212,175,55,0.3)' }}
              >
                <div>
                  <div className="text-xs font-bold" style={{ color: '#d4af37' }}>Portal Rasmi JAKIM</div>
                  <div className="text-[10px]" style={{ color: 'rgba(204,204,204,0.65)' }}>Rujukan fatwa, e-Solat &amp; khutbah</div>
                </div>
                <ExternalLink className="h-4 w-4 flex-shrink-0" style={{ color: '#d4af37' }} />
              </a>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}
