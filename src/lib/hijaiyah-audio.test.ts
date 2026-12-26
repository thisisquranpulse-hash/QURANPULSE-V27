import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveHijaiyahAudioUrl } from './hijaiyah-audio'

test('resolves Malay Hijaiyah letter names to local MP3 paths', () => {
  assert.equal(resolveHijaiyahAudioUrl('Alif'), '/audio/hijaiyah/alif.mp3')
  assert.equal(resolveHijaiyahAudioUrl('ba'), '/audio/hijaiyah/ba.mp3')
  assert.equal(resolveHijaiyahAudioUrl('  Qof  '), '/audio/hijaiyah/qof.mp3')
  assert.equal(resolveHijaiyahAudioUrl('Ghoin'), '/audio/hijaiyah/ghain.mp3')
})

test('resolves Arabic single letter glyphs to local MP3 paths', () => {
  assert.equal(resolveHijaiyahAudioUrl('ا'), '/audio/hijaiyah/alif.mp3')
  assert.equal(resolveHijaiyahAudioUrl('ب'), '/audio/hijaiyah/ba.mp3')
  assert.equal(resolveHijaiyahAudioUrl('ي'), '/audio/hijaiyah/ya.mp3')
})

test('returns null for multi-word phrases so caller falls back to TTS', () => {
  assert.equal(resolveHijaiyahAudioUrl('بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ'), null)
  assert.equal(resolveHijaiyahAudioUrl('Sila baca selepas ini'), null)
  assert.equal(resolveHijaiyahAudioUrl(''), null)
})
