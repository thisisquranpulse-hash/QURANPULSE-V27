'use client'

import { useState, useMemo } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { motion } from 'framer-motion'
import { Brain, CheckCircle2, Sparkles, Volume2, RotateCcw, Award } from 'lucide-react'
import {
  QURAN_VOCAB_LIST,
  buildVocabQuizOptions,
  type QuranVocabWord,
} from '@/lib/quran-vocab'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

type VocabCategory = 'all' | QuranVocabWord['category']

const CATEGORY_TABS: { key: VocabCategory; label: string }[] = [
  { key: 'all', label: 'Semua' },
  { key: 'al-fatihah', label: 'Al-Fatihah' },
  { key: 'surah-lazim', label: 'Surah Lazim' },
  { key: 'kekerapan-tinggi', label: 'Kekerapan Tinggi' },
]

export function FahamiSolatView() {
  const { masteredVocabIds, markVocabMastered, addXp } = useQuranPulseStore(
    useShallow((s) => ({
      masteredVocabIds: s.masteredVocabIds,
      markVocabMastered: s.markVocabMastered,
      addXp: s.addXp,
    }))
  )
  const [category, setCategory] = useState<VocabCategory>('al-fatihah')
  const [mode, setMode] = useState<'learn' | 'quiz'>('learn')
  const [quizIndex, setQuizIndex] = useState(0)
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null)
  const [sessionScore, setSessionScore] = useState(0)
  const [playingId, setPlayingId] = useState<string | null>(null)

  const filteredWords = useMemo(() => {
    if (category === 'all') return QURAN_VOCAB_LIST
    return QURAN_VOCAB_LIST.filter((w) => w.category === category)
  }, [category])

  const currentWord = filteredWords[quizIndex % filteredWords.length] || QURAN_VOCAB_LIST[0]
  const quizOptions = useMemo(() => buildVocabQuizOptions(currentWord), [currentWord])

  const masteredCount = masteredVocabIds.length
  const totalWords = QURAN_VOCAB_LIST.length
  const masteryPct = Math.round((masteredCount / totalWords) * 100)

  const speakArabic = async (word: QuranVocabWord) => {
    setPlayingId(word.id)
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: word.arabic, voice: 'Kore' }),
      })
      const data = await res.json()
      if (data.success && data.audioBase64) {
        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`)
        audio.onended = () => setPlayingId(null)
        audio.onerror = () => setPlayingId(null)
        await audio.play()
        return
      }
    } catch {
      // Fallback
    }
    setPlayingId(null)
  }

  const handleSelectQuiz = (option: string) => {
    if (selectedAnswer) return
    setSelectedAnswer(option)
    if (option === currentWord.meaningMs) {
      setSessionScore((s) => s + 1)
      markVocabMastered(currentWord.id)
      addXp(10)
    }
  }

  const handleNextQuiz = () => {
    setSelectedAnswer(null)
    setQuizIndex((idx) => (idx + 1) % filteredWords.length)
  }

  return (
    <div className="space-y-3 pb-4">
      {/* Banner */}
      <div
        className="rounded-2xl p-4"
        style={{
          background: 'linear-gradient(135deg, rgba(212,175,55,0.16), rgba(74,74,166,0.22))',
          border: '1px solid rgba(212,175,55,0.28)',
        }}
      >
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2">
            <Brain className="h-4 w-4" style={{ color: '#d4af37' }} />
            <h3 className="text-sm font-bold text-white">Fahami Solat &amp; Al-Quran</h3>
          </div>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full" style={{ background: 'rgba(52,211,153,0.16)', color: '#6ee7b7' }}>
            100% Percuma
          </span>
        </div>
        <p className="text-xs text-white/70 leading-relaxed">
          Kuasai kalimah paling kerap berulang dalam solat dan Al-Quran — 5 minit sehari untuk solat lebih khusyuk.
        </p>

        <div className="mt-3">
          <div className="flex justify-between text-[11px] mb-1">
            <span className="text-white/75">Penguasaan: <strong>{masteredCount}/{totalWords}</strong> kalimah</span>
            <span style={{ color: '#d4af37' }} className="font-semibold">{masteryPct}%</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(26,26,74,0.6)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.max(3, masteryPct)}%`, background: 'linear-gradient(90deg, #6366f1, #d4af37)' }}
            />
          </div>
        </div>
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setMode('learn')}
          className="py-2 rounded-xl text-xs font-semibold transition-all"
          style={{
            background: mode === 'learn' ? 'rgba(74,74,166,0.32)' : 'rgba(42,42,106,0.35)',
            color: mode === 'learn' ? '#ffffff' : 'rgba(255,255,255,0.55)',
            border: `1px solid ${mode === 'learn' ? 'rgba(129,140,248,0.5)' : 'rgba(74,74,166,0.15)'}`,
          }}
        >
          📚 Kad Imbasan ({filteredWords.length})
        </button>
        <button
          onClick={() => {
            setMode('quiz')
            setSelectedAnswer(null)
          }}
          className="py-2 rounded-xl text-xs font-semibold transition-all"
          style={{
            background: mode === 'quiz' ? 'rgba(212,175,55,0.22)' : 'rgba(42,42,106,0.35)',
            color: mode === 'quiz' ? '#d4af37' : 'rgba(255,255,255,0.55)',
            border: `1px solid ${mode === 'quiz' ? 'rgba(212,175,55,0.45)' : 'rgba(74,74,166,0.15)'}`,
          }}
        >
          ⚡ Kuiz Pantas (+10 XP)
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => {
              setCategory(tab.key)
              setQuizIndex(0)
              setSelectedAnswer(null)
            }}
            className="shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-medium"
            style={{
              background: category === tab.key ? 'rgba(212,175,55,0.18)' : 'rgba(42,42,106,0.35)',
              color: category === tab.key ? '#d4af37' : 'rgba(255,255,255,0.55)',
              border: `1px solid ${category === tab.key ? 'rgba(212,175,55,0.4)' : 'rgba(74,74,166,0.12)'}`,
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Mode 1: Flashcards Grid */}
      {mode === 'learn' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {filteredWords.map((word) => {
            const mastered = masteredVocabIds.includes(word.id)
            return (
              <div
                key={word.id}
                className="rounded-xl p-3.5 flex flex-col justify-between"
                style={{
                  background: mastered ? 'rgba(34,197,94,0.1)' : 'rgba(42,42,106,0.45)',
                  border: `1px solid ${mastered ? 'rgba(34,197,94,0.3)' : 'rgba(74,74,166,0.2)'}`,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full text-white/60" style={{ background: 'rgba(26,26,74,0.6)' }}>
                      {word.frequency}x dalam Al-Quran
                    </span>
                    <div className="text-sm font-bold text-white mt-1.5">{word.meaningMs}</div>
                    <div className="text-[11px] text-indigo-300">{word.transliteration}</div>
                    <div className="text-[10px] text-white/45 mt-0.5">{word.exampleRef}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-arabic text-2xl text-white leading-snug" style={{ direction: 'rtl' }}>
                      {word.arabic}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-3 pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <button
                    onClick={() => void speakArabic(word)}
                    className="inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-lg"
                    style={{ background: 'rgba(74,74,166,0.25)', color: '#c7d2fe' }}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    {playingId === word.id ? 'Bermain...' : 'Sebut'}
                  </button>
                  <button
                    onClick={() => {
                      if (!mastered) {
                        markVocabMastered(word.id)
                        addXp(5)
                      }
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg"
                    style={{
                      background: mastered ? 'rgba(34,197,94,0.2)' : 'rgba(212,175,55,0.18)',
                      color: mastered ? '#4ade80' : '#d4af37',
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {mastered ? 'Dikuasai' : 'Tanda Faham'}
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Mode 2: Active Recall Quiz */}
      {mode === 'quiz' && (
        <motion.div
          key={currentWord.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl p-5"
          style={{
            background: 'rgba(42,42,106,0.52)',
            border: '1px solid rgba(212,175,55,0.28)',
          }}
        >
          <div className="flex items-center justify-between text-[11px] text-white/60 mb-3">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="h-3.5 w-3.5" style={{ color: '#d4af37' }} />
              Soalan {(quizIndex % filteredWords.length) + 1}/{filteredWords.length}
            </span>
            <span className="inline-flex items-center gap-1" style={{ color: '#4ade80' }}>
              <Award className="h-3.5 w-3.5" /> Skor Sesi: {sessionScore}
            </span>
          </div>

          <div className="text-center py-4">
            <div className="font-arabic text-5xl text-white mb-2" style={{ direction: 'rtl' }}>
              {currentWord.arabic}
            </div>
            <div className="text-xs text-indigo-300">
              {currentWord.transliteration} · {currentWord.exampleRef} ({currentWord.frequency}x)
            </div>
            <button
              onClick={() => void speakArabic(currentWord)}
              className="mt-2.5 inline-flex items-center gap-1 px-3 py-1 rounded-lg text-[11px]"
              style={{ background: 'rgba(74,74,166,0.3)', color: '#e0e7ff' }}
            >
              <Volume2 className="h-3.5 w-3.5" /> Dengar Sebutan
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 mt-3">
            {quizOptions.map((option) => {
              const isCorrect = option === currentWord.meaningMs
              const isChosen = selectedAnswer === option
              let bg = 'rgba(26,26,74,0.65)'
              let border = 'rgba(74,74,166,0.25)'
              let color = '#ffffff'
              if (selectedAnswer) {
                if (isCorrect) {
                  bg = 'rgba(34,197,94,0.22)'
                  border = '#22c55e'
                  color = '#86efac'
                } else if (isChosen) {
                  bg = 'rgba(239,68,68,0.22)'
                  border = '#ef4444'
                  color = '#fca5a5'
                }
              }
              return (
                <button
                  key={option}
                  onClick={() => handleSelectQuiz(option)}
                  disabled={!!selectedAnswer}
                  className="w-full py-3 px-4 rounded-xl text-left text-xs font-semibold transition-all"
                  style={{ background: bg, border: `1px solid ${border}`, color }}
                >
                  {option}
                </button>
              )
            })}
          </div>

          {selectedAnswer && (
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold" style={{ color: selectedAnswer === currentWord.meaningMs ? '#4ade80' : '#fbbf24' }}>
                {selectedAnswer === currentWord.meaningMs
                  ? 'Betul! +10 XP · Ditanda dikuasai'
                  : `Jawapan tepat: ${currentWord.meaningMs}`}
              </span>
              <button
                onClick={handleNextQuiz}
                className="inline-flex items-center gap-1 px-4 py-2 rounded-xl text-xs font-bold"
                style={{ background: 'rgba(212,175,55,0.24)', color: '#d4af37' }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Seterusnya
              </button>
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}
