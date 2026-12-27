import test from 'node:test'
import assert from 'node:assert/strict'
import { Sound } from '../src/audio.js'
import { callsOf } from '../src/calls.js'
import { courses } from '../src/courses/index.js'

// Answers everything with itself, so a sound can be built without a browser.
const silent = new Proxy(() => silent, { get: (_, key) => (key === 'currentTime' ? 0 : silent), set: () => true })

test('every sound named in a course plan can be played', () => {
  const play = callsOf(silent, silent, silent)
  for (const { id, calls = [], finishLine } of courses) {
    for (const [at, kind, side] of calls) {
      assert.ok(at > 0 && at < finishLine && Math.abs(side) <= 1, `${id} ${at}`)
      play(kind, side)
    }
  }
})

test('a sound of the place is heard on every pass, but not when a restart jumps over it', () => {
  const heard = []
  const parts = ['wind', 'reflections', 'crowd', 'wheel', 'skid', 'chain', 'ratchet', 'stairs', 'rumble', 'around']
  const sound = Object.assign(new Sound(), Object.fromEntries(parts.map((part) => [part, silent])), {
    ctx: { state: 'running', currentTime: 0 },
    call: (kind) => heard.push(kind),
  })
  const calls = [
    [10, 'horn', 1],
    [500, 'bell', -1],
  ]
  const at = (...way) => way.forEach((s) => sound.update({ s, v: 20, clearance: 1 }, false, calls))
  at(9, 11, 12)
  assert.deepEqual(heard, ['horn'])
  at(498, 502)
  assert.deepEqual(heard, ['horn', 'bell'])
  sound.update(null)
  at(0, 9, 11)
  assert.deepEqual(heard, ['horn', 'bell', 'horn'])
  at(700)
  sound.enabled = false
  at(498, 502)
  sound.enabled = true
  sound.ctx.state = 'interrupted'
  at(498, 502)
  assert.equal(heard.length, 3)
})
