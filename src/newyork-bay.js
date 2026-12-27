import { add, hue, lerp, up } from './kit.js'
import { bead } from './newyork-parts.js'
import { flood } from './newyork-light.js'
import { bronze, bulbLight, sweep } from './newyork-lane.js'
import { beside, edge, route } from './newyork-plan.js'
import { rnd } from './utils.js'

// The masonry of the tower at the start: fluted piers in floodlight, windows and
// bronze between them, and the parapet on the open side.
export const lime = 0xf6eddc
export const bay = 4.2
const pier = 1.3
const brass = 0x9a7440
const storeys = { sill: 1.42, window: 2.36, panel: 1.2 }

// Upright strips of wall between places on the lane. `line` lists [s, n] from the
// left to the right as the rider passes, `rows` the heights from the foot up. The
// first row reaches down to the ledge of the plinth, however steep the terrace is.
function strips(kit, line, rows, tint, { scale = 2.6, side = -1, shade = () => 1, down = true } = {}) {
  for (let j = 0; j + 1 < line.length; j++) {
    const [p, q] = [line[j], line[j + 1]].map(([s, n]) => edge(s, side, n))
    const long = Math.hypot(q[0] - p[0], q[2] - p[2])
    if (long < 0.002) continue
    const n = [-(q[2] - p[2]) / long, 0, (q[0] - p[0]) / long]
    const c = tint.map((v) => v * shade(j))
    const first = kit.pos.length / 3
    const foot = [p, q].map((e) => (down ? Math.min(rows[0], e[1] + 0.88) : rows[0]))
    for (const [i, y] of rows.entries()) {
      const [a, b] = i ? [y, y] : foot
      kit.vertex([p[0], a, p[2]], n, c, line[j][0] / scale, a / scale)
      kit.vertex([q[0], b, q[2]], n, c, line[j][0] / scale + long / scale, b / scale)
    }
    for (let i = 0; i + 1 < rows.length; i++) {
      const o = first + i * 2
      kit.index.push(o, o + 1, o + 3, o, o + 3, o + 2)
    }
  }
}

// How deep the flutes of a pier are cut, metre by metre.
const flutes = [
  [0, 0.05],
  [0.1, 0.05],
  [0.15, 0.17],
  [0.33, 0.17],
  [0.38, 0.05],
  [0.48, 0.05],
  [0.53, 0.17],
  [0.77, 0.17],
  [0.82, 0.05],
  [0.92, 0.05],
  [0.97, 0.17],
  [1.15, 0.17],
  [1.2, 0.05],
  [1.3, 0.05],
]
const relief = [1, 0.5, 0.62, 0.82]

// A fan of rays in bronze, the emblem of the house. `at(u, v, out)` finds a place
// on the panel: metres from the middle, above the foot and off the ground.
function fan(b, at, wide, high) {
  const kit = b.solid
  const c = hue(brass, 0.62),
    dark = hue(bronze, 0.8)
  kit.face(at(-wide / 2, 0, 0), at(wide / 2, 0, 0), at(wide / 2, high, 0), at(-wide / 2, high, 0), dark)
  const n = 9
  const rim = (t, k) => {
    const a = Math.PI * t
    const [x, y] = [-Math.cos(a), Math.sin(a)]
    const r = Math.min((wide * 0.47) / Math.max(Math.abs(x), 0.001), (high * 0.86) / Math.max(y, 0.001)) * k
    return [x * r, y * r + high * 0.04]
  }
  for (let i = 0; i < n; i++) {
    const k = i % 2 ? 0.86 : 1
    const [p, q, m] = [rim(i / n, k), rim((i + 1) / n, k), rim((i + 0.5) / n, k * 1.02)]
    const [o, l, r, top] = [at(0, high * 0.04, 0.05), at(...p, 0.012), at(...q, 0.012), at(...m, 0.09)]
    kit.face(o, top, l, l, c.map((v) => v * 0.7))
    kit.face(o, r, top, top, c)
    kit.face(l, top, r, r, dark)
  }
}

const crownOf = (s) => 13.4 + 1.6 * Math.round(Math.sin(Math.floor(s / 40) * 2.1))
export const awake = (i, storey) => i < 6 || rnd(i, storey, 6) < 0.68

// One bay of the tower. The bays stay level, so they step down with the terrace.
export function wallBay(b, s, last, fine) {
  const t = Math.min(s + bay, last)
  const i = Math.round(s / bay)
  const cut = s + pier
  const y = route(Math.max(0, (s + t) / 2)).y
  const top = y + crownOf(s)
  const stone = hue(lime, 0.94 + 0.12 * rnd(i, 3))
  const metal = hue(brass, 0.62)
  // Lamps on the ledge below throw their light up the piers. What lies between
  // them only gets the rest of it.
  const wash = (h) => 2.6 * Math.exp(-(h - y - 0.9) / 1.6) + 0.8 * Math.exp(-(h - y - 0.9) / 5.5) + 0.08
  const lit = (kit, k, draw) => {
    const first = kit.pos.length / 3
    draw()
    flood(kit, first, (h) => wash(Math.max(h, y + 0.9)) * k)
  }
  const rows = fine ? [0.93, 1.25, 1.8, 2.7, 4, 6, 9, crownOf(s)].map((h) => y + h) : [0.93, 2.4, 5.4, crownOf(s)].map((h) => y + h)
  lit(b.stone, 1, () => {
    if (fine) strips(b.stone, flutes.map(([d, n]) => [s + d, n]), rows, stone, { shade: (j) => relief[j % 4] })
    else strips(b.stone, [[s, 0.08], [cut, 0.08]], rows, stone)
  })
  // The returns of the pier, which frame the window.
  lit(b.stone, 0.4, () => {
    strips(b.stone, [[cut, 0.05], [cut + 0.01, 0.5]], rows, stone, { shade: () => 0.7 })
    strips(b.stone, [[t - 0.01, 0.5], [t, 0.05]], rows, stone, { shade: () => 0.55 })
  })
  const wide = t - cut
  if (wide > 1) {
    const [l, r] = [cut + 0.005, t - 0.005]
    const a = route(Math.max(0, (cut + t) / 2)).a
    const place = (n) => {
      const [p, q] = [edge(l, -1, n), edge(r, -1, n)]
      return (u, h, out = 0) => {
        const e = lerp(p, q, u / (r - l) + 0.5)
        const f = out ? add(e, [Math.cos(a), 0, Math.sin(a)], out) : e
        return [f[0], h, f[2]]
      }
    }
    const pane = place(0.46),
      frame = place(0.41),
      back = place(0.38)
    const half = wide / 2 - 0.01
    lit(b.stone, 0.24, () => strips(b.stone, [[l, 0.36], [r, 0.36]], [y + 0.93, y + storeys.sill - 0.1], stone))
    let foot = y + storeys.sill
    const first = b.gloss.pos.length / 3,
      sills = b.stone.pos.length / 3,
      fans = b.solid.pos.length / 3
    for (let storey = 0; foot + storeys.window < top - 0.4; storey++) {
      const head = foot + storeys.window,
        next = Math.min(head + storeys.panel, top)
      // Offices keep late hours in the top of the tower.
      const on = awake(i, storey)
      const u = (((i * 37) % 211) + storey * 7) * 3.7 + (3.7 - wide) / 2,
        v = (((i * 5 + storey * 3) % 13) + 13) % 13 * 3.4 + 0.5
      b.panes.face(pane(-half, foot), pane(half, foot), pane(half, head), pane(-half, head), on ? [2.3, 2.2, 2] : [0.35, 0.36, 0.4], u, v, u + wide, v + storeys.window)
      const bar = (u0, u1, h0, h1, c = metal, at = frame) => b.gloss.face(at(u0, h0), at(u1, h0), at(u1, h1), at(u0, h1), c)
      if (fine) {
        // Three lights of twelve small panes in bronze frames.
        for (const m of [-1, -1 / 3, 1 / 3, 1]) bar(m * half - 0.045, m * half + 0.045, foot, head)
        for (const m of [-2 / 3, 0, 2 / 3]) bar(m * half - 0.014, m * half + 0.014, foot, head, metal, place(0.44))
        for (const h of [0.25, 0.5, 0.75]) bar(-half, half, foot + storeys.window * h - 0.014, foot + storeys.window * h + 0.014, metal, place(0.44))
        bar(-half, half, foot, foot + 0.07)
        bar(-half, half, head - 0.07, head)
        fan(b, (d, h, out) => back(d, head + h, out), wide - 0.02, next - head)
        const sill = back(0, foot - 0.12)
        b.stone.block(sill, [0.4, 0.12, wide], a, stone)
      } else bar(-half, half, head, next, hue(bronze, 0.9), back)
      foot = next
    }
    if (foot < top) strips(b.stone, [[l, 0.36], [r, 0.36]], [foot, top], stone, { down: false })
    flood(b.gloss, first, (h) => wash(h) * 0.7)
    flood(b.solid, fans, (h) => wash(h) * 0.9 + 0.1)
    flood(b.stone, sills, (h) => wash(h) * 0.3)
  }
  if (fine) {
    const p = edge(s + pier / 2, -1, 0.0)
    b.gloss.block([p[0], y + 0.9, p[2]], [0.14, 0.12, 0.74], route(Math.max(0, s)).a, hue(bronze))
    const q = [edge(s + pier / 2 - 0.32, -1, 0.03), edge(s + pier / 2 + 0.32, -1, 0.03)]
    b.glow.face([q[0][0], y + 1.022, q[0][2]], [q[1][0], y + 1.022, q[1][2]], up(add(q[1], [0, 0, 0]), 0).map((v, k) => (k === 1 ? y + 1.03 : v)), [q[0][0], y + 1.03, q[0][2]], bulbLight)
  }
  // The first setback closes the bay: a band of stone and a coping.
  strips(b.stone, [[s, -0.12], [t, -0.12]], [top, top + 0.9], stone, { down: false })
  const level = (d, n, h) => {
    const p = edge(d, -1, n)
    return [p[0], h, p[2]]
  }
  b.stone.face(level(t, -0.12, top), level(s, -0.12, top), level(s, 0.2, top), level(t, 0.2, top), stone.map((v) => v * 0.6))
  b.roof.face(level(s, -0.12, top + 0.9), level(t, -0.12, top + 0.9), level(t, 7, top + 0.9), level(s, 7, top + 0.9), hue(0x6b675f), s / 3, 0, t / 3, 2)
  // Where the next bay lies lower, its neighbour shows a flank.
  b.stone.face(level(t, -0.12, y + 0.4), level(t, 7, y + 0.4), level(t, 7, top + 0.9), level(t, -0.12, top + 0.9), hue(lime, 0.4))
  return y
}

// The foot of the wall is the edge that the rider may touch: polished granite
// below a ledge of limestone.
export function plinth(b, from, to, fine) {
  const stride = fine ? 1.4 : 5
  // Dark granite at the foot, a line of brass, then the pale stone.
  sweep(b.stone, from, to, -1, [
    [0, -0.4],
    [0, 0.31],
  ], { stride, tint: hue(0xa58f86, 0.62), shade: (s) => 0.75 + 0.5 * rnd(Math.floor(s / 1.4), 5), over: false })
  sweep(b.gloss, from, to, -1, [
    [0, 0.3],
    [-0.014, 0.312],
    [-0.014, 0.345],
    [0, 0.357],
  ], { stride, tint: hue(0xf2b65c), over: false })
  sweep(b.stone, from, to, -1, [
    [0, 0.34],
    [0, 0.84],
    [0.06, 0.92],
    [0.52, 0.93],
  ], { stride, tint: hue(lime, 0.92), shade: (s, j) => (j === 1 ? 1.15 : 0.92 + 0.16 * rnd(Math.floor(s / 1.4), 9)), over: false })
}

const post = 2.8
// The open side: a low kerb with stepped piers, and between them a railing of
// bronze that lets the eye fall down to the streets. `ground` is what it stands on
// where that is not the lane.
export function parapet(b, from, to, k, wide, fine, ground = (s) => route(s).y) {
  if (to - from < 0.2) return
  const n = (d) => (k > 0 ? (s) => d + wide(s) : d)
  const lift = (s) => ground(s) - route(s).y
  const high = (line) => line.map(([d, h]) => [d, (s) => ground(s) + h])
  const stone = hue(lime, 0.9)
  const shade = (s) => 0.88 + 0.22 * rnd(Math.floor(s / 1.4), 4)
  sweep(b.stone, from, to, k, high([
    [n(0), -0.05],
    [n(0), 0.27],
    [n(0.05), 0.33],
    [n(0.36), 0.33],
    [n(0.4), 0.28],
    [n(0.4), -1.2],
  ]), { stride: fine ? 1.4 : 5, tint: stone, shade })
  // A cornice carries the terrace and closes the wall below it.
  sweep(b.stone, from, to, k, high([
    [n(0.4), -1.2],
    [3.62, -1.7],
    [3.62, -2.4],
    [3.36, -2.62],
  ]), { stride: fine ? 2 : 6, tint: hue(lime, 0.4) })
  const metal = hue(brass, 0.55)
  for (const [h, thick] of fine ? [[0.92, 0.06], [0.44, 0.035]] : [[0.88, 0.1]])
    sweep(b.gloss, from, to, k, high([
      [n(0.15), h],
      [n(0.15), h + thick],
      [n(0.22), h + thick],
      [n(0.22), h],
    ]), { stride: fine ? 1.4 : 5, tint: metal })
  for (let s = Math.ceil(from / post) * post; s < to - 0.3; s += post) {
    const f = beside(s, k, (k > 0 ? wide(s) : 0) + 0.2, lift(s))
    const a = route(s).a
    b.stone.block(f(0, 0.3, 0), [0.42, 0.62, 0.56], a, stone.map((v) => v * shade(s)), 2.2)
    if (!fine) continue
    b.stone.block(f(0, 0.92, 0), [0.5, 0.09, 0.66], a, stone, 2.2)
    b.stone.block(f(0, 1.01, 0), [0.3, 0.07, 0.42], a, stone, 2.2)
    // Rays between two piers.
    if (s + post > to) continue
    const g = (d, h) => {
      const p = edge(s + d, k, (k > 0 ? wide(s + d) : 0) + 0.185)
      return up(p, h + lift(s + d))
    }
    for (const [x0, x1] of [[1.4, 0.55], [1.4, 0.98], [1.4, 1.4], [1.4, 1.82], [1.4, 2.25]]) b.gloss.tube([g(x0 + (x1 - x0) * 0.08, 0.34), g(x1, 0.92)], 0.015, metal, 3)
  }
}

// A lantern of bronze and milk glass on a tall pier.
export function lantern(b, s, k, n, fine, lift = 0) {
  const a = route(s).a
  const p = edge(s, k, n + 0.24, lift)
  const f = beside(s, k, n + 0.24, lift)
  b.stone.block(up(p, -0.2), [0.56, 1.36, 0.72], a, hue(lime, 1), 2.6)
  b.stone.block(up(p, 1.16), [0.66, 0.1, 0.82], a, hue(lime, 1.05), 2.6)
  b.stone.block(up(p, 1.26), [0.44, 0.08, 0.56], a, hue(lime, 1), 2.6)
  if (!fine) return bead(b.glow, ...up(p, 1.68), 0.22, bulbLight)
  const metal = hue(bronze)
  b.gloss.block(up(p, 1.34), [0.3, 0.07, 0.3], a, metal)
  b.glow.block(up(p, 1.41), [0.2, 0.5, 0.2], a, [1, 0.8, 0.5])
  for (const i of [-1, 1]) for (const j of [-1, 1]) b.gloss.block(f(i * 0.105, 1.41, j * 0.105), [0.034, 0.52, 0.034], a, metal)
  for (const i of [-1, 1]) b.gloss.block(f(i * 0.108, 1.62, 0), [0.012, 0.025, 0.2], a, metal)
  b.gloss.block(up(p, 1.92), [0.34, 0.06, 0.34], a, metal)
  b.gloss.block(up(p, 1.98), [0.2, 0.09, 0.2], a, metal)
  b.gloss.block(up(p, 2.07), [0.07, 0.2, 0.07], a, metal)
}
