import test from 'node:test'
import assert from 'node:assert/strict'
import { Spray, WATER, SPARK, DUST } from '../src/spray.js'

const ordinary = { v: 18, wet: 0, wide: 0, clearance: 0.4, wallSide: 1, stairs: false, flight: false }
const rider = (state) => ({ ...ordinary, ...state })
const total = (spray, kind, seconds, fps, state) => {
  let sum = 0
  for (let i = 0; i < seconds * fps; i++) sum += spray.step(1 / fps, rider(state))[kind].count
  return sum
}

test('bursts take consecutive slots and wrap around the pool', () => {
  const spray = new Spray(1000)
  let next = 0
  for (let i = 0; i < 40; i++) {
    spray.hit(i % 2 ? WATER : SPARK, 1)
    for (const { start, count } of spray.step(1 / 60, rider())) {
      if (!count) continue
      assert.equal(start, next)
      next = (start + count) % 1000
    }
  }
})

test('one frame never respawns more than the pool holds', () => {
  const spray = new Spray(300)
  for (const kind of [WATER, SPARK, DUST]) for (let i = 0; i < 9; i++) spray.hit(kind, 1.3)
  const counts = spray.step(1 / 20, rider({ wet: 1, stairs: true, clearance: 0 })).map((b) => b.count).slice(0, 3)
  assert.ok(counts.reduce((a, b) => a + b) <= 300)
  assert.ok(counts.every((n) => n > 0))
})

test('the stream from a wet tyre follows time, not the frame rate', () => {
  const slow = total(new Spray(6000), WATER, 1, 30, { wet: 1 })
  const fast = total(new Spray(6000), WATER, 1, 144, { wet: 1 })
  assert.ok(slow > 200)
  assert.ok(Math.abs(slow - fast) <= slow * 0.02)
})

test('stairs and a tyre that slides wide raise dust, a scraped wall throws sparks and the air holds neither', () => {
  const amount = (kind, state) => total(new Spray(6000), kind, 0.5, 60, state)
  assert.ok(amount(DUST, { stairs: true }) > 0)
  assert.ok(amount(DUST, { wide: 0.8 }) > amount(DUST, { wide: 0.5 }))
  assert.equal(amount(DUST, { wide: 0.2 }), 0)
  assert.ok(amount(SPARK, { clearance: 0 }) > 0)
  assert.equal(amount(SPARK, {}) + amount(DUST, {}) + amount(WATER, {}), 0)
  const state = { stairs: true, clearance: 0, wet: 1, wide: 0.8, flight: true }
  assert.equal(amount(SPARK, state) + amount(DUST, state) + amount(WATER, state), 0)
})

test('a harder hit makes a larger burst and the light mode a smaller one', () => {
  const burst = (strength, share) => {
    const spray = new Spray(6000, share)
    spray.hit(SPARK, strength)
    return spray.step(1 / 60, rider())[SPARK].count
  }
  assert.ok(burst(1.2, 1) > burst(0.5, 1))
  assert.ok(burst(1, 0.3) > 0 && burst(1, 0.3) < burst(1, 1) * 0.4)
})

test('a crash ends the steady spray and still throws its burst', () => {
  const spray = new Spray(6000)
  const state = rider({ stairs: true, clearance: 0, wet: 1 })
  spray.hit(SPARK, 1.4)
  const first = spray.step(1 / 60, state, false).map((b) => b.count)
  assert.ok(first[SPARK] > 0)
  assert.equal(first[WATER] + first[DUST], 0)
  for (let i = 0; i < 30; i++) {
    assert.deepEqual(
      spray.step(1 / 60, state, false).map((b) => b.count),
      [0, 0, 0, 0],
    )
  }
})
