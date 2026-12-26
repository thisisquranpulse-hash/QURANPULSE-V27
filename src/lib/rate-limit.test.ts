import test from 'node:test'
import assert from 'node:assert/strict'
import { rateLimit } from './rate-limit'

test('rateLimit allows requests up to limit and blocks subsequent ones', () => {
  const key = `test-ip-${Date.now()}`
  const r1 = rateLimit(key, 2, 10_000)
  const r2 = rateLimit(key, 2, 10_000)
  const r3 = rateLimit(key, 2, 10_000)

  assert.equal(r1.success, true)
  assert.equal(r1.remaining, 1)
  assert.equal(r2.success, true)
  assert.equal(r2.remaining, 0)
  assert.equal(r3.success, false)
  assert.equal(r3.remaining, 0)
})
