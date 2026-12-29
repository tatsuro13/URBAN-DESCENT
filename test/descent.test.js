import test from 'node:test'
import assert from 'node:assert/strict'
import { Descent, grip } from '../src/descent.js'
import { halfBar } from '../src/course.js'
import { kyoto } from '../src/courses/kyoto.js'
import { porto } from '../src/courses/porto.js'
import { rider } from '../src/rider.js'

const { route, gates, jumps, curve, finishLine, gapAt, drop, stair, wood, puddles } = porto

const dt = 1 / 120
// Uses the bars, the pedals and the brake only. Nobody is moved by hand.
const line = rider(porto)
const run = (race, control = line, until = finishLine) => {
  for (let i = 0; i < 120 * 240 && race.player.s < until && !race.failure && !race.player.finish; i++) {
    race.tick(dt, control(race.player))
  }
}

test('Porto route has continuous walls, 24 flights of stairs and eleven clear takeoffs', () => {
  assert.equal(drop, 650)
  assert.equal(finishLine, 2600)
  assert.equal(jumps.length, 11)
  let flights = 0
  for (let i = 1; i <= finishLine * 10; i++) {
    const s = i / 10,
      p = route(s),
      prev = route((i - 1) / 10)
    assert.ok(Math.abs(Math.hypot(p.x - prev.x, p.z - prev.z) - 0.1) < 1e-6)
    assert.ok(p.w >= halfBar + 0.1599 && Math.abs(p.w - prev.w) < 0.06)
    if (stair(s) && !stair((i - 1) / 10)) flights++
  }
  assert.equal(flights, 24)
  for (const j of jumps) {
    assert.ok(wood(j.lip - 0.1))
    assert.equal(gapAt(j.lip), j)
    assert.equal(gapAt(j.lip + j.gap), undefined)
    assert.ok(wood(j.lip + j.gap))
    assert.ok(Math.abs(route(j.lip).y - route(j.lip + j.gap).y - j.rise - j.drop) < 1e-5)
  }
})

test('steering follows a clean line through the alleys and records the finish only once', () => {
  const events = []
  const race = new Descent((action) => events.push(action))
  run(race)
  assert.equal(race.failure, '')
  assert.equal(race.player.s, finishLine)
  assert.equal(race.jumps, jumps.length)
  assert.equal(race.splits.length, gates.length)
  assert.equal(events.filter((e) => e === 'land').length, jumps.length)
  assert.equal(events.includes('bump'), false)
  assert.ok(race.maxSpeed * 3.6 > 100)
  assert.ok(race.splits.every((t, i) => t > (race.splits[i - 1] || 0) && t < race.time))
  const finished = race.time
  assert.ok(finished > 120 && finished < 160)
  race.tick(dt, { pedal: true })
  assert.equal(race.time, finished)
})

test('undershooting a jump freezes the clock, recovery costs exactly 3 seconds and preserves split times', () => {
  const race = new Descent()
  run(race, (r) => ({ ...line(r), brake: r.s > 98 && r.s < 105 }))
  assert.equal(race.failure, '飛距離不足')
  assert.ok(race.player.s > jumps[0].lip && race.player.s < jumps[0].lip + jumps[0].gap + 0.2)
  const time = race.time
  const first = race.splits[0]
  race.tick(dt, {})
  assert.equal(time, race.time)
  race.recover()
  assert.equal(race.player.s, gates[0])
  assert.equal(race.time, time + 3)
  run(race)
  assert.equal(race.splits[0], first)
  assert.equal(race.splits.length, gates.length)
  assert.equal(race.player.s, finishLine)
  assert.equal(race.falls, 1)
})

test('every Porto gate gives enough approach speed to clear the following gaps', () => {
  const race = new Descent()
  for (const gate of gates) {
    run(race, undefined, gate + 1)
    assert.equal(race.failure, '')
    race.fail('壁に衝突')
    race.recover()
    assert.equal(race.player.s, gate)
  }
  run(race)
  assert.equal(race.player.s, finishLine)
  assert.equal(race.falls, gates.length)
})

test('carrying too much speed into a bend and stalling on a ramp both allow a restart', () => {
  const race = new Descent(undefined, false)
  run(race, line)
  assert.equal(race.failure, 'スピードの出しすぎ')
  race.recover()
  assert.equal(race.player.s, gates[race.splits.length - 1] ?? 0)
  Object.assign(race, { assist: true, splits: [] })
  race.restartAt(0)
  run(race, undefined, 100)
  for (let i = 0; i < 200 && race.player.v > 0; i++) race.tick(dt, { brake: true })
  assert.equal(race.player.v, 0)
  assert.ok(race.player.s > 106 && race.player.s < 112)
  race.tick(dt, {})
  assert.equal(race.failure, '飛距離不足')
})

// Into the bend of 73 degrees behind a gate, at the speed that a clean ride has there. What
// the rider does with the bars is up to `hands`, from the seconds since the bend began.
const bend = porto.turns.find(([, , heading], i) => Math.abs(heading - porto.turns[i - 1]?.[2]) > 60 && i > 4)
const into = (hands, { assist = true, speed = 1 } = {}) => {
  const seen = { bumps: 0, far: 0 }
  const race = new Descent((name) => (seen.bumps += name === 'bump'), assist)
  const [start, end] = bend,
    side = Math.sign(curve((start + end) / 2)),
    ride = new Descent()
  run(ride, line, start - 1)
  race.restartAt(start - 1)
  race.player.v = ride.player.v * speed
  let since = 0
  while (!race.failure && race.player.s < end) {
    race.tick(dt, { pedal: true, drag: side * hands(since, race.player, seen) })
    if (race.player.s > start) since += dt
    if (Math.abs(race.player.x) > Math.abs(seen.far)) seen.far = race.player.x
  }
  return { race, ...seen, inside: seen.far * side > 0 }
}

test('a bend has to be steered: loose hands run into its outer wall, a full lock cuts inside', () => {
  for (const assist of [true, false]) {
    const loose = into(() => 0, { assist })
    assert.equal(loose.race.failure, 'カーブの外側に衝突')
    assert.equal(loose.inside, false)
    // The wrong way is no better than nothing.
    assert.equal(into(() => -1, { assist }).race.failure, 'カーブの外側に衝突')
  }
  const ridden = into((_, r) => Math.abs(curve(r.s + 0.1 * r.v)) * (r.v ** 2 / grip))
  assert.deepEqual([ridden.race.failure, ridden.bumps], ['', 0])
})

test('the first touch of the outer wall is a warning, and only whoever sleeps on crashes', () => {
  // Slow enough that the wall alone does not end the ride.
  const slow = { speed: 0.8 }
  const asleep = into(() => 0, slow)
  assert.deepEqual([asleep.race.failure, asleep.bumps], ['カーブの外側に衝突', 1])
  // Time to see it and to press a key.
  let woken = null
  const awake = into((since, r, { bumps }) => {
    if (bumps) woken ??= since + 0.4
    return woken !== null && since > woken ? 1 : 0
  }, slow)
  assert.equal(awake.race.failure, '')
  assert.ok(awake.bumps >= 1)
})

test('the help brakes and softens a hand that turns too far, but turns the bars for nobody', () => {
  const swerve = (assist, drag) => {
    const race = new Descent(undefined, assist, 0)
    race.restartAt(2)
    race.player.v = 6
    for (let i = 0; i < 24; i++) race.tick(dt, { drag })
    return race.player.x
  }
  assert.ok(swerve(true, 1) > 0 && swerve(true, 1) < 0.7 * swerve(false, 1))
  assert.equal(swerve(true, 0), swerve(false, 0))
})

test('close to a wall counts as close, and turned into it on a straight is a crash of its own', () => {
  const passed = []
  const near = new Descent((name) => passed.push(name))
  run(near, rider(porto, { aim: () => 9 }), 400)
  assert.ok(passed.includes('pass') && near.closeCalls > 0)
  let straight = 200
  while ([0, 5, 10, 15, 20, 25].some((d) => Math.abs(curve(straight + d)) > 1e-3 || gapAt(straight + d))) straight++
  const race = new Descent(undefined, false)
  race.restartAt(straight)
  race.player.v = 25
  run(race, () => ({ pedal: true, right: true }), straight + 25)
  assert.equal(race.failure, 'ハンドルの切りすぎ')
})

test('without help a rider who steers and brakes completes the course', () => {
  const race = new Descent(undefined, false)
  run(race, rider(porto, { assist: false }))
  assert.equal(race.player.s, finishLine)
  assert.equal(race.falls, 0)
  assert.equal(race.jumps, jumps.length)
})

test('braking and steering while airborne cannot redirect the jump', () => {
  const a = new Descent(),
    b = new Descent()
  run(a, undefined, 113)
  run(b, undefined, 113)
  assert.equal(a.player.flight, true)
  for (let i = 0; i < 40; i++) {
    a.tick(dt, { brake: true, right: true })
    b.tick(dt, { pedal: true })
  }
  for (const field of ['s', 'x', 'y', 'v']) assert.equal(a.player[field], b.player[field])
})

test('tightest stairwells leave just 16 cm per grip and reach a 64% grade', () => {
  let narrow = Infinity,
    steep = 0
  for (let s = 0; s < finishLine; s++) {
    if (!stair(s)) continue
    const p = route(s)
    narrow = Math.min(narrow, p.w - halfBar)
    steep = Math.max(steep, p.y - route(s + 1).y)
  }
  assert.ok(Math.abs(narrow - 0.16) < 0.001)
  assert.ok(steep > 0.63 && steep <= 0.641)
})

test('ballistic jumps use ramp speed, rebound on landing and settle promptly', () => {
  let start,
    peak,
    count = 0,
    landed,
    stroke = 0
  const race = new Descent((event) => {
    const p = race.player
    if (event === 'jump') {
      start = { t: race.time, y: p.y }
      peak = 0
    }
    if (event === 'land') {
      count++
      const airtime = race.time - start.t
      if (p.launch === jumps.at(-1)) {
        assert.ok(airtime > 4 && airtime < 4.5)
        assert.ok(peak > 3 && peak < 4)
        assert.ok(p.v * 3.6 > 130)
      } else if (p.launch.gap >= 17) {
        assert.ok(airtime > 1.25 && airtime < 1.9)
        assert.ok(peak > 0.5 && peak < 1.1)
      } else {
        assert.ok(airtime > 0.45 && airtime < 1.06)
        assert.ok(peak > 0.05 && peak < 0.55)
      }
      assert.ok(Math.abs(p.flightTime - airtime) < dt)
      assert.ok(p.forkRate > 0)
      landed = race.time
    }
  })
  let prev = race.player.lookPitch
  for (let i = 0; i < 24000 && !race.player.finish && !race.failure; i++) {
    const p = race.player
    race.tick(dt, line(p))
    if (p.flight) peak = Math.max(peak, p.y - start.y)
    if (landed && race.time - landed > 0.42) assert.ok(Math.abs(p.compression) < 0.003)
    stroke = Math.max(stroke, p.compression)
    assert.ok(Math.abs(prev - p.lookPitch) < 0.045)
    prev = p.lookPitch
  }
  assert.equal(count, jumps.length)
  assert.ok(stroke > 0.06 && stroke <= 0.16)
  assert.equal(race.player.s, finishLine)
})

test('a key held down all the way produces sided impacts, speed loss and a limited rate of repeated hits', () => {
  let last = -1,
    contacts = 0
  const race = new Descent((action, side) => {
    if (action !== 'bump') return
    contacts++
    const p = race.player
    assert.ok(race.time - last > 0.59)
    assert.equal(side, p.strikeSide)
    assert.ok(p.kick > 0)
    assert.ok(p.angle * side < 0)
    assert.ok(p.v < before)
    last = race.time
  }, true, 0, { course: kyoto })
  let before = 0
  for (let n = 0; n < 1200 && race.player.s < 60; n++) {
    before = race.player.v
    race.tick(dt, { pedal: true, left: race.player.s > 16 })
  }
  assert.ok(contacts > 1)
  assert.equal(race.failure, '')
})

test('practice uses real gate indices and recovery never returns to an earlier section', () => {
  assert.throws(() => new Descent(undefined, true, 117), RangeError)
  for (const gate of [72, 478, 742, 2378]) {
    const race = new Descent(undefined, true, gate)
    assert.equal(race.player.s, gate)
    assert.equal(race.firstGate, gates.indexOf(gate) + 1)
    assert.equal(race.splits.length, 0)
    race.fail('復帰')
    race.recover()
    assert.equal(race.player.s, gate)
    run(race)
    assert.equal(race.player.s, finishLine)
    assert.equal(race.splits.length, gates.length - race.firstGate)
    assert.ok(race.longestAir > 4 && race.longestAir < 4.4)
  }
})

test('puddles lie on plain paving inside the lane, clear of stairs, boards and gates', () => {
  assert.ok(puddles.length >= 40)
  for (const [i, { s, x, length, width }] of puddles.entries()) {
    for (let d = -length; d <= length; d += 0.1) {
      assert.ok(!stair(s + d) && !wood(s + d) && !gapAt(s + d), `${s} m leaves the paving`)
      assert.ok(Math.abs(x) + width <= route(s + d).w, `${s} m reaches into the wall`)
    }
    assert.ok(
      gates.every((gate) => Math.abs(gate - s) > length + 0.6),
      `${s} m covers a gate line`,
    )
    const last = puddles[i - 1]
    if (last) assert.ok(s - length > last.s + last.length + 0.5, `${s} m touches the puddle before it`)
  }
})

test('each puddle on the line splashes once and leaves the clock alone', () => {
  const hits = []
  const race = new Descent((name) => name === 'splash' && hits.push(race.player.s))
  run(race)
  assert.ok(hits.length > 25 && hits.length <= puddles.length)
  assert.ok(hits.every((s, i) => i === 0 || s - hits[i - 1] > 2))
  const dry = new Descent(undefined, true, 0, { course: { ...porto, puddles: [] } })
  run(dry)
  assert.equal(race.time, dry.time)
})

test('only a tyre on the ground and on the water splashes, then dries off', () => {
  const pool = puddles.find((p) => p.width < 0.5)
  const ride = (setup) => {
    let splashes = 0
    const race = new Descent((name) => name === 'splash' && splashes++)
    race.restartAt(pool.s - pool.length - 2)
    Object.assign(race.player, { v: 9, x: pool.x }, setup)
    let wettest = 0
    for (let i = 0; i < 60; i++) {
      race.tick(dt, {})
      wettest = Math.max(wettest, race.player.wet)
    }
    return { splashes, wettest, wet: race.player.wet }
  }
  const through = ride({})
  assert.equal(through.splashes, 1)
  assert.equal(through.wettest, 1)
  assert.ok(through.wet > 0 && through.wet < 0.9)
  const above = ride({ flight: true, y: route(pool.s).y + 4 })
  assert.deepEqual([above.splashes, above.wettest], [0, 0])
})
