import { douro } from './courses/douro.js'
import { add, hue, lerp, up } from './kit.js'
import { rnd } from './utils.js'
import { cellar, lampLight, lamps } from './valley-air.js'
import { cart } from './valley-farm.js'
import { beside, edge, floorOf } from './valley-land.js'
import { azure, bunting, cream, iron, oak, site, white, wine } from './valley-sights.js'

const { route, point, gapAt } = douro
const [mouth, exit] = cellar

// Houses along the alleys: where each begins and ends, on both sides. A few
// plots stay open for a garden wall, so that sun and valley come in.
const plots = []
for (const k of [-1, 1])
  for (const [from, to] of [
    [2062, 2229],
    [2349, 2434],
  ]) {
    let s = from,
      i = k > 0 ? 40 : 0
    while (s < to - 1) {
      const r = rnd(from, i, 71)
      let long = 3 + Math.round(r * 2)
      if (to - s - long < 3) long = to - s
      const garden = long < 5 && rnd(from, i, 72) > 0.8 && s > from + 6 && s < to - 8
      plots.push({
        s,
        t: s + long,
        k,
        garden,
        style: Math.floor(rnd(from, i, 73) * 4),
        high: 4.7 + 1.5 * rnd(from, i, 74),
        seed: i + from,
      })
      s += long
      i++
    }
  }

function roof(b, s, t, k, y, near, far, rise, eave = 0.34) {
  const mid = (near + far) / 2
  const at = (x, n, h) => {
    const p = edge(x, k, n)
    p[1] = y + h
    return p
  }
  const tone = 0.82 + 0.3 * rnd(Math.round(s), k, 81)
  const tint = hue(0xffffff, tone)
  const cuts = [s]
  while (cuts.at(-1) + 1.4 < t) cuts.push(cuts.at(-1) + 1)
  cuts.push(t)
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1],
      c = cuts[i]
    b.roof.face(
      at(a, near - eave, -0.16),
      at(c, near - eave, -0.16),
      at(c, mid, rise),
      at(a, mid, rise),
      tint,
      a / 1.7,
      0,
      c / 1.7,
      1.9,
    )
    b.roof.face(
      at(a, far + eave, -0.16),
      at(c, far + eave, -0.16),
      at(c, mid, rise),
      at(a, mid, rise),
      tint,
      a / 1.7,
      0,
      c / 1.7,
      1.9,
    )
    // Boarded eaves, seen from the lane below.
    b.timber.face(
      at(a, near - eave, -0.19),
      at(c, near - eave, -0.19),
      at(c, near + 0.02, -0.02),
      at(a, near + 0.02, -0.02),
      hue(0x9b8468),
      a / 2.6,
      0,
      c / 2.6,
      0.2,
    )
    b.solid.face(
      at(a, near - eave, -0.2),
      at(c, near - eave, -0.2),
      at(c, near - eave, -0.1),
      at(a, near - eave, -0.1),
      hue(0x7c3f2a, tone),
    )
  }
  return at
}

// One house: a painted front on the lane, blank sides and a clay roof.
function house(b, plot, fine) {
  const { s, t, k, style, high, seed } = plot
  const y = route(s).y,
    top = y + high
  const deep = 5.4,
    rise = 1.25
  const pale = style === 2
  const wall = pale ? b.lime : b.schist
  const tint = pale ? hue(white) : hue(0xffffff, 0.92)
  const stride = fine ? 1 : t - s
  for (let a = s; a < t - 0.01; a += stride) {
    const c = Math.min(t, a + stride)
    const p = edge(a, k, 0.02),
      q = edge(c, k, 0.02)
    const u = (x) => 0.25 * style + 0.004 + 0.242 * ((k > 0 ? x - s : t - x) / (t - s))
    const flat = ([x, , z], h) => [x, h, z]
    b.house.face(
      flat(p, y),
      flat(q, y),
      flat(q, top),
      flat(p, top),
      hue(0xffffff, 0.98),
      u(a),
      0.004,
      u(c),
      0.996,
      hue(0xffffff, 0.8),
    )
    // The lane drops along the front, so a stone foot makes up the difference.
    const foot = [up(p, -0.4), up(q, -0.4)]
    b.schist.face(
      foot[0],
      foot[1],
      flat(q, y),
      flat(p, y),
      hue(0xffffff, 0.8),
      a / 2.6,
      0,
      c / 2.6,
      (y - q[1] + 0.4) / 2.6,
      hue(0xffffff, 0.5),
    )
  }
  const at = roof(b, s, t, k, top, 0, deep, rise)
  for (const x of [s, t]) {
    wall.face(
      at(x, 0, -high - 3),
      at(x, deep, -high - 3),
      at(x, deep, 0),
      at(x, 0, 0),
      tint,
      0,
      0,
      deep / 2.6,
      (high + 3) / 2.6,
    )
    wall.face(
      at(x, 0, 0),
      at(x, deep, 0),
      at(x, deep / 2, rise - 0.02),
      at(x, deep / 2, rise - 0.02),
      tint,
      0,
      0,
      deep / 2.6,
      0.5,
    )
  }
  wall.face(
    at(s, deep, -high - 4),
    at(t, deep, -high - 4),
    at(t, deep, 0),
    at(s, deep, 0),
    tint,
    0,
    0,
    (t - s) / 2.6,
    (high + 4) / 2.6,
  )
  if (rnd(seed, 82) > 0.45) {
    const x = s + 1 + rnd(seed, 83) * (t - s - 2)
    const p = at(x, 1.4 + 2.4 * rnd(seed, 84), 0.3)
    b.lime.block(p, [0.62, 1.75, 0.62], route(x).a, hue(white, 0.95))
    b.roof.block(up(p, 1.75), [0.78, 0.14, 0.78], route(x).a, hue(0xffffff))
  }
  // The first house of an alley shows its side to whoever arrives.
  if (s === 2062 || s === 2349) {
    const face = (n, h, d) => at(s - d, n, h)
    for (const [n, h, w, tall] of [
      [1.5, -1.9, 0.46, 1.15],
      [3.7, -1.9, 0.46, 1.15],
      [2.6, -4.6, 0.62, 2],
    ]) {
      b.rock.face(
        face(n - w * 1.5, h - 0.12, 0.03),
        face(n + w * 1.5, h - 0.12, 0.03),
        face(n + w * 1.5, h + tall + 0.22, 0.03),
        face(n - w * 1.5, h + tall + 0.22, 0.03),
        hue(0xe9e0d0),
      )
      b.solid.face(
        face(n - w, h, 0.05),
        face(n + w, h, 0.05),
        face(n + w, h + tall, 0.05),
        face(n - w, h + tall, 0.05),
        hue(tall > 1.5 ? 0x23519b : 0x27303c),
      )
      if (tall < 1.5)
        for (const k of [-1, 1])
          b.solid.face(
            face(n + k * w * 1.55, h, 0.06),
            face(n + k * w * 2.5, h, 0.06),
            face(n + k * w * 2.5, h + tall, 0.06),
            face(n + k * w * 1.55, h + tall, 0.06),
            hue(0x2f6b57),
          )
    }
  }
  if (!fine) return
  // Geraniums on a shelf under the upper window.
  if (rnd(seed, 85) > 0.4) {
    const m = (s + t) / 2
    const h = y + high * 0.56
    for (let i = 0; i < 5; i++) {
      const p = edge(m - 0.5 + i * 0.25, k, -0.05)
      p[1] = h + 0.05
      b.solid.rock(
        p[0],
        p[1],
        p[2],
        [0.12, 0.12, 0.12],
        i,
        seed + i,
        hue([0xc22a2a, 0xd8475c, 0x4c7a34][i % 3], 0.9),
        false,
      )
    }
  }
}
// A garden behind a low wall: vines on a trellis catch the sun.
function garden(b, { s, t, k }, fine) {
  for (let x = s; x < t; x++) {
    const p = edge(x, k),
      q = edge(x + 1, k)
    const h = 1.25
    b.schist.face(
      up(p, -0.4),
      up(q, -0.4),
      up(q, h),
      up(p, h),
      hue(0xffffff),
      x / 2.6,
      0,
      (x + 1) / 2.6,
      0.64,
      hue(0xffffff, 0.55),
    )
    const a = edge(x, k, 0.4),
      d = edge(x + 1, k, 0.4)
    b.schist.face(
      up(p, h),
      up(q, h),
      up(d, h),
      up(a, h),
      hue(0xffffff, 1.05),
      x / 2.6,
      0,
      (x + 1) / 2.6,
      0.16,
    )
    b.schist.face(up(a, -4), up(d, -4), up(d, h), up(a, h), hue(0xffffff, 0.8), x / 2.6, 0, (x + 1) / 2.6, 2)
    const far = [edge(x, k, 1.3, h - 0.4), edge(x + 1, k, 1.3, h - 0.4)]
    b.vines.face(
      far[0],
      far[1],
      up(far[1], 1.5),
      up(far[0], 1.5),
      hue(0xffffff, 0.95),
      x / 3.72,
      0.35,
      (x + 1) / 3.72,
      1,
    )
    if (fine && x % 2 === 0) b.solid.tube([up(p, h), up(p, 2.7)], 0.05, hue(oak), 6)
  }
}
// Beams across the lane with a roof of vine leaves.
function pergola(b, s, fine) {
  const h = 2.95
  const a = edge(s, -1, 0.25, h),
    d = edge(s, 1, 0.25, h)
  b.solid.tube([a, d], 0.06, hue(oak), fine ? 6 : 3)
  const p = edge(s + 1, -1, 0.25, h),
    q = edge(s + 1, 1, 0.25, h)
  for (const [lift, u, v] of [
    [0.1, 0.35, 1],
    [0.2, 1.1, 0.6],
  ])
    b.vines.face(
      up(a, lift),
      up(p, lift),
      up(q, lift + 0.05),
      up(d, lift + 0.05),
      hue(0xffffff, 0.9),
      s / 3.72 + u,
      0.42,
      (s + 1) / 3.72 + u,
      v,
    )
}
// Washing on a line between two upper floors.
function washing(b, s, h) {
  const a = edge(s, -1, 0, h),
    d = edge(s, 1, 0, h + 0.1)
  b.solid.tube([a, lerp(add(a, [0, -0.1, 0]), d, 0.5), d], 0.006, hue(iron), 3)
  const n = 3
  for (let i = 0; i < n; i++) {
    const p = lerp(a, d, (i + 0.15) / n),
      q = lerp(a, d, (i + 0.85) / n)
    const long = 0.5 + 0.35 * rnd(s, i, 88)
    b.cloth.face(
      up(p, -long),
      up(q, -long - 0.04),
      up(q, -0.05),
      up(p, -0.05),
      hue([0xf4efe2, 0x9db8d2, 0xd9b26a, 0xb0413e, 0xf4efe2][Math.floor(rnd(s, i, 89) * 5)], 0.95),
    )
  }
}
// A stone arch from house to house.
function archway(b, s, fine, high = 3.1) {
  const { a } = route(s)
  const n = 8
  const ring = (at, r) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = Math.PI * (i / n)
      const { w } = route(at)
      return point(at, -Math.cos(t) * (w + r), high - 0.75 + Math.sin(t) * (0.75 + r))
    })
  const inner = ring(s, 0.02),
    back = ring(s + 0.7, 0.02)
  b.schist.sheet([inner, back], (i, j) => [hue(0xffffff, 0.8), j / 4, i * 0.3])
  for (const at of [s, s + 0.7]) {
    const low = ring(at, 0.02)
    for (let i = 0; i < n; i++) {
      const roofline = (p) => [p[0], route(at).y + high + 1.15, p[2]]
      b.schist.face(
        low[i],
        low[i + 1],
        roofline(low[i + 1]),
        roofline(low[i]),
        hue(0xffffff, 0.95),
        i / 4,
        0,
        (i + 1) / 4,
        0.4,
      )
    }
  }
  if (fine) b.rock.block(point(s - 0.06, 0, high - 0.12), [0.34, 0.62, 0.2], a, hue(0xeee4d2))
}
function lantern(b, s, k, h = 2.75) {
  const wall = edge(s, k, 0, h),
    arm = edge(s, k, -0.24, h + 0.14)
  b.solid.tube([wall, arm], 0.014, hue(iron), 4)
  b.solid.block(up(arm, -0.3), [0.17, 0.04, 0.17], route(s).a, hue(iron))
  b.glow.block(up(arm, -0.26), [0.13, 0.2, 0.13], route(s).a, hue(0xffc873))
  b.solid.block(up(arm, -0.06), [0.19, 0.06, 0.19], route(s).a, hue(iron))
}

export function village(b, start, fine) {
  const here = (s) => s >= start && s < start + 40
  for (const plot of plots) if (here(plot.s)) (plot.garden ? garden : house)(b, plot, fine)
  for (let s = 2118; s < 2132; s++) if (here(s)) pergola(b, s, fine)
  for (let s = 2196; s < 2208; s++) if (here(s)) pergola(b, s, fine)
  for (const s of [2104, 2172, 2366, 2408]) if (here(s)) archway(b, s, fine)
  if (here(mouth)) portal(b, mouth, fine)
  if (here(exit)) portal(b, exit, fine)
  if (here(2320)) square(b, fine)
  if (here(2452)) rooftops(b, fine)
  if (!fine) return
  for (const [s, h] of [
    [2076, 4.1],
    [2092, 4.3],
    [2146, 4.2],
    [2160, 4.4],
    [2186, 4],
    [2216, 4.1],
    [2358, 4.3],
    [2390, 4.2],
    [2428, 4.3],
  ])
    if (here(s)) washing(b, s, h)
  for (let s = 2068; s < 2226; s += 11) if (here(s)) lantern(b, s, (s / 11) % 2 < 1 ? -1 : 1)
  for (let s = 2352; s < 2432; s += 11) if (here(s)) lantern(b, s, (s / 11) % 2 < 1 ? -1 : 1)
}

// ------------------------------------------------------------------- cellar

const wide = 1.62,
  spring = 1.9,
  crown = 2.05
const ribs = 12
const vaultAt = (s, i, off = 0) => {
  const { w } = route(s)
  const half = w + wide - off
  if (i === 0 || i === ribs) return point(s, (i ? 1 : -1) * half, -0.05)
  const t = (Math.PI * (i - 1)) / (ribs - 2)
  return point(s, -Math.cos(t) * half, spring + Math.sin(t) * (crown - off))
}
// Rows of barrels lie on both sides with their heads to the lane, two high.
export function vault(b, s, fine) {
  const t = s + 1
  const ring = (x) => Array.from({ length: ribs + 1 }, (_, i) => vaultAt(x, i))
  b.schist.sheet([ring(s), ring(t)], (i, j) => [lampLight(i ? t : s, 0.72), j / 3.2, (i ? t : s) / 2.6])
  for (const k of [-1, 1])
    b.cobble.face(
      edge(s, k, 0, -0.01),
      edge(t, k, 0, -0.01),
      edge(t, k, wide, -0.01),
      edge(s, k, wide, -0.01),
      lampLight(s, 0.5),
      0,
      s / 2.3,
      0.7,
      t / 2.3,
    )
  // Granite ribs carry the vault.
  if ((s - mouth) % 9 === 0) {
    const rib = (x, off) => Array.from({ length: ribs + 1 }, (_, i) => vaultAt(x, i, off))
    b.rock.sheet([rib(s, 0), rib(s, 0.22), rib(s + 0.45, 0.22), rib(s + 0.45, 0)], () => [
      lampLight(s, 0.95),
      0,
      0,
    ])
  }
  if (lamps.includes(s)) {
    const p = point(s, 0, spring + crown - 0.2)
    b.solid.tube([p, up(p, -0.85)], 0.01, hue(iron), 3)
    b.solid.tube([up(p, -0.8), up(p, -0.98)], [0.05, 0.24], hue(0x3b3f36), 10)
    b.glow.rock(p[0], p[1] - 1.02, p[2], [0.09, 0.11, 0.09], 0, 1, hue(0xffd08a, 1.25), false)
  }
  if (!fine) return
  for (const k of [-1, 1]) {
    cask(b, s + 0.5, k, 0.5, 1)
    if ((s + (k > 0 ? 3 : 0)) % 13 > 2) cask(b, s + 1, k, 1.32, 2)
  }
}
const staves = 12
function cask(b, s, k, h, row) {
  const { a } = route(s)
  const r = 0.44
  const side = [Math.cos(a) * k, 0, Math.sin(a) * k],
    along = [Math.sin(a), 0, -Math.cos(a)]
  const front = edge(s, k, 0.05, h)
  const tone = 0.8 + 0.4 * rnd(Math.round(s * 2), k, row)
  const ringAt = (d, size) => {
    const c = add(front, side, d)
    return Array.from({ length: staves + 1 }, (_, i) => {
      const t = (i / staves) * Math.PI * 2
      return add(add(c, along, Math.cos(t) * r * size), [0, 1, 0], Math.sin(t) * r * size)
    })
  }
  const wood = lampLight(s, 0.9 * tone),
    dim = lampLight(s, 0.4 * tone)
  // Oak staves, an iron hoop, more staves. Its back end lies in the dark.
  const rows = [ringAt(0, 0.88), ringAt(0.1, 0.92), ringAt(0.62, 1.02), ringAt(1.3, 0.88)]
  b.timber.sheet(rows, (i, j) => [i < 3 ? wood : dim, j / 5, i * 0.2], k < 0)
  for (const [d, size] of [
    [0.03, 0.915],
    [0.24, 0.975],
    [1.02, 0.975],
  ])
    b.solid.sheet([ringAt(d, size), ringAt(d + 0.055, size + 0.006)], () => [lampLight(s, 0.12), 0, 0], k < 0)
  // The head sits a little inside the rim.
  const hub = add(front, side, 0.05)
  const rim = ringAt(0.05, 0.83)
  const n = [-side[0], 0, -side[2]]
  const face = lampLight(s, 1.05 * tone)
  const c = b.timber.vertex(hub, n, face, 0.5, 0.5)
  const first = rim.map((p, i) =>
    b.timber.vertex(
      p,
      n,
      face,
      0.5 + Math.cos((i / staves) * 6.283) * 0.17,
      0.5 + Math.sin((i / staves) * 6.283) * 0.17,
    ),
  )
  for (let i = 0; i < staves; i++) b.timber.index.push(c, first[i], first[i + 1])
  // Chalk marks of the harvest on some of them.
  if (rnd(Math.round(s * 2), k, row + 7) > 0.55) {
    const at = (x, y) => add(add(add(front, side, 0.045), along, x * 0.24), [0, 1, 0], y * 0.13)
    b.print.face(at(k, -1), at(-k, -1), at(-k, 1), at(k, 1), lampLight(s, 0.75), 0.21, 0.8775, 0.79, 0.9325)
  }
}
// The gate of the cellar: a broad arch in a schist front with granite voussoirs.
function portal(b, s, fine) {
  const out = s === mouth ? -0.06 : 0.06
  const high = s === mouth ? 7.2 : 6.4
  const { a, y } = route(s)
  const side = 6.5
  const n = 12
  const open = (r) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const t = Math.PI * (i / n)
      const { w } = route(s)
      return point(s, -Math.cos(t) * (w + 0.12 + r), 1.55 + Math.sin(t) * (1.5 + r))
    })
  const ring = open(0),
    outer = open(0.42)
  const shift = (p) => [p[0] + Math.sin(a) * out, p[1], p[2] - Math.cos(a) * out]
  const top = (p) => [p[0], y + high, p[2]]
  for (let i = 0; i < n; i++) {
    b.schist.face(
      ring[i],
      ring[i + 1],
      top(ring[i + 1]),
      top(ring[i]),
      hue(0xffffff, 0.95),
      i / 5,
      0.6,
      (i + 1) / 5,
      2.4,
    )
    b.rock.face(
      shift(ring[i]),
      shift(ring[i + 1]),
      shift(outer[i + 1]),
      shift(outer[i]),
      hue(0xeee2ce, 0.9 + 0.2 * rnd(i, 3)),
    )
  }
  for (const k of [-1, 1]) {
    const { w } = route(s)
    const p = point(s, k * (w + 0.12), -0.5),
      q = point(s, k * (w + side), -3)
    q[1] = p[1] - 2
    b.schist.face(
      [p[0], q[1], p[2]],
      q,
      [q[0], y + high, q[2]],
      [p[0], y + high, p[2]],
      hue(0xffffff, 0.95),
      0,
      0,
      side / 2.6,
      (high + 2) / 2.6,
    )
    b.rock.face(
      shift(point(s, k * (w + 0.12), -0.3)),
      shift(point(s, k * (w + 0.54), -0.3)),
      shift(point(s, k * (w + 0.54), 1.55)),
      shift(point(s, k * (w + 0.12), 1.55)),
      hue(0xeee2ce),
    )
    // Oak doors folded back, and a lamp on either side.
    b.timber.face(
      shift(point(s, k * (w + 0.6), -0.2)),
      shift(point(s, k * (w + 1.7), -0.2)),
      shift(point(s, k * (w + 1.7), 2.7)),
      shift(point(s, k * (w + 0.6), 2.2)),
      hue(0x8a6243),
      0,
      0,
      1.1,
      0.42,
    )
    if (fine) {
      const l = shift(shift(point(s, k * (w + 1.15), 2.95)))
      b.glow.rock(l[0], l[1], l[2], [0.1, 0.13, 0.1], 0, 1, hue(0xffcf8a, 1.1), false)
    }
  }
  // The building behind the front, so nobody sees through it from above.
  if (s !== mouth) return
  for (let x = mouth; x < exit; x += 4) {
    const c = Math.min(exit, x + 4)
    const h = high - 0.6
    b.roof.face(
      point(x, -side, h),
      point(c, -side, h),
      point(c, 0, h + 2),
      point(x, 0, h + 2),
      hue(0xffffff, 0.92),
      x / 1.7,
      0,
      c / 1.7,
      4,
    )
    b.roof.face(
      point(x, side, h),
      point(c, side, h),
      point(c, 0, h + 2),
      point(x, 0, h + 2),
      hue(0xffffff, 0.92),
      x / 1.7,
      0,
      c / 1.7,
      4,
    )
    for (const k of [-1, 1])
      b.schist.face(
        point(x, k * side, -5),
        point(c, k * side, -5),
        point(c, k * side, h),
        point(x, k * side, h),
        hue(0xffffff, 0.9),
        x / 2.6,
        0,
        c / 2.6,
        4.4,
      )
  }
  for (const [x, h] of [
    [mouth, high],
    [exit, 6.4],
  ]) {
    const g = (m, v) => point(x, m, v)
    b.schist.face(g(-side, h), g(side, h), g(0, h + 1.9), g(0, h + 1.9), hue(0xffffff, 0.95), 0, 0, 5, 0.75)
  }
}

// ------------------------------------------------------------------- square

function square(b, fine) {
  const { a } = route(2333)
  // House fronts stand around it, set back behind the crowd.
  for (const k of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const s = 2316 + i * 5,
        t = s + 5
      const n = 8.4 + 1.2 * rnd(i, k, 97)
      const style = (i + (k > 0 ? 2 : 0)) % 4
      const y = route(s).y - 0.2,
        high = 5.4 + rnd(i, k, 98)
      const p = edge(s, k, n),
        q = edge(t, k, n)
      const flat = ([x, , z], h) => [x, h, z]
      b.house.face(
        flat(p, y),
        flat(q, y),
        flat(q, y + high),
        flat(p, y + high),
        hue(0xffffff, 0.98),
        0.25 * style + 0.004,
        0.004,
        0.25 * style + 0.246,
        0.996,
        hue(0xffffff, 0.8),
      )
      b.schist.face(
        flat(p, y - 1.4),
        flat(q, y - 1.4),
        flat(q, y),
        flat(p, y),
        hue(0xffffff, 0.7),
        0,
        0,
        2,
        0.5,
      )
      const at = roof(b, s, t, k, y + high, n, n + 5.4, 1.3)
      for (const x of [s, t])
        (style === 2 ? b.lime : b.schist).face(
          at(x, n, -high - 2),
          at(x, n + 5.4, -high - 2),
          at(x, n + 5.4, 0),
          at(x, n, 0),
          hue(style === 2 ? white : 0xffffff, 0.92),
          0,
          0,
          2,
          3,
        )
    }
  // A fountain with a tiled back and a round basin.
  const at = site(beside(2337, -1, 3.6), a)
  const stone = hue(0xeee4d2)
  b.rock.block(at(-0.9, 0, 0), [0.4, 2.3, 1.9], a, stone)
  b.tile.face(
    at(-0.68, 0.7, -0.75),
    at(-0.68, 0.7, 0.75),
    at(-0.68, 1.95, 0.75),
    at(-0.68, 1.95, -0.75),
    hue(0xffffff),
    0,
    0,
    3,
    2.5,
  )
  b.rock.block(at(-0.9, 2.3, 0), [0.62, 0.18, 2.2], a, stone)
  for (const [x, z, w, d] of [
    [-0.55, 0, 0.2, 2],
    [0.85, 0, 0.2, 2],
    [0.15, -0.9, 1.6, 0.2],
    [0.15, 0.9, 1.6, 0.2],
  ])
    b.rock.block(at(x, -0.1, z), [w, 0.72, d], a, stone)
  b.puddle?.face(
    at(-0.45, 0.5, -0.8),
    at(-0.45, 0.5, 0.8),
    at(0.75, 0.5, 0.8),
    at(0.75, 0.5, -0.8),
    hue(0xffffff),
    -0.3,
    -0.3,
    0.3,
    0.3,
  )
  if (fine)
    for (const z of [-0.35, 0.35])
      b.solid.tube(
        [at(-0.68, 1.15, z), at(-0.5, 1.15, z), at(-0.36, 0.95, z), at(-0.3, 0.5, z)],
        [0.03, 0.022, 0.014, 0.02],
        hue(0xbfd6df),
        5,
      )
  // Parasols of the little bar.
  for (const [s, n, c] of [
    [2325, 4.6, wine],
    [2330, 5.6, cream],
    [2341, 5, azure],
  ]) {
    const p = beside(s, 1, n)
    b.solid.tube([p, up(p, 2.5)], 0.03, hue(0xe9e2d2), 5)
    for (let i = 0; i < 8; i++) {
      const rim = (j) => add(p, [Math.cos((j / 8) * 6.283) * 1.35, 2.05, Math.sin((j / 8) * 6.283) * 1.35])
      b.cloth.face(rim(i), rim(i + 1), up(p, 2.6), up(p, 2.6), hue(i % 2 ? c : cream))
    }
  }
}

// --------------------------------------------------------------- roof jump

// The lane runs out over the roof of a wine store. Below lies a yard with the
// harvest coming in, across it the garden wall of the last house.
function rooftops(b, fine) {
  const jump = gapAt(2460)
  const far = jump.lip + jump.gap
  for (const k of [-1, 1]) {
    // Neighbouring roofs just below the parapet, then further ones down the hill.
    for (const [from, to, n, drop] of [
      [2434, 2443, 0.5, 0.62],
      [2443, 2452, 0.5, 0.9],
    ]) {
      const y = route((from + to) / 2).y - drop
      const at = roof(b, from, to, k, y, n + 0.3, n + 6.2, 1.1, 0.3)
      for (const x of [from, to])
        b.schist.face(
          at(x, n + 0.3, -9),
          at(x, n + 6.2, -9),
          at(x, n + 6.2, 0),
          at(x, n + 0.3, 0),
          hue(0xffffff, 0.9),
          0,
          0,
          2.3,
          3.4,
        )
      b.schist.face(
        at(from, n + 6.2, -9),
        at(to, n + 6.2, -9),
        at(to, n + 6.2, 0),
        at(from, n + 6.2, 0),
        hue(0xffffff, 0.9),
        0,
        0,
        3.4,
        3.4,
      )
    }
    // Houses on both sides of the yard, their eaves below the line of flight.
    const low = floorOf(jump)
    for (const [from, to, n, high, style] of [
      [2453, 2461, 2.6, 4.6, 0],
      [2461, 2470, 3.4, 4.2, 3],
      [2453, 2462, 9.4, 5.6, 1],
      [2462, 2469.5, 10.6, 5.2, 2],
    ]) {
      const flat = ([x, , z], h) => [x, h, z]
      for (let i = 0; i < 2; i++) {
        const u = from + ((to - from) * i) / 2,
          v = from + ((to - from) * (i + 1)) / 2
        const f = (style + i + (k > 0 ? 1 : 0)) % 4
        b.house.face(
          flat(edge(u, k, n), low),
          flat(edge(v, k, n), low),
          flat(edge(v, k, n), low + high),
          flat(edge(u, k, n), low + high),
          hue(0xffffff, 0.98),
          0.25 * f + 0.004,
          0.004,
          0.25 * f + 0.246,
          0.996,
          hue(0xffffff, 0.75),
        )
      }
      const at = roof(b, from, to, k, low + high, n, n + 5.6, 1.15)
      for (const x of [from, to])
        b.schist.face(
          at(x, n, -high),
          at(x, n + 5.6, -high),
          at(x, n + 5.6, 0),
          at(x, n, 0),
          hue(0xffffff, 0.9),
          0,
          0,
          2.1,
          1.7,
        )
    }
  }
  if (!fine) return
  const low = floorOf(jump)
  const c = point(2464, -0.4)
  cart(b, [c[0], low, c[2]], route(2464).a + 1.2)
  for (const [s, n] of [
    [2456, 1.4],
    [2457.2, 1.5],
    [2456.6, 2.5],
  ]) {
    const p = edge(s, 1, n - 1)
    p[1] = low
    b.timber.tube(
      [p, up(p, 0.12), up(p, 0.5), up(p, 0.88), up(p, 1)],
      [0.33, 0.37, 0.42, 0.37, 0.33],
      hue(0xc09a6c),
      10,
      1.2,
      0.4,
    )
    for (const h of [0.14, 0.36, 0.64, 0.86])
      b.solid.tube([up(p, h), up(p, h + 0.05)], 0.425 - Math.abs(h - 0.5) * 0.1, hue(iron), 10)
  }
  bunting(b, edge(2435, -1, 0.1, 3.2), edge(2435, 1, 0.1, 3.2), 0.4, 5)
  bunting(b, edge(far + 4, -1, 0.3, 3.6), edge(far + 4, 1, 0.3, 3.6), 0.6, 6)
}
