export interface RecitationScoreResult {
  accuracy: number
  letterResults: Array<{
    letter: string
    correct: boolean
    score: number
  }>
  normalizedExpected: string
  normalizedSpoken: string
}

export function normalizeArabicText(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\u0621-\u064A\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  const curr = new Array<number>(b.length + 1)

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost)
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j]
    }
  }
  return prev[b.length]
}

export function scoreArabicRecitation(
  expectedText: string,
  spokenText: string,
  letters: string[]
): RecitationScoreResult {
  const normalizedExpected = normalizeArabicText(expectedText)
  const normalizedSpoken = normalizeArabicText(spokenText)

  if (!normalizedSpoken) {
    return {
      accuracy: 0,
      letterResults: letters.map((letter) => ({ letter, correct: false, score: 0 })),
      normalizedExpected,
      normalizedSpoken,
    }
  }

  const expectedCompact = normalizedExpected.replace(/\s+/g, '')
  const spokenCompact = normalizedSpoken.replace(/\s+/g, '')

  const maxLen = Math.max(expectedCompact.length, spokenCompact.length, 1)
  const dist = levenshteinDistance(expectedCompact, spokenCompact)
  const rawSimilarity = Math.max(0, 1 - dist / maxLen)
  const accuracy = Math.round(rawSimilarity * 100)

  const spokenCharCounts = new Map<string, number>()
  for (const ch of spokenCompact) {
    spokenCharCounts.set(ch, (spokenCharCounts.get(ch) || 0) + 1)
  }

  const letterResults = letters.map((letter) => {
    const normLetter = normalizeArabicText(letter)
    const count = spokenCharCounts.get(normLetter) || 0
    if (count > 0) {
      spokenCharCounts.set(normLetter, count - 1)
      const letterScore = Math.max(75, accuracy)
      return { letter, correct: true, score: letterScore }
    }
    const letterScore = Math.min(55, Math.round(accuracy * 0.6))
    return { letter, correct: false, score: letterScore }
  })

  return {
    accuracy,
    letterResults,
    normalizedExpected,
    normalizedSpoken,
  }
}
