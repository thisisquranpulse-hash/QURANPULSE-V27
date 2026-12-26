'use client'

import { useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { Users, Plus, BookOpen, ChevronDown, ChevronUp, Award } from 'lucide-react'
import { useQuranPulseStore } from '@/stores/quranpulse-store'

export function IqraFamilyPanel() {
  const {
    childProfiles,
    activeChildId,
    addChildProfile,
    setActiveChildId,
    setQuranInitialMode,
    setActiveTab,
  } = useQuranPulseStore(
    useShallow((s) => ({
      childProfiles: s.childProfiles,
      activeChildId: s.activeChildId,
      addChildProfile: s.addChildProfile,
      setActiveChildId: s.setActiveChildId,
      setQuranInitialMode: s.setQuranInitialMode,
      setActiveTab: s.setActiveTab,
    }))
  )

  const [expanded, setExpanded] = useState(false)
  const [showAddForm, setShowAddForm] = useState(false)
  const [childName, setChildName] = useState('')
  const [childAge, setChildAge] = useState('7')

  const activeChild = childProfiles.find((c) => c.id === activeChildId) || null

  const handleAddChild = (e: React.FormEvent) => {
    e.preventDefault()
    if (!childName.trim()) return
    addChildProfile(childName.trim(), Number(childAge) || 7)
    setChildName('')
    setChildAge('7')
    setShowAddForm(false)
  }

  const openJuzAmmaBridge = () => {
    setQuranInitialMode('juz')
    setActiveTab('quran')
  }

  return (
    <div
      className="rounded-2xl p-3 mb-3"
      style={{
        background: 'linear-gradient(135deg, rgba(42,42,106,0.5), rgba(26,26,74,0.8))',
        border: '1px solid rgba(212,175,55,0.22)',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex items-center gap-2 text-left flex-1"
        >
          <div
            className="h-8 w-8 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: 'rgba(212,175,55,0.15)', color: '#d4af37' }}
          >
            <Users className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-white">
              {activeChild ? `Profil Anak: ${activeChild.name} (${activeChild.age} thn)` : 'Mod Keluarga & Laporan Ibu Bapa'}
            </div>
            <div className="text-[10px]" style={{ color: 'rgba(204,204,204,0.6)' }}>
              {activeChild
                ? `Iqra ${activeChild.iqraBook} · ${activeChild.completedPages.length} muka surat selesai`
                : childProfiles.length > 0
                  ? `${childProfiles.length} profil anak disimpan — ketik untuk tukar`
                  : 'Tambah profil anak & pantau kemajuan Iqra 1–6'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="p-1.5 rounded-lg"
          style={{ background: 'rgba(74,74,166,0.2)', color: '#d4af37' }}
          aria-label="Buka atau tutup Mod Keluarga"
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {expanded && (
        <div className="mt-3 pt-3 space-y-3" style={{ borderTop: '1px solid rgba(74,74,166,0.2)' }}>
          {/* Profile Switcher Pills */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveChildId(null)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
              style={{
                background: activeChildId === null ? 'rgba(212,175,55,0.2)' : 'rgba(26,26,74,0.6)',
                color: activeChildId === null ? '#d4af37' : 'rgba(204,204,204,0.65)',
                border: `1px solid ${activeChildId === null ? 'rgba(212,175,55,0.4)' : 'rgba(74,74,166,0.2)'}`,
              }}
            >
              Profil Utama
            </button>
            {childProfiles.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => setActiveChildId(child.id)}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold"
                style={{
                  background: activeChildId === child.id ? 'rgba(212,175,55,0.2)' : 'rgba(26,26,74,0.6)',
                  color: activeChildId === child.id ? '#d4af37' : 'rgba(204,204,204,0.65)',
                  border: `1px solid ${activeChildId === child.id ? 'rgba(212,175,55,0.4)' : 'rgba(74,74,166,0.2)'}`,
                }}
              >
                🧒 {child.name} ({child.age}t)
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1"
              style={{ background: 'rgba(34,197,94,0.15)', color: '#4ade80', border: '1px solid rgba(34,197,94,0.3)' }}
            >
              <Plus className="h-3 w-3" /> Tambah Anak
            </button>
          </div>

          {/* Add Child Form */}
          {showAddForm && (
            <form onSubmit={handleAddChild} className="flex flex-wrap gap-2 items-center">
              <input
                type="text"
                value={childName}
                onChange={(e) => setChildName(e.target.value)}
                placeholder="Nama anak (cth: Adam)"
                className="flex-1 min-w-[140px] rounded-xl px-3 py-1.5 text-xs text-white outline-none"
                style={{ background: 'rgba(26,26,74,0.8)', border: '1px solid rgba(74,74,166,0.3)' }}
              />
              <input
                type="number"
                min={3}
                max={18}
                value={childAge}
                onChange={(e) => setChildAge(e.target.value)}
                className="w-16 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none text-center"
                style={{ background: 'rgba(26,26,74,0.8)', border: '1px solid rgba(74,74,166,0.3)' }}
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl text-xs font-semibold"
                style={{ background: '#d4af37', color: '#0d0d2e' }}
              >
                Simpan
              </button>
            </form>
          )}

          {/* Parent Summary Report */}
          {childProfiles.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold flex items-center gap-1" style={{ color: '#d4af37' }}>
                <Award className="h-3 w-3" /> Laporan Ringkas Ibu Bapa
              </div>
              {childProfiles.map((child) => {
                const pct = Math.min(100, Math.round((child.completedPages.length / 168) * 100))
                return (
                  <div
                    key={child.id}
                    className="rounded-xl p-2.5 flex items-center justify-between gap-3"
                    style={{ background: 'rgba(26,26,74,0.55)', border: '1px solid rgba(74,74,166,0.15)' }}
                  >
                    <div className="flex-1">
                      <div className="flex justify-between text-[11px] font-semibold text-white mb-1">
                        <span>{child.name} · Iqra {child.iqraBook}</span>
                        <span style={{ color: '#4ade80' }}>{child.completedPages.length}/168 ms</span>
                      </div>
                      <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(74,74,166,0.2)' }}>
                        <div className="h-full rounded-full" style={{ width: `${Math.max(4, pct)}%`, background: 'linear-gradient(90deg, #4a4aa6, #d4af37)' }} />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Iqra 6 -> Juz Amma Bridge */}
          <button
            type="button"
            onClick={openJuzAmmaBridge}
            className="w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5"
            style={{
              background: 'rgba(74,74,166,0.25)',
              border: '1px solid rgba(212,175,55,0.3)',
              color: '#d4af37',
            }}
          >
            <BookOpen className="h-3.5 w-3.5" />
            Tamat Iqra 6? Terus ke Juz Amma (Al-Quran)
          </button>
        </div>
      )}
    </div>
  )
}
