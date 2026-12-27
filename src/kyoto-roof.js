import { add, hue, lerp, up } from './kit.js'

// Japanese roofs: tiled slopes with thick eaves, round end tiles, heavy ridges, and
// the swept corners of the temples.

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a) => {
  const l = Math.hypot(...a) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const size = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
// Four tiles side by side and four rows make up one repeat of the picture.
const across = 1.06,
  along = 0.94
export const smoke = 0xd5d8e0

// A round tile end, seen from `out`.
function button(b, [x, y, z], r, [ox, , oz], tint) {
  const s = [-oz, 0, ox]
  const c = [x + ox * 0.02, y, z + oz * 0.02]
  const at = (i) => {
    const a = (i / 6) * 6.283
    return [c[0] + s[0] * Math.cos(a) * r, c[1] + Math.sin(a) * r, c[2] + s[2] * Math.cos(a) * r]
  }
  b.solid.face(at(0), at(1), at(2), at(3), tint)
  b.solid.face(at(3), at(4), at(5), at(0), tint)
}

// A tiled slope from the eave p0-p1 (left to right, seen from outside) up to q0-q1.
export function slope(b, p0, p1, q1, q0, { tint = hue(smoke), thick = 0.13, ends = false, rafters = 0, under = 0x33241b, shift = 0 } = {}, fine = true) {
  const w = size(p0, p1),
    h = size(p0, q0)
  const u0 = shift - w / 2 / across,
    u1 = shift + w / 2 / across
  // The upper corners may lie further in than the lower ones.
  const dir = unit(add(p1, p0, -1))
  const inset = (q, p) => ((q[0] - p[0]) * dir[0] + (q[1] - p[1]) * dir[1] + (q[2] - p[2]) * dir[2]) / across
  const n = unit(cross(add(p1, p0, -1), add(q0, p0, -1)))
  const i = b.roof.vertex(p0, n, tint, u0, 0)
  b.roof.vertex(p1, n, tint, u1, 0)
  b.roof.vertex(q1, n, tint.map((v) => v * 0.94), u1 + inset(q1, p1), h / along)
  b.roof.vertex(q0, n, tint.map((v) => v * 0.94), u0 + inset(q0, p0), h / along)
  b.roof.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  const d = (p) => add(p, [0, -1, 0], thick)
  b.solid.face(d(p0), d(p1), p1, p0, tint.map((v) => v * 0.33), 0, 0, 1, 1, tint.map((v) => v * 0.2))
  if (!fine) return
  b.timber.face(d(p1), d(p0), d(q0), d(q1), hue(under, 0.8), 0, 0, w / 0.9, h / 1.9)
  const out = unit([n[0], 0, n[2]])
  if (ends) {
    const count = Math.max(2, Math.round(w / 0.265))
    for (let j = 0; j <= count; j++) {
      const p = lerp(p0, p1, (j + 0.02) / (count + 0.04))
      button(b, [p[0] + out[0] * 0.015, p[1] - 0.018, p[2] + out[2] * 0.015], 0.052, out, tint.map((v) => v * 0.5))
    }
  }
  if (rafters) {
    const count = Math.max(2, Math.round(w / rafters))
    for (let j = 0; j <= count; j++) {
      const t = (j + 0.25) / (count + 0.5)
      const a = d(lerp(p0, p1, t)),
        e = d(lerp(q0, q1, t))
      beam(b.timber, add(a, add(e, a, -1), 0.04), add(a, add(e, a, -1), 0.92), 0.055, 0.075, hue(under, 1.15), 0.05)
    }
  }
}
// A straight squared timber from a to b, `drop` below the line between them.
export function beam(kit, a, b, wide, high, tint, drop = 0, scale = 1.2) {
  const dir = unit(add(b, a, -1))
  let side = unit(cross(dir, [0, 1, 0]))
  if (Math.abs(dir[1]) > 0.97) side = [1, 0, 0]
  const top = cross(side, dir)
  const at = (p, i, j) => add(add(p, side, (i * wide) / 2), top, (j * high) / 2 - drop)
  const l = size(a, b) / scale
  const quad = (i, j, m, n, k, w) =>
    kit.face(at(a, i, j), at(a, m, n), at(b, m, n), at(b, i, j), tint.map((v) => v * k), 0, 0, w / 0.5, l)
  quad(1, 1, -1, 1, 1.06, wide)
  quad(-1, 1, -1, -1, 0.9, high)
  quad(1, -1, 1, 1, 0.9, high)
  quad(-1, -1, 1, -1, 0.62, wide)
  const cap = tint.map((v) => v * 1.25)
  kit.face(at(a, -1, -1), at(a, -1, 1), at(a, 1, 1), at(a, 1, -1), cap, 0.1, 0.1, 0.12, 0.12)
  kit.face(at(b, 1, -1), at(b, 1, 1), at(b, -1, 1), at(b, -1, -1), cap, 0.1, 0.1, 0.12, 0.12)
}
// The ridge: layered flat tiles under a round cap, with a shield tile at each end.
export function ridge(b, a, c, high = 0.26, tint = hue(smoke), fine = true) {
  const dir = unit(add(c, a, -1))
  const side = unit(cross(dir, [0, 1, 0]))
  const wide = high * 0.52
  const at = (p, i, h) => up(add(p, side, i * wide), h)
  const rows = fine
    ? [
        [-1, -0.05, 0.42],
        [-0.86, high * 0.72, 0.7],
        [-0.5, high * 0.98, 0.95],
        [0, high * 1.12, 1.15],
        [0.5, high * 0.98, 0.95],
        [0.86, high * 0.72, 0.7],
        [1, -0.05, 0.42],
      ]
    : [
        [-1, -0.05, 0.5],
        [0, high * 1.12, 1],
        [1, -0.05, 0.5],
      ]
  b.solid.sheet(
    [a, c].map((p) => rows.map(([i, h]) => at(p, i, h))),
    (i, j) => [tint.map((v) => v * rows[j][2] * 0.4), 0, 0],
    true,
  )
  if (!fine) return
  for (const [p, k] of [
    [a, -1],
    [c, 1],
  ]) {
    const e = add(p, dir, k * 0.05)
    const w = wide * 1.7,
      h = high * 1.55
    const q = (i, j) => up(add(e, side, i * w), j * h)
    const c1 = tint.map((v) => v * 0.36)
    const pts = [q(-1, -0.25), q(1, -0.25), q(0.86, 0.7), q(0, 1.12), q(-0.86, 0.7)]
    b.solid.face(pts[0], pts[1], pts[2], pts[4], c1)
    b.solid.face(pts[4], pts[2], pts[3], pts[3], c1)
  }
}

// One storey of a temple roof: four concave slopes around a middle, the corners swept
// up. `eave` and `top` are half widths, `turn` the heading of its front.
export function skirt(
  b,
  { at: [x, y, z], turn, eave: [ew, ed], top: [tw, td], rise, sweep = 0.45, sag = 0.4, thick = 0.3, tint = hue(smoke), mat = 'roof', wood = 0x4a3325, wall = 0.72, scale = 1 },
  fine = true,
) {
  const cs = Math.cos(turn),
    sn = Math.sin(turn)
  const world = (i, h, j) => [x + i * cs - j * sn, y + h, z + i * sn + j * cs]
  const n = fine ? 10 : 5,
    m = fine ? 5 : 2
  for (let f = 0; f < 4; f++) {
    const even = f % 2 === 0
    const [e, t, eo, to] = even ? [ew, tw, ed, td] : [ed, td, ew, tw]
    const spin = (i, h, j) => (f === 0 ? world(i, h, j) : f === 1 ? world(j, h, -i) : f === 2 ? world(-i, h, -j) : world(-j, h, i))
    const shape = (u, v, drop = 0, squeeze = 1) => {
      const corner = Math.abs(u) ** 5 * (1 - v) ** 2
      const half = e + (t - e) * v,
        out = (eo + (to - eo) * v) * squeeze
      return spin(u * (half + corner * sweep * 0.5), rise * (v * (1 - sag) + sag * v * v) + sweep * corner - drop, out + corner * sweep * 0.4)
    }
    const rows = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => shape((j / n) * 2 - 1, i / m)))
    const long = Math.hypot(eo - to, rise)
    b[mat].sheet(
      rows,
      (i, j) => {
        const u = (j / n) * 2 - 1
        return [tint.map((v) => v * (0.92 + 0.1 * (i / m))), (u * (e + (t - e) * (i / m))) / (across * scale), ((i / m) * long) / (along * scale)]
      },
      false,
    )
    // The thick edge, and the boards and rafters below it.
    const edge = Array.from({ length: n + 1 }, (_, j) => shape((j / n) * 2 - 1, 0))
    const lower = Array.from({ length: n + 1 }, (_, j) => shape((j / n) * 2 - 1, 0, thick, 0.985))
    for (let j = 0; j < n; j++) {
      const c = mat === 'roof' ? tint.map((v) => v * 0.32) : tint.map((v) => v * 0.8)
      if (mat === 'roof') b.solid.face(lower[j], lower[j + 1], edge[j + 1], edge[j], c, 0, 0, 1, 1, c.map((v) => v * 0.7))
      else b[mat].face(lower[j], lower[j + 1], edge[j + 1], edge[j], c, 0, 0, 0.1, 1.4, c.map((v) => v * 0.6))
    }
    const inner = Array.from({ length: n + 1 }, (_, j) => shape((j / n) * 2 - 1, wall, thick + rise * 0.1))
    const c = hue(wood, 0.55)
    b.timber.sheet([lower, inner], (i, j) => [i ? c.map((v) => v * 0.6) : c, (((j / n) * 2 - 1) * e) / 0.9, i * 0.9], true)
    if (!fine) continue
    const count = Math.round((2 * e) / 0.42)
    for (let j = 0; j <= count; j++) {
      const u = ((j + 0.3) / (count + 0.6)) * 2 - 1
      const p = shape(u, 0.015, thick + 0.02, 0.985),
        q = shape(u * 0.98, wall, thick + rise * 0.1 + 0.03)
      beam(b.timber, p, q, 0.09, 0.12, hue(wood, 1.05), 0.05)
    }
    if (mat === 'roof') {
      const tiles = Math.round((2 * e) / 0.33)
      const out = f === 0 ? world(0, 0, 1) : f === 1 ? world(1, 0, 0) : f === 2 ? world(0, 0, -1) : world(-1, 0, 0)
      const dir = [out[0] - x, 0, out[2] - z]
      for (let j = 0; j <= tiles; j++) button(b, up(shape(((j + 0.1) / (tiles + 0.2)) * 2 - 1, 0), -0.03), 0.075, dir, tint.map((v) => v * 0.5))
    }
  }
  // Hips run up from the four corners.
  for (const [i, j] of [
    [1, 1],
    [1, -1],
    [-1, -1],
    [-1, 1],
  ]) {
    const path = Array.from({ length: fine ? 5 : 3 }, (_, k) => {
      const v = k / (fine ? 4 : 2)
      const corner = (1 - v) ** 2
      return world(i * (ew + (tw - ew) * v + corner * sweep * 0.45), rise * (v * (1 - sag) + sag * v * v) + sweep * corner + 0.05, j * (ed + (td - ed) * v + corner * sweep * 0.45))
    })
    if (mat === 'roof') b.solid.tube(path, 0.13 * scale, tint.map((v) => v * 0.42), fine ? 6 : 3)
  }
}
