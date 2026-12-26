'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  Send, Bot, User, Trash2, Volume2, VolumeX, Mic, MicOff,
  Sparkles, AlertCircle, Globe, Shield, MessageSquare,
  BookOpen, Copy, Check, BookmarkPlus, Plus, Calendar, ExternalLink,
} from 'lucide-react'
import { useShallow } from 'zustand/react/shallow'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  persona?: string
  isVoice?: boolean
  sources?: Array<{ url: string; title?: string }>
}

type ViewMode = 'chat' | 'journal'
type TopicFilter = 'semua' | 'hadis' | 'fiqh' | 'tadabbur' | 'tajwid' | 'kanak'

const PERSONAS = [
  {
    id: 'ustaz',
    label: 'Ustaz Azhar',
    emoji: '👳🏻‍♂️',
    desc: 'Fiqh Syafie MY',
    color: '#4a4aa6',
  },
  {
    id: 'ustazah',
    label: 'Ustazah Aishah',
    emoji: '🧕🏻',
    desc: 'Akidah & Akhlak',
    color: '#6a6ab6',
  },
  {
    id: 'ustaz-zak',
    label: 'Ustaz Zak',
    emoji: '🧢',
    desc: 'Sirah & Sejarah',
    color: '#8a8ac6',
  },
]

const TOPIC_FILTERS: { id: TopicFilter; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'hadis', label: 'Semak Hadis JAKIM' },
  { id: 'fiqh', label: 'Fiqh Syafie' },
  { id: 'tadabbur', label: 'Tadabbur' },
  { id: 'tajwid', label: 'Tajwid' },
  { id: 'kanak', label: 'Kanak-kanak' },
]

const SUGGESTION_CHIPS: Array<{ text: string; icon: string; topic: TopicFilter }> = [
  { text: 'Semak kesahihan hadis tentang puasa bulan Rejab menurut rujukan JAKIM.', icon: '🛡️', topic: 'hadis' },
  { text: 'Terangkan pengajaran hadis setiap amalan bergantung pada niat (Sahih al-Bukhari).', icon: '📜', topic: 'hadis' },
  { text: 'Apakah syarat sah solat jamak qasar di Malaysia mengikut mazhab Syafie?', icon: '🕌', topic: 'fiqh' },
  { text: 'Bagaimana cara kira zakat pendapatan dan nisab semasa di Malaysia?', icon: '💰', topic: 'fiqh' },
  { text: 'Terangkan pengajaran utama daripada Surah Al-Insyirah ayat 5-6.', icon: '📖', topic: 'tadabbur' },
  { text: 'Apakah rahsia ketenangan hati dalam Surah Ar-Ra’d ayat 28?', icon: '✨', topic: 'tadabbur' },
  { text: 'Terangkan perbezaan hukum Izhar Halqi, Idgham dan Ikhfa Haqiqi dengan contoh.', icon: '🎯', topic: 'tajwid' },
  { text: 'Bagaimana cara mengenal bacaan Qalqalah Kubra dan Sughra?', icon: '🔊', topic: 'tajwid' },
  { text: 'Ceritakan kisah Nabi Yunus AS dalam bahasa ringkas untuk kanak-kanak.', icon: '🐋', topic: 'kanak' },
  { text: 'Apakah adab menghormati ibu bapa untuk anak berusia 7 tahun?', icon: '👨‍👩‍👧', topic: 'kanak' },
]

const JOURNAL_PROMPTS = [
  'Ayat atau pengajaran yang paling menyentuh hati hari ini:',
  'Satu amalan kecil yang saya niat istiqamah minggu ini:',
  'Perkara yang saya syukuri kepada Allah hari ini:',
]

function getMalaysiaDateLabel(): string {
  return new Intl.DateTimeFormat('ms-MY', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kuala_Lumpur',
  }).format(new Date())
}

export function UstazAITab() {
  const {
    addXp,
    ustazDraftPrompt,
    setUstazDraftPrompt,
    tadabburJournal,
    addJournalEntry,
    deleteJournalEntry,
  } = useQuranPulseStore(
    useShallow((s) => ({
      addXp: s.addXp,
      ustazDraftPrompt: s.ustazDraftPrompt,
      setUstazDraftPrompt: s.setUstazDraftPrompt,
      tadabburJournal: s.tadabburJournal,
      addJournalEntry: s.addJournalEntry,
      deleteJournalEntry: s.deleteJournalEntry,
    }))
  )

  const [viewMode, setViewMode] = useState<ViewMode>('chat')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [activePersona, setActivePersona] = useState('ustaz')
  const [topicFilter, setTopicFilter] = useState<TopicFilter>('semua')
  const [webSearchEnabled, setWebSearchEnabled] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [savedToJournalId, setSavedToJournalId] = useState<string | null>(null)

  // Journal form state
  const [journalVerseRef, setJournalVerseRef] = useState('')
  const [journalNote, setJournalNote] = useState('')

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const currentAudioRef = useRef<HTMLAudioElement | null>(null)

  // Consume handoff prompt from Home / QuranTab ("Tanya Ustaz AI")
  useEffect(() => {
    if (!ustazDraftPrompt) return
    const timer = setTimeout(() => {
      setViewMode('chat')
      setInput(ustazDraftPrompt)
      setUstazDraftPrompt(null)
      inputRef.current?.focus()
    }, 0)
    return () => clearTimeout(timer)
  }, [ustazDraftPrompt, setUstazDraftPrompt])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    return () => {
      if (currentAudioRef.current) {
        currentAudioRef.current.pause()
        currentAudioRef.current = null
      }
    }
  }, [])

  const sendMessage = useCallback(async (overrideText?: string) => {
    const textToSend = (overrideText ?? input).trim()
    if (!textToSend || isLoading) return

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: textToSend,
      persona: activePersona,
    }

    setMessages((prev) => [...prev, userMessage])
    if (!overrideText) setInput('')
    setIsLoading(true)
    setError(null)

    try {
      const historyPayload = messages.slice(-8).map((m) => ({
        role: m.role,
        content: m.content,
      }))

      const res = await fetch('/api/ustaz-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          persona: activePersona,
          history: historyPayload,
          enableWebSearch: webSearchEnabled,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Gagal mendapatkan jawapan daripada Ustaz AI.')
      }

      const aiMessage: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.response,
        persona: activePersona,
        sources: Array.isArray(data.sources) ? data.sources : [],
      }

      setMessages((prev) => [...prev, aiMessage])
      addXp(10)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ralat rangkaian. Sila cuba lagi.')
    } finally {
      setIsLoading(false)
    }
  }, [input, isLoading, activePersona, messages, webSearchEnabled, addXp])

  const handlePlayTTS = async (msg: ChatMessage) => {
    if (playingAudioId === msg.id) {
      currentAudioRef.current?.pause()
      currentAudioRef.current = null
      setPlayingAudioId(null)
      return
    }

    if (currentAudioRef.current) {
      currentAudioRef.current.pause()
      currentAudioRef.current = null
    }

    setPlayingAudioId(msg.id)
    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg.content.slice(0, 600), voice: 'Kore' }),
      })
      if (!res.ok) throw new Error('TTS gagal')
      const contentType = res.headers.get('content-type') || ''
      let audioSrc: string
      let revokeAfter = false
      if (contentType.includes('audio/')) {
        const blob = await res.blob()
        audioSrc = URL.createObjectURL(blob)
        revokeAfter = true
      } else {
        const data = await res.json()
        if (!data.audioBase64) throw new Error('TTS gagal')
        audioSrc = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`
      }

      const audio = new Audio(audioSrc)
      currentAudioRef.current = audio
      audio.onended = () => {
        if (revokeAfter) URL.revokeObjectURL(audioSrc)
        setPlayingAudioId(null)
      }
      audio.onerror = () => setPlayingAudioId(null)
      await audio.play()
    } catch {
      setPlayingAudioId(null)
    }
  }

  const handleToggleVoiceInput = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop()
      setIsRecording(false)
      return
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setError('Pelayar anda tidak menyokong rakaman mikrofon.')
      return
    }

    try {
      setError(null)
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      audioChunksRef.current = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data)
      }

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop())
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        const reader = new FileReader()
        reader.onloadend = async () => {
          try {
            const base64 = typeof reader.result === 'string' ? reader.result : ''
            const res = await fetch('/api/asr', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ audioBase64: base64, mimeType: blob.type || 'audio/webm' }),
            })
            const data = await res.json()
            if (data.success && data.text) {
              setInput(data.text)
              inputRef.current?.focus()
            } else {
              setError(data.error || 'Suara tidak dapat ditranskrip. Sila cuba lagi.')
            }
          } catch {
            setError('Gagal menghantar rakaman suara.')
          }
        }
        reader.readAsDataURL(blob)
      }

      mediaRecorderRef.current = recorder
      recorder.start()
      setIsRecording(true)
    } catch {
      setError('Kebenaran mikrofon ditolak. Sila benarkan mikrofon dalam tetapan pelayar.')
    }
  }

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content)
      setCopiedId(msg.id)
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 2000)
    } catch {
      // Ignore clipboard failure
    }
  }

  const handleSaveMessageToJournal = (msg: ChatMessage) => {
    addJournalEntry({
      date: getMalaysiaDateLabel(),
      verseRef: `Nota ${PERSONAS.find((p) => p.id === msg.persona)?.label || 'Ustaz AI'}`,
      note: msg.content.slice(0, 500),
    })
    addXp(10)
    setSavedToJournalId(msg.id)
    setTimeout(() => setSavedToJournalId((prev) => (prev === msg.id ? null : prev)), 2500)
  }

  const handleAddJournalEntry = (e: React.FormEvent) => {
    e.preventDefault()
    if (!journalNote.trim()) return
    addJournalEntry({
      date: getMalaysiaDateLabel(),
      verseRef: journalVerseRef.trim() || undefined,
      note: journalNote.trim(),
    })
    setJournalVerseRef('')
    setJournalNote('')
    addXp(10)
  }

  const visibleSuggestions =
    topicFilter === 'semua'
      ? SUGGESTION_CHIPS.slice(0, 6)
      : SUGGESTION_CHIPS.filter((c) => c.topic === topicFilter)

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 pt-2 pb-2" style={{ borderBottom: '1px solid rgba(74,74,166,0.16)' }}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-1.5">
              <Sparkles className="h-4 w-4" style={{ color: '#d4af37' }} />
              Ustaz AI &amp; Tadabbur
            </h2>
            <p className="text-[11px]" style={{ color: 'rgba(204,204,204,0.55)' }}>
              Rujukan fiqh Syafie Malaysia &amp; jurnal refleksi peribadi
            </p>
          </div>
          {viewMode === 'chat' && messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              className="p-2 rounded-lg"
              style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171' }}
              title="Padam perbualan"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Clean 2-Mode Switch: Ustaz AI vs Jurnal Tadabbur */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl" style={{ background: 'rgba(42,42,106,0.45)' }}>
          <button
            type="button"
            onClick={() => setViewMode('chat')}
            className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all"
            style={{
              background: viewMode === 'chat' ? 'rgba(212,175,55,0.2)' : 'transparent',
              color: viewMode === 'chat' ? '#d4af37' : 'rgba(204,204,204,0.6)',
              border: viewMode === 'chat' ? '1px solid rgba(212,175,55,0.35)' : '1px solid transparent',
            }}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Tanya Ustaz AI
          </button>
          <button
            type="button"
            onClick={() => setViewMode('journal')}
            className="flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all"
            style={{
              background: viewMode === 'journal' ? 'rgba(212,175,55,0.2)' : 'transparent',
              color: viewMode === 'journal' ? '#d4af37' : 'rgba(204,204,204,0.6)',
              border: viewMode === 'journal' ? '1px solid rgba(212,175,55,0.35)' : '1px solid transparent',
            }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Jurnal Tadabbur ({tadabburJournal.length})
          </button>
        </div>

        {/* Persona Selector (Chat mode only) */}
        {viewMode === 'chat' && (
          <div className="flex gap-1.5 mt-2 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
            {PERSONAS.map((persona) => {
              const active = activePersona === persona.id
              return (
                <button
                  key={persona.id}
                  type="button"
                  onClick={() => setActivePersona(persona.id)}
                  className="flex-shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-left transition-all"
                  style={{
                    background: active ? 'rgba(74,74,166,0.32)' : 'rgba(42,42,106,0.3)',
                    border: `1px solid ${active ? 'rgba(212,175,55,0.45)' : 'rgba(74,74,166,0.16)'}`,
                  }}
                >
                  <span className="text-base">{persona.emoji}</span>
                  <div>
                    <div className="text-[11px] font-semibold text-white leading-tight">{persona.label}</div>
                    <div className="text-[9px]" style={{ color: active ? '#d4af37' : 'rgba(204,204,204,0.5)' }}>
                      {persona.desc}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* JAKIM Disclaimer */}
      <div className="px-4 py-1.5 flex items-center gap-1.5" style={{ background: 'rgba(212,175,55,0.06)' }}>
        <Shield className="h-3 w-3 flex-shrink-0" style={{ color: '#d4af37' }} />
        <p className="text-[10px]" style={{ color: 'rgba(204,204,204,0.65)' }}>
          Jawapan AI adalah rujukan umum. Untuk hukum rasmi, sila rujuk mufti atau ulama bertauliah.
        </p>
      </div>

      {/* ─── VIEW 1: USTAZ AI CHAT ─── */}
      {viewMode === 'chat' && (
        <>
          <div className="flex-1 overflow-y-auto min-h-0 px-4 py-3 space-y-3 qp-scroll">
            {messages.length === 0 && (
              <div className="space-y-4 py-3">
                <div className="text-center">
                  <div
                    className="h-14 w-14 mx-auto rounded-2xl flex items-center justify-center mb-2.5"
                    style={{
                      background: 'linear-gradient(135deg, rgba(74,74,166,0.28), rgba(212,175,55,0.15))',
                      border: '1px solid rgba(212,175,55,0.28)',
                    }}
                  >
                    <Bot className="h-7 w-7" style={{ color: '#d4af37' }} />
                  </div>
                  <h3 className="text-sm font-bold text-white">Assalamualaikum! Ada soalan hari ini?</h3>
                  <p className="text-xs mt-1 max-w-sm mx-auto" style={{ color: 'rgba(204,204,204,0.6)' }}>
                    Pilih topik pantas Malaysia di bawah atau taip soalan anda tentang Al-Quran, fiqh Syafie, atau tajwid.
                  </p>
                </div>

                {/* Topic Filter Pills */}
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {TOPIC_FILTERS.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setTopicFilter(topic.id)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-medium transition-all"
                      style={{
                        background: topicFilter === topic.id ? 'rgba(212,175,55,0.2)' : 'rgba(42,42,106,0.45)',
                        border: `1px solid ${topicFilter === topic.id ? 'rgba(212,175,55,0.45)' : 'rgba(74,74,166,0.18)'}`,
                        color: topicFilter === topic.id ? '#d4af37' : 'rgba(204,204,204,0.7)',
                      }}
                    >
                      {topic.label}
                    </button>
                  ))}
                </div>

                {/* Suggestion Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {visibleSuggestions.map((chip) => (
                    <button
                      key={chip.text}
                      type="button"
                      onClick={() => void sendMessage(chip.text)}
                      className="text-left rounded-xl p-3 text-xs transition-all active:scale-[0.98] flex items-start gap-2"
                      style={{
                        background: 'rgba(42,42,106,0.4)',
                        border: '1px solid rgba(74,74,166,0.2)',
                        color: 'rgba(255,255,255,0.88)',
                      }}
                    >
                      <span className="text-base leading-none">{chip.icon}</span>
                      <span className="leading-snug">{chip.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Chat Messages */}
            {messages.map((msg) => {
              const isUser = msg.role === 'user'
              const personaObj = PERSONAS.find((p) => p.id === msg.persona) || PERSONAS[0]
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div
                      className="h-8 w-8 rounded-xl flex items-center justify-center flex-shrink-0 text-sm"
                      style={{ background: 'rgba(74,74,166,0.35)', border: '1px solid rgba(212,175,55,0.25)' }}
                    >
                      {personaObj.emoji}
                    </div>
                  )}

                  <div
                    className="max-w-[85%] rounded-2xl px-3.5 py-2.5"
                    style={{
                      background: isUser ? 'rgba(74,74,166,0.45)' : 'rgba(42,42,106,0.5)',
                      border: `1px solid ${isUser ? 'rgba(138,138,220,0.35)' : 'rgba(212,175,55,0.2)'}`,
                    }}
                  >
                    {!isUser && (
                      <div className="text-[10px] font-semibold mb-1" style={{ color: '#d4af37' }}>
                        {personaObj.label}
                      </div>
                    )}
                    <p className="text-xs sm:text-sm text-white whitespace-pre-wrap leading-relaxed">
                      {msg.content}
                    </p>

                    {!isUser && msg.sources && msg.sources.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1.5 pt-2" style={{ borderTop: '1px solid rgba(74,74,166,0.18)' }}>
                        {msg.sources.slice(0, 3).map((src, idx) => (
                          <a
                            key={`${src.url}-${idx}`}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium hover:underline"
                            style={{
                              background: src.url.includes('myhadith.islam.gov.my')
                                ? 'rgba(16, 185, 129, 0.16)'
                                : 'rgba(74, 74, 166, 0.22)',
                              color: src.url.includes('myhadith.islam.gov.my') ? '#6ee7b7' : '#c7c7ff',
                              border: src.url.includes('myhadith.islam.gov.my')
                                ? '1px solid rgba(16, 185, 129, 0.3)'
                                : '1px solid rgba(74, 74, 166, 0.3)',
                            }}
                          >
                            <ExternalLink className="h-3 w-3 flex-shrink-0" />
                            <span className="max-w-[240px] truncate">{src.title || src.url}</span>
                          </a>
                        ))}
                      </div>
                    )}

                    {!isUser && (
                      <div className="flex flex-wrap items-center gap-1.5 mt-2.5 pt-2" style={{ borderTop: '1px solid rgba(74,74,166,0.18)' }}>
                        <button
                          type="button"
                          onClick={() => void handlePlayTTS(msg)}
                          className="px-2 py-1 rounded-lg text-[10px] flex items-center gap-1"
                          style={{ background: 'rgba(74,74,166,0.2)', color: '#a5a5ef' }}
                        >
                          {playingAudioId === msg.id ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                          {playingAudioId === msg.id ? 'Henti' : 'Dengar'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyMessage(msg)}
                          className="px-2 py-1 rounded-lg text-[10px] flex items-center gap-1"
                          style={{ background: 'rgba(74,74,166,0.2)', color: '#a5a5ef' }}
                        >
                          {copiedId === msg.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                          {copiedId === msg.id ? 'Disalin' : 'Salin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSaveMessageToJournal(msg)}
                          className="px-2 py-1 rounded-lg text-[10px] flex items-center gap-1"
                          style={{ background: 'rgba(212,175,55,0.15)', color: '#d4af37' }}
                        >
                          {savedToJournalId === msg.id ? <Check className="h-3 w-3 text-emerald-400" /> : <BookmarkPlus className="h-3 w-3" />}
                          {savedToJournalId === msg.id ? 'Disimpan' : 'Simpan ke Jurnal'}
                        </button>
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <div
                      className="h-8 w-8 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: 'rgba(212,175,55,0.18)', color: '#d4af37' }}
                    >
                      <User className="h-4 w-4" />
                    </div>
                  )}
                </motion.div>
              )
            })}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl w-fit" style={{ background: 'rgba(42,42,106,0.45)', color: '#d4af37' }}>
                <Sparkles className="h-3.5 w-3.5 animate-pulse" />
                <span>Sedang menyusun jawapan...</span>
              </div>
            )}

            {error && (
              <div
                className="rounded-xl p-3 flex items-start gap-2 text-xs"
                style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' }}
              >
                <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <div className="px-4 py-2.5" style={{ borderTop: '1px solid rgba(74,74,166,0.18)', background: 'rgba(13,13,46,0.85)' }}>
            <div className="flex items-center justify-between mb-1.5">
              <button
                type="button"
                onClick={() => setWebSearchEnabled((prev) => !prev)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium transition-all"
                style={{
                  background: webSearchEnabled ? 'rgba(34,197,94,0.16)' : 'rgba(42,42,106,0.45)',
                  border: `1px solid ${webSearchEnabled ? 'rgba(34,197,94,0.35)' : 'rgba(74,74,166,0.2)'}`,
                  color: webSearchEnabled ? '#4ade80' : 'rgba(204,204,204,0.6)',
                }}
              >
                <Globe className="h-3 w-3" />
                Carian Web Rasmi: {webSearchEnabled ? 'Aktif' : 'Tutup'}
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void sendMessage()
              }}
              className="flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => void handleToggleVoiceInput()}
                className="h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: isRecording ? 'rgba(239,68,68,0.25)' : 'rgba(42,42,106,0.55)',
                  border: `1px solid ${isRecording ? '#ef4444' : 'rgba(74,74,166,0.25)'}`,
                  color: isRecording ? '#f87171' : '#a5a5ef',
                }}
                title={isRecording ? 'Henti rakaman suara' : 'Tanya guna suara'}
              >
                {isRecording ? <MicOff className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4" />}
              </button>

              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Tanya soalan fiqh, tafsir ayat, atau tajwid..."
                className="flex-1 h-10 rounded-xl px-3 text-xs sm:text-sm text-white outline-none placeholder:text-slate-400"
                style={{ background: 'rgba(42,42,106,0.5)', border: '1px solid rgba(74,74,166,0.25)' }}
              />

              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="h-10 px-3.5 rounded-xl flex items-center justify-center gap-1 text-xs font-semibold disabled:opacity-40"
                style={{ background: '#d4af37', color: '#0d0d2e' }}
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </>
      )}

      {/* ─── VIEW 2: JURNAL TADABBUR ─── */}
      {viewMode === 'journal' && (
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4 qp-scroll">
          <form
            onSubmit={handleAddJournalEntry}
            className="rounded-2xl p-4 space-y-3"
            style={{ background: 'rgba(42,42,106,0.42)', border: '1px solid rgba(212,175,55,0.24)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-white">Tulis Refleksi Tadabbur Baharu</h3>
              <span className="text-[10px]" style={{ color: '#d4af37' }}>+10 XP</span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {JOURNAL_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setJournalNote((prev) => (prev ? `${prev}\n${prompt} ` : `${prompt} `))}
                  className="text-[10px] px-2.5 py-1 rounded-full text-left"
                  style={{ background: 'rgba(74,74,166,0.25)', color: '#c4c4f5', border: '1px solid rgba(74,74,166,0.25)' }}
                >
                  + {prompt.slice(0, 32)}...
                </button>
              ))}
            </div>

            <input
              type="text"
              value={journalVerseRef}
              onChange={(e) => setJournalVerseRef(e.target.value)}
              placeholder="Rujukan ayat / tajuk (cth: Al-Insyirah: 5-6)"
              className="w-full rounded-xl px-3 py-2 text-xs text-white outline-none placeholder:text-slate-400"
              style={{ background: 'rgba(26,26,74,0.75)', border: '1px solid rgba(74,74,166,0.28)' }}
            />

            <textarea
              rows={3}
              value={journalNote}
              onChange={(e) => setJournalNote(e.target.value)}
              placeholder="Catatkan tadabbur, doa, atau pengajaran yang anda peroleh hari ini..."
              className="w-full rounded-xl px-3 py-2 text-xs text-white outline-none placeholder:text-slate-400 resize-none"
              style={{ background: 'rgba(26,26,74,0.75)', border: '1px solid rgba(74,74,166,0.28)' }}
            />

            <button
              type="submit"
              disabled={!journalNote.trim()}
              className="w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
              style={{ background: '#d4af37', color: '#0d0d2e' }}
            >
              <Plus className="h-4 w-4" /> Simpan ke Jurnal Tadabbur
            </button>
          </form>

          {/* Saved Entries */}
          <div className="space-y-2.5">
            {tadabburJournal.length === 0 ? (
              <div className="rounded-2xl p-6 text-center" style={{ background: 'rgba(42,42,106,0.28)', border: '1px solid rgba(74,74,166,0.16)' }}>
                <BookOpen className="h-8 w-8 mx-auto mb-2" style={{ color: '#d4af37' }} />
                <p className="text-xs font-semibold text-white">Jurnal Tadabbur masih kosong</p>
                <p className="text-[11px] mt-1" style={{ color: 'rgba(204,204,204,0.55)' }}>
                  Mulakan catatan refleksi harian anda atau simpan jawapan bermanfaat daripada Ustaz AI.
                </p>
              </div>
            ) : (
              tadabburJournal.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-2xl p-3.5"
                  style={{ background: 'rgba(42,42,106,0.38)', border: '1px solid rgba(74,74,166,0.2)' }}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="h-3 w-3" style={{ color: '#d4af37' }} />
                      <span className="text-[10px]" style={{ color: 'rgba(204,204,204,0.6)' }}>{entry.date}</span>
                      {entry.verseRef && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                          style={{ background: 'rgba(212,175,55,0.15)', color: '#d4af37' }}
                        >
                          {entry.verseRef}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteJournalEntry(entry.id)}
                      className="p-1 rounded-lg hover:opacity-80"
                      style={{ color: '#f87171' }}
                      title="Padam catatan"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-white whitespace-pre-wrap leading-relaxed">{entry.note}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
