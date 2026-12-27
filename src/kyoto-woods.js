import { kyoto } from './courses/kyoto.js'
import { hue } from './kit.js'
import { noise, rnd, smooth } from './utils.js'
import { bed, bent, beside, foothold, cover, flown, ground, gullies, hills, nearest, surface } from './kyoto-land.js'
import { atShrine } from './kyoto-plan.js'
import { pagodaAt } from './kyoto-temple.js'
import { card, cedar, culmOf, litter, maple, pine, shrub } from './kyoto-plants.js'
import { boulder } from './kyoto-lane.js'
import { toro } from './kyoto-pieces.js'
import { kinds } from './kyoto-paint.js'
import { within as gated } from './kyoto-shrine.js'

const { route, gapAt, wood } = kyoto

// Who grows where: cedars and maples on the mountain, the bamboo grove, the red
// valley under the stage of the temple.

const within = (s, ranges) => ranges.some(([a, b]) => s >= a && s < b)
// Where the slope to the right is kept low, so that the basin shows between the
// trunks.
const windows = [
  [-80, 62],
  [150, 222],
  [436, 492],
  [648, 728],
  [1006, 1044],
  [1112, 1172],
  [1284, 1900],
]
const quiet = [
  // Nothing grows here at all: from, to, which side (0 for both), up to how far.
  [-30, 17, 0, 12],
  [16, 60, 0, 10],
  [16, 62, -1, 40],
  [1276, 1386, 0, 21],
  [1386, 1462, 0, 8],
  [1462, 1524, -1, 38],
  [1456, 1566, 0, 12],
  [1728, 2990, 0, 34],
]
const clear = (s, k, n) => quiet.some(([a, b, side, far]) => s >= a && s < b && n < far && (!side || side === k))
const canopy = (s, k, n) => {
  // How tall a tree may get without hiding the view.
  if (k < 0 || !within(s, windows)) return 99
  return Math.max(2.6, route(Math.max(0, s)).y + 0.9 + 0.012 * n - ground(...at(s, k, n)))
}
const at = (s, k, n) => {
  const p = route(Math.max(0, s))
  const x = k * (p.w + n)
  return [p.x + Math.cos(p.a) * x, p.z + Math.sin(p.a) * x - Math.min(0, s)]
}

// Left of the yard, where the opening picture looks, a dark row of cedars: x, z and height.
const row = [
  [-19.5, -25, 24],
  [-25, -23, 27],
  [-23, -31, 28],
  [-29.5, -31, 25],
  [-22.4, -38.5, 22],
  [-26, -40, 27],
  [-33, -41, 25],
  [-22.5, -47.5, 25],
  [-30, -50, 28],
]
// Whole trees far from the lane, one list for the whole mountain.
export async function spots(pause) {
  const list = []
  const step = 11.6
  const add = (x, z, y, high, kind, tint, i) => list.push({ x, y: y - 0.5, z, high, kind, tint, flip: rnd(i, 5, 960) > 0.5 })
  for (const [i, [x, z, high]] of row.entries()) {
    const tone = 0.72 + 0.24 * rnd(i, 6, 960)
    add(x, z, ground(x, z), high, 'cedar', [tone * 0.94, tone * 0.96, tone], i)
  }
  let i = 0
  for (let z = 150; z > -2560; z -= step) {
    await pause()
    for (let x = -640; x < 660; x += step) {
      i++
      const r = (n) => rnd(i, n, 961)
      const px = x + (r(1) - 0.5) * step * 1.3,
        pz = z + (r(2) - 0.5) * step * 1.3
      const open = hills(px, pz)
      const [share] = cover(px, pz, open)
      if (share < 0.4 + 0.3 * r(3)) continue
      const { s, n } = nearest(px, pz)
      const k = n < 0 ? -1 : 1,
        off = Math.abs(n) - route(Math.max(0, s)).w
      if (off < 13 || clear(s, k, off)) continue
      // Nothing hides the water that comes down on the left.
      if (k < 0 && ((s > 676 && s < 702 && off < 24) || (s > 1130 && s < 1148 && off < 36))) continue
      if (s > 1530 && s < 1735 && off < 42) continue
      if (Math.hypot(px - pagodaAt[0], pz - pagodaAt[1]) < 31 || atShrine(px, pz, 3)) continue
      // Far away every second one is enough.
      if (off > 330 && r(4) > 0.55) continue
      const y = off < 50 ? ground(px, pz) : open
      const patch = noise(px / 85, pz / 85, 962)
      const grove = smooth(850, 880, s) * smooth(1290, 1262, s) * smooth(75, 45, off)
      const tone = 0.8 + 0.42 * r(6)
      let kind, high, tint
      if (grove > r(7)) {
        // Whole clumps are of one age: fresh green, blue green or already straw yellow.
        const age = 0.5 + noise(px / 34, pz / 34, 963)
        kind = 'bamboo'
        high = 11 + 8 * r(8)
        tint = [tone * (0.8 + 0.3 * age), tone * (0.93 + 0.06 * age), tone * (1 - 0.25 * age)]
      }
      else if (patch * 1.2 + (k > 0 ? 0.42 : -0.3) + 0.35 * (r(9) - 0.5) > 0.12) {
        kind = r(10) < 0.5 ? 'maple' : r(10) < 0.68 ? 'gold' : r(10) < 0.86 ? 'rust' : 'green'
        high = 8.5 + 6 * r(8)
        tint = [tone, tone * (0.86 + 0.2 * r(11)), tone]
      } else [kind, high, tint] = ['cedar', 17 + 11 * r(8), [tone * 0.94, tone * 0.96, tone]]
      const most = off < 160 ? canopy(s, k, off) : 99
      if (high > most) {
        if (most < 5) continue
        if (kind === 'cedar') kind = r(12) > 0.4 ? 'maple' : 'gold'
        high = Math.min(high, most)
      }
      add(px, pz, y, high, kind, tint, i)
    }
  }
  return list
}

// Leaves that throw no shadow, where nobody would see it.
const light = (b) => ({ ...b, boughs: b.leaves })

// Trees close to the lane, built in the round. Every four metres there is room for
// one on each side.
const forest = [
  // from, to, side, share of cedars, share of maples, nearest and furthest
  [58, 148, -1, 0.72, 0.16, 0.9, 11],
  [58, 146, 1, 0.42, 0.3, 1.2, 12],
  [148, 214, -1, 0.5, 0.3, 4, 12],
  [148, 214, 1, 0, 0.34, 6, 12],
  [214, 284, -1, 0.72, 0.18, 0.9, 11],
  [222, 284, 1, 0.45, 0.35, 1.2, 12],
  [284, 446, -1, 0.62, 0.2, 1.6, 11],
  [284, 440, 1, 0.24, 0.5, 1.8, 11],
  [446, 488, -1, 0.3, 0.34, 7, 12],
  [488, 644, -1, 0.6, 0.22, 1.6, 11],
  [490, 646, 1, 0.24, 0.52, 1.8, 11],
  [644, 730, -1, 0.3, 0.36, 7, 13],
  [644, 730, 1, 0, 0.3, 7, 13],
  [730, 862, -1, 0.56, 0.3, 1.6, 11],
  [730, 860, 1, 0.16, 0.6, 1.7, 11],
  [1382, 1462, -1, 0.1, 0.62, 3.2, 12],
  [1388, 1462, 1, 0, 0.55, 5, 12],
  [1606, 1740, -1, 0, 0.92, 1.6, 12],
  [1606, 1740, 1, 0, 0.88, 1.6, 12],
]
export function* trees(b, start, fine) {
  for (const [from, to, k, cedars, maples, near, far] of forest) {
    for (let s = Math.max(from, start); s < Math.min(to, start + 40); s += 4) {
      const i = Math.round(s)
      const r = (n) => rnd(i, k * 7 + n, 963)
      const jump = gapAt(s)
      if (jump && jump.lip !== 1562) continue
      const t = s + 3.4 * r(1)
      const row = r(2)
      const n = near + (far - near) * r(3) ** 1.4
      const most = canopy(t, k, n)
      // Nothing hides the waterfall.
      if (k < 0 && t > 674 && t < 706 && n > 6) continue
      if (row < cedars) {
        const thick = 0.34 + 0.34 * r(4) ** 2
        const high = 19 + 9 * r(5)
        if (most < high) continue
        cedar(b, foothold(t, k, Math.max(n, thick * 1.7), fine), { seed: i * 3 + k, thick, high, tint: 0.92 + 0.2 * r(6) }, fine)
      } else if (row < cedars + maples) {
        // Between the gates their crowns arch over the beams, on tall bare stems.
        const over = gated(t)
        const size = over ? 7 + 2 * r(4) : Math.min(5.2 + 3 * r(4), most * 0.74)
        if (size < 2.4) continue
        const { a } = route(t)
        // They lean towards the light above the lane.
        const lean = -k * size * (over ? 0.1 : 0.16)
        const kinds = s > 1590 ? ['crimson', 'crimson', 'orange'] : n > 5 ? ['crimson', 'orange', 'gold', 'crimson', 'green'] : ['crimson', 'orange', 'gold', 'crimson']
        const kit = over || n > 7 ? light(b) : b
        maple(
          kit,
          foothold(t, k, over ? Math.max(n, 2.2) : Math.max(n, size * 0.6), fine),
          { seed: i * 5 + k, size, lean: [Math.cos(a) * lean, Math.sin(a) * lean], kind: kinds[(r(5) * kinds.length) | 0], tint: 0.9 + 0.25 * r(6), bare: over ? 0.6 + (k > 0 ? 0.1 : 0) : n < 3.6 ? 0.46 : 0.3 },
          fine,
        )
      }
      yield
    }
  }
  // The red valley: crowns without number below the jump, seen from above.
  if (start < 1650 && start + 40 > 1530)
    for (let s = Math.max(start, 1534); s < Math.min(start + 40, 1650); s += 5.4)
      for (let x = -42; x <= 42; x += 6.4) {
        const i = Math.round(s * 13 + x * 7)
        const r = (n) => rnd(i, n, 964)
        const t = s + 4 * r(1),
          u = x + 4 * (r(2) - 0.5)
        const k = u < 0 ? -1 : 1
        const n = Math.abs(u) - route(t).w
        if (t < 1563 && n < 7.5) continue
        if (t > 1606 && n < 4 + (t < 1612 ? 1.5 : 0)) continue
        if (t > 1612 && n < 12) continue
        if (n < 0 && !gapAt(t)) continue
        const foot = n > 0 ? beside(t, k, n) : [...kyoto.point(t, u)]
        if (n <= 0) foot[1] = bed(t)
        // Close to the landing they stay well below whoever comes flying.
        const low = t > 1596 && n < 5.5 ? 0.7 * (route(1612).y + 0.4 * (1612 - t) - 2 - foot[1]) : 99
        const size = Math.min(low, 5.4 + 3 * r(3))
        if (size < 2) continue
        const over = route(1562).y - 9 - foot[1]
        if (size * 1.05 > over && Math.abs(u) < 9) continue
        maple(light(b), foot, { seed: i, size, kind: r(4) < 0.62 ? 'crimson' : r(4) < 0.84 ? 'orange' : r(4) < 0.94 ? 'gold' : 'green', tint: 0.86 + 0.32 * r(5), trunk: false, dense: !fine ? 0.4 : t > 1594 && Math.abs(u) > 5 ? 1 : 0.5 }, true)
        if (((x + 42) / 6.4) % 5 < 1) yield
      }
}
// Single trees that frame a view: place, side, metres from the edge, size, kind and
// how far they lean over the lane.
const single = [
  // The first two stand beside the signs in the opening picture, not in front of them.
  [21, -1, 16.1, 6.6, 'crimson', 0.24],
  [35, 1, 16.9, 6.2, 'orange', 0.1],
  [56, -1, 3.4, 6.4, 'gold', 0.25],
  [450, 1, 4.6, 6.6, 'crimson', 0.3],
  [478, -1, 5.6, 6.8, 'orange', 0.3],
  [484, 1, 3.6, 6, 'crimson', 0.3],
  [652, -1, 4.6, 7.4, 'crimson', 0.35],
  [664, 1, 4.4, 6, 'orange', 0.3],
  [682, 1, 6, 7.4, 'crimson', 0.1, 1.4],
  [691, 1, 10, 7.6, 'orange', 0.1, 1.4],
  [683, -1, 6.4, 7, 'crimson', 0.1, 1.4],
  [696, -1, 8, 7, 'gold', 0.1, 1.4],
  [712, -1, 6.6, 7, 'orange', 0.12],
  [722, 1, 5.2, 6.4, 'crimson', 0.14],
  [1124, -1, 5.5, 8, 'crimson', 0.1],
  [1131, -1, 9, 7.5, 'orange', 0.1],
  [1150, -1, 6, 8, 'crimson', 0.1],
  [1127, 1, 6, 7, 'orange', 0.1],
  [1147, 1, 7, 7.5, 'crimson', 0.1],
  [1157, 1, 5.5, 6.5, 'gold', 0.1],
  [1292, -1, 9, 7, 'crimson', 0.2],
  [1309, -1, 13, 7.6, 'orange', 0.1],
  [1344, 1, 11, 7.8, 'crimson', 0.24],
  [1360, -1, 9.5, 8, 'crimson', 0.32],
  [1378, 1, 6.4, 7.2, 'orange', 0.3],
  [1808, 1, 2.4, 6.2, 'crimson', 0.3],
  [1849, 1, 9.6, 6.6, 'gold', 0.06],
  [1861, 1, 10.4, 7.4, 'crimson', 0.06],
  [1874, 1, 9.8, 6.8, 'orange', 0.06],
  [1886, 1, 10.2, 7, 'crimson', 0.06],
  [1958, 1, 2.2, 6.4, 'crimson', 0.3],
  [2008, -1, 3.6, 6.8, 'crimson', 0.16],
  [2038.5, -1, 4.4, 6.2, 'orange', 0.06],
  [2053, -1, 3.2, 6, 'crimson', 0.16],
  [2412, 1, 10.6, 7, 'crimson', 0.12],
  [2418.4, 1, 11.2, 7.6, 'orange', 0.12],
  [2424.4, 1, 10.4, 6.8, 'crimson', 0.1],
  [2650.8, -1, 5.4, 6, 'crimson', 0.2],
  [3034, -1, 7, 7.6, 'crimson', 0.2],
  [3052, 1, 7.4, 7, 'orange', 0.2],
  [3088, -1, 8, 8, 'crimson', 0.2],
  [3122, 1, 9.5, 7.6, 'crimson', 0.2],
  [3019, -1, 12, 7, 'crimson', 0.1],
  [3021, 1, 15, 7.6, 'crimson', 0.1],
  [3030, -1, 22, 8, 'orange', 0.1],
  [3038, 1, 24, 8.4, 'crimson', 0.1],
  [3046, -1, 15, 7.4, 'gold', 0.1],
  [3066, 1, 14, 8, 'crimson', 0.1],
  [3070, -1, 19, 8.6, 'crimson', 0.1],
]
export function* framing(b, start, fine) {
  for (const [s, k, n, size, kind, reach, spread = 1] of single) {
    if (s < start || s >= start + 40) continue
    const { a } = route(s)
    const lean = -k * size * reach
    maple(b, foothold(s, k, n, fine), { seed: Math.round(s), size, kind, lean: [Math.cos(a) * lean, Math.sin(a) * lean], tint: 1.05, spread, dense: spread > 1 ? 1 : 2 }, fine)
    yield
  }
  // The willow at the canal: long green curtains.
  if (start <= 2228 && start + 40 > 2228) willow(b, beside(2228.2, -1, 2.1), 6.4, fine)
  if (start <= 2248 && start + 40 > 2248) willow(b, beside(2248.6, 1, 1.9), 5.6, fine)
  // And one where the stream comes out from under the quay.
  if (start <= 2663 && start + 40 > 2663) willow(b, beside(2664.6, -1, 20.4), 6, fine, 0.5)
}
function willow(b, foot, size, fine, shade = 1) {
  const [x, y, z] = foot
  const wood = [0.5, 0.46, 0.42]
  const fork = [x + 0.12, y + size * 0.42, z - 0.1]
  b.bark.tube([[x, y - 0.3, z], [x + 0.16, y + size * 0.2, z + 0.08], fork], [0.3, 0.21, 0.17], wood, fine ? 9 : 5, 1, 1)
  const curtains = fine ? 26 : 9
  for (let i = 0; i < curtains; i++) {
    const r = (n) => rnd(i, n, 965)
    const a = i * 2.4 + 0.5 * r(1),
      t = Math.sqrt((i + 0.6) / curtains)
    const d = size * (0.06 + 0.4 * t)
    const top = [x + Math.cos(a) * d, y + size * (0.99 - 0.26 * t * t), z + Math.sin(a) * d]
    const half = size * (0.15 + 0.06 * r(3))
    const turn = a + 1.57 + (r(4) - 0.5) * 0.9
    const [c, q] = [Math.cos(turn) * half, Math.sin(turn) * half]
    // Shorter where they hang over the lane.
    let long = size * (0.5 + 0.2 * r(2))
    for (let u = -1.12; u < 1.13; u += 0.28) {
      const m = nearest(top[0] + c * u, top[2] + q * u)
      const { y: lane, w } = route(m.s)
      if (Math.abs(m.n) < w + 0.1) long = Math.min(long, top[1] - lane - 2.85)
    }
    if (long < 0.6) continue
    const k = shade * (0.72 + 0.36 * r(5) + 0.2 * t)
    const [u0, v0, u1, v1] = kinds.willow
    const spread = 1.12
    b.trees.face(
      [top[0] - c * spread, top[1] - long, top[2] - q * spread],
      [top[0] + c * spread, top[1] - long, top[2] + q * spread],
      [top[0] + c, top[1], top[2] + q],
      [top[0] - c, top[1], top[2] - q],
      [k, k, k * 0.9],
      ...(r(6) < 0.5 ? [u0, v0, u1, v1] : [u1, v0, u0, v1]),
      [k * 0.62, k * 0.66, k * 0.55],
    )
    // Arching limbs that the curtains hang from.
    if (fine && i % 3 === 1)
      b.bark.tube(
        [0, 0.3, 0.6, 0.85, 1].map((v) => [fork[0] + (top[0] - fork[0]) * v ** 1.3, fork[1] + (top[1] + 0.1 - fork[1]) * Math.sin(v * 1.57), fork[2] + (top[2] - fork[2]) * v ** 1.3]),
        [0.11, 0.075, 0.05, 0.028, 0.01],
        wood,
        5,
        1,
        0.7,
      )
  }
}

// ------------------------------------------------------------------ bamboo

export function* grove(b, start, fine) {
  for (let s = Math.max(start, 866); s < Math.min(start + 40, 1280); s += fine ? 1 : 2) {
    if (s >= 1118 && s < 1163) continue
    for (const k of [-1, 1]) {
      const high = flown(s) > route(s).y + 0.7 || flown(s + 1) > route(s).y + 0.7
      const wide = high || gapAt(s) || (s > 1008 && s < 1038) || (s > 1178 && s < 1210)
      // In the two bends before a name they stand further back on the inside.
      const inner = (k < 0 && s > 866 && s < 896) || (k > 0 && s > 968 && s < 996)
      const start0 = inner ? 2.1 : wide ? 1.6 : 0.42
      const n = fine ? 3 : 1
      for (let i = 0; i < n; i++) {
        const r = (m) => rnd(s * 3 + i, k * 5 + m, 966)
        const off = start0 + (i === 0 ? 0.5 * r(1) : 1.1 + 5.4 * r(1))
        const t = s + r(2)
        const { a } = route(t)
        const over = -k * (1.2 + 2.6 * r(3)) * (high ? 0.3 : off < 3 ? 1 : 0.6)
        const foot = foothold(t, k, off, fine)
        culmOf(i === 1 ? light(b) : b, foot, { seed: s * 11 + i * 3 + k, thick: 0.042 + 0.034 * r(4), high: 12 + 5 * r(5), bend: [Math.cos(a) * over + (r(6) - 0.5) * 1.6, Math.sin(a) * over + (r(7) - 0.5) * 1.6], tint: 0.82 + 0.3 * r(8) }, fine)
      }
    }
    if (s % 2 === 0) yield
  }
  // Further in the culms stand like a wall: painted, in several rows.
  for (let s = Math.floor(Math.max(start, 862) / 6) * 6; s < Math.min(start + 40, 1284); s += 6) {
    if (s < start || (s >= 1120 && s < 1160)) continue
    for (const k of [-1, 1])
      for (const [j, n] of [7.2, 10.5, 15].entries()) {
        const r = (m) => rnd(s + j * 50, k * 3 + m, 967)
        const t = s + 3 * r(1)
        const { a } = route(t)
        const shade = [0.8, 0.6, 0.46][j] * (0.9 + 0.2 * r(2))
        card(b, foothold(t, k, n + 1.6 * r(3), fine), 12.5 + 3.5 * r(4), a + Math.PI / 2 + (r(5) - 0.5) * 0.9, 'bamboo', [shade, shade, shade * 0.86], [shade * 0.5, shade * 0.5, shade * 0.4])
      }
  }
}

// ------------------------------------------------------------- undergrowth

const ferny = (s) => (s < 16 ? 0 : s < 60 ? 0.1 : s < 860 ? 0.8 : s < 1282 ? 0.55 : s < 1386 ? 0.03 : s < 1460 ? 0.5 : s < 1612 ? 0 : s < 1740 ? 0.7 : s < 3012 ? 0 : 0.5)
export function under(tufts, start) {
  for (let s = start; s < start + 40; s++) {
    if (gapAt(s) && gapAt(s).lip === 1562) continue
    const lot = ferny(s)
    if (!lot) continue
    for (const k of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const r = (n) => rnd(s * 7 + i, k * 3 + n, 968)
        if (r(1) > lot) continue
        // The last ones grow far back among the trunks.
        const n = i < 4 ? 0.34 + 6 * r(2) ** 1.7 : 5 + 15 * r(2)
        if (i > 3 && (s < 60 || s > 1282)) continue
        if (gapAt(s) && n < 1.4) continue
        // None of them in the middle of a brook.
        if (gullies.some((g) => Math.abs(s + r(3) - bent(g, k * (route(s).w + n))) < 1.5)) continue
        const p = foothold(s + r(3), k, n)
        const tone = 0.75 + 0.5 * r(4)
        const kind = s > 3000 ? 'susuki' : s > 860 && s < 1282 ? (r(5) < 0.72 ? 'sasa' : 'fern') : r(5) < 0.56 ? 'fern' : 'sasa'
        const tint = { fern: hue(r(6) > 0.72 ? 0xb07a2e : 0x55752c, tone), sasa: hue(0x5d7d38, tone), susuki: hue(0xb0a06a, tone * 0.8) }[kind]
        tufts[kind].add(p, { fern: 0.42, sasa: 0.62, susuki: 0.85 }[kind] * (0.7 + 0.6 * r(7)) * (i < 4 ? 1 : 1.7), tint, r(8) * 6.28)
      }
  }
}
// Ferns and dwarf bamboo hang over the cascade beside the plank bridge.
export function overhang(tufts, start) {
  const valley = gullies.find(({ mid }) => mid === 1140)
  for (let i = 0; i < 70; i++) {
    const r = (n) => rnd(i, n, 972)
    const x = -29 + (20 * (i + r(1))) / 70
    const s = bent(valley, x) + (i % 2 ? 1 : -1) * (1.35 + 1.5 * r(2) ** 1.5)
    if (s < start || s >= start + 40) continue
    const fern = r(3) < 0.7
    const tone = 0.7 + 0.5 * r(4)
    tufts[fern ? 'fern' : 'sasa'].add(surface(s, -1, -x - route(s).w), (fern ? 0.75 : 0.95) * (0.8 + 0.6 * r(5)), hue(fern ? (r(6) > 0.8 ? 0xb07a2e : 0x55752c) : 0x5d7d38, tone), r(7) * 6.28)
  }
}
// Red leaves on the stones and in the moss, most of them where maples stand.
const leafy = (s) => (s < 16 ? 0.2 : s < 60 ? 0.7 : s < 860 ? 0.8 : s < 1282 ? 0.16 : s < 1386 ? 0.55 : s < 1562 ? 0.3 : s < 1740 ? 1.6 : s < 2060 ? 0.5 : s < 2250 ? 0.25 : s < 2690 ? 0.1 : s < 3012 ? 0.06 : 0.5)
export function* fallen(b, start) {
  for (let s = start; s < Math.min(start + 40, 3150); s++) {
    if (gapAt(s)) continue
    const count = Math.round(leafy(s) * 9 * (0.6 + 0.8 * rnd(s, 2, 969)))
    const { w } = route(s)
    for (let i = 0; i < count; i++) {
      const r = (n) => rnd(s * 5 + i, n, 970)
      // The wind sweeps them to the edges.
      const u = (r(1) < 0.5 ? -1 : 1) * r(2) ** 0.45
      const x = u * (w + (wood(s) ? -0.1 : 1.2))
      const t = s + r(3)
      const p = Math.abs(x) < w ? kyoto.point(t, x) : beside(t, Math.sign(x), Math.abs(x) - w)
      litter(b, p, s * 9 + i)
    }
    // Under the bamboo lie its own narrow leaves, the colour of straw.
    if (s > 872 && s < 1278 && !wood(s))
      for (let i = 0; i < 16; i++) {
        const r = (n) => rnd(s * 17 + i, n, 971)
        const x = (r(1) * 2 - 1) * (w + 1)
        const t = s + r(2)
        const [px, py, pz] = Math.abs(x) < w ? kyoto.point(t, x) : beside(t, Math.sign(x), Math.abs(x) - w)
        const a = r(3) * 6.283,
          long = 0.05 + 0.045 * r(4)
        const [c, q] = [Math.cos(a) * long, Math.sin(a) * long]
        const h = py + 0.012
        b.solid.face([px - c, h, pz - q], [px + q * 0.17, h, pz - c * 0.17], [px + c, h + 0.006, pz + q], [px - q * 0.17, h, pz + c * 0.17], hue(r(5) < 0.6 ? 0xc9b268 : r(5) < 0.85 ? 0x9a8a4a : 0x7f9145, 0.7 + 0.5 * r(6)))
      }
    if (s % 6 === 0) yield
  }
}
// Clipped azaleas: before the right wall of the temple garden, where the evening sun stands
// above them, together with a trained pine and two lanterns; and under the stage, with
// boulders beside the way down and on the steep bank right below the landing.
const pines = [
  [1304, 1, 11.4, 3.1, -1.2],
  [1329, 1, 9.6, 3.7, 1.5],
  [1366, 1, 12.2, 3, -1],
]
export function* azaleas(b, start, fine) {
  for (let s = Math.max(start, 1291); s < Math.min(start + 40, 1382); s++) {
    const r = (n) => rnd(s, n, 975)
    for (const [n, size, every] of [
      [15.8, 0.92, 2],
      [14.1, 0.62, 3],
    ])
      if (s % every === 0 && r(n) > 0.14) shrub(light(b), foothold(s + 0.8 * r(n + 1), 1, n + 0.7 * r(n + 2), fine), size * (0.72 + 0.5 * r(n + 3)), s * 3 + every, fine, r(n + 4) < 0.24 ? 'red' : 'green', 0.92 + 0.3 * r(n + 5))
    const tree = pines.find(([at]) => at === s)
    if (tree) {
      const [, k, n, size, lean] = tree
      const { a } = route(s)
      pine(light(b), foothold(s, k, n, fine), size, s, [Math.cos(a) * lean, Math.sin(a) * lean], fine)
    }
    if (s === 1314 || s === 1347) toro(b, foothold(s, 1, 5.4, fine), route(s).a, 1.5, fine)
    if (s % 6 === 0) yield
  }
  const land = route(1612).y
  for (let s = Math.max(start, 1598); s < Math.min(start + 40, 1612); s += 1.9)
    for (let u = -14; u <= 14; u += 2.1) {
      const i = Math.round(s * 31 + u * 17)
      const r = (n) => rnd(i, n, 972)
      const t = s + 1.6 * r(1),
        x = u + 1.7 * (r(2) - 0.5)
      if (t > 1611.3 || r(3) < 0.1) continue
      const n = Math.abs(x) - route(t).w
      const foot = n > 0 ? beside(t, Math.sign(x), n) : [...kyoto.point(t, x)]
      if (n <= 0) foot[1] = bed(t)
      // Nobody who comes flying shall take them for the ground.
      const room = land - 0.5 - foot[1]
      const size = Math.min(1.7 + 1.9 * r(4), room / 1.12)
      if (size > 1.15) maple(light(b), foot, { seed: i, size, kind: r(8) < 0.6 ? 'crimson' : r(8) < 0.86 ? 'orange' : 'gold', tint: 0.84 + 0.3 * r(9), trunk: false, dense: fine ? 0.5 : 0.4, bare: 0.12 }, true)
      else if (room > 0.35) shrub(light(b), foot, Math.min(0.75, room / 1.1), i, fine, 'red', 0.86 + 0.3 * r(9))
      if (Math.round(u * 10) % 4 === 0) yield
    }
  for (let s = Math.max(start, 1617); s < Math.min(start + 40, 1737); s += 5)
    for (const k of [-1, 1]) {
      const r = (n) => rnd(s, k * 9 + n, 973)
      if (r(1) < (k > 0 ? 0.12 : 0.4)) continue
      const middle = 1.7 + (k > 0 ? 7.5 : 3.4) * r(2)
      const count = 2 + Math.floor(3 * r(3))
      for (let i = 0; i < count; i++) {
        const q = (n) => rnd(s * 3 + i, k * 5 + n, 974)
        const size = 0.42 + 0.55 * q(1)
        const n = Math.max(size + 0.75, middle + (q(2) - 0.5) * 3.2)
        shrub(light(b), foothold(s + 3.6 * q(3), k, n, fine), size, s * 7 + i + k, fine, q(4) < 0.22 ? 'red' : 'green', 0.9 + 0.3 * q(5))
      }
      if (r(4) > 0.45) boulder(b, s + 4 * r(5), k, Math.max(0.7, middle - 1.4), 0.34 + 0.4 * r(6), s + k, fine)
      yield
    }
  for (const s of [1624, 1652, 1680, 1708])
    for (const k of [-1, 1]) if (s >= start && s < start + 40) toro(b, foothold(s, k, 1.05, fine), route(s).a, 1.35, fine)
}
