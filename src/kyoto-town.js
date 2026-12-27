import { kyoto } from './courses/kyoto.js'
import { add, hue, up } from './kit.js'
import { rnd } from './utils.js'
import { beside, edge } from './kyoto-land.js'
import { patch, sprays } from './kyoto-paint.js'
import { andon, frame, paperLantern, people, railing, spot, turned } from './kyoto-pieces.js'
import { before, bulge, glowing, headroom, housesIn, lampsIn, market, stands } from './kyoto-plan.js'
import { spray } from './kyoto-plants.js'
import { beam, ridge, slope, smoke } from './kyoto-roof.js'

const { route, point, gapAt } = kyoto

// The old quarter: wooden town houses step down along the lane, lanterns beside
// their doors, the canal, the alley and the covered market street.

const wood = 0x38281e
const lime = 0xe2d8c4,
  clay = 0xb98f5e

// Quiet patterns for cloth and boards: crest, waves, arrows, fan.
const cloth = (r) => [0, 1, 3, 6][(r * 4) | 0]
// The pale ones are darker cloth than they were printed on, or they would glow at night.
const dye = (p) => { const k = p === 3 ? 0.5 : p === 1 ? 0.6 : 0.86; return [k, k, k * 0.96] }

export function* town(b, start, fine) {
  for (const h of housesIn(start, start + 40)) {
    house(b, h, fine)
    yield
    if (fine && !h.back) {
      dress(b, h)
      yield
    }
  }
}
function house(b, h, fine) {
  const { k, a, b: end, set, floor, storey, upper, deep, pitch, bays, lit, tint, alley, seed, back, style } = h
  const r = (n) => rnd(seed, n, 860)
  const wide = end - a
  // Corners as the rider sees them from the lane: left, right, and depth behind.
  const [sl, sr] = k < 0 ? [a, end] : [end, a]
  const at = (s, d, y) => {
    const p = edge(s, k, d)
    p[1] = y
    return p
  }
  const top = floor + storey + 0.26 + upper
  const c = [tint, tint, tint]
  const n = bays.length
  const list = k < 0 ? bays : [...bays].reverse()
  const s = (t) => sl + (sr - sl) * t
  // A straight front between its corners, whatever the lane does.
  const L = at(sl, set, 0),
    R = at(sr, set, 0)
  const on = (t, y, d = 0) => {
    const p = [L[0] + (R[0] - L[0]) * t, y, L[2] + (R[2] - L[2]) * t]
    return add(p, out, d)
  }
  const len = Math.hypot(R[0] - L[0], R[2] - L[2])
  // Towards the lane.
  const out = [-(R[2] - L[2]) / len, 0, (R[0] - L[0]) / len]
  const mid = point((a + end) / 2)
  if ((mid[0] - L[0]) * out[0] + (mid[2] - L[2]) * out[2] < 0) out.forEach((v, i) => (out[i] = -v))
  for (const [i, type] of list.entries()) {
    const p = i / n,
      q = (i + 1) / n
    const u0 = lit + type / 4 + 0.0015,
      u1 = lit + (type + 1) / 4 - 0.0015
    b.front.face(on(p, floor), on(q, floor), on(q, floor + storey), on(p, floor + storey), c, u0, 0.004, u1, 0.572)
    b.front.face(on(p, floor + storey + 0.2, -0.04), on(q, floor + storey + 0.2, -0.04), on(q, top, -0.04), on(p, top, -0.04), c, u0, 0.6, u1, 0.998)
  }
  // The foot: stone from the lane up to the level floor, right at the edge.
  const low = Math.min(route(a).y, route(end).y) - (back ? 7 : 1.4) - (gapAt(a) || gapAt(end) ? 5 : 0)
  const rim = back ? 0.9 : h.rim
  b.wall.face(on(0, low, rim), on(1, low, rim), on(1, floor, rim), on(0, floor, rim), [1, 1, 1], 0, 0, len / 2.6, (floor - low) / 2.6, [0.55, 0.55, 0.55])
  b.stone.face(on(0, floor, rim), on(1, floor, rim), on(1, floor), on(0, floor), hue(0xd8d0c2, 0.86))
  // Side walls with their gables, and the back.
  const half = deep / 2
  // Where riders come flying past, the roofs keep out of the lane.
  const space = Math.max(...Array.from({ length: 9 }, (_, i) => headroom(a + (wide * i) / 8)))
  const eaves = Math.min(alley ? 0.5 : 0.95, space + 0.3 > top ? Math.max(0.12, set - 0.08) : 9)
  const rise = pitch * (half + eaves)
  const wallTint = hue(style === 'pale' || r(2) > 0.6 ? lime : clay, 0.9 * tint)
  // Boards up to the shoulder, clay between timbers above, a small barred window.
  const along = [(R[0] - L[0]) / len, 0, (R[2] - L[2]) / len]
  const waist = floor + 2.05
  const planks = hue(0x5b4433, 0.8 + 0.3 * r(8))
  for (const t of [0, 1]) {
    // The first house of a row turns its side towards whoever comes along.
    if (h.i === 0 && t === (k < 0 ? 0 : 1)) {
      flank(b, h, (d, y, o = 0) => add(on(t, y, -d), along, t ? o : -o), t > 0, { low, top, half }, fine)
      continue
    }
    const quad = (d0, d1, y0, y1) => {
      const e = [on(t, y0, -d0), on(t, y0, -d1), on(t, y1, -d1), on(t, y1, -d0)]
      return t ? e : [e[1], e[0], e[3], e[2]]
    }
    b.timber.face(...quad(0, deep, low, waist), planks, 0, 0, deep / 0.9, (waist - low) / 1.9, planks.map((v) => v * 0.45))
    b.plaster.face(...quad(0, deep, waist, top), wallTint, 0, 0, 1, 1, wallTint.map((v) => v * 0.9))
    b.plaster.face(on(t, top, 0), on(t, top, -deep), on(t, top + pitch * half, -half), on(t, top + pitch * half, -half), wallTint)
    if (!fine) continue
    const g = (p, k = 1) => add(p, along, (t ? 0.03 : -0.03) * k)
    const c2 = hue(wood)
    for (const d of [0, 0.34, 0.67, 1]) beam(b.timber, g(on(t, waist, -d * deep)), g(on(t, top + (d > 0 && d < 1 ? pitch * half * 0.6 : 0), -d * deep)), 0.13, 0.13, c2)
    for (const y of [waist, floor + storey + 0.2, top - 0.05]) beam(b.timber, g(on(t, y, 0), 1.3), g(on(t, y, -deep), 1.3), 0.1, 0.15, c2)
    // Battens over the joints of the boards.
    for (let d = 0.45; d < deep; d += 0.45) beam(b.timber, g(on(t, low, -d), 0.6), g(on(t, waist - 0.05, -d), 0.6), 0.03, 0.045, planks.map((v) => v * 0.7))
    if (!alley) {
      const d0 = deep * (0.4 + 0.1 * r(9 + t)),
        d1 = d0 + 1.5
      const y0 = floor + storey + 0.55
      const q = quad(d0, d1, y0, y0 + 1).map((p) => g(p, 0.8))
      const u = (lit ? lit : 0) + 0.75
      b.front.face(...q, [1, 1, 1], u + 0.075, 0.71, u + 0.2, 0.96)
      for (const y of [y0 - 0.04, y0 + 1.04]) beam(b.timber, g(on(t, y, -d0 + 0.08), 1.6), g(on(t, y, -d1 - 0.08), 1.6), 0.09, 0.09, c2)
    }
  }
  b.plaster.face(on(1, low, -deep), on(0, low, -deep), on(0, top, -deep), on(1, top, -deep), wallTint, 0, 0, 1, 1, wallTint.map((v) => v * 0.55))
  // Tiled roofs: one between the storeys, and the main one with its ridge along the
  // street.
  const over = 0.16 / len
  // The small roof between the storeys reaches over the lane only where there is room
  // for a rider under it.
  const need = space + 0.24 - (floor + storey - 0.06)
  const pent = need > 0.32 || before(a, end) ? Math.min(0.86, set - 0.05) : alley ? 0.52 : 0.86
  const y1 = floor + storey - 0.06 + (need > 0.32 ? 0 : Math.max(0, need))
  const tone = hue(smoke, 0.84 + 0.26 * r(4))
  slope(b, on(-over * 0.4, y1, pent), on(1 + over * 0.4, y1, pent), on(1 + over * 0.4, y1 + 0.36, -0.03), on(-over * 0.4, y1 + 0.36, -0.03), { tint: tone, thick: 0.09, ends: fine, rafters: fine ? 0.36 : 0, shift: r(5) }, fine)
  slope(b, on(-over, top - 0.1, eaves), on(1 + over, top - 0.1, eaves), on(1 + over, top - 0.1 + rise, -half), on(-over, top - 0.1 + rise, -half), { tint: tone, thick: 0.13, ends: fine, rafters: fine ? 0.4 : 0, shift: r(6) }, fine)
  slope(b, on(1 + over, top - 0.1, -deep - eaves), on(-over, top - 0.1, -deep - eaves), on(-over, top - 0.1 + rise, -half), on(1 + over, top - 0.1 + rise, -half), { tint: tone, thick: 0.13, shift: r(7) }, false)
  ridge(b, on(-over, top - 0.12 + rise, -half), on(1 + over, top - 0.12 + rise, -half), 0.3, tone, fine)
  if (!fine) return
  // Posts at the corners and between the bays, sill and lintel.
  const c1 = hue(style === 'red' ? 0x6b352a : wood)
  for (let i = 0; i <= n; i++) {
    beam(b.timber, on(i / n, floor - 0.02, 0.045), on(i / n, top, 0.045), 0.13, 0.11, c1)
    if (!i || i === n) b.stone.block(on(i / n, floor - 0.03, 0.05), [0.24, 0.09, 0.24], route(a).a, hue(0xcfc7b8))
  }
  for (const [y, d, w] of [
    [floor + 0.07, 0.05, 0.14],
    [floor + storey - 0.16, 0.05, 0.16],
    [floor + storey + 0.34, 0.02, 0.13],
    [top - 0.12, 0.05, 0.16],
  ])
    beam(b.timber, on(0, y, d), on(1, y, d), 0.12, w, c1)
  void s
}
// The side of a corner house is a front of its own: lattices and paper windows under a
// small tiled roof, a second one at the foot of the gable, dark boards above it. `at`
// counts metres away from the lane, height, and metres out from the wall.
function flank(b, { floor, storey, deep, pitch, lit, tint, style, alley, seed }, at, right, { low, top, half }, fine) {
  const r = (n) => rnd(seed, n, 861)
  const quad = (d0, d1, y0, y1, o = 0) => {
    const e = [at(d0, y0, o), at(d1, y0, o), at(d1, y1, o), at(d0, y1, o)]
    return right ? e : [e[1], e[0], e[3], e[2]]
  }
  const c = [tint, tint, tint]
  const shine = Math.max(lit, 1)
  const dark = hue(0x4b3628, 0.9)
  const n = Math.max(2, Math.round(deep / 2.4))
  const wide = deep / n
  const red = style === 'red'
  const types = Array.from({ length: n }, (_, j) => (j === 1 ? 2 : j === 0 ? (red ? 1 : 0) : r(j) < 0.6 ? 0 : 3))
  b.wall.face(...quad(0, deep, low, floor, 0.03), [1, 1, 1], 0, 0, deep / 2.6, (floor - low) / 2.6, [0.55, 0.55, 0.55])
  for (const [j, type] of types.entries()) {
    const u0 = shine + type / 4 + 0.0015,
      u1 = shine + (type + 1) / 4 - 0.0015
    b.front.face(...quad(j * wide, (j + 1) * wide, floor, floor + storey), c, u0, 0.004, u1, 0.572)
    b.front.face(...quad(j * wide, (j + 1) * wide, floor + storey, top), c, u0, 0.6, u1, 0.998)
  }
  // Boards in the gable, with battens over their joints.
  b.timber.face(...(right ? [at(0, top), at(deep, top)] : [at(deep, top), at(0, top)]), at(half, top + pitch * half), at(half, top + pitch * half), dark, 0, 0, deep / 0.9, 1.2, dark.map((v) => v * 0.7))
  const tone = hue(smoke, 0.84 + 0.26 * r(4))
  const roof = (y, out, rise, more) => {
    const e = [at(-more, y, out), at(deep + 0.3, y, out), at(deep + 0.3, y + rise, 0), at(-more, y + rise, 0)]
    slope(b, ...(right ? e : [e[1], e[0], e[3], e[2]]), { tint: tone, thick: 0.1, ends: fine, rafters: fine ? 0.4 : 0, shift: r(5) }, fine)
  }
  roof(floor + storey - 0.02, 0.95, 0.4, 0)
  roof(top - 0.02, 0.62, 0.3, 0)
  if (!fine) return
  const post = hue(red ? 0x5f2f25 : wood)
  for (let j = 0; j <= n; j++) beam(b.timber, at(j * wide, floor - 0.1, 0.04), at(j * wide, top, 0.04), 0.14, 0.12, post)
  for (const y of [floor + 0.06, floor + storey - 0.18, top - 0.14]) beam(b.timber, at(0, y, 0.05), at(deep, y, 0.05), 0.12, 0.16, post)
  for (let d = 0.5; d < deep; d += 0.5) {
    const y = top + pitch * (half - Math.abs(d - half))
    if (y - top > 0.5) beam(b.timber, at(d, top + 0.25, 0.02), at(d, y - 0.12, 0.02), 0.035, 0.05, dark.map((v) => v * 0.7))
  }
  for (const [j, type] of types.entries()) {
    const d0 = j * wide
    if (type === 2) {
      // Cloth above the door.
      const print = cloth(r(7))
      const [u0, v0, u1, v1] = patch(print)
      for (let m = 0; m < 3; m++) {
        const e = quad(d0 + 0.42 + m * 0.5, d0 + 0.9 + m * 0.5, floor + 1.58, floor + 2.2, 0.16)
        const q = right ? m : 2 - m
        b.print.face(...e, dye(print), u0 + ((u1 - u0) * q) / 3, v0 + (v1 - v0) * 0.2, u0 + ((u1 - u0) * (q + 1)) / 3, v1)
      }
      b.cane.tube([at(d0 + 0.32, floor + 2.21, 0.16), at(d0 + wide - 0.32, floor + 2.21, 0.16)], 0.017, hue(0xcdb87c), 5)
      continue
    }
    if (type === 3) continue
    // A lattice of slender bars, and a skirt of split bamboo below it.
    const bar = hue(type === 1 ? 0x5f2f25 : 0x3b2a20)
    const [y0, y1] = [floor + 0.62, floor + storey - 0.5]
    for (let d = d0 + 0.14; d < d0 + wide - 0.1; d += 0.13) beam(b.timber, at(d, y0, 0.16), at(d, y1, 0.16), 0.036, 0.05, bar)
    for (const y of [y0, (y0 + y1) / 2, y1]) beam(b.timber, at(d0 + 0.08, y, 0.13), at(d0 + wide - 0.08, y, 0.13), 0.07, 0.07, bar)
  }
  void alley
}
// What people put in front of their houses.
function dress(b, h) {
  const { k, a, b: end, set, floor, storey, upper, bays, alley, seed, style } = h
  const r = (n) => rnd(seed, n, 870)
  const wide = (end - a) / bays.length
  // The front is straight, the lane may bend: 0 is the edge of the lane, `set` the wall.
  const over = bulge(k, a, end)
  const at = (s, d, y) => {
    const p = edge(s, k, d - (d * over(s)) / set)
    p[1] = y
    return p
  }
  const { a: heading } = route((a + end) / 2)
  // Where a front is covered with lanterns nothing else hangs before it.
  const plain = (s) => k > 0 && s > glowing[0] - 1.4 && s < glowing[1] + 1.4
  for (const [i, type] of bays.entries()) {
    const s0 = a + i * wide,
      s1 = s0 + wide
    const lattice = type === 0 || type === 1
    const q = (n) => rnd(seed, n + i * 9, 880)
    if (lattice) {
      // A lattice of slender bars stands a hand's breadth in front of the wall.
      const c = hue(type === 1 ? 0x6b3328 : 0x3b2a20, 0.9 + 0.2 * q(1))
      const d = set - 0.17
      const [y0, y1] = [floor + 0.62, floor + storey - 0.5]
      const bars = Math.round(wide / 0.13)
      for (let j = 1; j < bars; j++) {
        const s = s0 + 0.1 + ((wide - 0.2) * j) / bars
        b.timber.face(at(s - 0.02, d, y0), at(s + 0.02, d, y0), at(s + 0.02, d, y1), at(s - 0.02, d, y1), c, 0, 0, 0.05, 0.9)
        b.timber.face(at(s + 0.02, d, y0), at(s + 0.02, d + 0.05, y0), at(s + 0.02, d + 0.05, y1), at(s + 0.02, d, y1), c.map((v) => v * 0.6), 0, 0, 0.05, 0.9)
      }
      for (const y of [y0, (y0 + y1) / 2, y1]) beam(b.timber, at(s0 + 0.08, d + 0.03, y), at(s1 - 0.08, d + 0.03, y), 0.07, 0.07, c)
      for (const s of [s0 + 0.08, s1 - 0.08]) {
        beam(b.timber, at(s, d + 0.03, y0), at(s, d + 0.03, y1), 0.07, 0.07, c)
        for (const y of [y0, y1]) beam(b.timber, at(s, d, y), at(s, set, y), 0.06, 0.06, c)
      }
      // A curved skirt of split bamboo keeps the rain off the foot of the wall.
      if (q(2) > 0.35) {
        const rows = [0, 0.3, 0.65, 1].map((t) => [s0 + 0.14, s1 - 0.14].map((s) => at(s, 0.02 + (set - 0.08) * t ** 2.6, Math.max(route(s).y - 0.02, floor - 0.55) * (1 - t) + (floor + 0.58) * t)))
        b.cane.sheet(rows, (m, j) => [hue(0xc9b581, 0.6 + 0.4 * (m / 3)), j * wide * 11, m * 0.37], k > 0)
        for (const t of [0.35, 0.8]) b.cane.tube([s0 + 0.12, s1 - 0.12].map((s) => at(s, 0.0 + (set - 0.08) * t ** 2.6, Math.max(route(s).y - 0.02, floor - 0.55) * (1 - t) + (floor + 0.58) * t)), 0.018, hue(0xc7ad70), 4, 1, 3)
      }
    } else {
      // Cloth above the door, a doorstep, pots with plants.
      const c = (s0 + s1) / 2
      const p = cloth(q(3))
      const [u0, v0, u1, v1] = patch(p)
      const y = floor + 2.2
      for (let j = 0; j < 3; j++) {
        const x0 = c - 0.62 + j * 0.415,
          x1 = x0 + 0.4
        const e = k < 0 ? [x0, x1] : [x1, x0]
        const m = k < 0 ? j : 2 - j
        b.print.face(at(e[0], set - 0.14, y - 0.62), at(e[1], set - 0.14, y - 0.62), at(e[1], set - 0.1, y), at(e[0], set - 0.1, y), dye(p), u0 + ((u1 - u0) * m) / 3, v0 + (v1 - v0) * 0.2, u0 + ((u1 - u0) * (m + 1)) / 3, v1)
      }
      b.cane.tube([at(c - 0.7, set - 0.1, y + 0.01), at(c + 0.7, set - 0.1, y + 0.01)], 0.017, hue(0xcdb87c), 5)
      if (floor - route(c).y > 0.18) b.stone.block(at(c, 0.17, route(c).y - 0.1), [0.26, 0.1 + (floor - route(c).y) * 0.5, 0.86], route(c).a, hue(0xd8d0c0))
      if (q(4) > 0.4) plant(b, at(k < 0 ? s0 + 0.24 : s1 - 0.24, Math.min(0.19, set * 0.55), floor), 0.28 + 0.2 * q(5), (seed + i) | 0, heading)
    }
    // Blinds of thin bamboo before the upper windows.
    if (type !== 1 && q(6) > 0.62 && !plain(s0) && !plain(s1)) {
      const [u0, v0, u1, v1] = patch(5)
      const y0 = floor + storey + 0.55 + 0.3 * q(7),
        y1 = floor + storey + upper + 0.12
      const e = k < 0 ? [s0 + 0.2, s1 - 0.2] : [s1 - 0.2, s0 + 0.2]
      b.print.face(at(e[0], set - 0.2, y0), at(e[1], set - 0.2, y0), at(e[1], set - 0.1, y1), at(e[0], set - 0.1, y1), [0.8, 0.8, 0.8], u0, v0, u1, v1)
    }
  }
  // A board with a pattern, hung out over the lane.
  const s = a + (end - a) * (0.2 + 0.6 * r(6))
  if (r(5) > (alley ? 0.45 : 0.6) && !before(a, end) && !plain(s)) {
    const y = Math.max(floor + storey + 0.5, headroom(s))
    const kind = cloth(r(7))
    const [u0, v0, u1, v1] = patch(kind)
    const d = [set - 0.12, set - 0.5]
    for (const e of [-0.02, 0.02]) {
      const p = e * 1 > 0 === k > 0 ? d : [d[1], d[0]]
      b.print.face(at(s + e, p[0], y), at(s + e, p[1], y), at(s + e, p[1], y + 0.95), at(s + e, p[0], y + 0.95), dye(kind), u0, v0, u1, v1)
    }
    beam(b.timber, at(s, set, y + 1), at(s, set - 0.58, y + 1), 0.05, 0.05, hue(wood))
  }
  void style
}
function plant(b, p, size, seed, heading = 0) {
  const r = (n) => rnd(seed, n, 890)
  turned(b.solid, p, 0, [[0.1, 0], [0.15, 0.24], [0.17, 0.25], [0.14, 0.24], [0, 0.22]], 8, hue([0x54606a, 0x7a4a34, 0x3c4a44][(r(1) * 3) | 0]), { size: size * 1.7 })
  const kind = r(2) > 0.6 ? 'crimson' : 'green'
  for (let i = 0; i < 3; i++) {
    // Slim, because there is little room between the wall and the lane.
    const a = heading + (i - 1) * 0.5 + (i % 2 ? Math.PI : 0)
    const k = 0.62 + 0.26 * r(i + 7)
    spray(b, [p[0] + Math.cos(a) * 0.03, p[1] + size * (0.95 + 0.28 * i), p[2] + Math.sin(a) * 0.03], size * (1.5 - 0.22 * i), size * 1.15, [Math.cos(a), 0.3, Math.sin(a)], (r(i + 4) - 0.5) * 0.7, sprays[kind][i % sprays[kind].length], [k, k, k], [k * 0.5, k * 0.5, k * 0.5])
  }
}

// The lamps of a block, each in the form that belongs to its place.
export function lights(b, start, fine) {
  for (const { kind, s, at, red, h } of lampsIn(start, start + 40)) {
    const { a } = route(s)
    const [x, y, z] = at
    const seed = Math.round(s * 10)
    if (kind === 'paper') paperLantern(b, at, 0.125 + 0.02 * rnd(seed, 1), 0.46 + 0.08 * rnd(seed, 2), red, fine, { cord: 0.24 })
    else if (kind === 'line') paperLantern(b, at, 0.15, 0.36, red, fine, { cord: 0.12 })
    else if (kind === 'stand') paperLantern(b, at, 0.115, 0.3, red, fine, { cord: 0.1 })
    else if (kind === 'deck') paperLantern(b, at, 0.105, 0.3, red, fine, { cord: 0.16 })
    else if (kind === 'andon') andon(b, [x, y - h, z], a, 0.24, 0.42, fine)
    else if (kind === 'garden') andon(b, [x, y - 0.24, z], a + seed, 0.26, 0.44, false)
    else if (kind === 'float') andon(b, at, a + seed, 0.3, 0.42, false)
    else if (kind === 'post') andon(b, [x, y - h, z], a, 0.27, 0.34, fine, h - 0.17)
    else if (kind === 'stick') {
      paperLantern(b, at, 0.15, 0.42, red, fine, { cord: 0 })
      b.cane.tube([[x, y - h - 0.2, z], [x, y - 0.22, z]], 0.02, hue(0xd6c489), fine ? 5 : 3)
    } else if (kind === 'bulb') {
      turned(b.solid, [x, y, z], 0, [[0.3, 0], [0.12, 0.16], [0.03, 0.2]], fine ? 12 : 6, hue(0xc9c4b4), { flat: false })
      b.glow.ball(x, y - 0.02, z, 0.085, 0.085, 0.085, 0xffd9a0)
      if (fine) b.solid.tube([[x, y + 0.2, z], [x, y + 1.9, z]], 0.008, [0.01, 0.01, 0.01], 3)
    }
  }
}

// ------------------------------------------------------------------- canal

// A canal between stone walls crosses under a small bridge.
export const canal = [2231, 2245]
export function* waterway(b, fine) {
  const [from, to] = canal
  const reach = 34
  const level = route(2238).y - 3.3 + 0.55
  const across = fine ? 18 : 6
  const row = (s, h) =>
    Array.from({ length: across + 1 }, (_, i) => {
      const p = point(s, -reach + (2 * reach * i) / across)
      p[1] = h
      return p
    })
  b.water.sheet([row(from + 1.4, level), row((from + to) / 2, level), row(to - 1.4, level)], (i, j) => [[0.12, 0, 0], j, i], false)
  for (const [s, end] of [
    [from + 1.4, 0],
    [to - 1.4, 1],
  ]) {
    const top = row(s, 0).map((p, i) => {
      const x = -reach + (2 * reach * i) / across
      const k = x < 0 ? -1 : 1
      p[1] = Math.max(level + 1.2, beside(end ? to + 1.5 : from - 1.5, k, Math.max(0, Math.abs(x) - 1.3))[1] + 0.02)
      return p
    })
    const foot = row(s, level - 0.8)
    for (let i = 1; i <= across; i++) {
      b.wall.face(foot[i - 1], foot[i], top[i], top[i - 1], [1, 1, 1], ((i - 1) * 3.8) / 2.6, 0, (i * 3.8) / 2.6, (top[i][1] - foot[i][1]) / 2.6, [0.45, 0.45, 0.45])
      const back = [top[i - 1], top[i]].map((p) => {
        const { a } = route(s)
        const d = end ? 1.9 : -1.9
        return [p[0] + Math.sin(a) * d, p[1] + 0.01, p[2] - Math.cos(a) * d]
      })
      b.stone.face(top[i - 1], top[i], back[1], back[0], hue(0xd6cebe, 0.8))
    }
  }
  yield
  // The bridge: a slab on two flat arches with a red railing.
  for (const k of [-1, 1]) {
    railing(b, from - 1, to + 1, k, fine, { high: 0.86, tint: 0xb23a20, cap: 0x7a6a3e, every: 2 })
    const n = fine ? 8 : 3
    for (let i = 0; i < n; i++) {
      const s = from + ((to - from) * i) / n,
        t = from + ((to - from) * (i + 1)) / n
      const drop = (u) => 0.42 + 0.9 * (2 * ((u - from) / (to - from)) - 1) ** 4
      b.stone.face(edge(s, k, 0.24, -drop(s)), edge(t, k, 0.24, -drop(t)), edge(t, k, 0.24, 0), edge(s, k, 0.24, 0), hue(0xcfc6b6, 0.85))
      b.stone.face(edge(s, k, 0, 0.004), edge(t, k, 0, 0.004), edge(t, k, 0.24, 0.004), edge(s, k, 0.24, 0.004), hue(0xcfc6b6))
    }
  }
  yield
}

// ------------------------------------------------------------ market street

const goods = [0, 1, 2, 3]
// Trays of sweets and skewers, cut out of the picture of the stalls, for the counters.
const wares = [
  ...[0, 1, 2, 3, 4].map((i) => [570 + 102.6 * i, 239, 666 + 102.6 * i, 277]),
  [52, 603, 214, 652],
  [218, 603, 346, 652],
].map(([x0, y0, x1, y1]) => [x0 / 1100, 1 - y1 / 733, x1 / 1100, 1 - y0 / 733])
// Clear panes with the evening behind them, pale indigo ones, and paper that the lamps
// below turn warm.
const glassTints = [
  [0.13, 0.19, 0.36],
  [0.6, 0.47, 0.31],
  [0.24, 0.32, 0.55],
  [0.42, 0.38, 0.36],
]
// The covered market: open shop fronts on both sides under a roof of coloured glass.
export function* arcade(b, start, fine) {
  const from = Math.max(market[0], start),
    to = Math.min(market[1], start + 40)
  if (to <= from) return
  const c = hue(0x43301f)
  const shop = (market[1] - market[0]) / 20
  for (const k of [-1, 1])
    for (let i = 0; i < 20; i++) {
      const s = market[0] + i * shop,
        t = s + shop
      if (s < from - 0.01 || s >= to - 0.01) continue
      const seed = i * 2 + (k > 0 ? 1 : 0)
      const r = (n) => rnd(seed, n, 891)
      const g = goods[(seed * 7 + (i >> 2)) % 4]
      const [u0, v0] = [(g % 2) * 0.5, g < 2 ? 0.5 : 0]
      const e = k < 0 ? [s, t] : [t, s]
      const d = 0.24
      const tall = 3
      const y = Math.min(route(s).y, route(t).y)
      const p = (q, n, h) => {
        const v = edge(q, k, n)
        v[1] = h
        return v
      }
      b.stalls.face(p(e[0], d, y - 0.05), p(e[1], d, y - 0.05), p(e[1], d, y + tall), p(e[0], d, y + tall), [1, 1, 1], u0 + 0.004, v0 + 0.004, u0 + 0.496, v0 + 0.496)
      // Boarded wall above, with windows of the rooms over the shops.
      b.timber.face(p(e[0], d, y + tall), p(e[1], d, y + tall), p(e[1], d, y + 4.7), p(e[0], d, y + 4.7), c.map((v) => v * 1.1), 0, 0, 5, 1)
      const type = r(1) > 0.5 ? 2 : 3
      if (r(2) > 0.35) b.front.face(p(e[0] + (k < 0 ? 1 : -1) * 0.9, d - 0.03, y + tall + 0.2), p(e[1] - (k < 0 ? 1 : -1) * 0.9, d - 0.03, y + tall + 0.2), p(e[1] - (k < 0 ? 1 : -1) * 0.9, d - 0.03, y + 4.5), p(e[0] + (k < 0 ? 1 : -1) * 0.9, d - 0.03, y + 4.5), [1, 1, 1], 2 + type / 4 + 0.012, 0.62, 2 + type / 4 + 0.238, 0.98)
      if (fine) {
        beam(b.timber, p(s, 0.13, y - 0.4), p(s, 0.13, y + 4.9), 0.16, 0.14, c)
        beam(b.timber, p(s, 0.16, y + tall), p(t, 0.16, y + tall), 0.12, 0.18, c)
        // A counter with boxes reaches out to the edge of the lane.
        b.timber.block(p((s + t) / 2, 0.19, y - 0.4), [0.22, 1.02, shop * 0.9], route((s + t) / 2).a, hue(0x6a4b32), 1.2, hue(0x6a4b32, 0.5))
        for (let j = 0; j < 5; j++) {
          const q = s + shop * (0.12 + 0.19 * j)
          const box = p(q, 0.18, y + 0.62)
          b.timber.block(box, [0.2, 0.09, 0.62], route(q).a, hue(0xa07c52))
          // They lie a little tilted towards the lane.
          const f = frame(box, route(q).a)
          const lay = (out, h, side) => f(k * out, h, -k * side)
          b.stalls.face(lay(-0.1, 0.095, -0.29), lay(-0.1, 0.095, 0.29), lay(0.1, 0.15, 0.29), lay(0.1, 0.15, -0.29), [1, 1, 1], ...wares[g === 2 ? 5 + (j % 2) : (j * 2 + seed) % 5])
        }
        if (r(4) > 0.45) people(b, p(s + shop * (0.3 + 0.4 * r(5)), 0.4, y + 0.05), route(s).a + k * 1.45, (r(6) * 14) | 0, 1, { high: 1.66 })
        // Banners hang into the street above head height.
        if (r(7) > 0.3) {
          const kind = cloth(r(8))
          const [m0, n0, m1, n1] = patch(kind)
          const q = s + 0.6
          const low = headroom(q) + 0.12
          b.print.face(p(q, k < 0 ? 0.05 : -0.5, low), p(q, k < 0 ? -0.5 : 0.05, low), p(q, k < 0 ? -0.5 : 0.05, low + 0.88), p(q, k < 0 ? 0.05 : -0.5, low + 0.88), dye(kind), m0, n0, m1, n1)
          beam(b.timber, p(q, 0.18, low + 0.9), p(q, -0.55, low + 0.9), 0.035, 0.035, c)
        }
      }
      if (i % 2 === 0) yield
    }
  // The roof in panes, a new pattern in every bay.
  const span = 5.1
  const cell = fine ? 6 : 3
  for (let i = Math.floor((from - market[0]) / span + 0.001); ; i++) {
    const s = market[0] + i * span
    if (s >= to - 0.01) break
    if (s < from - 0.01) continue
    const t = Math.min(market[1], s + span)
    const at = (q, u) => point(q, u * (route(q).w + 0.5), 4.62 + 1.25 * (1 - u * u) ** 0.8 * 1)
    for (let m = 0; m < cell; m++)
      for (let j = 0; j < cell; j++) {
        const q0 = s + ((t - s) * m) / cell,
          q1 = s + ((t - s) * (m + 1)) / cell
        const x0 = (j / cell) * 2 - 1,
          x1 = ((j + 1) / cell) * 2 - 1
        // A border of paper around every field, indigo diamonds in the middle.
        const [p, q] = [Math.abs(j - (cell - 1) / 2), Math.abs(m - (cell - 1) / 2)]
        const tint = glassTints[p > cell / 2 - 1 ? 1 : Math.abs(p + q - cell / 2 + 0.5) < 0.6 ? 2 : p + q < cell / 2 - 1 ? 3 : 0]
        b.glass.face(at(q0, x0), at(q0, x1), at(q1, x1), at(q1, x0), tint)
        if (fine) beam(b.solid, up(at(q0, x0), -0.02), up(at(q1, x0), -0.02), 0.045, 0.05, hue(0x1d1814))
      }
    if (fine)
      for (let m = 0; m <= cell; m++) {
        const q = s + ((t - s) * m) / cell
        for (let j = 0; j < cell; j++) beam(b.solid, up(at(q, (j / cell) * 2 - 1), -0.02), up(at(q, ((j + 1) / cell) * 2 - 1), -0.02), m ? 0.045 : 0.12, m ? 0.05 : 0.16, hue(0x1d1814))
      }
    beam(b.timber, point(s, -route(s).w - 0.4, 4.6), point(s, route(s).w + 0.4, 4.6), 0.14, 0.2, c)
    yield
  }
  // Gabled fronts close the street at both ends.
  for (const [s, k] of [
    [market[0] - 0.1, -1],
    [market[1] + 0.1, 1],
  ]) {
    if (s < start || s >= start + 40) continue
    const w = route(s).w
    const f = (x, h) => point(s, x, h)
    for (const e of [-1, 1]) {
      const p = [f(e * (w + 0.02), -0.4), f(e * (w + 5.2), -0.4)]
      const q = e * k < 0 ? p : [p[1], p[0]]
      b.timber.face(q[0], q[1], up(q[1], 5.6), up(q[0], 5.6), c.map((v) => v * 1.2), 0, 0, 6, 2.4)
    }
    b.timber.face(f(-w - 0.1, 3.5), f(w + 0.1, 3.5), f(w + 0.1, 5.7), f(-w - 0.1, 5.7), c.map((v) => v * 1.2), 0, 0, 3, 1)
    for (const e of [1, -1]) slope(b, point(s - 0.7 * k * e, -e * (w + 5.4), 5.2), point(s - 0.7 * k * e, e * (w + 5.4), 5.2), point(s, e * (w + 5.4), 5.7), point(s, -e * (w + 5.4), 5.7), { thick: 0.1 }, fine)
  }
}

// ----------------------------------------------------------------- squares

// A food stall: a counter under a striped awning, full shelves behind it, a cloth with
// a pattern and lanterns along its front.
const awnings = [
  [0xb52a1e, 0xe9dcc2],
  [0x24406e, 0xe9dcc2],
  [0x8a5a24, 0xe6d2a4],
  [0x2f5a48, 0xe9dcc2],
]
export function* stalls(b, start, fine) {
  for (const { s, k, n, seed } of stands) {
    if (s < start || s >= start + 40) continue
    const f = spot(s, k, n)
    const { a } = route(s)
    const r = (m) => rnd(seed, m, 892)
    const [one, two] = awnings[(r(1) * 4) | 0].map((c) => hue(c, 0.9))
    const w = 1.5
    const wood = hue(0x5a4029)
    // Along the lane from left to right, as the rider sees the front.
    const at = (out, h, i) => f(out, h, -k * i)
    for (const [out, h] of [
      [0, 2.3],
      [1.7, 2.75],
    ])
      for (const i of [-w, w]) b.timber.block(at(out, -0.3, i), [0.07, h + 0.3, 0.07], a, wood)
    b.timber.block(at(0.3, 0.02, 0), [0.62, 0.86, 2 * w], a, hue(0x7a5836), 1.2, hue(0x3f2b1a))
    // Cloth in front of the counter.
    const [u0, v0, u1, v1] = patch(cloth(r(2)))
    for (let j = 0; j < 4; j++) {
      const i0 = -w + j * 0.75,
        i1 = i0 + 0.73
      b.print.face(at(-0.03, 0.16, i0), at(-0.03, 0.16, i1), at(-0.03, 0.88, i1), at(-0.03, 0.88, i0), [0.9, 0.9, 0.9], u0, v0 + (v1 - v0) * 0.1, u1, v1, [0.6, 0.6, 0.6])
    }
    const g = goods[(seed * 3 + 1) % 4]
    const [p0, q0] = [(g % 2) * 0.5, g < 2 ? 0.5 : 0]
    b.stalls.face(at(1.5, 0.5, -w), at(1.5, 0.5, w), at(1.5, 2.5, w), at(1.5, 2.5, -w), [1.1, 1.1, 1.1], p0 + 0.004, q0 + 0.13, p0 + 0.496, q0 + 0.496)
    for (const i of [-w, w]) b.timber.face(...(i > 0 ? [at(1.6, 0, i), at(0.1, 0, i), at(0.1, 1.5, i), at(1.6, 2.3, i)] : [at(0.1, 0, i), at(1.6, 0, i), at(1.6, 2.3, i), at(0.1, 1.5, i)]), hue(0x6b4a30), 0, 0, 1.6, 1)
    // The awning in broad stripes.
    const n1 = 8
    for (let j = 0; j < n1; j++) {
      const i0 = -w - 0.18 + ((2 * w + 0.36) * j) / n1,
        i1 = -w - 0.18 + ((2 * w + 0.36) * (j + 1)) / n1
      const c = j % 2 ? one : two
      b.cloth.sheet(
        [
          [-0.62, 1.98],
          [-0.6, 2.2],
          [0.5, 2.62],
          [1.95, 2.86],
        ].map(([o, h]) => [at(o, h, i0), at(o, h, i1)]),
        (m) => [c.map((v) => v * [0.75, 0.95, 1, 0.8][m]), 0, 0],
        true,
      )
    }
    if (fine) {
      // Boxes of sweets or skewers on the counter, two rows deep.
      for (let j = 0; j < 5; j++) {
        const i = -1.16 + j * 0.58
        b.timber.block(at(0.27, 0.86, i), [0.5, 0.08, 0.54], a, hue(0xa07c52))
        for (const row of [0, 1]) {
          const lay = (o, side) => at(0.05 + 0.23 * row + o, 0.945 + 0.05 * row + o * 0.15, i + side)
          b.stalls.face(lay(0, -0.25), lay(0, 0.25), lay(0.2, 0.25), lay(0.2, -0.25), [1, 1, 1], ...wares[g === 2 ? 5 + ((j + row) % 2) : (j + 2 * row + seed) % 5])
        }
      }
      people(b, at(0.95, 0.08, 0.5 * (r(3) - 0.5)), a + k * 1.5, (r(4) * 14) | 0, 1, { high: 1.62 })
    }
    yield
  }
}

// Red parasol and a bench with red felt, where people drink their tea.
export function parasol(b, p, a, fine, h = 2.5, tint = 0xc2271c) {
  const f = frame(p, a)
  const red = hue(tint)
  b.cane.tube([f(0, 0, 0), f(0, h, 0)], 0.035, hue(0x3a2618), 6)
  const n1 = fine ? 20 : 8
  const rim = (r, y, j) => f(Math.cos((j / n1) * 6.283) * r, y, Math.sin((j / n1) * 6.283) * r)
  b.cloth.sheet(
    [
      [1.5, h - 0.34],
      [0.8, h - 0.1],
      [0.05, h + 0.08],
    ].map(([r, y]) => Array.from({ length: n1 + 1 }, (_, j) => rim(r, y, j))),
    (i, j) => [red.map((v) => v * (j % 2 ? 0.86 : 1)), 0, 0],
    true,
  )
  if (fine) for (let j = 0; j < n1; j++) b.timber.tube([rim(0.05, h, j), rim(1.47, h - 0.37, j)], 0.008, hue(0x6a4a2c), 3)
}
export function teaPlace(b, s, k, n, fine, seated = true) {
  const p = beside(s, k, n)
  const { a } = route(s)
  const f = frame(p, a)
  const red = hue(0xc2271c)
  parasol(b, p, a, fine)
  for (const x of [-0.95, 0.95]) {
    b.cloth.block(f(x, 0.4, 0), [0.62, 0.06, 1.8], a, red)
    b.cloth.face(f(x - 0.312, 0.2, 0.9), f(x - 0.312, 0.2, -0.9), f(x - 0.312, 0.44, -0.9), f(x - 0.312, 0.44, 0.9), red.map((v) => v * 0.8))
    b.cloth.face(f(x + 0.312, 0.2, -0.9), f(x + 0.312, 0.2, 0.9), f(x + 0.312, 0.44, 0.9), f(x + 0.312, 0.44, -0.9), red.map((v) => v * 0.8))
    if (fine) for (const l of [-0.75, 0.75]) b.timber.block(f(x, 0, l), [0.5, 0.4, 0.07], a, hue(0x4a3322))
  }
  // In front of the pole, seen from the lane.
  if (seated) people(b, f(-k * 0.42, -0.1, 0.35), a + k * 1.32, Math.round(s) % 11, 3, { high: 1.62 })
}
// The watch for fires: a ladder of tall timbers with a small roof and a bell, and a pair
// of wooden clappers on a cord.
export function* fireWatch(b, s, k, n, fine) {
  const p = beside(s, k, n)
  const { a } = route(s)
  const f = frame(p, a + 0.2)
  const c = hue(0x4a3626)
  const high = 8.6
  for (const i of [-0.42, 0.42]) b.timber.tube([f(i * 1.3, -0.4, 0), f(i, high, 0)], [0.13, 0.1], [c.map((v) => v * 0.7), c], fine ? 8 : 4, 1, 4.4)
  b.timber.tube([f(0, -0.4, 1.7), f(0, high * 0.72, 0.12)], [0.11, 0.08], c, fine ? 7 : 4, 1, 3.4)
  for (let h = 0.7; h < high - 0.6; h += fine ? 0.42 : 1.26) beam(b.timber, f(-0.62 + h * 0.01, h, 0), f(0.62 - h * 0.01, h, 0), 0.06, 0.08, c.map((v) => v * 1.25))
  yield
  for (const l of [1, -1]) {
    const e = [f(-l * 1.05, high + 0.1, -l * 0.95), f(l * 1.05, high + 0.1, -l * 0.95), f(l * 1.05, high + 0.72, 0), f(-l * 1.05, high + 0.72, 0)]
    slope(b, e[0], e[1], e[2], e[3], { thick: 0.08, ends: false }, fine)
  }
  ridge(b, f(-1.1, high + 0.7, 0), f(1.1, high + 0.7, 0), 0.16, hue(smoke), fine)
  for (const l of [-0.8, 0.8]) beam(b.timber, f(0, high - 0.05, l), f(0, high - 0.05, -l * 0.2), 0.09, 0.1, c)
  const bell = hue(0x55614e)
  turned(b.solid, f(0, high - 0.82, -0.5), a, [[0.2, 0], [0.19, 0.12], [0.165, 0.34], [0.09, 0.44], [0, 0.46]], fine ? 12 : 6, bell, { flat: false })
  b.solid.tube([f(0, high - 0.38, -0.5), f(0, high + 0.02, -0.5)], 0.014, [0.02, 0.02, 0.02], 3)
  if (!fine) return
  // The clappers hang at the height of a hand.
  for (const [i, tilt] of [
    [-0.03, 0.1],
    [0.05, -0.12],
  ]) {
    const at = f(0.5 + i, 1.32, -0.2)
    b.timber.block(at, [0.05, 0.26, 0.05], a + tilt, hue(0xb98a5a))
    b.solid.tube([up(at, 0.26), f(0.48, 1.86, -0.12)], 0.006, hue(0xc23a2a), 3)
  }
}
// A low barrier of bamboo along a square.
export function hoops(b, s, t, k, fine, high = 0.62) {
  const c = hue(0xc9bb7c)
  for (let d = Math.ceil(s / 1.2) * 1.2; d < t; d += 1.2) b.cane.tube([edge(d, k, 0.03, -0.1), edge(d, k, 0.03, high)], 0.03, c, fine ? 6 : 3, 1, 1)
  for (const h of fine ? [high - 0.08, high * 0.45] : [high - 0.08]) b.cane.tube([edge(s, k, 0.03, h), edge(t, k, 0.03, h)], 0.024, c, fine ? 5 : 3, 1, (t - s) / 0.78)
}
