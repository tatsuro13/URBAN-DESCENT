import { add, hue, lerp, up } from './kit.js'
import { bulb } from './newyork-parts.js'
import { armLamp, blade, bulbLight, bulbs, iron, people } from './newyork-lane.js'
import { beside, edge, point, route, street } from './newyork-plan.js'
import { mural, sign } from './newyork-signs.js'
import { bar, on } from './newyork-steel.js'
import { rnd } from './utils.js'

// House walls that follow the lane, with level storeys that hang from the roof
// line. Close to the rider every window is a real opening with a sill, a frame
// and a room behind it. Higher up and far away the painted fronts take over.
const at = (e, y) => [e[0], y, e[2]]
// Where a wall runs: beside the lane on side k, or straight along `line` from its
// left to its right corner as one looks at it. `spot` is a place on its face or
// `deep` metres behind it.
const layout = ({ k, n = 0.05, line }) => {
  if (!line) {
    const m = typeof n === 'function' ? n : () => n
    return { spot: (d, y, deep = 0) => at(edge(d, k, m(d) + deep), y), ground: (d) => route(d).y, turn: (d) => route(d).a }
  }
  const { p, q, y } = line
  const long = Math.hypot(q[0] - p[0], q[2] - p[2])
  const i = (q[0] - p[0]) / long,
    j = (q[2] - p[2]) / long
  const a = Math.atan2(i, -j)
  return { spot: (d, h, deep = 0) => [p[0] + i * d + j * deep, h, p[2] + j * d - i * deep], ground: () => y, turn: () => a }
}

export function front(b, spec) {
  // The painted front on its own, from the foot up to the roof.
  const { s, t, k, line, foot, top, seed, style = 1, paint, cut = 9 } = spec
  const { spot } = layout(spec)
  const roof = typeof top === 'function' ? top : () => top
  const count = Math.max(1, Math.round((t - s) / cut))
  for (let i = 0; i < count; i++) {
    const ends = [i, i + 1].map((e) => s + ((t - s) * e) / count)
    if (!line && k > 0) ends.reverse()
    const [p, q] = ends.map((d) => spot(d, foot(d)))
    const [hp, hq] = ends.map(roof)
    const long = Math.hypot(q[0] - p[0], q[2] - p[2])
    const ground = street(p[2])
    const u = style * 2048 + 40 + Math.floor(rnd(seed, i, 7) * 1700),
      cols = Math.max(1, Math.round(long / 2.5))
    const v = (y) => (y - ground) / 3.6 + 0.02
    // Uneven feet: two triangles each with its own height.
    const kit = b.facade
    const normal = [-(q[2] - p[2]) / long, 0, (q[0] - p[0]) / long]
    const first = kit.pos.length / 3
    kit.vertex(p, normal, paint, u, v(p[1]))
    kit.vertex(q, normal, paint, u + cols, v(q[1]))
    kit.vertex(at(q, hq), normal, paint, u + cols, v(hq))
    kit.vertex(at(p, hp), normal, paint, u, v(hp))
    kit.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
}

// A coat of paint on bare brick. The material mixes it from the red of the stones.
export const coat = (hex, k = 1) => hue(hex, k).map((v, i) => v / [0.17, 0.092, 0.066][i])
// `band` is another coat up to the height of a man, as houses in an alley wear it.
export function wall(b, spec, fine) {
  const { s, t, line, foot, top, seed, kit = 'brick', paint, scale = 1.05, pitch = 2.7, storey = 3.4, lit = 0.35, reach = 11, sill = 0.95, size = [1.25, 1.75], clear = 1.1, blind, band } = spec
  const k = line ? -1 : spec.k
  const { spot, ground, turn } = layout(spec)
  if (!fine) return front(b, spec)
  const limit = Math.min(top, ground((s + t) / 2) + reach)
  if (top > limit + 1) front(b, { ...spec, foot: () => limit })
  const cols = Math.max(1, Math.round((t - s) / pitch))
  const stone = b[kit]
  // A piece of the wall. Its courses stay level however the lane falls, because every
  // corner finds its place in the picture by its own height. The material finds coats
  // of paint a thousand pictures higher.
  const piece = (a, c, ya, yc, za, zc, tint, coated = tint[2] > tint[0] * 1.4) => {
    const lift = kit === 'brick' && coated ? 1024 : 0
    const p = spot(a, ya),
      q = spot(c, yc)
    const long = Math.hypot(q[0] - p[0], q[2] - p[2]) * -k
    const n = [-(q[2] - p[2]) / long, 0, (q[0] - p[0]) / long]
    const o = stone.pos.length / 3
    for (const [e, d, y, z] of [
      [p, a, ya, za],
      [q, c, yc, zc],
    ]) for (const h of [y, z]) stone.vertex(at(e, h), n, tint, (-k * d) / scale, h / scale + lift)
    if (k < 0) stone.index.push(o, o + 2, o + 3, o, o + 3, o + 1)
    else stone.index.push(o + 2, o, o + 1, o + 2, o + 1, o + 3)
  }
  const bare = (a, c, ya, yc, za, zc) => {
    if (!band) return piece(a, c, ya, yc, za, zc, paint)
    const [ma, mc] = [
      [a, ya, za],
      [c, yc, zc],
    ].map(([d, y, z]) => Math.min(z, Math.max(y, ground(d) + band.high)))
    if (ma > ya || mc > yc) piece(a, c, ya, yc, ma, mc, band.paint, true)
    if (za > ma || zc > mc) piece(a, c, ma, mc, za, zc, paint)
  }
  // Every column is cut where its windows are or would be. Around a bend its storeys
  // would part otherwise and show slits.
  const cuts = (a, c) => {
    const half = Math.min(size[0], (c - a) * 0.72) / 2,
      q = (a + c) / 2
    return [a, q - half, q + half, c]
  }
  const blank = (a, c, ya, yc, y1) => {
    // Small pieces near the lane, so that the lamps draw pools on them.
    const rows = Math.max(1, Math.round((y1 - Math.min(ya, yc)) / 1.5)),
      parts = cuts(a, c)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < rows; j++) {
        const [e, f] = [parts[i], parts[i + 1]]
        const low = (d) => ya + ((yc - ya) * (d - a)) / (c - a)
        const h = (d, r) => low(d) + ((y1 - low(d)) * r) / rows
        bare(e, f, h(e, j), h(f, j), h(e, j + 1), h(f, j + 1))
      }
  }
  // Storeys from the top down.
  const last = top - 0.9
  const skip = Math.max(0, Math.ceil((last - limit) / storey))
  if (skip === 0 && limit > last) for (let i = 0; i < cols; i++) blank(s + ((t - s) * i) / cols, s + ((t - s) * (i + 1)) / cols, last, last, top)
  else if (skip > 0) {
    const y = last - skip * storey
    if (limit > y) for (let i = 0; i < cols; i++) blank(s + ((t - s) * i) / cols, s + ((t - s) * (i + 1)) / cols, y, y, limit)
  }
  for (let i = 0; i < cols; i++) {
    const a = s + ((t - s) * i) / cols,
      c = s + ((t - s) * (i + 1)) / cols
    const [fa, fc] = [foot(a), foot(c)]
    const low = Math.max(fa, fc)
    for (let j = skip; j < 40; j++) {
      const y1 = last - j * storey,
        y0 = y1 - storey
      if (y1 <= Math.min(fa, fc)) break
      const w0 = y0 + sill,
        w1 = w0 + size[1]
      const dice = rnd(seed, i, j)
      if (w0 < Math.max(ground(a), ground(c)) + clear || y0 < low || dice < 0.1 || blind?.((a + c) / 2, w0, w1)) {
        blank(a, c, Math.max(y0, fa), Math.max(y0, fc), y1)
        if (y0 <= low) break
        continue
      }
      const q = (a + c) / 2
      const [, l, r] = cuts(a, c)
      for (const [e, f] of [
        [a, l],
        [l, r],
        [r, c],
      ]) {
        bare(e, f, y0, y0, w0, w0)
        bare(e, f, w1, w1, y1, y1)
      }
      bare(a, l, w0, w0, w1, w1)
      bare(r, c, w0, w0, w1, w1)
      // Reveals, dark at the back.
      const deep = 0.16
      const shade = paint.map((v) => v * 0.7)
      const side = (d, flip) => {
        const o = spot(d, w0),
          e = spot(d, w0, deep)
        const f = flip === k < 0 ? [e, o] : [o, e]
        stone.face(f[0], f[1], at(f[1], w1), at(f[0], w1), shade, 0, 0, 0.15, 1.6)
      }
      side(l, false)
      side(r, true)
      // Lintel and sill of pale stone.
      const pale = hue(0xcfc3aa, 0.72 + 0.2 * rnd(seed, i, j + 60))
      const a0 = turn(q)
      b.solid.block(spot(q, w0 - 0.12, 0.05), [0.24, 0.13, (r - l) * 1.12], a0, pale)
      b.solid.block(spot(q, w1, 0.05), [0.14, 0.2, (r - l) * 1.16], a0, pale)
      const on = rnd(seed, i * 7 + 3, j) < lit
      const wide = r - l
      const [p, e] = k < 0 ? [spot(l, w0, deep), spot(r, w0, deep)] : [spot(r, w0, deep), spot(l, w0, deep)]
      if (on) {
        const u = (Math.floor(rnd(seed, i, j + 90) * 380)) * 3.7 + (3.7 - wide) / 2,
          v = Math.floor(rnd(seed, i, j + 91) * 40) * 3.4 + 0.75
        b.panes.face(p, e, at(e, w1), at(p, w1), [2, 2, 2], u, v, u + wide, v + size[1])
      } else b.gloss.face(p, e, at(e, w1), at(p, w1), [0.012, 0.015, 0.02])
      // Sash bars.
      const bar = hue(on ? 0x2a241d : 0x3a3d3c)
      for (const y of [w0, (w0 + w1) / 2 - 0.03, w1 - 0.06]) b.solid.block(spot(q, y, deep - 0.03), [0.06, 0.06, wide], a0, bar)
      for (const d of [l + 0.03, r - 0.03]) b.solid.block(spot(d, w0, deep - 0.03), [0.06, size[1], 0.06], a0, bar)
      if (dice > 0.9 && w0 > Math.max(ground(a), ground(c)) + 2.7) {
        // An old air conditioner hums in the window, above the heads of the riders.
        b.gloss.block(spot(q, w0 + 0.02, -0.08), [0.42, 0.42, 0.62], a0, hue(0x8d8f8a, 0.8))
      }
    }
  }
}

// A flat roof of any shape, its gravel laid out by the compass.
export function felt(kit, corners, paint) {
  const first = kit.pos.length / 3
  for (const p of corners) kit.vertex(p, [0, 1, 0], paint, p[0] / 2.4, -p[2] / 2.4)
  for (let i = 2; i < corners.length; i++) kit.index.push(first, first + i - 1, first + i)
}
// The profile of a cornice: from the wall outwards, up, and back over the coping.
const moulding = [
  [0, -1.05],
  [-0.09, -0.94],
  [-0.13, -0.56],
  [-0.34, -0.42],
  [-0.4, -0.34],
  [-0.4, -0.06],
  [-0.33, 0.05],
  [0.36, 0.05],
  [0.36, -0.8],
]
const plain = [moulding[0], moulding[4], moulding[6], moulding[7], moulding[8]]
const shades = [0.5, 0.62, 0.5, 0.8, 1, 1.1, 1.15, 0.7]
// The top of a house: cornice, coping, and a roof behind it with its own walls at
// the sides and at the back.
export function crown(b, house, fine) {
  const { s, t, k, top, seed, paint, style = 1, deep = 9 } = house
  const { spot, turn } = layout(house)
  const pieces = Math.max(1, Math.round((t - s) / 4))
  const pale = hue([0x8f8a7c, 0x4d5a4f, 0x6a4b3c, 0x9b9484][seed % 4], 0.8)
  const line = fine ? moulding : plain
  const at0 = (d, [e, h]) => spot(d, top + h, e)
  const face = (kit, p, q, r, o, ...rest) => (k < 0 ? kit.face(p, q, r, o, ...rest) : kit.face(q, p, o, r, ...rest))
  const cap = paint.map((v) => v * 0.8)
  for (let i = 0; i < pieces; i++) {
    const [a, c] = [i, i + 1].map((e) => s + ((t - s) * e) / pieces)
    for (let j = 0; j + 1 < line.length; j++) {
      const shade = shades[fine ? j : [2, 4, 6, 7][j]]
      face(b.solid, at0(a, line[j]), at0(c, line[j]), at0(c, line[j + 1]), at0(a, line[j + 1]), pale.map((v) => v * shade))
    }
    const y = top - 0.8
    felt(b.roof, [spot(a, y, 0.36), spot(c, y, 0.36), spot(c, y, deep), spot(a, y, deep)], hue(0x9b9a94))
    // The wall at the back, seen from the roof and from above.
    face(b.brick, spot(a, y, deep - 0.3), spot(c, y, deep - 0.3), spot(c, top, deep - 0.3), spot(a, top, deep - 0.3), cap, 0, 0, 4, 0.8)
    face(b.stone, spot(a, top, deep - 0.34), spot(c, top, deep - 0.34), spot(c, top, deep + 0.04), spot(a, top, deep + 0.04), pale)
    // Small blocks carry the cornice.
    if (fine) for (let d = a + 0.3; d < c; d += 0.62) b.solid.block(spot(d, top - 0.8, -0.17), [0.2, 0.36, 0.16], turn(d), pale.map((v) => v * 0.85))
  }
  for (const d of [s, t]) {
    // The ends of the cornice are closed, the coping goes round the roof.
    for (let j = 0; j + 1 < line.length - 1; j++) b.solid.face(at0(d, line[j]), at0(d, [0.36, line[j][1]]), at0(d, [0.36, line[j + 1][1]]), at0(d, line[j + 1]), pale.map((v) => v * 0.75))
    const inner = d + (d === s ? 0.15 : -0.15)
    b.brick.block(spot(inner, top - 0.9, (deep + 0.36) / 2), [deep - 0.36, 0.88, 0.3], turn(d), cap, 1.05)
    b.stone.block(spot(inner, top - 0.03, (deep + 0.36) / 2), [deep - 0.3, 0.08, 0.38], turn(d), pale)
  }
  // Blank brick towards the neighbour behind, windows at the back.
  const [near, far] = [spot(t, top, 0), spot(t, top, deep)]
  const [p, q] = k < 0 ? [near, far] : [far, near]
  b.brick.face(at(p, top - 16), at(q, top - 16), q, p, paint.map((v) => v * 0.75), 0, 0, deep / 1.05, 15)
  const back = [spot(t, top, deep), spot(s, top, deep)]
  if (k > 0) back.reverse()
  const long = Math.hypot(back[1][0] - back[0][0], back[1][2] - back[0][2])
  front(b, { line: { p: back[0], q: back[1] }, s: 0, t: long, foot: () => street(back[0][2]), top, seed: seed + 5, style, paint })
}
// The side of a house towards the rider who comes along the lane, from the roof of
// its lower neighbour at `low` up to its own. Gives the line of that wall.
export const flankLine = ({ s, k, n = 0.05, deep = 9 }, low) => {
  const m = typeof n === 'function' ? n(s) : n
  const [near, far] = [edge(s, k, m), edge(s, k, m + deep)]
  return { p: k < 0 ? far : near, q: k < 0 ? near : far, y: low }
}
export function flank(b, house, low, fine, options) {
  const { top, seed, paint, style, deep = 9 } = house
  wall(b, { line: flankLine(house, low), s: 0, t: deep, foot: () => low, top, seed: seed + 3, paint, style, lit: 0.42, reach: 16, clear: 0.9, ...options }, fine)
}

// Iron balconies with ladders that zigzag down a wall. They begin above the head
// of the rider and stand out over the lane. With a `seed` somebody lives there:
// pots, washing on the railing, neighbours who have come out to watch.
export function fireEscape(b, spec, fine) {
  const { s, levels, wide = 3.6, out = 0.95, paint = 0x545c60, seed } = spec
  const { spot, turn } = layout(spec)
  const c = hue(paint)
  const t = s + wide
  const a = turn((s + t) / 2)
  const p = (d, e, y) => spot(d, y, -e)
  for (const [i, y] of levels.entries()) {
    const f = [p(s, 0, y), p(t, 0, y), p(t, out, y), p(s, out, y)]
    b.grate.face(f[0], f[1], f[2], f[3], c, 0, 0, wide / 0.9, out / 0.9)
    const rails = fine ? [0.03, 0.5, 0.95] : [0.95]
    for (const h of rails) {
      b.solid.tube([p(s, 0, y + h), p(s, out, y + h), p(t, out, y + h), p(t, 0, y + h)], 0.02, c, fine ? 4 : 3)
    }
    // A flat iron along the edge of the floor, which is what one sees from below.
    b.solid.block(p((s + t) / 2, out, y - 0.07), [0.03, 0.09, wide], a, c)
    if (fine) {
      for (let j = 0; j <= 12; j++) b.solid.block(p(s + (wide * j) / 12, out, y), [0.014, 0.95, 0.014], a, c)
      for (const d of [s + 0.3, t - 0.3]) b.solid.tube([p(d, 0, y - 0.7), p(d, out * 0.9, y - 0.03)], 0.02, c, 4)
    }
    // The ladder to the storey below, left and right in turn.
    const below = levels[i + 1]
    if (below === undefined) continue
    const [d0, d1] = i % 2 ? [t - 0.4, s + 0.9] : [s + 0.4, t - 0.9]
    for (const e of [out * 0.42, out * 0.86]) b.solid.tube([p(d0, e, y), p(d1, e, below)], 0.028, c, fine ? 4 : 3)
    if (fine) for (let j = 1; j < 11; j++) {
      const g = p(d0 + ((d1 - d0) * j) / 11, out * 0.64, y + ((below - y) * j) / 11)
      b.solid.block(g, [out * 0.42, 0.02, 0.17], a, c)
    }
  }
  if (!fine) return
  // The last ladder hangs drawn up.
  const y = levels.at(-1)
  for (const e of [0, 0.42]) b.solid.tube([p(s + 0.5 + e, out, y + 1), p(s + 0.5 + e, out, y - 0.35)], 0.018, c, 4)
  if (seed === undefined) return
  for (const [i, y] of levels.slice(-3).entries()) {
    const r = (n) => rnd(seed, i, n + 40)
    if (r(1) < 0.7) {
      const d = s + 0.35 + r(2) * 0.9,
        w = 1.2 + 0.9 * r(3)
      const ends = [p(d, out * 0.55, y), p(d + w, out * 0.6, y)]
      people(b, ...(spec.line || spec.k < 0 ? ends : ends.reverse()), r)
    }
    for (let j = 0; j < 3; j++) {
      // Pots with whatever grows without sun.
      if (r(10 + j) < 0.45) continue
      const e = p(t - 0.35 - j * 0.34 - 0.1 * r(14 + j), out - 0.16, y + 0.02)
      b.solid.tube([e, up(e, 0.24)], [0.09, 0.13], hue(0xa8552f, 0.7 + 0.4 * r(18 + j)), 7)
      const leaf = hue([0x4f7a35, 0x6b8a3a, 0x3d6a3a][j], 0.9)
      for (let q = 0; q < 5; q++) {
        const way = q * 1.26 + r(22 + j)
        b.solid.tube([up(e, 0.22), [e[0] + Math.cos(way) * 0.1, e[1] + 0.42, e[2] + Math.sin(way) * 0.1], [e[0] + Math.cos(way) * 0.24, e[1] + 0.44 + 0.12 * r(26 + q), e[2] + Math.sin(way) * 0.24]], [0.045, 0.06, 0.008], leaf, 4)
      }
    }
    if (r(30) < 0.5) {
      // A blanket or a shirt over the railing.
      const d = s + 0.9 + 1.4 * r(31),
        w = 0.5 + 0.6 * r(32)
      const q = [p(d, out + 0.03, y + 0.28), p(d + w, out + 0.03, y + 0.24), p(d + w, out + 0.025, y + 0.98), p(d, out + 0.025, y + 0.98)]
      b.solid.face(...(spec.line || spec.k < 0 ? q : [q[1], q[0], q[3], q[2]]), hue([0xb8472e, 0xd9c9a4, 0x35577a, 0xc98f36][Math.floor(r(33) * 4)], 0.8))
    }
  }
}

// Iron bridges from house to house across the lane, `half` metres to both sides of
// its middle, the lowest `high` metres above it. The neighbours stand at its railing
// to watch, a ladder goes up to the next one, where the washing hangs.
export function gangway(b, s, { half, high, paint, seed, storeys = 2 }, fine) {
  const { a, w } = route(s)
  const c = hue(paint)
  const deep = 0.5
  for (let i = 0; i < storeys; i++) {
    const f = beside(s, 1, -w, high + i * 3.3)
    const r = (n) => rnd(seed, i, n + 70)
    b.grate.face(f(-half, 0, -deep), f(half, 0, -deep), f(half, 0, deep), f(-half, 0, deep), c, 0, 0, half * 2.2, deep * 2.2)
    for (const j of [-deep, deep]) {
      bar(b.steel, f(-half, -0.09, j), f(half, -0.09, j), [0, 1, 0], 0.2, 0.07, c, { start: r(1) * 3 })
      for (const h of fine ? [0.5, 0.97] : [0.97]) b.solid.tube([f(-half, h, j), f(half, h, j)], 0.02, c, fine ? 5 : 3)
      for (const k of [-1, 1]) b.solid.tube([f(k * half, -0.68, j), f(k * (half - 0.62), -0.12, j)], 0.024, c, fine ? 5 : 3)
      if (fine) for (let e = 0.13; e < half * 2; e += 0.135) b.solid.block(f(e - half, 0, j), [0.013, 0.97, 0.013], a, c)
    }
    // The lamp below it swings over the riders.
    b.solid.tube([f(0, -0.05, 0), f(0, -0.2, 0)], 0.012, hue(iron), 4)
    if (!i) bulb(b.glow, f(0, -0.26, 0), 0.075, bulbLight, fine)
    if (i === 0) {
      people(b, f(0.06 - half, 0.02, -0.22), f(half - 0.06, 0.02, -0.26), r)
      bulbs(b, f(-half, 0.99, -deep - 0.02), f(half, 0.99, -deep - 0.02), { dip: 0.1, gap: 0.2, r: 0.03, fine })
    }
    if (!fine) continue
    for (let n = 0; n < 2; n++) {
      // Blankets, shirts and carpets over the railing.
      const e = (n + 0.12 + 0.3 * r(10 + n)) * half - half,
        wide = 0.4 + 0.35 * r(12 + n),
        long = 0.45 + 0.3 * r(14 + n)
      if (r(16 + n) < 0.25) continue
      const tint = hue([0xb8472e, 0xd9c9a4, 0x35577a, 0xc98f36, 0x7f8d5c][(r(18 + n) * 5) | 0], 0.8)
      b.solid.face(f(e, 0.97 - long, -deep - 0.045), f(e + wide, 0.94 - long, -deep - 0.045), f(e + wide, 0.985, -deep - 0.03), f(e, 0.985, -deep - 0.03), tint, 0, 0, 1, 1, tint.map((v) => v * 0.6))
    }
    if (i + 1 >= storeys) continue
    const k = r(2) < 0.5 ? -1 : 1
    const step = (x, t) => f(k * (half - x), 3.3 * t, 0.42 - 0.6 * t)
    for (const x of [0.12, 0.52]) b.solid.tube([step(x, 0), step(x, 1.08)], 0.02, c, 5)
    for (let n = 1; n < 12; n++) b.solid.tube([step(0.12, n / 12), step(0.52, n / 12)], 0.011, c, 3)
  }
}

// An old advertisement on bare brick, `wide` metres from place `d` on, its foot at
// altitude `y`. In pieces, so that the lamps above it draw their pools.
export function ad(b, spec, i, d, y, wide, k = 1) {
  const { spot } = layout(spec)
  const { u0, u1, v0, v1 } = mural(i)
  const nx = Math.max(2, Math.round(wide / 1.3)),
    ny = Math.max(2, Math.round(wide / 2)),
    high = wide / 1.5
  const flip = !spec.line && spec.k > 0
  const mixed = (a, c, f) => a + (c - a) * f
  for (let p = 0; p < nx; p++)
    for (let q = 0; q < ny; q++) {
      const x = [p / nx, (p + 1) / nx],
        h = [q / ny, (q + 1) / ny]
      const at0 = (e, f) => spot(d + wide * (flip ? 1 - e : e), y + high * f, -0.015)
      b.mural.face(at0(x[0], h[0]), at0(x[1], h[0]), at0(x[1], h[1]), at0(x[0], h[1]), [k, k, k], mixed(u0, u1, x[0]), mixed(v0, v1, h[0]), mixed(u0, u1, x[1]), mixed(v0, v1, h[1]))
    }
}
// A sign flat on a wall, readable from the lane.
export function wallSign(b, name, s, k, h, high, { n = 0.05, k2 = 1, lift } = {}) {
  const { u0, u1, v0, v1, wide } = sign(name)
  const t = s + wide * high
  const y = lift ?? route((s + t) / 2).y + h
  const p = at(edge(s, k, n - 0.06), y),
    q = at(edge(t, k, n - 0.06), y)
  const [a, c] = k < 0 ? [p, q] : [q, p]
  b.signs.face(a, c, up(c, high), up(a, high), [k2, k2, k2], u0, v0, u1, v1)
  return t
}
// A sign that stands out over the lane from the wall on side k.
export function hungSign(b, name, s, k, h, high, wide, { n = 0.05, bright = 1 } = {}) {
  const p = edge(s, k, n, h),
    q = edge(s, k, n - wide, h)
  blade(b, name, p, [q[0] - p[0], 0, q[2] - p[2]], high, { k: bright })
  for (const y of [0.12, high - 0.12]) b.solid.tube([up(p, y), up(add(p, add(q, p, -1), 0.4), y)], 0.02, hue(iron), 4)
}

export function drain(b, s, k, foot, top, { n = 0.09, r = 0.05, tint = 0x3f4a48 } = {}) {
  const p = edge(s, k, n)
  b.gloss.tube([at(p, foot), at(p, (foot + top) / 2), at(p, top)], r, hue(tint), 6)
  for (let y = foot + 1.2; y < Math.min(top, foot + 11); y += 2.4) b.solid.block(at(p, y), [0.15, 0.06, 0.15], route(s).a, hue(iron))
}
// A door clad in sheet steel: two sunken plates between riveted rails.
export function door(b, s, k, foot, { n = 0.05, wide = 0.95, tint = 0x4c5a4e, glow = 0 } = {}) {
  const [p, q] = [edge(s, k, n - 0.012), edge(s + wide, k, n - 0.012)]
  const [a, c] = k < 0 ? [p, q] : [q, p]
  const near = add(point(s), edge(s, k), -1)
  const part = Math.floor(rnd(Math.round(s * 3), 61) * 4)
  const corners = (x0, x1, y0, y1, lift) => {
    const [o, e] = [x0, x1].map((x) => add(lerp(a, c, x), near, lift))
    return [at(o, foot + y0), at(e, foot + y0), at(e, foot + y1), at(o, foot + y1)]
  }
  const lay = (x0, x1, y0, y1, k2, place, lift = 0.012) => b.steel.face(...corners(x0, x1, y0, y1, lift), hue(tint, k2), ...place)
  lay(0.12, 0.88, 0.24, 1.04, 1.5, on('plate', part + 0.04, part + 0.78, 0.04, 0.94), 0)
  lay(0.12, 0.88, 1.14, 1.96, 1.5, on('plate', part + 1.96, part + 1.22, 0.1, 1), 0)
  for (const [x0, x1] of [
    [0, 0.13],
    [0.87, 1],
  ]) {
    const [e, f, g, h] = corners(x0, x1, 0, 2.05, 0.011)
    b.steel.face(f, g, h, e, hue(tint, 1.75), ...on('rivets', part + x0, part + x0 + 2.6))
  }
  for (const y of [1, 1.93]) lay(0, 1, y, y + 0.13, 1.75, on('rivets', part, part + 1.1))
  // The plate that is kicked open, and the handle.
  lay(0.02, 0.98, 0.03, 0.27, 2.6, on('flange', part, part + 1.1))
  const grip = [0.98, 1.02, 1.26, 1.3].map((y, i) => at(add(lerp(a, c, 0.9), near, i % 3 ? 0.05 : 0.01), foot + y))
  b.gloss.tube(grip, 0.013, hue(0xb89a58), 5)
  for (const x of [0, 1]) b.solid.block(at(lerp(a, c, x), foot), [0.08, 2.15, 0.09], route(s).a, hue(0x2b2723))
  b.solid.block(at(lerp(a, c, 0.5), foot + 2.06), [0.09, 0.1, wide + 0.1], route(s).a, hue(0x2b2723))
  if (!glow) return
  // A small window with a bar before it.
  b.glow.face(...corners(0.3, 0.7, 1.36, 1.78, 0.006), [0.46, 0.27, 0.11])
  for (const x of [0.3, 0.5, 0.7]) b.solid.face(...corners(x - 0.012, x + 0.012, 1.34, 1.8, 0.014), hue(0x201d1a))
  for (const y of [1.34, 1.78]) b.solid.face(...corners(0.28, 0.72, y, y + 0.025, 0.014), hue(0x201d1a))
}
export function lampOn(b, s, k, h, fine, { n = 0.05, size = 1.35, light = [1, 0.72, 0.38], paint = 0x2e4a42 } = {}) {
  const p = edge(s, k, n, h)
  const lane = point(s, 0, h)
  const d = Math.hypot(lane[0] - p[0], lane[2] - p[2])
  const r = Math.min(0.42, d * 0.6) / d
  armLamp(b, p, [(lane[0] - p[0]) * r, 0, (lane[2] - p[2]) * r], { fine, size, light, paint })
}
