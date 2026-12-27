import { hue, lerp, up } from './kit.js'
import { bead, bulb, globe } from './newyork-parts.js'
import { shine } from './newyork-light.js'
import { amberLight, blueLight, bulbLight, bulbs, crowds, iron, mark, markLamps, people, pine, planks, redLight, sweep } from './newyork-lane.js'
import { bridgeLamps, frame, harbourRed, railing, swing } from './newyork-bridge.js'
import { beside, edge, finishLine, point, route, site, waterLevel } from './newyork-plan.js'
import { strip } from './newyork-signs.js'
import { rnd } from './utils.js'

// The way down to the water: a steel viaduct, the open drawbridge, the raised leaf
// on the far side and the long pier to the finish.
const ramp = [2726, 2856],
  leaf = [2904, 2968],
  pier = [2968, 3108]
// Lamp posts stand before and behind the trusses.
const posts = [2732, 2840, 2852]
const lanterns = []
for (let s = 2970; s < 3100; s += 7) lanterns.push(s)
const portal = 2846

export function harbourLamps() {
  bridgeLamps()
  for (const s of posts) for (const k of [-1, 1]) shine(edge(s, k, 0, 3.2), 'sodium', 7, 11, 0.9)
  shine(point(portal, 0, 5), 'bulb', 9, 12, 1.2)
  for (const s of [2849, 2855]) for (const k of [-1, 1]) shine(edge(s, k, -0.1, 1), 'red', 1.8, 6, 0.7)
  for (let s = 2908; s < 2966; s += 9) for (const k of [-1, 1]) shine(edge(s, k, -0.3, 3), 'white', 9, 12, 1)
  for (const s of lanterns) for (const k of [-1, 1]) shine(edge(s, k, 0, 1.75), 'bulb', 3.4, 8, 0.7)
  for (const s of [3060, 3068, 3076]) shine(point(s, 0, 4.6), 'bulb', 10, 13, 1.2)
  markLamps(2728, 2854, 1, 0.06, 4, 0.3)
  markLamps(2906, 2966, 1, 0.06, 4, 0.3)
}

// ------------------------------------------------------------------ viaduct

const rails = (b, from, to, fine) => {
  for (const k of [-1, 1]) railing(b, from, to, k, { fine })
}
function viaduct(b, from, to, fine) {
  planks(b, from, to, { fine, tint: 0x9a8264, wide: 0.3, rim: 0.02 })
  rails(b, from, to, fine)
  swing(b, from, to, fine)
  for (const s of posts) if (s >= from && s < to)
    for (const k of [-1, 1]) {
      const p = edge(s, k, 0.3, 0)
      b.gloss.tube([p, up(p, 3.3)], 0.045, hue(0x2f3d3a), fine ? 6 : 3)
      bulb(b.glow, up(p, 3.36), 0.12, [1, 0.72, 0.38], fine)
    }
  if (portal >= from && portal < to) {
    // The last frame carries the red lamps of the drawbridge.
    const high = 6.2,
      n = 0.5
    frame(b, portal, high, fine, { n })
    const [l, r] = [edge(portal, -1, n, high + 0.14), edge(portal, 1, n, high + 0.14)]
    for (let i = 0; i < 7; i++) globe(b.glow, ...lerp(l, r, i / 6), 0.13, redLight)
  }
  // Trestles down to the docks and the water.
  for (let s = Math.ceil(from / 26) * 26; s < Math.min(to, 2852); s += 26) {
    const y = route(s).y - 2
    const foot = waterLevel - 1
    const c = hue(harbourRed, 0.6)
    const l = edge(s, -1, 0.1),
      r = edge(s, 1, 0.1)
    const spread = (p, q, h) => {
      const d = (y - h) * 0.1
      const m = Math.hypot(p[0] - q[0], p[2] - q[2])
      return [p[0] + ((p[0] - q[0]) / m) * d, h, p[2] + ((p[2] - q[2]) / m) * d]
    }
    b.solid.tube([spread(l, r, y), spread(l, r, foot)], 0.42, c, 4)
    b.solid.tube([spread(r, l, y), spread(r, l, foot)], 0.42, c, 4)
    const n = Math.max(1, Math.round((y - foot) / 11))
    for (let i = 0; i < n; i++) {
      const [h0, h1] = [i, i + 1].map((v) => y + ((foot - y) * v) / n)
      b.solid.tube([spread(l, r, h0), spread(r, l, h1)], 0.14, c, 3)
      b.solid.tube([spread(r, l, h0), spread(l, r, h1)], 0.14, c, 3)
      b.solid.tube([spread(l, r, h1), spread(r, l, h1)], 0.2, c, 3)
    }
  }
}
function lipBoards(b, fine) {
  const { v0, v1 } = strip('chevrons')
  for (const k of [-1, 1])
    for (let s = 2838; s < 2855.5; s += 3) {
      const t = Math.min(s + 3, 2855.8)
      const [p, q] = k < 0 ? [edge(s, k, -0.012, 0.12), edge(t, k, -0.012, 0.12)] : [edge(t, k, -0.012, 0.12), edge(s, k, -0.012, 0.12)]
      const [u0, u1] = k < 0 ? [0, 0.625] : [0.625, 0]
      b.print.face(p, q, up(q, 0.6), up(p, 0.6), [1, 1, 1], u0, v0, u1, v1)
      if (fine) bead(b.glow, ...edge(t - 0.2, k, 0.1, 0.94), 0.09, redLight)
    }
  // The broken edge of the roadway, girders cut off in mid-air.
  const w = route(2855.99).w
  const f = beside(2855.99, 1, -w)
  b.gloss.block(f(0, -0.62, 0.08), [w * 2 + 0.4, 0.6, 0.18], route(2855).a, hue(0xc23a22))
  for (let i = -2; i <= 2; i++) b.gloss.block(f(i * w * 0.45, -2.6, -1), [0.18, 1.7, 2.2], route(2855).a, hue(harbourRed, 0.8))
}

// ----------------------------------------------------------------- far leaf

function raised(b, from, to, fine) {
  planks(b, from, to, { fine, tint: 0xa88c68, wide: 0.3, rim: 0.02 })
  rails(b, from, to, fine)
  const c = hue(harbourRed, 0.8)
  // Ribs below the leaf, seen while flying towards it.
  for (let s = Math.ceil(from / 4) * 4; s < to; s += 4) {
    const w = route(s).w
    b.gloss.block(point(s, 0, -1.6), [w * 2, 1.4, 0.2], route(s).a, c)
  }
  for (let s = 2908; s < 2966; s += 9) if (s >= from && s < to)
    for (const k of [-1, 1]) {
      const p = edge(s, k, 0.2, 0)
      b.gloss.tube([p, up(p, 3.1)], 0.045, hue(0x2f3d3a), fine ? 6 : 3)
      bulb(b.glow, up(p, 3.16), 0.13, [0.95, 0.97, 1], fine)
    }
  // White lines and arrows for the landing.
  if (fine) for (let s = Math.ceil(from / 3) * 3; s < to - 1; s += 3)
    for (const k of [-1, 1]) {
      const p = (d, x) => point(d, k * (route(d).w - x), 0.012)
      const q = [p(s, 0.34), p(s, 0.2), p(s + 2, 0.2), p(s + 2, 0.34)]
      b.solid.face(...(k > 0 ? q : [q[1], q[0], q[3], q[2]]), hue(0xe9e2d0, 0.7))
    }
  if (from <= 2904.1) {
    const w = route(2904.01).w
    const f = beside(2904.01, 1, -w)
    b.gloss.block(f(0, -0.62, 0.02), [w * 2 + 0.3, 0.58, 0.16], route(2905).a, hue(0xd8d2c0))
    for (let i = 0; i <= 8; i++) bead(b.glow, ...f(-w + (i * w) / 4, -0.34, -0.12), 0.11, i % 2 ? redLight : [1, 0.95, 0.85])
  }
}
// Houses of the bridge keepers left and right of the hinge.
function keepers(b, fine) {
  for (const k of [-1, 1]) {
    const f = beside(2970, k, 3.4)
    const a = route(2970).a
    const y = route(2970).y - waterLevel
    b.stone.block(f(0, -y - 1, 0), [6, y + 1.2, 8], a, hue(0xa39a88), 2.6)
    b.brick.block(f(0, 0.2, 0), [4.4, 7.5, 5], a, hue(0xc08a74), 1.05)
    for (const [h, n] of [[1.5, 0], [4.6, 1]])
      for (const j of [-1.3, 1.3]) {
        const g = (i, hh, jj) => f(i, hh, jj)
        const x = -k * 2.22
        const q = [g(x, h, j - 0.7), g(x, h, j + 0.7)]
        const [p, r] = k > 0 ? [q[1], q[0]] : [q[0], q[1]]
        b.panes.face(p, r, up(r, 1.7), up(p, 1.7), [2, 2, 2], 3.7 * (3 + n) + 1, 0.8, 3.7 * (3 + n) + 2.4, 2.5)
        const z = [g(-1.3 + (j > 0 ? 1.6 : 0), h, -2.52), g(-0.1 + (j > 0 ? 1.6 : 0), h, -2.52)]
        b.panes.face(z[0], z[1], up(z[1], 1.7), up(z[0], 1.7), [2, 2, 2], 3.7 * (6 + n) + 1, 0.8, 3.7 * (6 + n) + 2.2, 2.5)
      }
    const top = (i, j) => f(i * 2.7, 7.7, j * 3)
    const peak = f(0, 10.6, 0)
    for (const [i, j, u, v] of [
      [-1, -1, 1, -1],
      [1, -1, 1, 1],
      [1, 1, -1, 1],
      [-1, 1, -1, -1],
    ]) b.solid.face(top(i, j), top(u, v), peak, peak, hue(0x5f8f80, 0.7))
    globe(b.glow, ...up(peak, 0.35), 0.3, k < 0 ? redLight : [0.2, 1, 0.5])
    if (!fine) continue
    b.gloss.block(f(0, 0.2, 0), [6, 0.12, 8], a, hue(0x8d877a))
  }
}

// --------------------------------------------------------------------- pier

function boat(b, f, seed, fine, turn) {
  // A small working boat: hull, wheelhouse, mast with lamps.
  const c = hue([0x24465c, 0x7a2c22, 0x2e5a44, 0xd9d2c0][seed % 4], 0.9)
  const long = 7.5 + 2 * rnd(seed, 1)
  const rows = [-0.5, -0.3, 0, 0.3, 0.44, 0.5].map((j) => {
    const w = 1.35 * (1 - Math.max(0, (j - 0.12) / 0.4) ** 2) * (j < -0.4 ? 0.86 : 1)
    const lift = j > 0.2 ? (j - 0.2) * 1.8 : 0
    return [-1, -0.86, 0, 0.86, 1].map((x, i) => f(x * w, [0.75 + lift, 0.1, -0.3, 0.1, 0.75 + lift][i], j * long))
  })
  b.gloss.sheet(rows, (i, j) => [j === 2 ? hue(0x6b1f18) : c, 0, 0])
  const deckRow = (r) => [r[0], r[4]].map((p) => up(p, -0.2))
  for (let i = 0; i + 1 < rows.length; i++) {
    const [p, q] = deckRow(rows[i]),
      [r, o] = deckRow(rows[i + 1])
    b.timber.face(p, q, o, r, hue(pine, 0.6))
  }
  b.solid.block(f(0, 0.5, -long * 0.12), [1.5, 1.75, 2.1], turn, hue(0xe4dcc8, 0.9))
  b.solid.block(f(0, 2.25, -long * 0.12), [1.8, 0.1, 2.5], turn, hue(0x7a2c22))
  for (const k of [-1, 1]) {
    const x = k * 0.76
    const q = [f(x, 1.35, -long * 0.12 - 0.75), f(x, 1.35, -long * 0.12 + 0.75)]
    const [p, r] = k > 0 ? [q[1], q[0]] : [q[0], q[1]]
    b.glow.face(r, p, up(p, 0.55), up(r, 0.55), [1, 0.72, 0.36])
  }
  b.solid.tube([f(0, 2.3, -long * 0.12), f(0, 4.6, -long * 0.12)], 0.045, hue(iron), 5)
  bead(b.glow, ...f(0, 4.7, -long * 0.12), 0.13, bulbLight)
  bead(b.glow, ...f(-0.9, 1.4, long * 0.2), 0.09, redLight)
  bead(b.glow, ...f(0.9, 1.4, long * 0.2), 0.09, [0.2, 1, 0.5])
  if (fine) {
    bulbs(b, f(0, 4.5, -long * 0.12), f(0, 1.6, long * 0.47), { dip: 0.25, gap: 0.45, fine, r: 0.04 })
    bulbs(b, f(0, 4.5, -long * 0.12), f(0, 1.2, -long * 0.48), { dip: 0.2, gap: 0.45, fine, r: 0.04 })
  }
}
// An old schooner at its moorings: a long hull, two masts, strings of bulbs from
// the bowsprit over the mastheads to the stern.
function schooner(b, f, seed, fine, turn) {
  const long = 24
  const c = hue([0x1d2a33, 0x3a1f1a][seed % 2])
  const rows = [-0.5, -0.44, -0.25, 0, 0.25, 0.42, 0.5].map((j, i) => {
    const w = [1.7, 2.3, 2.8, 2.9, 2.3, 1, 0.08][i]
    const lift = [0.7, 0.4, 0.1, 0, 0.2, 0.7, 1][i]
    return [-1, -0.9, 0, 0.9, 1].map((x, n) => f(x * w, [1.9 + lift, 0.2, -0.6, 0.2, 1.9 + lift][n], j * long))
  })
  b.gloss.sheet(rows, () => [c, 0, 0])
  for (const n of [0, 4]) b.solid.tube(rows.map((r) => up(r[n], 0.05)), 0.09, hue(0xd9c9a4, 0.8), 4)
  for (let i = 0; i + 1 < rows.length; i++) b.timber.face(up(rows[i][0], -0.35), up(rows[i][4], -0.35), up(rows[i + 1][4], -0.35), up(rows[i + 1][0], -0.35), hue(pine, 0.6), 0, 0, 2, 2)
  const wood = hue(0xa57c4e, 0.9)
  const heads = [f(0, 17.5, long * 0.16), f(0, 19, -long * 0.13)]
  b.solid.tube([f(0, 2.4, long * 0.46), f(0, 4.4, long * 0.74)], [0.16, 0.07], wood, 6)
  for (const [i, j] of [
    [0, 0.16],
    [1, -0.13],
  ]) {
    b.solid.tube([f(0, 1.5, long * j), heads[i]], [0.2, 0.09], wood, 7)
    // Furled sails on boom and gaff.
    b.solid.tube([f(0, 3.6, long * j - 0.3), f(0, 3.9, long * j - 4), f(0, 3.7, long * j - 7.2)], [0.24, 0.34, 0.16], hue(0xe2d6ba, 0.85), 7)
    b.solid.tube([f(0, 9.2, long * j - 0.2), f(0, 10.8, long * j - 3.8)], 0.08, wood, 5)
    if (fine) for (const k of [-1, 1]) for (const d of [-1.1, 0.9]) b.solid.tube([f(k * 2.6, 2.2, long * j + d), up(heads[i], -3)], 0.018, hue(iron), 3)
  }
  const wire = { gap: 0.62, fine, r: 0.055 }
  bulbs(b, f(0, 4.4, long * 0.74), heads[0], { dip: 0.7, ...wire })
  bulbs(b, heads[0], heads[1], { dip: 0.8, ...wire })
  bulbs(b, heads[1], f(0, 3.4, -long * 0.5), { dip: 0.8, ...wire })
  for (const h of heads) bead(b.glow, ...up(h, 0.25), 0.16, [1, 0.92, 0.76])
  b.solid.block(f(0, 1.6, -long * 0.33), [2.2, 1.2, 3.4], turn, hue(0xd9c9a4, 0.7))
  for (const k of [-1, 1]) for (const j of [-1, 0, 1]) bead(b.glow, ...f(k * 1.13, 2.3, -long * 0.33 + j), 0.13, [1, 0.74, 0.4])
}
function pierDeck(b, from, to, fine) {
  planks(b, from, to, { fine, tint: 0xa48a68, wide: 0.22, rim: 0.02 })
  for (const k of [-1, 1]) {
    // A bulwark of tarred beams at the edge, posts and lanterns behind it.
    sweep(b.timber, from, to, k, [
      [0, -0.5],
      [0, 0.46],
      [0.24, 0.46],
      [0.24, -0.6],
    ], { stride: fine ? 1.6 : 7, tint: hue(pine, 0.62), scale: 1.6 })
    sweep(b.glow, from, to, k, [
      [-0.012, 0.34],
      [-0.012, 0.385],
    ], { stride: fine ? 1.6 : 7, tint: k < 0 ? amberLight : blueLight })
    // Boards beside the lane for those who stand and watch.
    sweep(b.timber, from, to, k, [
      [0.24, 0.02],
      [2.7, 0.02],
      [2.7, -0.5],
    ], { stride: fine ? 1.6 : 7, tint: hue(pine, 0.5), scale: 1.6 })
    for (let s = Math.ceil(from / 3.5) * 3.5; s < to; s += 3.5) {
      const p = edge(s, k, 2.55, 0.02)
      const top = 0.9 + 0.25 * rnd(Math.round(s * 2), k)
      b.timber.block([p[0], waterLevel - 2, p[2]], [0.34, p[1] + top - waterLevel + 2, 0.34], route(s).a, hue(pine, 0.4), 1.6)
      if (fine && s + 3.5 < to + 3) {
        const q = edge(s + 3.5, k, 2.55, 0.02)
        const e = up(p, 0.75),
          g = up(q, 0.75)
        b.solid.tube([e, up(lerp(e, g, 0.25), -0.16), up(lerp(e, g, 0.5), -0.22), up(lerp(e, g, 0.75), -0.16), g], 0.028, hue(0xb59a6c, 0.7), 4)
      }
    }
  }
  for (const s of lanterns) if (s >= from && s < to)
    for (const k of [-1, 1]) {
      const p = edge(s, k, 0.13, 0.46)
      b.timber.block(p, [0.16, 1.05, 0.16], route(s).a, hue(pine, 0.5), 1.6)
      b.gloss.block(up(p, 1.05), [0.24, 0.05, 0.24], route(s).a, hue(iron))
      b.glow.block(up(p, 1.1), [0.15, 0.26, 0.15], route(s).a, [0.8, 0.52, 0.24])
      if (fine) for (const i of [-1, 1]) for (const j of [-1, 1]) {
        const f = beside(s, k, 0.13)
        b.gloss.block(f(i * 0.09, 1.56, j * 0.09), [0.022, 0.28, 0.022], route(s).a, hue(iron))
      }
      b.gloss.block(up(p, 1.38), [0.28, 0.06, 0.28], route(s).a, hue(iron))
    }
}
function finish(b, fine) {
  // The finish: a tall frame of lights with the skyline behind it.
  const s = finishLine
  const { w, a } = route(s)
  const f = beside(s, 1, -w)
  const x = w + 0.35,
    high = 4.1
  for (const k of [-1, 1]) {
    b.gloss.block(f(k * x, -0.2, 0), [0.42, high + 1.9, 0.42], a, hue(0x1a1c1f))
    const strips = fine ? 24 : 8
    for (let i = 0; i < strips; i++) bead(b.glow, ...f(k * x, 0.2 + ((high + 1.4) * i) / strips, -0.25), fine ? 0.05 : 0.08, bulbLight)
    const q = [f(k * x - 0.13, 0.1, -0.222), f(k * x + 0.13, 0.1, -0.222)]
    b.glow.face(q[0], q[1], up(q[1], high + 1.2), up(q[0], high + 1.2), k < 0 ? [1, 0.5, 0.1] : [0.2, 0.5, 1])
  }
  const { v0, v1 } = strip('FINISH')
  for (const [z, back] of [
    [-0.24, false],
    [0.24, true],
  ]) {
    const [l, r] = back ? [f(x, high, z), f(-x, high, z)] : [f(-x, high, z), f(x, high, z)]
    b.print.face(l, r, up(r, 1.25), up(l, 1.25), [1.5, 1.45, 1.35], 0.2, v0, 0.8, v1)
  }
  b.gloss.block(f(0, high - 0.12, 0), [x * 2, 0.12, 0.5], a, hue(iron))
  b.gloss.block(f(0, high + 1.25, 0), [x * 2, 0.12, 0.5], a, hue(iron))
  const n = fine ? 26 : 10
  for (let i = 0; i <= n; i++) for (const h of [high - 0.06, high + 1.32]) bead(b.glow, ...f(-x + (2 * x * i) / n, h, -0.28), fine ? 0.055 : 0.08, bulbLight)
  // Chequers on the boards.
  const cols = 12
  const cell = (i, m) => point(s - 0.6 + 0.3 * m, w * ((2 * i) / cols - 1), 0.014)
  if (fine) for (let i = 0; i < cols; i++) for (let m = 0; m < 4; m++) b.solid.face(cell(i, m), cell(i + 1, m), cell(i + 1, m + 1), cell(i, m + 1), hue((i + m) % 2 ? 0xf4ecd8 : 0x141516, 0.95))
}
function pierHead(b, fine) {
  // The end of the pier: a platform with a lamp for the ships.
  const s = 3108
  const { w, a } = route(s)
  const f = beside(s, 1, -w)
  // Where the bike rolls out, the bulwarks meet in half a ring, and their lights as well.
  const parts = fine ? 12 : 6
  for (let i = 0; i < parts; i++) {
    const [t0, t1] = [i, i + 1].map((n) => (n / parts) * Math.PI)
    const p = (n, h, t) => f(-(w + n) * Math.cos(t), h, (w + n) * Math.sin(t))
    const wood = (...q) => b.timber.face(...q, hue(pine, 0.62), 0, 0, 0.3, 0.3)
    wood(p(0, -0.1, t0), p(0, -0.1, t1), p(0, 0.46, t1), p(0, 0.46, t0))
    wood(p(0, 0.46, t0), p(0, 0.46, t1), p(0.24, 0.46, t1), p(0.24, 0.46, t0))
    wood(p(0.24, -0.1, t1), p(0.24, -0.1, t0), p(0.24, 0.46, t0), p(0.24, 0.46, t1))
    const u = (i + 0.5) / parts
    const light = u < 0.5 ? lerp(amberLight, bulbLight, 2 * u) : lerp(bulbLight, blueLight, 2 * u - 1)
    b.glow.face(p(-0.012, 0.34, t0), p(-0.012, 0.34, t1), p(-0.012, 0.385, t1), p(-0.012, 0.385, t0), light)
  }
  b.timber.block(f(0, -0.6, 6), [15, 0.6, 14], a, hue(pine, 0.55), 1.6)
  for (const [i, j] of [[-7, -0.5], [7, -0.5], [-7, 12.5], [7, 12.5], [0, 12.5]]) b.timber.block([f(i, 0, j)[0], waterLevel - 2, f(i, 0, j)[2]], [0.45, f(0, 0, 0)[1] - waterLevel + 3, 0.45], a, hue(pine, 0.4), 1.6)
  const p = f(4.6, 0, 9)
  b.solid.tube([p, up(p, 3.5), up(p, 6)], [0.9, 0.7, 0.6], hue(0xe9e2d2), 12)
  b.solid.tube([up(p, 1.6), up(p, 2.9)], [0.815, 0.745], hue(0xc23a22), 12)
  b.gloss.tube([up(p, 6), up(p, 6.1)], 0.95, hue(iron), 12)
  globe(b.glow, ...up(p, 6.7), 0.5, [1, 0.9, 0.66])
  b.gloss.tube([up(p, 7.1), up(p, 7.7)], [0.8, 0.05], hue(0x7a2c22), 12)
  const rail = [f(-7, 0.9, -0.5), f(-7, 0.9, 12.5), f(7, 0.9, 12.5), f(7, 0.9, -0.5)]
  for (let i = 0; i + 1 < rail.length; i++) bulbs(b, up(rail[i], 1.4), up(rail[i + 1], 1.4), { dip: 0.3, gap: 0.5, fine })
  for (const h of [0, 0.45]) b.gloss.tube(rail.map((q) => up(q, h)), 0.04, hue(0x2f3d3a), 5)
}

export function* harbour(b, start, end, fine) {
  const inside = (s) => s >= start && s < end
  const within = (a, c, draw) => {
    const [p, q] = [Math.max(start, a), Math.min(end, c)]
    if (q - p > 0.01) draw(p, q)
  }
  within(...ramp, (p, q) => viaduct(b, p, q, fine))
  if (inside(2850)) lipBoards(b, fine)
  yield
  within(2728, 2854, (p, q) => mark(b, p, q, 1.01, 0.06, 4, fine))
  within(...leaf, (p, q) => raised(b, p, q, fine))
  within(2906, 2966, (p, q) => mark(b, p, q, 1.01, 0.06, 4, fine))
  yield
  if (inside(2970)) keepers(b, fine)
  within(...pier, (p, q) => pierDeck(b, p, q, fine))
  yield
  for (const [i, s] of [2990, 3004, 3021, 3036, 3052, 3082, 3096].entries())
    if (inside(s))
      for (const k of [-1, 1]) {
        if (rnd(i, k, 17) < 0.2 || (k < 0 ? [2990, 3004, 3052] : [3021, 3036, 3082, 3096]).includes(s)) continue
        const p = edge(s + 2 * rnd(i, k), k, 4.9)
        p[1] = waterLevel
        const turn = route(s).a + (rnd(i, k, 3) - 0.5) * 0.2 + (rnd(i, k, 4) < 0.5 ? Math.PI : 0)
        boat(b, site(p, turn), i * 2 + (k > 0 ? 1 : 0), fine, turn)
        if (fine) b.solid.tube([edge(s, k, 2.55, 0.6), up(p, 0.9)], 0.02, hue(0xb59a6c, 0.7), 3)
      }
  for (const [i, [s, k]] of [
    [2996, -1],
    [3026, 1],
    [3058, -1],
    [3090, 1],
  ].entries())
    if (inside(s)) {
      const p = edge(s, k, 10.4)
      p[1] = waterLevel
      const turn = route(s).a + (i % 2 ? Math.PI : 0) + 0.03
      schooner(b, site(p, turn), i, fine, turn)
      yield
    }
  within(2976, 3024, (p, q) => {
    for (const k of [-1, 1]) crowds(b, p, q, k, 0.45, { fine, rows: 1, thin: 0.55, h: 0.02, turn: 0.62 })
  })
  within(3024, 3104, (p, q) => {
    for (const k of [-1, 1]) crowds(b, p, q, k, 0.42, { fine, rows: 2, thin: 0.08, h: 0.02, turn: 0.62 })
  })
  // Where the bike stands at last two cards are missing: a man behind the gap would end in a
  // straight cut, and the card in front of it keeps the elbow of somebody who is not there.
  // So the whole man stands before that elbow and two women before the cut. He is a little
  // lower than the others, because above his fist are the numbers of the results.
  if (fine && inside(3097)) {
    people(b, edge(3097.31, 1, 0.42, -0.04), edge(3096.605, 1, 0.52, -0.04), () => 0, 0.98, 0, [0.2917, 0.4226])
    people(b, edge(3097.84, 1, 0.76, 0.1), edge(3097.49, 1, 0.95, 0.1), () => 0, 1, 0, [0.8261, 0.8986])
  }
  for (let s = 3032; s < 3106; s += 9) if (inside(s)) {
    const [l, r] = [edge(s, -1, 2.55, 0.02), edge(s, 1, 2.55, 0.02)]
    for (const p of [l, r]) b.solid.tube([p, up(p, 4.9)], 0.05, hue(iron), fine ? 5 : 3)
    bulbs(b, up(l, 4.8), up(r, 4.8), { dip: 0.55, gap: 0.4, fine, r: 0.05 })
  }
  yield
  if (inside(finishLine)) finish(b, fine)
  if (inside(3100)) pierHead(b, fine)
}
