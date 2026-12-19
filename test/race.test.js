import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, barricades, ramps, length, elevation, formatTime, edge } from '../src/race.js'

const dt = 1 / 120
function run(game, seconds, buttons = {}) {
  for (let i = 0; i < seconds * 120; i++) game.tick(dt, buttons)
}
test('course elevation and stopwatch rounding match the menu', () => {
  assert.equal(Math.round(elevation(0) - elevation(length)), 270)
  assert.equal(formatTime(59.9997), '01:00.000')
  assert.equal(formatTime(83.907), '01:23.907')
})
test('gravity, pedals, brakes and steering each have an effect', () => {
  const coast = new Race(),
    pedal = new Race()
  run(coast, 2)
  run(pedal, 2, { pedal: true })
  assert(coast.player.v > 0)
  assert(pedal.player.v > coast.player.v)
  run(pedal, 2, { right: true, brake: true })
  assert(pedal.player.v < 1)
  assert(pedal.player.x > 0 && pedal.player.x <= edge)
})
test('a held jump launches once and returns to the surface', () => {
  const g = new Race()
  run(g, 0.45, { jump: true })
  assert(g.player.air > 0.9)
  run(g, 1.2, { jump: true })
  assert.equal(g.player.air, 0)
  assert.equal(g.jumps, 1)
})
test('a barrier only penalizes a grounded bike once', () => {
  const g = new Race(),
    flying = new Race()
  for (const game of [g, flying]) {
    Object.assign(game.player, { s: 174, v: 20, x: -3 })
    run(game, 0.65, { jump: game === flying })
  }
  assert.equal(g.hits, 1)
  assert.equal(flying.hits, 0)
  assert(g.player.v < flying.player.v * 0.6)
})
test('the first launch ramp carries the rider across its barrier', () => {
  const g = new Race()
  Object.assign(g.player, { s: 100, v: 20, x: 0 })
  run(g, 0.9)
  assert.equal(g.jumps, 1)
  assert.equal(g.hits, 0)
  assert(g.player.air > 1)
})
test('a clean racing line can win, records two splits, and freezes at the line', () => {
  const race = new Race()
  for (let i = 0; i < 150 * 120 && !race.player.finish; i++) {
    const p = race.player
    const b = barricades.find((b) => b.s > p.s - 2 && b.s < p.s + 43)
    const ramp = b && ramps.find((r) => r.s === b.s - 9)
    const target = ramp ? ramp.x : !b ? p.x * 0.98 : b.s === 1730 ? 0 : b.x < 0 ? 3 : -3
    const dx = target - p.x - 0.22 * p.vx
    race.tick(dt, { pedal: true, left: dx < -0.21, right: dx > 0.21 })
    assert(Math.abs(p.x) <= edge)
  }
  assert.equal(race.hits, 0)
  assert.equal(race.rank, 1)
  assert.equal(race.splits.length, 2)
  assert(race.splits[0] < race.splits[1] && race.splits[1] < race.time)
  assert.equal(race.player.s, length)
  const finish = race.time
  run(race, 1, { pedal: true })
  assert.equal(race.time, finish)
})
test('the race is finishable by coasting alone', () => {
  const g = new Race()
  run(g, 240)
  assert.equal(g.player.s, length)
  assert(g.hits > 0)
  assert.equal(g.rank, 6)
})
