import * as T from 'three/webgpu'
import { paint } from './geometry.js'
import { add, hue, up } from './kit.js'
import { amberLight, blueLight } from './newyork-lane.js'
import { edge } from './newyork-plan.js'
import { rnd } from './utils.js'

// Riveted steel: the elevated railway, its trains and the bridge at the harbour.
// One picture shows four metres of it in four strips. These are their heights
// above the foot of the picture, which is two metres high.
const strips = { plate: [0, 0.9], rivets: [0.94, 1.1], flutes: [1.14, 1.76], flange: [1.8, 2] }
const px = 512
// The part of a strip between two places in metres along the steel.
export const on = (name, from, to, low = 0, high = 1) => {
  const [a, b] = strips[name]
  return [from / 4, (a + (b - a) * low) / 2, to / 4, (a + (b - a) * high) / 2]
}

// The colours of the picture are measures: red tells how light the paint is, green
// how much of it has gone, blue how far the surface stands out.
export function steelSheet() {
  const map = paint(4 * px, 2 * px, (c, w, h) => {
    c.fillStyle = 'rgb(128, 0, 128)'
    c.fillRect(0, 0, w, h)
    const how = (mode, style, draw) => {
      c.globalCompositeOperation = mode
      c.fillStyle = style
      draw()
    }
    const darker = (style, draw) => how('multiply', style, draw)
    const lighter = (style, draw) => how('screen', style, draw)
    const fade = (x0, y0, x1, y1, from, to) => {
      const g = c.createLinearGradient(x0, y0, x1, y1)
      g.addColorStop(0, from)
      g.addColorStop(1, to)
      return g
    }
    const spot = (x, y, r, from, to) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, from)
      g.addColorStop(1, to)
      return g
    }
    // What crosses the right end comes in again at the left.
    const around = (x, reach, draw) => {
      draw(x)
      if (x + reach > w) draw(x - w)
      if (x - reach < 0) draw(x + w)
    }
    const strip = (name, draw) => {
      const [a, b] = strips[name]
      c.save()
      c.beginPath()
      c.rect(0, h - b * px, w, (b - a) * px)
      c.clip()
      c.translate(0, h - b * px)
      draw((b - a) * px)
      c.restore()
    }
    const mottle = (high, seed, count) => {
      for (let i = 0; i < count; i++) {
        const r = 40 + 130 * rnd(i, seed, 1)
        const y = rnd(i, seed, 3) * high
        const light = rnd(i, seed, 4) < 0.42
        around(rnd(i, seed, 2) * w, r, (x) => {
          const draw = () => c.fillRect(x - r, y - r, 2 * r, 2 * r)
          if (light) lighter(spot(x, y, r, 'rgba(70, 0, 0, 0.55)', 'rgba(70, 0, 0, 0)'), draw)
          else darker(spot(x, y, r, 'rgba(120, 255, 255, 0.6)', 'rgba(120, 255, 255, 0)'), draw)
        })
      }
    }
    // Rust water that has run down.
    const streak = (x, y, wide, long, strong) => {
      const draw = () => c.fillRect(x - wide / 2, y, wide, long)
      lighter(fade(0, y, 0, y + long, 'rgba(0, 130, 0, ' + strong + ')', 'rgba(0, 130, 0, 0)'), draw)
      darker(fade(0, y, 0, y + long, 'rgba(150, 255, 255, ' + strong + ')', 'rgba(150, 255, 255, 0)'), draw)
    }
    // A flake of paint that has come off: a light rim, bare metal in the middle.
    const flake = (x, y, r, seed) => {
      const shape = (k) => {
        c.beginPath()
        for (let j = 0; j < 9; j++) {
          const a = (j / 9) * Math.PI * 2,
            far = r * k * (0.55 + 0.75 * rnd(seed, j, 6))
          c.lineTo(x + Math.cos(a) * far * 1.25, y + Math.sin(a) * far)
        }
        c.fill()
      }
      lighter('rgba(110, 0, 0, 0.8)', () => shape(1.22))
      how('darken', 'rgb(255, 255, 92)', () => shape(1.05))
      how('lighten', 'rgb(0, 235, 0)', () => shape(1))
      if (r > 5) how('darken', 'rgb(70, 255, 255)', () => shape(0.62))
    }
    const rivet = (x, y, r, seed) => {
      const rusty = rnd(seed, 7) < 0.38
      if (rusty) lighter(spot(x, y, r * 2.1, 'rgba(0, 190, 0, 0.9)', 'rgba(0, 190, 0, 0)'), () => c.fillRect(x - 24, y - 24, 48, 48))
      if (rusty) streak(x, y + r * 0.5, r * 1.1, 26 + 60 * rnd(seed, 8), 0.8)
      const disc = (dx, dy, k) => {
        c.beginPath()
        c.arc(x + dx, y + dy, r * k, 0, 7)
        c.fill()
      }
      darker(spot(x + 1, y + r * 0.6, r * 1.9, 'rgba(60, 255, 255, 0.95)', 'rgba(60, 255, 255, 0)'), () => disc(1, r * 0.6, 1.9))
      how('lighten', spot(x, y, r, 'rgb(0, 0, 255)', 'rgb(0, 0, 150)'), () => disc(0, 0, 1))
      how('lighten', 'rgb(138, 0, 0)', () => disc(0, 0, 1))
      lighter(spot(x - r * 0.25, y - r * 0.4, r * 0.8, 'rgba(150, 0, 0, 0.95)', 'rgba(150, 0, 0, 0)'), () => disc(0, 0, 0.96))
    }

    strip('plate', (high) => {
      mottle(high, 11, 80)
      // Shade below the flange and beside the ribs, one of which stands at every metre.
      darker(fade(0, 0, 0, 120, 'rgba(80, 255, 255, 0.95)', 'rgba(80, 255, 255, 0)'), () => c.fillRect(0, 0, w, 120))
      for (let i = 0; i <= 4; i++)
        for (const k of [-1, 1])
          darker(fade(i * px, 0, i * px + k * 66, 0, 'rgba(70, 255, 255, 0.9)', 'rgba(70, 255, 255, 0)'), () => c.fillRect(i * px + (k < 0 ? -66 : 0), 0, 66, high))
      for (let i = 0; i < 74; i++) streak(rnd(i, 21) * w, high * 0.5 * rnd(i, 22) ** 2, 2 + 13 * rnd(i, 23) ** 2, 50 + 250 * rnd(i, 24), 0.35 + 0.5 * rnd(i, 25))
      // Dirt and wet from the ground.
      darker(fade(0, high, 0, high - 110, 'rgba(110, 255, 255, 0.95)', 'rgba(110, 255, 255, 0)'), () => c.fillRect(0, high - 110, w, 110))
      lighter(fade(0, high, 0, high - 80, 'rgba(0, 120, 0, 0.8)', 'rgba(0, 120, 0, 0)'), () => c.fillRect(0, high - 80, w, 80))
      for (let i = 0; i < 46; i++) {
        // Most flakes come off at the ribs and along the foot.
        const kind = rnd(i, 31)
        const x0 = kind < 0.4 ? Math.floor(rnd(i, 32) * 4) * px + (rnd(i, 33) < 0.5 ? 26 : px - 26) : rnd(i, 32) * w
        const y0 = kind > 0.4 && kind < 0.75 ? high - 14 - 40 * rnd(i, 34) : rnd(i, 34) * high
        const some = 2 + Math.floor(rnd(i, 35) * 9)
        for (let j = 0; j < some; j++) {
          const r = 2 + 13 * rnd(i, j, 36) ** 3
          const x = x0 + (rnd(i, j, 37) - 0.5) * 90,
            y = y0 + (rnd(i, j, 38) - 0.5) * 76
          if (r > 6) streak(x, y, r * 1.2, 50 + 120 * rnd(i, j, 39), 0.75)
          flake(x, y, r, i * 40 + j)
        }
      }
    })
    strip('rivets', (high) => {
      mottle(high, 12, 24)
      lighter('rgba(90, 0, 0, 0.8)', () => c.fillRect(0, 0, w, 5))
      darker('rgba(90, 255, 255, 0.9)', () => c.fillRect(0, high - 6, w, 6))
      for (let i = 0; i < 30; i++) flake(rnd(i, 41) * w, rnd(i, 42) < 0.5 ? 3 : high - 5, 2 + 7 * rnd(i, 43) ** 2, 900 + i)
      for (let x = 32; x < w; x += 64) rivet(x, high * 0.46, 11, x)
    })
    strip('flutes', (high) => {
      mottle(high, 13, 60)
      const pitch = high / 8
      how('darken', 'rgb(255, 255, 0)', () => c.fillRect(0, 0, w, high))
      // Round ribs with narrow grooves between them, lit from above.
      for (let y = 0; y < high; y++) {
        const f = (y / pitch) % 1
        const out = Math.sin(Math.PI * f) ** 0.7
        const lit = Math.cos(Math.PI * f) * Math.min(1, out * 1.6)
        const row = () => c.fillRect(0, y, w, 1)
        how('lighten', 'rgb(0, 0, ' + Math.round(60 + 160 * out) + ')', row)
        if (lit > 0) lighter('rgba(120, 0, 0, ' + (0.55 * lit).toFixed(3) + ')', row)
        else darker('rgba(70, 255, 255, ' + (0.75 * -lit).toFixed(3) + ')', row)
        if (out < 0.35) darker('rgba(40, 255, 255, 0.8)', row)
      }
      for (let i = 0; i < 60; i++) streak(rnd(i, 51) * w, high * 0.7 * rnd(i, 52), 3 + 20 * rnd(i, 53), 60 + 160 * rnd(i, 54), 0.35)
      // The sheets overlap every two metres.
      for (const x of [0, w / 2]) {
        darker('rgba(40, 255, 255, 0.9)', () => c.fillRect(x, 0, 4, high))
        lighter('rgba(120, 0, 0, 0.6)', () => c.fillRect(x + 4, 0, 5, high))
        for (let j = 0; j < 8; j++) rivet(x + 26, (j + 0.5) * pitch, 7, x + j)
      }
      for (let i = 0; i < 26; i++) flake(rnd(i, 55) * w, (Math.floor(rnd(i, 56) * 8) + 0.5) * pitch, 2 + 6 * rnd(i, 57) ** 2, 950 + i)
    })
    strip('flange', (high) => {
      mottle(high, 14, 30)
      // Tools, boots and hands have polished the edges.
      for (let i = 0; i < 150; i++) {
        const y = rnd(i, 61) * high,
          long = 20 + 260 * rnd(i, 63) ** 2
        lighter('rgba(170, 0, 0, ' + (0.12 + 0.4 * rnd(i, 64)) + ')', () => c.fillRect(rnd(i, 62) * w, y, long, 1.4))
      }
      for (let i = 0; i < 90; i++) flake(rnd(i, 65) * w, rnd(i, 66) < 0.6 ? 2 + 5 * rnd(i, 67) : high - 3 - 5 * rnd(i, 67), 2 + 9 * rnd(i, 68) ** 2, 1000 + i)
      for (let x = 64; x < w; x += 128) for (const y of [0.27, 0.73]) rivet(x, high * y, 9, x + y * 10)
    })
    c.globalCompositeOperation = 'source-over'
  })
  map.colorSpace = T.NoColorSpace
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 8
  return map
}

// --------------------------------------------------------------------- shapes

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const apart = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2])

// A riveted box bar between two places. `side` is the direction in which it is
// `wide`, it is `deep` in the one that is left.
export function bar(kit, p, q, side, wide, deep, tint, { name = 'rivets', start = 0 } = {}) {
  const long = apart(p, q)
  const out = unit(cross(unit(add(q, p, -1)), side))
  const at = (e, i, j) => add(add(e, side, (i * wide) / 2), out, (j * deep) / 2)
  const [foot, head] = strips[name]
  for (const [i, j, m, n] of [
    [-1, 1, 1, 1],
    [1, 1, 1, -1],
    [1, -1, -1, -1],
    [-1, -1, -1, 1],
  ]) {
    // Rivets stay round: on a wide face they are larger and further apart.
    const size = (i === m ? deep : wide) / (head - foot)
    kit.face(at(p, i, j), at(q, i, j), at(q, m, n), at(p, m, n), tint, ...on(name, start, start + long / size))
  }
}
// Two bars tied together by a zigzag of flat irons, as posts were built in the
// days of rivets.
export function laced(kit, p, q, side, wide, deep, tint, { pitch = 0.42, thick = 0.09 } = {}) {
  const long = apart(p, q)
  const axis = unit(add(q, p, -1)),
    out = unit(cross(axis, side))
  for (const k of [-1, 1]) bar(kit, add(p, side, (k * (wide - thick)) / 2), add(q, side, (k * (wide - thick)) / 2), side, thick, deep, tint, { start: k })
  const n = Math.max(1, Math.round(long / pitch))
  const half = wide / 2 - thick
  for (const k of [-1, 1])
    for (let i = 0; i < n; i++) {
      const way = (i + (k > 0 ? 1 : 0)) % 2 ? 1 : -1
      const at = (f, x, d) => add(add(add(p, axis, long * f + d), side, x), out, (k * deep) / 2)
      const [a, b] = [at(i / n, -way * half, 0), at((i + 1) / n, way * half, 0)]
      const c = [0.05 * axis[0], 0.05 * axis[1], 0.05 * axis[2]]
      kit.face(a, b, add(b, c), add(a, c), tint, ...on('rivets', i * 0.7, i * 0.7 + 0.5, 0.2, 0.8))
    }
}

// One face along the lane between two distances. The profile points are [n, h],
// metres beyond the edge and above the ground, the first one is the lower.
export function run(kit, s, t, k, [n0, h0], [n1, h1], tint, place, low = tint) {
  const [a, b, c, d] = [edge(s, k, n0, h0), edge(t, k, n0, h0), edge(t, k, n1, h1), edge(s, k, n1, h1)]
  const [u0, v0, u1, v1] = place
  if (k < 0) kit.face(a, b, c, d, tint, u0, v0, u1, v1, low)
  else kit.face(b, a, d, c, tint, u1, v0, u0, v1, low)
}
// The same face standing upright: rivets run from its foot to its head.
const post = (kit, s, t, k, [n0, h0], [n1, h1], tint, place) => {
  const [a, b, c, d] = [edge(s, k, n0, h0), edge(t, k, n0, h0), edge(t, k, n1, h1), edge(s, k, n1, h1)]
  if (k < 0) kit.face(b, c, d, a, tint, ...place)
  else kit.face(a, d, c, b, tint, ...place)
}
// Whole metres between two distances, with both ends.
export const bays = (from, to, step = 1) => {
  const list = [from + 0.001]
  for (let s = Math.floor(from / step) * step + step; s < to - 0.2; s += step) if (s > from + 0.2) list.push(s)
  list.push(to - 0.001)
  return list
}

const primer = 0x9a3d22
// Riveted plate girders beside the lane: ribs in line with the edge, the plate a
// hand behind them, a line of light for the rider in front. `foot` is how far
// they reach below the ground of the lane.
export function plateGirder(b, from, to, k, { fine = true, high = 0.8, foot = 1.5, paint: base, line = 0.5 } = {}) {
  if (to - from < 0.05) return
  const kit = b.steel
  const back = 0.085,
    top = high - 0.15
  // Every four metres a plate of its own age.
  const tone = (s, f = 1) => hue(base, f * (0.86 + 0.3 * rnd(Math.floor(s / 4), k, 71)))
  const strip = (s, t, low, high_, f, place) => run(kit, s, t, k, low, high_, tone((s + t) / 2, f), place)
  for (const [s, t] of pairs(bays(from, to, fine ? 2 : 8))) {
    // The outer side, and what is below the ground of the lane.
    strip(s, t, [0, -foot], [0, -0.02], 0.7, on('plate', s, t))
    strip(s, t, [0.13, high - 0.03], [0.13, -foot], 0.8, on('plate', s, t, 1, 0))
    strip(s, t, [0.3, -foot], [0, -foot], 0.5, on('flange', s, t))
    // Angle irons at the foot and at the head, and the flange on top.
    strip(s, t, [0, -0.02], [0, 0.12], 1, on('rivets', s, t))
    strip(s, t, [0, 0.12], [back, 0.13], 1.1, on('flange', s, t, 0.4, 0.8))
    strip(s, t, [back, top], [0, top], 0.4, on('flange', s, t, 0.3, 0.6))
    strip(s, t, [0, top], [0, high - 0.025], 1, on('rivets', s, t))
    strip(s, t, [-0.012, high - 0.025], [-0.012, high], 1.5, on('flange', s, t, 0, 0.12))
    strip(s, t, [-0.012, high], [0.26, high], 1.12, on('flange', s, t))
    if (fine) {
      // The lamp strip lies in a dark channel.
      run(b.solid, s, t, k, [-0.008, line - 0.025], [-0.008, line + 0.07], [0.02, 0.022, 0.024], [0, 0, 1, 1])
      run(b.solid, s, t, k, [-0.008, line + 0.07], [back, line + 0.07], [0.05, 0.052, 0.054], [0, 0, 1, 1])
    }
    run(b.glow, s, t, k, [-0.02, line], [-0.02, line + 0.045], k < 0 ? amberLight : blueLight, [0, 0, 1, 1])
  }
  const spots = bays(from, to, fine ? 1 : 8)
  for (const [s, t] of pairs(spots)) {
    // Plates differ, so the picture turns up in another order each time.
    const i = Math.round(s),
      part = Math.floor(rnd(i, k, 73) * 4)
    const [u, v] = !fine || t - s < 0.99 ? [s, t] : rnd(i, k, 72) < 0.5 ? [part + 1, part] : [part, part + 1]
    const patched = fine && rnd(i, k, 74) < 0.05
    run(kit, s, t, k, [back, 0.1], [back, top], patched ? hue(primer, 0.8) : tone((s + t) / 2), on('plate', u, v, 0.02, 0.98))
  }
  if (fine) for (const s of spots.slice(0, -1)) rib(kit, s, k, from, to, back, top, tone(s, 1.12))
}
function rib(kit, s, k, from, to, back, top, tint) {
  // A cover plate where two girders meet.
  const splice = Math.round(s) % 8 === 0
  const half = splice ? 0.24 : 0.045,
    n = splice ? 0.03 : 0
  const [p, q] = [s - half, s + half]
  if (p < from || q > to) return
  const rivets = on('rivets', s, s + 0.5)
  if (splice) {
    run(kit, p, q, k, [n, 0.12], [n, top], tint, on('plate', 0.25, 0.73, 0.1, 0.9))
    for (const x of [p + 0.05, q - 0.05]) post(kit, x - 0.05, x + 0.05, k, [n - 0.012, 0.12], [n - 0.012, top], tint, rivets)
  } else post(kit, p, q, k, [n, 0.12], [n, top], tint, rivets)
  // Its narrow sides, one towards the rider and one away from him.
  for (const [x, f] of [
    [p, 0.85],
    [q, 0.5],
  ]) {
    const [e, g] = [edge(x, k, n, 0.12), edge(x, k, back, 0.12)]
    const [l, r] = (k < 0) === (x === p) ? [g, e] : [e, g]
    kit.face(l, r, up(r, top - 0.12), up(l, top - 0.12), tint.map((v) => v * f), ...on('flange', s, s + 0.5, 0.3, 0.6))
  }
}
export function* pairs(list) {
  for (let i = 0; i + 1 < list.length; i++) yield [list[i], list[i + 1]]
}
