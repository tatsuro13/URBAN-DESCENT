import test from 'node:test'
import assert from 'node:assert/strict'
import { formatTime } from '../src/utils.js'
import {
  Descent,
  route,
  gates,
  jumps,
  curve,
  halfBar,
  finishLine,
  gapAt,
  drop,
  stair,
  wood,
} from '../src/descent.js'

const dt = 1 / 120
// Use steering and braking inputs only. No waypoint teleportation.
const line = (r, manual = false) => {
  const tight = Math.max(0, Math.min(1, (1.42 - route(r.s).w) / 0.83))
  const bend = curve(r.s + 1.5)
  return {
    pedal: true,
    drag: ((manual ? 0.31 : 0.155) * bend * r.v - 0.52 * r.x) / (1 - 0.65 * tight),
    brake: manual && r.v > Math.sqrt(21 / (Math.abs(curve(r.s + 7)) + 0.001) + 100),
  }
}
const run = (race, control = line, until = finishLine) => {
  for (let i = 0; i < 120 * 240 && race.player.s < until && !race.failure && !race.player.finish; i++) {
    race.tick(dt, control(race.player))
  }
}

test('the stopwatch rounds to milliseconds and carries over to the next minute', () => {
  assert.equal(formatTime(59.9997), '01:00.000')
  assert.equal(formatTime(83.907), '01:23.907')
})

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
  assert.ok(events.includes('pass'))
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
  run(race, (r) => ({ pedal: true, brake: r.s > 98 && r.s < 105 }))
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
  run(race, () => ({ pedal: true }))
  assert.equal(race.failure, '壁に衝突')
  race.recover()
  assert.equal(race.player.s, 0)
  race.assist = true
  run(race, undefined, 100)
  for (let i = 0; i < 200 && race.player.v > 0; i++) race.tick(dt, { brake: true })
  assert.equal(race.player.v, 0)
  assert.ok(race.player.s > 106 && race.player.s < 112)
  race.tick(dt, {})
  assert.equal(race.failure, '飛距離不足')
})

test('manual steering avoids a high-speed impact and completes the course', () => {
  const straight = new Descent(undefined, false)
  run(straight, () => ({ pedal: true }))
  assert.equal(straight.failure, '壁に衝突')
  const race = new Descent(undefined, false)
  run(race, (r) => line(r, true))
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

test('late steering produces a sided impact, speed loss and a limited rate of repeated hits', () => {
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
  })
  let before = 0
  for (let n = 0; n < 1200 && race.player.s < 74; n++) {
    before = race.player.v
    race.tick(dt, { pedal: true, right: race.player.s > 16 })
  }
  assert.ok(contacts > 0)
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
    run(race, () => ({ pedal: true }))
    assert.equal(race.player.s, finishLine)
    assert.equal(race.splits.length, gates.length - race.firstGate)
    assert.ok(race.longestAir > 4 && race.longestAir < 4.4)
  }
})
