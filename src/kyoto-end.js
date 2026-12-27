import { hue, up } from './kit.js'
import { rnd } from './utils.js'
import { andon, paperLantern, people, toro } from './kyoto-pieces.js'
import { courtyard } from './kyoto-lane.js'
import { shrine, terraces } from './kyoto-plan.js'
import { card } from './kyoto-plants.js'
import { beam, smoke } from './kyoto-roof.js'
import { shimenawa, torii } from './kyoto-shrine.js'
import { greatRoof } from './kyoto-temple.js'

// The ride ends where it began, at a shrine: behind the finish broad steps climb
// between lanterns to a hall above the roofs. It stands in the axis of the last lane,
// so it can be seen from the river on.

export function* ending(b) {
  const { s, x, y, z, run, rise, half, wide, deep } = shrine
  // Metres to the right, up, and away from the rider.
  const f = (i, h, l) => [x + i, y + h, z - l]
  const line = (l) => (rise * l) / run
  const old = hue(0x59412f),
    granite = hue(0xd8d0c0)

  yield* courtyard(b, s)
  // Seventy steps between two parapets with lanterns.
  const n = 70
  for (let i = 0; i < n; i++) {
    const [h0, h1] = [i, i + 1].map((j) => (rise * j) / n),
      [l0, l1] = [i, i + 1].map((j) => (run * j) / n)
    const k = 0.84 + 0.16 * rnd(i, 1, 90)
    b.stone.face(f(-half, h0, l0), f(half, h0, l0), f(half, h1, l0), f(-half, h1, l0), hue(0xb9b1a2, k * 0.72))
    b.stone.face(f(-half, h1, l0), f(half, h1, l0), f(half, h1, l1), f(-half, h1, l1), hue(0xe2dacb, k))
  }
  yield
  const out = half + 0.62
  for (const k of [-1, 1]) {
    const at = (i, h, l) => f(k * i, h, l)
    const wall = (p, q, r, s, tint) => b.stone.face(...(k > 0 ? [p, q, r, s] : [q, p, s, r]), tint)
    wall(at(half, -0.4, 0), at(half, rise - 0.4, run), at(half, rise + 0.55, run), at(half, 0.55, 0), hue(0xc6beae, 0.8))
    wall(at(half, 0.55, 0), at(half, rise + 0.55, run), at(out, rise + 0.55, run), at(out, 0.55, 0), granite)
    wall(at(half, -1, 0), at(out, -1, 0), at(out, 0.55, 0), at(half, 0.55, 0), hue(0xc6beae, 0.9))
    b.wall.face(...(k > 0 ? [at(out, -2, run), at(out, -2, 0), at(out, 0.55, 0), at(out, rise + 0.55, run)] : [at(out, -2, 0), at(out, -2, run), at(out, rise + 0.55, run), at(out, 0.55, 0)]), [0.9, 0.9, 0.9], 0, 0, 7, 1, [0.5, 0.5, 0.5])
    for (let j = 0; j < 8; j++) {
      const l = 0.8 + j * 2.6
      b.stone.block(at(half + 0.31, line(l) + 0.35, l), [0.5, 0.36, 0.5], 0, granite)
      andon(b, at(half + 0.31, line(l) + 0.7, l), 0, 0.42, 0.62, false, 0.1)
    }
  }
  yield

  // Three terraces with walls of boulders, on both sides of the steps.
  for (const [i, [l, top, last]] of terraces.entries()) {
    const low = i ? terraces[i - 1][1] - 0.4 : -3
    const rows = [0, 0.3, 0.64, 1].map((t) => [low + (top - low) * t, l - 0.95 * (1 - t) ** 1.6])
    const next = i < 2 ? terraces[i + 1][0] + 0.2 : deep
    for (const k of [-1, 1]) {
      const [x0, x1] = k < 0 ? [-wide, -out] : [out, wide]
      for (let m = 1; m < rows.length; m++) {
        const [h0, l0] = rows[m - 1],
          [h1, l1] = rows[m]
        b.wall.face(f(x0, h0, l0), f(x1, h0, l0), f(x1, h1, l1), f(x0, h1, l1), hue(0xffffff, 0.95), x0 / 3.1, h0 / 3.1, x1 / 3.1, h1 / 3.1, m === 1 ? [0.5, 0.5, 0.5] : undefined)
      }
      b.stone.face(f(x0, top, l), f(x1, top, l), f(x1, top, l + 0.7), f(x0, top, l + 0.7), granite)
      b.earth.face(f(x0, top - 0.02, l + 0.7), f(x1, top - 0.02, l + 0.7), f(x1, top - 0.02, next), f(x0, top - 0.02, next), hue(0xc4c0a0, 0.9), -0.62, 0.05, -0.62, 0.05)
      // The ends run back into the slope.
      const e = k * wide
      b.wall.face(...(k > 0 ? [f(e, low, l), f(e, low, deep), f(e, top, deep), f(e, top, l)] : [f(e, low, deep), f(e, low, l), f(e, top, l), f(e, top, deep)]), [0.8, 0.8, 0.8], 0, 0, (deep - l) / 3.1, (top - low) / 3.1)
      for (let q = half + 2.4; q < last; q += 3.4) andon(b, f(k * q, top, l + 0.42), 0, 0.46, 0.66, false, 0.12)
    }
    yield
  }
  // The yard in front of the hall.
  b.stone.face(f(-out, rise, run - 0.02), f(out, rise, run - 0.02), f(out, rise, 27), f(-out, rise, 27), granite)

  // Maples between the walls, cedars behind the roof.
  const plant = (i, h, l, high, kind, tone) => {
    for (const w of [0, 1.57]) card(b, f(i, h - 0.2, l), high, w + rnd(Math.round(i * 7), 2, 91), kind, [tone, tone, tone], [tone * 0.7, tone * 0.7, tone * 0.7])
  }
  for (const [t, list] of [
    [0, [7.4, 13.6, 20.4, 28]],
    [1, [9.6, 17.6, 25.4]],
    [2, [13.4, 20.6, 28.4]],
  ])
    for (const k of [-1, 1])
      for (const [j, i] of list.entries()) {
        const r = (m) => rnd(t * 20 + j * 3 + k, m, 92)
        const [l, top] = terraces[t]
        plant(k * (i + 1.4 * (r(1) - 0.5)), top, l + (t === 2 ? 8 + 5 * r(2) : 3.4 + 1.6 * r(2)), (t === 2 ? 7.4 : 5.4) + 1.8 * r(3), r(4) < 0.68 ? 'maple' : r(4) < 0.86 ? 'gold' : 'rust', 0.9 + 0.25 * r(5))
      }
  for (let j = 0; j < 30; j++) {
    const r = (m) => rnd(j, m, 93)
    plant(-34 + (j % 15) * 4.8 + 3.4 * (r(1) - 0.5), rise, j < 15 ? 38 + 3 * r(2) : 43 + 4 * r(2), (j < 15 ? 13 : 18) + 8 * r(3), r(5) < 0.12 ? 'gold' : 'cedar', 0.62 + 0.2 * r(4))
  }
  yield

  // The hall: paper doors with light behind them, under a wide tiled roof.
  const w = 6.7,
    front = 27.4,
    back = 35,
    floor = rise + 0.75
  b.stone.block(f(0, rise - 0.3, (front + back) / 2), [2 * w + 3, 0.75, back - front + 3], 0, hue(0xcfc7b7))
  b.timber.block(f(0, rise + 0.45, (front + back) / 2), [2 * w + 1.6, 0.3, back - front + 1.8], 0, hue(0x8a6a4c), 1.2, old)
  for (let i = 0; i < 4; i++) b.stone.block(f(0, rise - 0.02, front - 1.6 - i * 0.32), [4.6, 0.72 - i * 0.18, 0.32], 0, granite)
  const bays = 5
  for (let i = 0; i <= bays; i++) {
    const u = -w + (2 * w * i) / bays
    b.timber.tube([f(u, floor, front), f(u, floor + 4.3, front)], [0.2, 0.18], [old.map((v) => v * 0.8), old.map((v) => v * 1.2)], 9, 1, 2.4)
    for (const r of [0.55, 0.95]) beam(b.timber, f(u - r, floor + 4 + r * 0.35, front), f(u + r, floor + 4 + r * 0.35, front), 0.18, 0.2, old)
    if (i === bays) continue
    // Paper doors in every bay, a carved panel above them.
    const v = u + (2 * w) / bays
    b.front.face(f(u, floor, front + 1.5), f(v, floor, front + 1.5), f(v, floor + 3, front + 1.5), f(u, floor + 3, front + 1.5), [1.1, 1.05, 1], 2.5015, 0.004, 2.7485, 0.572)
    b.plaster.face(f(u, floor + 3, front + 1.5), f(v, floor + 3, front + 1.5), f(v, floor + 4.4, front + 1.5), f(u, floor + 4.4, front + 1.5), hue(0xe8dfca))
    beam(b.timber, f(u, floor, front + 1.42), f(u, floor + 4.4, front + 1.42), 0.18, 0.18, old)
  }
  for (const [h, l] of [
    [3.05, front + 1.42],
    [4.2, front],
    [3.5, front],
  ])
    beam(b.timber, f(-w - 0.5, floor + h, l), f(w + 0.5, floor + h, l), 0.16, 0.26, old)
  for (const k of [-1, 1]) {
    const side = [f(k * w, floor, front + 1.5), f(k * w, floor, back)]
    const [p, q] = k > 0 ? side : [side[1], side[0]]
    b.plaster.face(p, q, up(q, 4.4), up(p, 4.4), hue(0xe0d6c0))
  }
  // A railing around the porch leaves the middle free.
  for (const k of [-1, 1])
    for (const h of [0.42, 0.8]) beam(b.lacquer, f(k * 2.5, floor + h, front - 0.55), f(k * (w + 0.55), floor + h, front - 0.55), 0.09, 0.1, hue(0xb23a20))
  yield
  greatRoof(b, { at: f(0, floor + 4.55, (front + back) / 2 - 0.3), turn: 0, eave: [w + 3.1, (back - front) / 2 + 3], rise: 5.8, sweep: 1, thick: 0.4, tint: hue(smoke), wood: 0x59412f, gable: 0.5 }, true)
  yield
  for (let i = 0; i < 7; i++) paperLantern(b, f((i - 3) * 2.1, floor + 3, front - 1.1), 0.36, 0.98, i % 2, true, { cord: 0.7 })
  shimenawa(b, (u, h) => f(u * 1.25, floor + 3.35 + h, front - 0.1), 0.2, true)
  for (const k of [-1, 1]) toro(b, f(k * 5.2, rise, run + 1.6), 0, 2.3, true)
  // A great gate at the foot of the steps.
  const gate = { high: 5.6, thick: 0.29, wide: 1.15, tint: hue(0xdf4316), great: true, out: 1, ahead: s - 1.4 - 3140 }
  torii(b, 3140, gate, true)
  // Some have climbed the steps to see better.
  for (let j = 0; j < 12; j++) {
    const r = (m) => rnd(j, m, 94)
    const l = 2.4 + j * 1.1
    const step = Math.ceil((l * n) / run)
    people(b, f((j % 2 ? 1 : -1) * (half - 0.75 - 0.2 * r(1)), (rise * step) / n, l), 0.25 * (r(2) - 0.5), (r(3) * 14) | 0, 1 + ((r(4) * 1.7) | 0), { high: 1.62 + 0.16 * r(5) })
  }
  yield
}
