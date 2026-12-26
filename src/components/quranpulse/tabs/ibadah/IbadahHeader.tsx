'use client'

import { SUB_TABS, type IbadahView } from './types'

interface IbadahHeaderProps {
  activeView: IbadahView
  onViewChange: (view: IbadahView) => void
}

export function IbadahHeader({ activeView, onViewChange }: IbadahHeaderProps) {
  return (
    <div className="mx-auto w-full max-w-5xl">
      {/* Header */}
      <div className="px-4 pt-2 pb-2 md:px-6">
        <h2 className="text-lg font-bold" style={{ color: 'var(--qp-ink)' }}>
          Ibadah
        </h2>
        <p className="text-xs" style={{ color: 'var(--qp-ink-muted)' }}>
          Solat, Kiblat, Tasbih, Hadis JAKIM &amp; Lain-lain
        </p>
      </div>

      {/* Sub-tab navigation - scrollable */}
      <div className="mb-3 px-4 md:px-6">
        <div
          role="tablist"
          aria-label="Bahagian Ibadah"
          className="flex gap-1.5 overflow-x-auto pb-1"
          style={{ scrollbarWidth: 'none' }}
        >
          {SUB_TABS.map((tab) => {
            const isActive = activeView === tab.key
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                className="flex min-h-[40px] flex-shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all"
                style={{
                  background: isActive ? '#3730a3' : 'var(--qp-surface)',
                  color: isActive ? '#ffffff' : 'var(--qp-ink-secondary)',
                  border: `1px solid ${isActive ? '#3730a3' : 'var(--qp-border)'}`,
                }}
                onClick={() => onViewChange(tab.key)}
              >
                {tab.icon} {tab.label}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
