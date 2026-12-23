import test from 'node:test'
import assert from 'node:assert/strict'
import { Descent } from '../src/descent.js'
import { porto } from '../src/courses/porto.js'
import { directions } from '../src/instruments.js'
import { pose } from '../src/ride.js'
import { Sound } from '../src/audio.js'

test('the view responds to takeoff, extension and compression in sequence', () => {
  const race = new Descent(undefined, true, 2378)
  const p = race.player
  let pull = 0,
    reach = 0,
    landing = 0,
    called = false
  while (!race.failure && !p.finish && race.time < 12) {
    race.tick(1 / 120, { pedal: true })
    const view = pose(p, true)
    if (p.flight) {
      assert.equal(directions(p, porto)[0], 'air')
      if (p.flightTime < 0.38) pull = Math.max(pull, view.pull)
      if (p.flightTime > 1) reach = Math.max(reach, view.reach)
      assert.ok(Object.values(pose(p, false)).every((value) => value === 0))
    } else if (race.jumps) landing = Math.max(landing, view.push)
    else if (directions(p, porto)?.[1] === 'ドウロ川越え') called = true
  }
  assert.ok(p.finish && called && pull > 0.87 && reach > 0.95 && landing > 0.5)
  assert.equal(directions(p, porto)[0], 'flag')
})
test('lamp fades across the tunnel mouths and dusk is confined to the later course', () => {
  for (const [a, b] of porto.tunnels) {
    assert.equal(porto.light(a - 5).tunnel, 0)
    assert.ok(porto.light(a).tunnel > 0 && porto.light(a).tunnel < 1)
    assert.equal(porto.light((a + b) / 2).tunnel, 1)
    assert.equal(porto.light(b + 4).tunnel, 0)
    assert.equal(directions({ s: a - 5, v: 20 }, porto)[0], 'tunnel')
  }
  assert.equal(porto.light(0).dusk, 0)
  assert.equal(porto.light(2400).dusk, 1)
})

test('mute silences continuous effects and prevents new cues until re-enabled', () => {
  const sound = new Sound()
  const levels = []
  sound.ctx = { state: 'running', currentTime: 1 }
  sound.out = { gain: { setTargetAtTime: (value) => levels.push(value) } }
  sound.set(false)
  assert.deepEqual(levels, [0])
  sound.tone(600)
  sound.impact(1)
  sound.strike(1, 1, true)
  sound.flyby(1, 1, 20)
  sound.splash(1, 1)
  sound.set(true)
  assert.ok(sound.enabled && levels[1] > 0)
})

test('route notes show the entrance distance before a turn, then only the direction', () => {
  assert.deepEqual(directions({ s: 15, v: 12 }, porto), ['right', '右カーブ', '9 m'])
  assert.deepEqual(directions({ s: 49, v: 12 }, porto), ['left', '左カーブ', ''])
  assert.equal(directions({ s: 105, v: 18 }, porto)[0], 'jump')
})
