import test from 'node:test'
import assert from 'node:assert/strict'
import { Descent } from '../src/descent.js'
import { halfBar } from '../src/course.js'
import { courses } from '../src/courses/index.js'
import { porto } from '../src/courses/porto.js'

const dt = 1 / 120
// Steer back to the middle of the lane and look a little way into the bends.
const steady = (course, turn = 0.155) => (r) => {
  const tight = Math.max(0, Math.min(1, (1.42 - course.route(r.s).w) / 0.83))
  return { pedal: true, drag: (turn * course.curve(r.s + 1.5) * r.v - 0.52 * r.x) / (1 - 0.65 * tight) }
}
const ride = (race, control, until = Infinity) => {
  for (let i = 0; i < 120 * 300 && race.player.s < until && !race.failure && !race.player.finish; i++) {
    race.tick(dt, control(race.player))
  }
  return race
}

for (const course of courses) {
  const { finishLine, route, stair, wood, gapAt, gates, jumps, sections, puddles, natas } = course

  test(`${course.id}: the lane is continuous, wide enough for the bars and always leads on`, () => {
    for (let s = 0.1; s <= finishLine; s += 0.1) {
      const p = route(s),
        prev = route(s - 0.1)
      assert.ok(p.w >= halfBar + 0.1599 && Math.abs(p.w - prev.w) < 0.06, `width at ${s.toFixed(1)}`)
      assert.ok(Math.abs(p.a - prev.a) < 0.02, `kink at ${s.toFixed(1)}`)
    }
    for (const j of jumps) assert.ok(!stair(j.lip - 6) && !stair(j.lip + j.gap + 6), `stairs at ${j.lip}`)
    assert.ok(gates.every((g, i) => g > (gates[i - 1] ?? 20) + 20 && !gapAt(g)))
    for (const { at, name } of sections.slice(1)) assert.ok(gates.includes(at), `${name} starts away from a gate`)
  })

  test(`${course.id}: a clean ride finishes without touching a wall and earns every section`, () => {
    const events = []
    const race = ride(new Descent((name) => events.push(name), true, 0, { course }), steady(course))
    assert.equal(race.failure, '', `${race.failure} at ${race.player.s.toFixed(0)} m`)
    assert.equal(race.player.s, finishLine)
    assert.equal(race.jumps, jumps.length)
    assert.equal(events.includes('bump'), false)
    assert.equal(events.filter((e) => e === 'section').length, sections.length)
    for (const [i, { time, hit }] of race.sections.entries()) {
      assert.ok(hit, `${sections[i].name}: ${time.toFixed(2)} s against ${sections[i].target} s`)
      assert.ok(sections[i].target < time * 1.06, `${sections[i].name} is too generous`)
    }
  })

  test(`${course.id}: without steering help, steering and braking keeps clear of the walls that stop loose hands`, () => {
    const free = (control) => {
      const events = []
      const race = ride(new Descent((name) => events.push(name), false, 0, { course }), control)
      return { race, bumps: events.filter((e) => e === 'bump').length }
    }
    assert.ok(free(() => ({ pedal: true })).bumps > 0)
    const hands = steady(course, 0.31)
    const { race, bumps } = free((r) => ({
      ...hands(r),
      brake: r.v > Math.sqrt(21 / (Math.abs(course.curve(r.s + 7)) + 0.001) + 100),
    }))
    assert.equal(race.failure, '', `${race.failure} at ${race.player.s.toFixed(0)} m`)
    assert.deepEqual([race.player.s, race.jumps, bumps], [finishLine, jumps.length, 0])
    assert.ok(race.sections.every(({ hit }) => hit))
  })

  test(`${course.id}: a clean ride passes every gate on the ground`, () => {
    const flown = [],
      next = [...gates]
    ride(new Descent(undefined, true, 0, { course }), (r) => {
      for (; r.s >= next[0]; next.shift()) if (r.flight) flown.push(next[0])
      return steady(course)(r)
    })
    assert.deepEqual(flown, [])
  })

  test(`${course.id}: behind the line the bike rolls out, whatever the rider does, and nothing counts any more`, () => {
    const events = []
    const race = new Descent((name) => events.push(name), true, 0, { course })
    ride(race, steady(course))
    assert.equal(events.filter((name) => name === 'finish').length, 1)
    // Across the line with the bars turned as far as they go, and still pedalling.
    race.player.angle = 0.3
    const score = () => structuredClone([race.time, race.maxSpeed, race.closeCalls, race.splits, race.sections])
    const before = score()
    let v = race.player.v
    for (let i = 0; i < 120 * 3; i++) {
      race.tick(dt, { pedal: true, right: true })
      assert.ok(race.player.v <= v)
      v = race.player.v
    }
    assert.ok(race.still && !race.failure)
    assert.ok(race.after > 1.6 && race.after < 1.8, String(race.after))
    assert.ok(race.player.s - finishLine < 34, String(race.player.s - finishLine))
    assert.deepEqual(score(), before)
    assert.equal(events.filter((name) => name === 'finish').length, 1)
  })

  test(`${course.id}: every gate gives enough speed to reach the finish`, () => {
    for (const gate of gates) {
      const race = ride(new Descent(undefined, true, gate, { course }), steady(course))
      assert.equal(race.failure, '', `from ${gate}: ${race.failure} at ${race.player.s.toFixed(0)} m`)
    }
  })

  test(`${course.id}: puddles stay on plain ground inside the lane`, () => {
    for (const { s, x, length, width } of puddles) {
      assert.ok(
        gates.every((g) => Math.abs(g - s) > length + 1),
        `puddle ${s} lies across a gate`,
      )
      for (let d = -length; d <= length; d += 0.1) {
        assert.ok(!stair(s + d) && !gapAt(s + d) && !wood(s + d), `puddle ${s}`)
        assert.ok(Math.abs(x) + width <= route(s + d).w, `puddle ${s} reaches into the edge`)
      }
    }
  })

  test(`${course.id}: natas come in boxes of six that a rider can reach`, () => {
    assert.ok(natas.length >= 90 && natas.length % 6 === 0)
    for (const [i, n] of natas.entries()) {
      assert.ok(i === 0 || n.s > natas[i - 1].s, `nata ${i} is out of order`)
      assert.ok(Math.abs(n.x) <= route(n.s).w - 0.2, `nata ${i} is inside the edge`)
    }
    // Aim at the next nata instead of the middle of the lane.
    const seek = (r) => {
      const next = natas.find((n) => n.s > r.s + 1.5)
      const aim = next && next.s - r.s < 16 ? next.x : 0
      const tight = Math.max(0, Math.min(1, (1.42 - route(r.s).w) / 0.83))
      return { pedal: true, drag: (0.155 * course.curve(r.s + 1.5) * r.v - 0.75 * (r.x - aim)) / (1 - 0.65 * tight) }
    }
    const race = ride(new Descent(undefined, true, 0, { course, natas: true }), seek)
    assert.equal(race.failure, '', `${race.failure} at ${race.player.s.toFixed(0)} m`)
    assert.ok(race.basket.count >= natas.length * 0.85, `${race.basket.count} of ${natas.length}`)
    assert.ok(race.basket.boxes >= (natas.length / 6) * 0.6, `${race.basket.boxes} boxes`)
  })

  test(`${course.id}: a clean takeoff flies through the natas above every jump`, () => {
    const race = ride(new Descent(undefined, true, 0, { course, natas: true }), steady(course))
    for (const [i, { over }] of course.boxes.entries()) {
      if (!over) continue
      const eaten = race.basket.taken.subarray(i * 6, i * 6 + 6).reduce((a, b) => a + b)
      assert.ok(eaten >= 5, `${eaten} of 6 above ${over} m`)
    }
  })
}

test('a practice start inside a section never earns that section', () => {
  const course = porto
  const race = ride(new Descent(undefined, true, 610, { course }), steady(course), 1200)
  assert.deepEqual(race.sections[0], undefined)
  assert.equal(race.sections[1].hit, false)
  assert.equal(race.sections[1].time, null)
  assert.ok(race.sections[2].time > 0)
})

test('the penalty for a crash counts towards the section', () => {
  const course = porto
  const race = ride(new Descent(undefined, true, 0, { course }), steady(course), 300)
  race.fail('壁に衝突')
  race.recover()
  ride(race, steady(course), 500)
  assert.equal(race.sections[0].hit, false)
  assert.ok(race.sections[0].time > course.sections[0].target)
})

test('natas are eaten once, complete their box and never appear in a time trial', () => {
  const course = porto
  const [first] = course.natas
  const seen = []
  const race = new Descent((name) => /nata|box/.test(name) && seen.push(name), true, 0, { course, natas: true })
  const pass = (x) => {
    race.restartAt(first.s - 4)
    Object.assign(race.player, { v: 8, x })
    race.basket.next = 0
    for (let i = 0; i < 400 && race.player.s < course.natas[5].s + 2; i++) {
      const next = course.natas.find((n) => n.s > race.player.s)
      race.player.x = next ? next.x + x - first.x : x
      race.player.angle = 0
      race.tick(dt, {})
    }
  }
  pass(first.x)
  assert.deepEqual([race.basket.count, race.basket.boxes], [6, 1])
  assert.deepEqual(seen, ['nata', 'nata', 'nata', 'nata', 'nata', 'nata', 'box'])
  pass(first.x)
  assert.equal(race.basket.count, 6)
  assert.equal(new Descent(undefined, true, 0, { course }).basket, null)
})
