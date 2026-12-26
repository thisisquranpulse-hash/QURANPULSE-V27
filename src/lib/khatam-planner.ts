export const TOTAL_MUSHAF_PAGES = 604

export interface KhatamPlanSummary {
  targetDays: number
  pagesRead: number
  remainingPages: number
  pagesPerDay: number
  pagesPerPrayer: number
  percentComplete: number
  estimatedDaysLeft: number
}

export const KHATAM_PRESETS = [
  { days: 30, label: '30 Hari', subtitle: 'Khatam Ramadan (1 Juz/hari)' },
  { days: 60, label: '60 Hari', subtitle: 'Santai 10 muka/hari' },
  { days: 90, label: '90 Hari', subtitle: 'Konsisten ~7 muka/hari' },
  { days: 180, label: '6 Bulan', subtitle: 'Ringan ~4 muka/hari' },
  { days: 365, label: '1 Tahun', subtitle: '2 muka/hari' },
] as const

export function calculateKhatamPlan(
  pagesReadCount: number,
  targetDays: number
): KhatamPlanSummary {
  const safeTarget = Math.max(1, Math.round(targetDays))
  const safeRead = Math.min(TOTAL_MUSHAF_PAGES, Math.max(0, Math.round(pagesReadCount)))
  const remainingPages = Math.max(0, TOTAL_MUSHAF_PAGES - safeRead)
  const pagesPerDay = remainingPages === 0 ? 0 : Math.max(1, Math.ceil(remainingPages / safeTarget))
  const pagesPerPrayer = remainingPages === 0 ? 0 : Number((pagesPerDay / 5).toFixed(1))
  const percentComplete = Math.round((safeRead / TOTAL_MUSHAF_PAGES) * 100)
  const estimatedDaysLeft = pagesPerDay > 0 ? Math.ceil(remainingPages / pagesPerDay) : 0

  return {
    targetDays: safeTarget,
    pagesRead: safeRead,
    remainingPages,
    pagesPerDay,
    pagesPerPrayer,
    percentComplete,
    estimatedDaysLeft,
  }
}
