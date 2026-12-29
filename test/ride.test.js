import test from 'node:test'
import assert from 'node:assert/strict'
import { Descent, grip } from '../src/descent.js'
import { courses } from '../src/courses/index.js'
import { porto } from '../src/courses/porto.js'
import { rider } from '../src/rider.js'
import { afterwards, directions } from '../src/instruments.js'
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
    // A bend is more urgent, so this is a tunnel on a way without any.
    assert.equal(directions({ s: a - 15, v: 20 }, { ...porto, turns: [] })[0], 'tunnel')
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
  assert.deepEqual(directions({ s: 15, v: 12 }, porto).slice(0, 3), ['right', '右カーブ', '9 m'])
  assert.deepEqual(directions({ s: 49, v: 12 }, porto).slice(0, 3), ['left', '左カーブ', ''])
  assert.equal(directions({ s: 105, v: 18 }, porto)[0], 'jump')
})

// A whole ride without a mistake, and what the signs say at every step of it.
const read = (course, assist, look) => {
  const race = new Descent(undefined, assist, 0, { course }),
    clean = rider(course, { assist })
  for (let said = null, next = null; !race.player.finish; race.tick(1 / 120, clean(race.player))) {
    said = directions(race.player, course, said?.[3])
    next = said?.[3].delta ? afterwards(race.player, course, next) : null
    look(race, said, next)
  }
}
for (const course of courses) {
  test(`${course.id}: every sharp bend and every jump has its sign in time, large or small`, () => {
    const sharp = course.turns.filter(([, , heading], i) => {
      return Math.abs(heading - (course.turns[i - 1]?.[2] ?? course.heading ?? 0)) >= 22
    })
    for (const assist of [true, false]) {
      const since = new Map(),
        ahead = new Map()
      read(course, assist, ({ player: { s }, time }, said, next) => {
        const jump = said?.[0] === 'jump' && course.jumps.find(({ lip }) => lip >= s)
        for (const what of [jump || said?.[3], next]) {
          if (typeof what === 'object' && what && !since.has(what)) since.set(what, time)
        }
        for (const [what, at] of since) {
          if (!ahead.has(what) && s >= (what.lip ?? what.start)) ahead.set(what, time - at)
        }
      })
      assert.equal(ahead.size, sharp.length + course.jumps.length)
      for (const [{ start, lip }, seconds] of ahead) {
        assert.ok(seconds > (lip ? 1.1 : 0.55), `${lip ?? start} m: ${seconds.toFixed(2)} s`)
      }
    }
  })

  test(`${course.id}: a sign stays long enough to be read and never points the wrong way in a bend`, () => {
    for (const assist of [true, false]) {
      let last = null,
        up = 0,
        small = null,
        smallUp = 0
      read(course, assist, ({ player: { s, v, flight }, time }, said, next) => {
        if (said?.[1] !== last?.[1] || said?.[3] !== last?.[3]) {
          assert.ok(!last || time - up > 0.4, `${last?.[1]}: ${(time - up).toFixed(2)} s, up to ${s.toFixed(0)} m`)
          up = time
        }
        last = said
        if (next !== small) {
          assert.ok(!small || time - smallUp > 0.35, `small: ${(time - smallUp).toFixed(2)} s, up to ${s.toFixed(0)} m`)
          smallUp = time
        }
        small = next
        const need = flight ? 0 : (course.curve(s) * v * v) / grip
        if (said?.[3].delta && Math.abs(need) > 0.33) {
          assert.equal(said[0], need > 0 ? 'right' : 'left', `${s.toFixed(0)} m`)
        }
      })
    }
  })
}
