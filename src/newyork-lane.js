import { add, hue, lerp, up } from './kit.js'
import { bead, bulb, bust } from './newyork-parts.js'
import { shine } from './newyork-light.js'
import { beside, edge, gapAt, gates, point, route, sections, slices, tunnel } from './newyork-plan.js'
import { sign, strip } from './newyork-signs.js'
import { clamp, rnd } from './utils.js'

// The tools that all stretches share: strips along the lane, planks, steps, race
// boards, gates and people. Side `k` is -1 on the left and 1 on the right, `n` is
// metres beyond the edge of the lane, `h` metres above it.
export const iron = 0x24272b,
  bronze = 0x4a3a26,
  pine = 0xb99a74
export const amberLight = [1, 0.62, 0.16],
  blueLight = [0.32, 0.6, 1],
  redLight = [1, 0.1, 0.05],
  bulbLight = [1, 0.8, 0.5]

// Draws a profile of [n, h] points along one side of the lane. Going up on the
// inside, outwards over the top and down behind makes every face look outwards.
// Both may be functions of the distance, `h` then gives an altitude. The courses of
// a wall follow the slope of the lane unless they shall be `flat`.
export function sweep(kit, from, to, k, line, { stride = 2, tint = [1, 1, 1], scale = 2.6, shade, over = false, v0 = 0, flat = false } = {}) {
  const first = kit.pos.length / 3
  const at = (s, [n, h]) => {
    const p = edge(s, k, typeof n === 'function' ? n(s) : n)
    p[1] = typeof h === 'function' ? h(s) : p[1] + h
    return p
  }
  for (const { row, jump } of slices(from, to, stride)) {
    if (jump && !over) continue
    for (let i = 0; i + 1 < row.length; i++) {
      const [s, t] = [row[i], row[i + 1]]
      let v = v0
      for (let j = 0; j + 1 < line.length; j++) {
        const a = at(s, line[j]),
          b = at(t, line[j]),
          c = at(t, line[j + 1]),
          d = at(s, line[j + 1])
        const long = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / scale
        if (long < 0.0001 && Math.hypot(c[1] - b[1], c[0] - b[0], c[2] - b[2]) < 0.0001) continue
        const f = shade ? shade(s, j) : 1
        const color = Array.isArray(tint[0]) ? tint[j] : tint
        const paint = [color[0] * f, color[1] * f, color[2] * f]
        if (k < 0) kit.face(a, b, c, d, paint, s / scale, v, t / scale, v + long)
        else kit.face(b, a, d, c, paint, t / scale, v, s / scale, v + long)
        v += long
      }
    }
  }
  if (flat) level(kit, first, scale)
}
// Everything drawn since `first` takes its place in the picture from its height.
export function level(kit, first, scale) {
  for (let i = first; i < kit.pos.length / 3; i++) kit.uv[i * 2 + 1] = kit.pos[i * 3 + 1] / scale
}

// The ground of the lane, a little wider than what the rider may use.
export function deck(kit, from, to, { stride = 1, cols = 4, tint = [1, 1, 1], scale = 2.6, rim = 0.04, h = 0, shade, turn = false } = {}) {
  for (const { row, jump } of slices(from, to, stride)) {
    if (jump) continue
    for (let i = 0; i + 1 < row.length; i++) {
      const [s, t] = [row[i], row[i + 1]]
      const a = route(s).w + rim,
        c = route(t).w + rim
      for (let j = 0; j < cols; j++) {
        const [f, g] = [j / cols, (j + 1) / cols].map((x) => 2 * x - 1)
        const m = shade ? shade(s, j) : 1
        const paint = [tint[0] * m, tint[1] * m, tint[2] * m]
        const p = point(s, a * f, h),
          q = point(s, a * g, h),
          r = point(t, c * g, h),
          o = point(t, c * f, h)
        if (turn) kit.face(q, r, o, p, paint, s / scale, (-a * g) / scale, t / scale, (-a * f) / scale)
        else kit.face(p, q, r, o, paint, (a * f) / scale, s / scale, (a * g) / scale, t / scale)
      }
    }
  }
}

// Planks laid across, one by one, with gaps, worn edges and screws in the joists.
// The picture shows nine boards, each of them 0.24 m wide.
export function planks(b, from, to, { fine = true, tint = pine, wide = 0.24, rim = 0.1, thick = 0.06, k = 1 } = {}) {
  const kit = b.timber
  if (!fine) return deck(kit, from, to, { stride: 4, cols: 1, tint: hue(tint, k), scale: 2.16 })
  for (const { row, jump } of slices(from, to, wide)) {
    if (jump) continue
    for (let i = 0; i + 1 < row.length; i++) {
      const s = row[i] + 0.008,
        t = row[i + 1] - 0.008
      const n = Math.round(s * 8)
      const m = k * (0.7 + 0.46 * rnd(n, 1))
      const w0 = route(s).w + rim * (0.6 + 0.8 * rnd(n, 2)),
        w1 = route(s).w + rim * (0.6 + 0.8 * rnd(n, 3))
      const lift = -0.004 * rnd(n, 4)
      const row0 = Math.floor(rnd(n, 6) * 9)
      const v0 = (row0 + 0.07) / 9,
        v1 = (row0 + 0.93) / 9
      const shift = rnd(n, 5) * 0.5
      const paint = hue(tint, m)
      const L = [point(s, -w0, lift), point(s, 0, lift), point(s, w1, lift)],
        R = [point(t, -w0, lift), point(t, 0, lift), point(t, w1, lift)]
      const u = [shift - w0 / 2.16, shift, shift + w1 / 2.16]
      for (const j of [0, 1]) kit.face(L[j], L[j + 1], R[j + 1], R[j], paint, u[j], v0, u[j + 1], v1)
      // The front edge catches the light of the lamps ahead.
      kit.face(up(R[0], -thick), up(R[2], -thick), R[2], R[0], hue(tint, m * 0.55), u[0], v0, u[2], v0 + 0.03)
    }
  }
}

// Three steps to a metre, as the wheels feel them.
export function steps(b, kit, from, to, { fine = true, tint = [1, 1, 1], nose = 0xcdbb94, scale = 2.6, rim = 0.04, riser = 0.62 } = {}) {
  if (!fine) return deck(kit, from, to, { stride: 2, cols: 1, tint, scale })
  const n = Math.round((to - from) * 3)
  for (let i = 0; i < n; i++) {
    const s = from + ((to - from) * i) / n,
      t = from + ((to - from) * (i + 1)) / n
    const y = route((s + t) / 2).y,
      below = route(Math.min(to, (t + t + t - s) / 2)).y
    const m = 0.86 + 0.24 * rnd(Math.round(s * 3), 9)
    const paint = tint.map((v) => v * m)
    const cols = 3
    for (let j = 0; j < cols; j++) {
      const at = (r, f) => {
        const p = point(r, (route(r).w + rim) * (2 * f - 1))
        p[1] = y
        return p
      }
      const [f, g] = [j / cols, (j + 1) / cols]
      kit.face(at(s, f), at(s, g), at(t, g), at(t, f), paint, f * 0.8, s / scale, g * 0.8, t / scale)
      const [p, q] = [at(t, f), at(t, g)]
      if (i < n - 1) kit.face([p[0], below, p[2]], [q[0], below, q[2]], q, p, paint.map((v) => v * riser), f * 0.8, 0, g * 0.8, 0.07)
      if (nose) {
        const [c, d] = [at(t - 0.045, f), at(t - 0.045, g)]
        b.solid.face(up(c, 0.004), up(d, 0.004), up(q, 0.004), up(p, 0.004), hue(nose, 0.8))
      }
    }
  }
}

// ------------------------------------------------------------- race dressing

// Marker lamps, amber on the left and blue on the right: a runway through the
// night. The same list lights the ground around them.
const markers = function* (from, to, gap = 5) {
  for (let s = Math.ceil(from / gap) * gap; s < to; s += gap) if (!gapAt(s) && !gapAt(s + 0.4) && !gapAt(s - 0.4)) yield s
}
export function markLamps(from, to, h = 0.24, n = 0.03, gap = 5, power = 0.2) {
  for (const s of markers(from, to, gap))
    for (const k of [-1, 1]) shine(edge(s, k, n - 0.1, h + 0.06), k < 0 ? 'gold' : 'blue', k < 0 ? power : power * 1.25, 3, 0.35)
}
export function mark(b, from, to, h = 0.24, n = 0.03, gap = 5, fine = true) {
  for (const s of markers(from, to, gap))
    for (const k of [-1, 1]) {
      const p = edge(s, k, n, h)
      bead(b.glow, ...p, fine ? 0.045 : 0.07, k < 0 ? amberLight : blueLight)
      if (fine) b.solid.block(edge(s, k, n + 0.035, h - 0.07), [0.07, 0.05, 0.11], route(s).a, hue(iron))
    }
}

// A board beside the lane with a picture from the sheet of printed boards.
export function board(b, s, t, k, { n = 0.02, h = 0.1, high = 0.8, name = 'chevrons', repeat = 0, fine = true, back = true } = {}) {
  const place = strip(name)
  const [p, q] = k < 0 ? [edge(s, k, n, h), edge(t, k, n, h)] : [edge(t, k, n, h), edge(s, k, n, h)]
  const long = Math.hypot(q[0] - p[0], q[2] - p[2])
  const share = repeat || Math.min(1, long / (high * 8))
  // Chevrons point ahead on both sides.
  const [u0, u1] = k > 0 && name === 'chevrons' ? [share, 0] : [0, share]
  b.print.face(p, q, up(q, high), up(p, high), [1, 1, 1], u0, place.v0, u1, place.v1)
  if (back && fine) {
    const out = (e) => [e[0] + (e[0] - point(s)[0]) * 0.03, e[1], e[2] + (e[2] - point(s)[2]) * 0.03]
    b.solid.face(out(q), out(p), up(out(p), high), up(out(q), high), hue(0x3a3632))
    b.solid.face(up(p, high), up(q, high), up(out(q), high), up(out(p), high), hue(0x8a8378))
  }
}

// Steel crowd barriers: tubes with a printed sheet, all in one line with the edge.
export function barrier(b, from, to, k, { fine = true, name = 'URBAN DESCENT  ·  NEW YORK', every = 3, n = 0.02 } = {}) {
  const long = 2.4
  for (let s = from; s + long <= to + 0.01; s += long) {
    if (gapAt(s) || gapAt(s + long)) continue
    const i = Math.round(s / long)
    const p = edge(s + 0.03, k, n),
      q = edge(s + long - 0.03, k, n)
    if (fine) {
      const c = hue(0x9aa0a5)
      for (const h of [0.14, 1.06]) b.solid.tube([up(p, h), up(q, h)], 0.021, c, 5)
      for (const e of [p, q]) b.solid.tube([e, up(e, 1.06)], 0.021, c, 5)
      if (i % every) for (let j = 1; j < 10; j++) b.solid.tube([up(lerp(p, q, j / 10), 0.14), up(lerp(p, q, j / 10), 1.06)], 0.008, c, 3)
      const f = beside(s + 0.5, k, n)
      b.solid.block(f(k * 0.18, 0, 0), [0.62, 0.035, 0.06], route(s).a, c)
    } else b.solid.face(...(k < 0 ? [p, q, up(q, 1.06), up(p, 1.06)] : [q, p, up(p, 1.06), up(q, 1.06)]), hue(0x4b4e50))
    if (i % every === 0) {
      const place = strip(name)
      const [a, d] = k < 0 ? [p, q] : [q, p]
      const [u0, u1] = k > 0 && name === 'chevrons' ? [0.86, 0.14] : [0.14, 0.86]
      b.print.face(up(a, 0.18), up(d, 0.18), up(d, 1.02), up(a, 1.02), [1, 1, 1], u0, place.v0, u1, place.v1)
    }
  }
}

// Where the strip of 14 people can be cut without cutting one of them. Two pairs
// stand too close together for that.
const between = [0.0125, 0.16, 0.2292, 0.303, 0.4226, 0.49, 0.5602, 0.625, 0.6916, 0.7636, 0.8261, 0.8986, 0.9915]
// The whole strip is 5.4 m long when they are 1.8 m tall.
const strung = 5.55
// A few cheering people between two places, `r` are their dice. `cuts` tells which
// ones, otherwise the length of the card decides how many there are.
export function people(b, p, q, r, scale = 1, cut = 0, cuts) {
  const high = (1.86 + r(5) * 0.16) * scale
  const share = Math.hypot(q[0] - p[0], q[2] - p[2]) / scale / strung
  const u = 0.015 + r(4) * (0.97 - share)
  const [from, to] = cuts ?? [u, u + share]
  const c = hue(r(6) < 0.5 ? 0xfff4e8 : 0xe8ecf4, 0.95)
  const [a, d] = r(7) < 0.5 ? [to, from] : [from, to]
  b.people.face(up(p, high * cut), up(q, high * cut), up(q, high), up(p, high), c, a, 0.01 + 0.975 * cut, d, 0.985)
}
// Spectators, two to four on a card. Card after card stands at its own depth.
// With `above` heads and shoulders with volume stand behind the card, for places
// that riders see from the air. Along a straight, riders would see the cards from
// the edge. There `turn` swings the far end of narrower ones towards the lane, so
// that two or three people look at those who come down.
export function crowd(b, s, k, n = 0.7, { h = 0, scale = 1, row = 0, cut = 0, above = false, turn = 0 } = {}) {
  const r = (i) => rnd(Math.round(s * 4), k + row * 7, 300 + i)
  if (turn) {
    const i = Math.floor(r(1) * (between.length - 2))
    const cuts = [between[i], between[i + 2]]
    const width = (cuts[1] - cuts[0]) * strung * scale
    const yaw = turn * (0.85 + 0.3 * r(3)),
      near = n + r(2) * 0.2
    const p = edge(s, k, near + width * Math.sin(yaw), h),
      q = edge(s + width * Math.cos(yaw), k, near, h)
    return people(b, ...(k < 0 ? [p, q] : [q, p]), r, scale, cut, cuts)
  }
  const width = (1.7 + r(1) * 1.3) * scale
  const p = edge(s, k, n + r(2) * 0.35, h),
    q = edge(s + width, k, n + 0.05 + r(3) * 0.35, h)
  people(b, ...(k < 0 ? [p, q] : [q, p]), r, scale, cut)
  if (!above) return
  const some = Math.round(width / 0.4)
  for (let i = 0; i < some; i++) {
    const place = edge(s + (width * (i + 0.5 + 0.5 * (r(20 + i) - 0.5))) / some, k, n + 0.24 + 0.36 * r(40 + i), h)
    bust(b.solid, place, route(s).a + (r(60 + i) - 0.5) * 1.2 + Math.PI / 2, Math.round(s * 40) + i + k * 7 + row * 1000)
  }
}
export function crowds(b, from, to, k, n, { rows = 2, fine = true, h = 0, thin = 0.1, above = false, turn = 0 } = {}) {
  for (let row = 0; row < (fine ? rows : 1); row++)
    for (let s = from + row * (turn ? 0.45 : 0.8); s < to - 1.6; s += turn ? 0.95 : 1.7)
      if (rnd(Math.round(s * 10), k, row) > thin && !gapAt(s) && !gapAt(s + 2.6)) {
        // From the third row on only heads and shoulders can be seen.
        crowd(b, s, k, n + row * 0.75, { h: h + row * 0.12, row, cut: row > 1 && !turn ? 0.42 : 0, above: above && fine, turn })
      }
}

// ---------------------------------------------------------------------- gates

const names = new Map(sections.map(({ at, name }) => [at, name.toUpperCase()]))

export function gateLamps() {
  for (const s of gates) {
    const { w } = route(s)
    shine(point(s - 0.7, 0, 2.7), 'white', 2.1, 9, 0.9)
    for (const k of [-1, 1]) shine(point(s, k * w * 0.8, 1.2), k < 0 ? 'gold' : 'blue', 0.7, 5, 0.6)
  }
}
// A light arch over a chequered line. Sections open with a small marquee, lined
// with bulbs. Where walls stand close, the beam rests on them.
export function gate(b, s, fine, walled = false) {
  const name = names.get(s)
  const { w, a } = route(s)
  const low = tunnel(s) ? 2.62 : 3
  const high = low + (name ? 0.72 : 0.34)
  const at = beside(s, 1, 0)
  const x = (side, n) => side * (w + n)
  const across = (side, h, z = 0) => point(s + z, side, h)
  if (!walled)
    for (const k of [-1, 1]) {
      const foot = point(s, x(k, 0.1))
      b.solid.block(up(foot, -0.2), [0.14, high + 0.35, 0.14], a, hue(iron))
      // A strip of light runs up each post on the side of the rider.
      const p = point(s - 0.075, x(k, 0.045)),
        q = point(s - 0.075, x(k, 0.145))
      const [l, r] = k < 0 ? [q, p] : [p, q]
      b.glow.face(up(l, 0.12), up(r, 0.12), up(r, high), up(l, high), k < 0 ? amberLight : blueLight)
    }
  const half = w + (walled ? 0.02 : 0.2)
  const place = strip(name ?? 'URBAN DESCENT  ·  NEW YORK')
  const face = (z, back) => {
    const l = across(-half, 0, z),
      r = across(half, 0, z)
    const [p, q] = back ? [r, l] : [l, r]
    const share = clamp((2 * half) / ((high - low) * 8), 0.2, 1)
    b.print.face(up(p, low), up(q, low), up(q, high), up(p, high), [1.15, 1.15, 1.15], 0.5 - share / 2, place.v0, 0.5 + share / 2, place.v1)
  }
  face(-0.1, false)
  face(0.1, true)
  b.solid.block(point(s, 0, high), [half * 2, 0.07, 0.24], a, hue(iron))
  b.solid.block(point(s, 0, low - 0.05), [half * 2, 0.05, 0.24], a, hue(iron))
  // A line of light in front of the lower bar shows the opening from far off.
  const l = across(-half, low - 0.06, -0.135),
    r = across(half, low - 0.06, -0.135)
  b.glow.face(l, r, up(r, 0.05), up(l, 0.05), [1, 0.86, 0.62])
  if (name) {
    const n = fine ? Math.round(half * 2 / 0.17) : Math.round(half * 2 / 0.5)
    for (let i = 0; i <= n; i++)
      for (const h of [low + 0.03, high - 0.02]) bead(b.glow, ...across(-half + (2 * half * i) / n, h, -0.14), fine ? 0.03 : 0.05, bulbLight)
  }
  if (!fine) return at
  const cols = Math.max(6, Math.round(w * 7))
  const cell = (i, m) => point(s + 0.22 * m, w * ((2 * i) / cols - 1), 0.012)
  for (let i = 0; i < cols; i++)
    for (let m = 0; m < 2; m++)
      b.solid.face(cell(i, m), cell(i + 1, m), cell(i + 1, m + 1), cell(i, m + 1), hue((i + m) % 2 ? 0xf2e6cc : 0x17181a, 0.9))
  return at
}

// ------------------------------------------------------------------ signs

// A sign from the sheet on four corners: foot left, foot right, and its height.
export function panel(b, name, p, q, high, k = 1, kit = b.signs) {
  const { u0, u1, v0, v1 } = sign(name)
  kit.face(p, q, up(q, high), up(p, high), [k, k, k], u0, v0, u1, v1)
}
// A box with a sign on both faces that stands out from a wall. `foot` is the
// inner lower corner, `out` the way it stands out, both in metres.
export function blade(b, name, foot, out, high, { deep = 0.22, k = 1, paint = 0x1d1a1c } = {}) {
  const long = Math.hypot(out[0], out[2])
  const n = [(-out[2] / long) * deep * 0.5, 0, (out[0] / long) * deep * 0.5]
  const tip = add(foot, out)
  const [a, c, d, e] = [add(foot, n), add(tip, n), add(tip, n, -1), add(foot, n, -1)]
  panel(b, name, a, c, high, k)
  panel(b, name, d, e, high, k)
  b.solid.face(c, d, up(d, high), up(c, high), hue(paint))
  b.solid.face(up(a, high), up(c, high), up(d, high), up(e, high), hue(paint))
  b.solid.face(e, d, c, a, hue(paint))
}

// A lamp under a shade on a bent arm, as they hang over doors and on walls.
export function armLamp(b, p, out, { fine = true, paint = 0x2e4a42, light = bulbLight, size = 1 } = {}) {
  const end = add(p, out)
  if (fine) {
    b.solid.tube([p, up(add(p, out, 0.45), 0.2 * size), up(add(p, out, 0.9), 0.17 * size), up(end, 0.06)], 0.016 * size, hue(iron), 4)
    b.solid.tube([up(end, 0.09 * size), up(end, 0.02 * size), up(end, -0.08 * size)], [0.045 * size, 0.1 * size, 0.2 * size], hue(paint, 0.8), 9)
  }
  bulb(b.glow, up(end, -0.06 * size), 0.075 * size, light, fine)
}
// Light in the wet air under a lamp.
export function cone(b, p, high, wide, color, k = 0.16) {
  const c = color.map((v) => v * k)
  for (const turn of [0.3, 1.87]) {
    const x = Math.cos(turn),
      z = Math.sin(turn)
    b.beam.face([p[0] - x * 0.05, p[1], p[2] - z * 0.05], [p[0] + x * 0.05, p[1], p[2] + z * 0.05], [p[0] + x * wide, p[1] - high, p[2] + z * wide], [p[0] - x * wide, p[1] - high, p[2] - z * wide], c)
  }
}
// A cloud of steam above a vent.
export function vapour(b, p, { size = 1.6, count = 7, color = [0.5, 0.42, 0.36], climb = 0.16, seed = 1 } = {}) {
  for (let i = 0; i < count; i++) {
    const n = [size * (0.75 + 0.5 * rnd(seed, i, 1)), i / count + 0.07 * rnd(seed, i, 2), climb * (0.85 + 0.3 * rnd(seed, i, 3))]
    const first = b.steam.pos.length / 3
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ])
      b.steam.vertex(p, n, color, u, v)
    b.steam.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
}
// A row of bulbs on a slack wire.
export function bulbs(b, from, to, { dip = 0.5, gap = 0.7, r = 0.045, color = bulbLight, fine = true, wire = true } = {}) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2])
  const n = Math.max(2, Math.round(long / (fine ? gap : gap * 3)))
  const rope = (f) => up(lerp(from, to, f), -dip * 4 * f * (1 - f))
  if (wire && fine) b.solid.tube(Array.from({ length: 9 }, (_, i) => rope(i / 8)), 0.009, hue(iron), 3)
  for (let i = 0; i <= n; i++) bead(b.glow, ...up(rope(i / n), -0.07), fine ? r : r * 1.7, color)
}
