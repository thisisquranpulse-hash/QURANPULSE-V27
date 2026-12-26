'use client'
import { useState, useCallback, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Mic, Volume2, Play, Pause, ChevronLeft, ChevronRight,
  Star, Check, X, RotateCcw, AlertCircle, Loader2,
} from 'lucide-react'
import {
  ENHANCED_LETTERS,
  QURAN_VERSES_PER_BOOK,
  MAKHRAJ_DATA,
  IQRA_BOOKS,
} from './types'
import { scoreArabicRecitation } from '@/lib/recitation-scoring'

interface IqraRecitationPracticeProps {
  iqraBook: number
  playingAudio: string | null
  playAudio: (text: string, id: string, speed?: number) => void
  audioSpeed: number
  addXp: (amount: number) => void
  learningMode: 'kids' | 'adult'
}

interface PracticeItem {
  text: string
  label: string
  letters: string[]
}

interface LetterResult {
  letter: string
  correct: boolean
  score: number
}

function getPracticeItems(iqraBook: number): PracticeItem[] {
  if (iqraBook === 1) {
    return ENHANCED_LETTERS.map((l) => ({
      text: l.harakat.fathah,
      label: l.nameMs,
      letters: [l.letter],
    }))
  }

  if (iqraBook === 2) {
    return ENHANCED_LETTERS.slice(0, 14).map((l) => ({
      text: `${l.harakat.fathah}ا`,
      label: `${l.nameMs} + Alif`,
      letters: [l.letter, 'ا'],
    }))
  }

  if (iqraBook === 3) {
    return ENHANCED_LETTERS.slice(0, 10).flatMap((l) => [
      { text: l.harakat.fathah, label: `${l.nameMs} Fathah`, letters: [l.letter] },
      { text: l.harakat.kasrah, label: `${l.nameMs} Kasrah`, letters: [l.letter] },
      { text: l.harakat.dhammah, label: `${l.nameMs} Dhammah`, letters: [l.letter] },
    ])
  }

  if (iqraBook === 4) {
    const verses = QURAN_VERSES_PER_BOOK[4] || []
    if (verses.length > 0) {
      return verses.map((v) => ({
        text: v.verse,
        label: v.surah,
        letters: v.verse.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s]/g, '').split(''),
      }))
    }
    return ENHANCED_LETTERS.slice(0, 8).map((l) => ({
      text: `${l.letter}\u064Bا`,
      label: `${l.nameMs} Tanwin Fathah`,
      letters: [l.letter],
    }))
  }

  if (iqraBook === 5) {
    const verses = QURAN_VERSES_PER_BOOK[5] || []
    if (verses.length > 0) {
      return verses.map((v) => ({
        text: v.verse,
        label: v.surah,
        letters: v.verse.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s]/g, '').split(''),
      }))
    }
    return [{ text: 'بِسْمِ ٱللَّهِ', label: 'Bismillah', letters: ['ب', 'س', 'م', 'ا', 'ل'] }]
  }

  const verses = QURAN_VERSES_PER_BOOK[6] || []
  if (verses.length > 0) {
    return verses.map((v) => ({
      text: v.verse,
      label: v.surah,
      letters: v.verse.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\s]/g, '').split(''),
    }))
  }

  return [{ text: 'قُلْ هُوَ ٱللَّهُ أَحَدٌ', label: 'Al-Ikhlas 112:1', letters: ['ق', 'ل', 'ه', 'و', 'ا', 'ح', 'د'] }]
}

function getMakhrajTip(letter: string): string | null {
  const entry = MAKHRAJ_DATA.find((m) => m.letter === letter)
  if (!entry) return null
  return `${entry.name}: ${entry.makhraj} (${entry.group})`
}

export function IqraRecitationPractice({
  iqraBook,
  playingAudio,
  playAudio,
  audioSpeed,
  addXp,
  learningMode,
}: IqraRecitationPracticeProps) {
  const practiceItems = getPracticeItems(iqraBook)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isListening, setIsListening] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [score, setScore] = useState<number | null>(null)
  const [transcript, setTranscript] = useState<string | null>(null)
  const [letterResults, setLetterResults] = useState<LetterResult[]>([])
  const [micError, setMicError] = useState<string | null>(null)
  const [showFeedback, setShowFeedback] = useState(false)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const autoStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const currentItem = practiceItems[currentIndex] || practiceItems[0]
  const currentBook = IQRA_BOOKS.find((b) => b.id === iqraBook) || IQRA_BOOKS[0]

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentIndex(0)
      setScore(null)
      setTranscript(null)
      setLetterResults([])
      setShowFeedback(false)
      setMicError(null)
    }, 0)
    return () => clearTimeout(timer)
  }, [iqraBook])

  useEffect(() => {
    return () => {
      if (autoStopTimerRef.current) clearTimeout(autoStopTimerRef.current)
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop()
        } catch {
          // ignore
        }
      }
    }
  }, [])

  const applyDeterministicScoring = useCallback(
    (spokenText: string) => {
      const result = scoreArabicRecitation(currentItem.text, spokenText, currentItem.letters)
      setScore(result.accuracy)
      setTranscript(spokenText)
      setLetterResults(result.letterResults)
      setShowFeedback(true)

      if (result.accuracy >= 60) {
        addXp(result.accuracy >= 80 ? 15 : 5)
      }
    },
    [currentItem, addXp]
  )

  const stopRecording = useCallback(() => {
    if (autoStopTimerRef.current) {
      clearTimeout(autoStopTimerRef.current)
      autoStopTimerRef.current = null
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
    setIsListening(false)
  }, [])

  const handleMicPress = useCallback(async () => {
    if (isListening) {
      stopRecording()
      return
    }
    if (isAnalyzing) return

    setScore(null)
    setTranscript(null)
    setLetterResults([])
    setShowFeedback(false)
    setMicError(null)

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicError('Pelayar anda tidak menyokong rakaman mikrofon. Sila guna Chrome, Safari, atau Edge terkini.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data)
      }

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        if (blob.size < 200) {
          setMicError('Tiada bunyi dikesan. Sila tekan mikrofon dan baca dengan jelas.')
          return
        }

        setIsAnalyzing(true)
        const reader = new FileReader()
        reader.onloadend = async () => {
          try {
            const base64 = typeof reader.result === 'string' ? reader.result : ''
            const res = await fetch('/api/asr', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64: base64,
                mimeType: blob.type || 'audio/webm',
              }),
            })
            const data = await res.json()
            if (!res.ok || !data.success) {
              throw new Error(data.error || 'Gagal menganalisis audio bacaan.')
            }
            const spoken = String(data.text || '').trim()
            if (!spoken) {
              setMicError('Suara kurang jelas. Sila dekatkan mikrofon dan baca semula.')
              return
            }
            applyDeterministicScoring(spoken)
          } catch (err) {
            setMicError(err instanceof Error ? err.message : 'Gagal menyambung ke perkhidmatan semakan bacaan AI.')
          } finally {
            setIsAnalyzing(false)
          }
        }
        reader.readAsDataURL(blob)
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      setIsListening(true)

      autoStopTimerRef.current = setTimeout(() => {
        if (recorder.state !== 'inactive') {
          recorder.stop()
          setIsListening(false)
        }
      }, 6000)
    } catch {
      setMicError('Kebenaran mikrofon tidak diberikan. Sila benarkan akses mikrofon dalam pelayar anda.')
    }
  }, [isListening, isAnalyzing, stopRecording, applyDeterministicScoring])

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % practiceItems.length)
    setScore(null)
    setTranscript(null)
    setLetterResults([])
    setShowFeedback(false)
    setMicError(null)
  }, [practiceItems.length])

  const goToPrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + practiceItems.length) % practiceItems.length)
    setScore(null)
    setTranscript(null)
    setLetterResults([])
    setShowFeedback(false)
    setMicError(null)
  }, [practiceItems.length])

  const playCorrectPronunciation = useCallback(() => {
    if (currentItem) {
      playAudio(currentItem.text, `recite-${currentIndex}`, audioSpeed)
    }
  }, [currentItem, playAudio, currentIndex, audioSpeed])

  const getScoreColor = (s: number) => {
    if (s >= 80) return '#22c55e'
    if (s >= 60) return '#d4af37'
    return '#ef4444'
  }

  const getScoreLabel = (s: number) => {
    if (s >= 80) return 'Cemerlang!'
    if (s >= 60) return 'Hampir Tepat'
    return 'Cuba Lagi!'
  }

  const circumference = 2 * Math.PI * 40
  const scoreOffset = score !== null ? circumference - (score / 100) * circumference : circumference

  return (
    <div className="flex flex-col gap-4">
      {/* Book & progress indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="text-lg">{currentBook.icon}</span>
          <div>
            <div className="text-xs font-semibold" style={{ color: currentBook.color }}>
              {currentBook.title}
            </div>
            <div className="text-[9px]" style={{ color: 'rgba(204,204,204,0.5)' }}>
              {currentBook.focus}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[10px]" style={{ color: 'rgba(204,204,204,0.4)' }}>
            {currentIndex + 1}/{practiceItems.length}
          </span>
          <div className="h-1.5 w-16 rounded-full overflow-hidden" style={{ background: 'rgba(74,74,166,0.15)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: currentBook.color }}
              animate={{ width: `${((currentIndex + 1) / practiceItems.length) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Target Display */}
      <motion.div
        className="rounded-2xl p-6 text-center"
        style={{
          background: 'rgba(42,42,106,0.3)',
          border: `1px solid ${currentBook.color}25`,
        }}
        key={currentIndex}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
      >
        <div className="text-[10px] mb-2" style={{ color: 'rgba(204,204,204,0.5)' }}>
          Baca kalimah ini dengan jelas:
        </div>
        <div
          className={`${learningMode === 'kids' ? 'text-5xl' : 'text-4xl'} font-arabic leading-loose`}
          style={{ color: '#ffffff', direction: 'rtl' }}
        >
          {currentItem?.text}
        </div>
        <div className="text-[10px] mt-2" style={{ color: currentBook.color }}>
          {currentItem?.label}
        </div>
      </motion.div>

      {/* Mic Button + Controls Row */}
      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          className="h-11 w-11 rounded-full flex items-center justify-center"
          style={{
            background: 'rgba(74,74,166,0.15)',
            border: '1px solid rgba(74,74,166,0.25)',
          }}
          onClick={playCorrectPronunciation}
          title="Dengar sebutan yang betul"
        >
          {playingAudio === `recite-${currentIndex}`
            ? <Pause className="h-4 w-4" style={{ color: '#a5a5ef' }} />
            : <Volume2 className="h-4 w-4" style={{ color: '#a5a5ef' }} />
          }
        </button>

        <motion.button
          type="button"
          className="h-16 w-16 rounded-full flex items-center justify-center relative"
          style={{
            background: isListening
              ? 'linear-gradient(135deg, #ef4444, #dc2626)'
              : 'linear-gradient(135deg, #4a4aa6, #6a6ab6)',
            boxShadow: isListening
              ? '0 0 20px rgba(239,68,68,0.4)'
              : '0 0 15px rgba(74,74,166,0.3)',
          }}
          onClick={() => void handleMicPress()}
          whileTap={{ scale: 0.9 }}
          disabled={isAnalyzing}
        >
          {isAnalyzing ? <Loader2 className="h-6 w-6 text-white animate-spin" /> : <Mic className="h-6 w-6 text-white" />}
        </motion.button>

        <button
          type="button"
          className="h-11 w-11 rounded-full flex items-center justify-center"
          style={{
            background: score !== null ? 'rgba(212,175,55,0.15)' : 'rgba(42,42,106,0.3)',
            border: `1px solid ${score !== null ? 'rgba(212,175,55,0.25)' : 'rgba(74,74,166,0.1)'}`,
          }}
          onClick={score !== null ? goToNext : () => { setScore(null); setTranscript(null); setLetterResults([]); setShowFeedback(false); setMicError(null) }}
          title={score !== null ? 'Seterusnya' : 'Set semula'}
        >
          {score !== null
            ? <ChevronRight className="h-4 w-4" style={{ color: '#d4af37' }} />
            : <RotateCcw className="h-4 w-4" style={{ color: 'rgba(204,204,204,0.4)' }} />
          }
        </button>
      </div>

      {/* Status Notice */}
      <AnimatePresence>
        {(isListening || isAnalyzing) && (
          <motion.div
            className="text-center"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full" style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.25)' }}>
              <span className="text-[11px]" style={{ color: isAnalyzing ? '#d4af37' : '#f87171' }}>
                {isAnalyzing ? 'Menganalisis sebutan sebenar melalui AI...' : 'Sedang merakam... Ketik semula mikrofon selepas selesai baca'}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Honest Error Feedback (no fake simulation) */}
      {micError && (
        <div
          className="rounded-xl p-3 flex items-start gap-2 text-xs"
          style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.28)', color: '#fca5a5' }}
        >
          <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
          <span>{micError}</span>
        </div>
      )}

      {/* Score Display */}
      <AnimatePresence>
        {score !== null && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
          >
            <div className="rounded-2xl p-5 text-center" style={{ background: 'rgba(42,42,106,0.35)', border: `1px solid ${getScoreColor(score)}30` }}>
              <div className="flex items-center justify-center gap-5">
                <div className="relative">
                  <svg width="96" height="96" viewBox="0 0 96 96">
                    <circle cx="48" cy="48" r="40" fill="none" stroke="rgba(74,74,166,0.18)" strokeWidth="6" />
                    <motion.circle
                      cx="48" cy="48" r="40"
                      fill="none"
                      stroke={getScoreColor(score)}
                      strokeWidth="6"
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      initial={{ strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset: scoreOffset }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      transform="rotate(-90 48 48)"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-2xl font-bold" style={{ color: getScoreColor(score) }}>{score}%</span>
                    <span className="text-[9px]" style={{ color: 'rgba(204,204,204,0.5)' }}>ketepatan</span>
                  </div>
                </div>

                <div className="text-left">
                  <div className="text-lg font-bold mb-1" style={{ color: getScoreColor(score) }}>
                    {getScoreLabel(score)}
                  </div>
                  {transcript && (
                    <div className="text-xs font-arabic text-white mb-1" dir="rtl">
                      Dikesan: {transcript}
                    </div>
                  )}
                  {score >= 60 && (
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="h-3 w-3" style={{ color: '#d4af37' }} />
                      <span className="text-[10px] font-medium" style={{ color: '#d4af37' }}>
                        +{score >= 80 ? 15 : 5} XP
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Per-letter breakdown */}
              {letterResults.length > 0 && letterResults.length <= 12 && (
                <div className="mt-4 pt-3" style={{ borderTop: '1px solid rgba(74,74,166,0.15)' }}>
                  <div className="text-[10px] mb-2" style={{ color: 'rgba(204,204,204,0.55)' }}>
                    Semakan Huruf Sebenar:
                  </div>
                  <div className="flex flex-wrap gap-2 justify-center" dir="rtl">
                    {letterResults.map((result, i) => (
                      <div
                        key={`${result.letter}-${i}`}
                        className="flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg"
                        style={{
                          background: result.correct ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                          border: `1px solid ${result.correct ? 'rgba(34,197,94,0.28)' : 'rgba(239,68,68,0.28)'}`,
                        }}
                      >
                        <span className="text-lg font-arabic text-white">{result.letter}</span>
                        {result.correct ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <X className="h-3.5 w-3.5 text-rose-400" />}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {showFeedback && letterResults.some((r) => !r.correct) && (
              <div className="mt-2 rounded-xl p-3" style={{ background: 'rgba(42,42,106,0.3)', border: '1px solid rgba(74,74,166,0.15)' }}>
                <div className="text-[10px] font-semibold mb-1.5" style={{ color: '#d4af37' }}>
                  Petunjuk Makhraj Huruf Yang Perlu Diperbaiki:
                </div>
                {letterResults.filter((r) => !r.correct).slice(0, 4).map((result, i) => {
                  const tip = getMakhrajTip(result.letter)
                  return tip ? (
                    <div key={`tip-${i}`} className="text-[11px] mb-1" style={{ color: 'rgba(204,204,204,0.75)' }}>
                      <span className="font-arabic text-sm text-white">{result.letter}</span> — {tip}
                    </div>
                  ) : null
                })}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Navigation */}
      <div className="flex items-center justify-between mt-1">
        <button
          type="button"
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-[11px]"
          style={{ background: 'rgba(42,42,106,0.5)', border: '1px solid rgba(74,74,166,0.15)', color: '#a5a5ef' }}
          onClick={goToPrev}
        >
          <ChevronLeft className="h-3.5 w-3.5" /> Sebelum
        </button>

        <div className="flex items-center gap-1">
          <Play className="h-3 w-3" style={{ color: 'rgba(204,204,204,0.35)' }} />
          <span className="text-[10px]" style={{ color: 'rgba(204,204,204,0.5)' }}>
            {audioSpeed === 0.6 ? 'Perlahan' : audioSpeed === 1.0 ? 'Biasa' : 'Pantas'} ({audioSpeed}x)
          </span>
        </div>

        <button
          type="button"
          className="flex items-center gap-1 px-3 py-2 rounded-xl text-[11px]"
          style={{ background: `${currentBook.color}18`, border: `1px solid ${currentBook.color}30`, color: currentBook.color }}
          onClick={goToNext}
        >
          Seterusnya <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
