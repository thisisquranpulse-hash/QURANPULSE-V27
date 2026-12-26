import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateKhatamPlan, TOTAL_MUSHAF_PAGES } from './khatam-planner'
import { QURAN_VOCAB_LIST, lookupQuranWord, buildVocabQuizOptions } from './quran-vocab'
import { normalizeArabicText, scoreArabicRecitation } from './recitation-scoring'

test('calculateKhatamPlan computes accurate daily and per-prayer targets', () => {
  const plan30 = calculateKhatamPlan(0, 30)
  assert.equal(plan30.remainingPages, TOTAL_MUSHAF_PAGES)
  assert.equal(plan30.pagesPerDay, Math.ceil(604 / 30)) // 21
  assert.equal(plan30.pagesPerPrayer, 4.2)
  assert.equal(plan30.percentComplete, 0)

  const planDone = calculateKhatamPlan(604, 30)
  assert.equal(planDone.remainingPages, 0)
  assert.equal(planDone.pagesPerDay, 0)
  assert.equal(planDone.percentComplete, 100)
})

test('lookupQuranWord resolves harakat variants and prefixed words', () => {
  const allah = lookupQuranWord('اللَّهِ')
  assert.ok(allah)
  assert.equal(allah.id, 'v-allah')

  const prefixed = lookupQuranWord('وَالْأَرْضِ')
  assert.ok(prefixed)
  assert.equal(prefixed.id, 'v-ardh')

  assert.equal(lookupQuranWord(''), null)
})

test('buildVocabQuizOptions returns 4 unique options containing the target meaning', () => {
  const target = QURAN_VOCAB_LIST[0]
  const options = buildVocabQuizOptions(target)
  assert.equal(options.length, 4)
  assert.equal(new Set(options).size, 4)
  assert.ok(options.includes(target.meaningMs))
})

test('scoreArabicRecitation scores exact, partial, and empty recitation deterministically', () => {
  assert.equal(normalizeArabicText('بِسْمِ ٱللَّهِ'), 'بسم الله')

  const exact = scoreArabicRecitation('بِسْمِ ٱللَّهِ', 'بسم الله', ['ب', 'س', 'م'])
  assert.equal(exact.accuracy, 100)
  assert.ok(exact.letterResults.every((r) => r.correct))

  const empty = scoreArabicRecitation('قُلْ هُوَ ٱللَّهُ أَحَدٌ', '', ['ق', 'ل'])
  assert.equal(empty.accuracy, 0)
  assert.ok(empty.letterResults.every((r) => !r.correct))

  const partial = scoreArabicRecitation('قُلْ هُوَ ٱللَّهُ أَحَدٌ', 'قل هو', ['ق', 'ل', 'د'])
  assert.ok(partial.accuracy > 0 && partial.accuracy < 100)
  assert.equal(partial.letterResults[0].correct, true)
  assert.equal(partial.letterResults[2].correct, false)
})
