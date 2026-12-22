import test from 'node:test'
import assert from 'node:assert/strict'
import { TOTAL, LENGTH, at } from './score.js'

test('the film runs forward without gaps', () => {
  let was = at(0)
  assert.equal(was.i, 0)
  for (let p = 0; p <= TOTAL; p += 0.005) {
    const s = at(p)
    assert.ok(s.i === was.i || s.i === was.i + 1)
    if (s.i !== was.i) assert.ok(was.flat === 1 && s.flat === 1, 'scenes only change while just the shape is visible')
    else assert.ok(s.k >= was.k && Math.abs(s.flat - was.flat) < 0.05)
    assert.ok(s.k >= 0 && s.k <= 1 && s.flat >= 0 && s.flat <= 1)
    was = s
  }
  assert.deepEqual([was.i, was.flat], [5, 0])
})

test('every year link lands on its open scene', () => {
  let top = 0
  LENGTH.forEach((l, i) => { const s = at(top + 1e-6); assert.deepEqual([s.i, s.flat], [i, 0]); top += l })
})
