import { hue } from './kit.js'
import { rnd } from './utils.js'

// Building parts that the city and the course share.

// A box with windows. `v` is measured from the street, so the glow of the street
// climbs the walls; `flood` is lamp light at its foot that fades towards the top.
export function tier(b, [x0, x1], [z0, z1], y0, y1, { ground, seed, style, paint, flood = 0, warm = [1, 0.72, 0.42], roof, near }) {
  const u0 = Math.floor(rnd(seed, 3) * 900) + style * 4096
  const mid = flood ? [y0, y0 + (y1 - y0) * 0.35, y1] : [y0, y1]
  const loads = flood ? [flood, flood * 0.32, flood * 0.05] : [0, 0]
  const corners = [
    [x0, z1],
    [x1, z1],
    [x1, z0],
    [x0, z0],
  ]
  let run = u0
  for (let i = 0; i < 4; i++) {
    const [ax, az] = corners[i],
      [bx, bz] = corners[(i + 1) % 4]
    const wide = Math.hypot(bx - ax, bz - az)
    const n = [(bz - az) / wide, 0, -(bx - ax) / wide].map((v) => -v)
    const first = b.pos.length / 3
    // Whole windows from corner to corner.
    const count = Math.max(1, Math.round(wide / (near ? 2.5 : 3.2)))
    for (const [j, y] of mid.entries()) {
      const L = 1 + loads[j]
      const c = loads[j] ? paint.map((v, k) => v * (1 + (warm[k] - 1) * 0.8)) : paint
      const v = near ? (y - ground) / 3.6 : y - ground
      const u = (at) => (near ? style * 2048 + 40 + Math.floor(rnd(seed, i, 7) * 1700) + at * count : run + at * count * 3.2)
      b.vertex([ax, y, az], [n[0] * L, 0, n[2] * L], c, u(0), v)
      b.vertex([bx, y, bz], [n[0] * L, 0, n[2] * L], c, u(1), v)
    }
    for (let j = 0; j + 1 < mid.length; j++) {
      const o = first + j * 2
      b.index.push(o, o + 1, o + 3, o, o + 3, o + 2)
    }
    run += count * 3.2
  }
  return roof
}
export const lid = (b, [x0, x1], [z0, z1], y, c) =>
  b.face([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], c, x0, z1, x1, z0)
// A roof for the material `lids()`: the normal carries half its width and depth.
export function cover(b, [x0, x1], [z0, z1], y, c) {
  const w = (x1 - x0) / 2,
    d = (z1 - z0) / 2
  const at = (i, k) => b.vertex([i < 0 ? x0 : x1, y, k < 0 ? z0 : z1], [w, 1, d], c, i * w, k * d)
  const i = at(-1, 1)
  at(1, 1)
  at(1, -1)
  at(-1, -1)
  b.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
}

// Roofs near the course have a parapet around them.
export function rim(b, [x0, x1], [z0, z1], y, paint) {
  const c = paint.map((v) => v * 0.8),
    t = 0.45,
    h = 1.1
  const inner = [
    [x0 + t, z1 - t],
    [x1 - t, z1 - t],
    [x1 - t, z0 + t],
    [x0 + t, z0 + t],
  ]
  const outer = [
    [x0, z1],
    [x1, z1],
    [x1, z0],
    [x0, z0],
  ]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const [a, d, p, q] = [outer[i], outer[j], inner[i], inner[j]]
    b.face([a[0], y + h, a[1]], [d[0], y + h, d[1]], [q[0], y + h, q[1]], [p[0], y + h, p[1]], c)
    b.face([q[0], y, q[1]], [p[0], y, p[1]], [p[0], y + h, p[1]], [q[0], y + h, q[1]], c)
  }
}

const twelve = Array.from({ length: 13 }, (_, i) => [Math.cos((i * Math.PI) / 6), Math.sin((i * Math.PI) / 6)])
export const tankSize = (r, seed) => ({ legs: r * (1.3 + rnd(seed, 1)), high: r * (1.7 + 0.4 * rnd(seed, 2)) })
// A wooden water tank on iron legs under a cone of tin.
export function tank(b, x, y, z, r, seed, fine = true) {
  const { legs, high } = tankSize(r, seed)
  const wood = hue([0x4a3a2c, 0x54412f, 0x3b3029][(seed >>> 0) % 3])
  const iron = hue(0x1f2022)
  const sides = fine ? 1 : 2
  const ring = (i) => twelve[(i * sides) % 12]
  for (const [i, k] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    b.block([x + i * r * 0.68, y - 0.5, z + k * r * 0.68], [0.22, legs + 0.5, 0.22], 0, iron)
    if (fine && i === k) {
      b.tube([[x + i * r * 0.68, y + 0.3, z - k * r * 0.68], [x + i * r * 0.68, y + legs - 0.2, z + k * r * 0.68]], 0.04, iron, 3)
      b.tube([[x - i * r * 0.68, y + 0.3, z + k * r * 0.68], [x + i * r * 0.68, y + legs - 0.2, z + k * r * 0.68]], 0.04, iron, 3)
    }
  }
  b.block([x, y + legs - 0.18, z], [r * 1.9, 0.2, r * 1.9], 0, iron)
  for (let i = 0; i < 12 / sides; i++) {
    const p = ring(i),
      q = ring(i + 1)
    const at = (o, h, k = 1) => [x + o[0] * r * k, y + legs + h, z + o[1] * r * k]
    b.face(at(q, 0), at(p, 0), at(p, high, 0.96), at(q, high, 0.96), wood.map((v) => v * (0.8 + 0.4 * rnd(i, seed))))
    b.face(at(q, high - 0.1, 1.06), at(p, high - 0.1, 1.06), [x, y + legs + high + r * 0.75, z], [x, y + legs + high + r * 0.75, z], hue(0x35373b))
  }
}

const golden = (1 + Math.sqrt(5)) / 2 / Math.hypot(1, (1 + Math.sqrt(5)) / 2),
  short = 1 / Math.hypot(1, (1 + Math.sqrt(5)) / 2)
// The corners of a ball with twenty faces and of one with eight.
const round = [
    [-short, golden, 0], [short, golden, 0], [-short, -golden, 0], [short, -golden, 0],
    [0, -short, golden], [0, short, golden], [0, -short, -golden], [0, short, -golden],
    [golden, 0, -short], [golden, 0, short], [-golden, 0, -short], [-golden, 0, short],
  ],
  roundFaces = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]
const rough = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]],
  roughFaces = [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2]
// A small lamp. What is bigger than a hand hangs far away and mostly does with less.
export function bead(b, x, y, z, r, c, fine = r < 0.14) {
  const first = b.pos.length / 3
  const [points, faces] = fine ? [round, roundFaces] : [rough, roughFaces]
  for (const n of points) b.vertex([x + n[0] * r, y + n[1] * r, z + n[2] * r], n, c, 0, 0)
  for (const i of faces) b.index.push(first + i)
}
// A round lamp of milky glass.
export function globe(b, x, y, z, r, c) {
  const first = b.pos.length / 3
  for (let j = 0; j <= 5; j++)
    for (let i = 0; i <= 8; i++) {
      const p = (j * Math.PI) / 5,
        q = (i * Math.PI) / 4
      const n = [Math.sin(p) * Math.cos(q), Math.cos(p), Math.sin(p) * Math.sin(q)]
      b.vertex([x + n[0] * r, y + n[1] * r, z + n[2] * r], n, c, 0, 0)
      if (!i || !j) continue
      const o = first + j * 9 + i
      b.index.push(o - 10, o - 9, o - 1, o - 9, o, o - 1)
    }
}
// A lamp right at the lane is round, from afar the small one does.
export const bulb = (b, [x, y, z], r, c, fine) => (fine ? globe : bead)(b, x, y, z, r, c)
const coats = [0x7a2a22, 0x2a3f5a, 0x3f5a3c, 0xc2913c, 0x33343a, 0x9a937f, 0xb04a2c],
  skins = [0xd9a67c, 0x9a6a48, 0x6b4632, 0xe6b993],
  hairs = [0x1d1511, 0x3a2416, 0x6b4a2a, 0x8a8a88, 0xa82a22, 0x26364a]
const pick = (list, seed, i) => hue(list[Math.floor(rnd(seed, i, 88) * list.length)])
// Someone who is seen from above, where a flat picture would give itself away.
// `f(right, up, ahead)` is the place where they stand.
export function person(kit, f, seed) {
  const coat = pick(coats, seed, 1),
    skin = pick(skins, seed, 2)
  const h = 0.92 + 0.12 * rnd(seed, 3, 88)
  kit.tube([f(0, 0.8 * h, 0), f(0, 1.12 * h, 0), f(0, 1.4 * h, 0), f(0, 1.54 * h, 0)], [0.17, 0.16, 0.21, 0.07], coat, 7)
  for (const k of [-1, 1]) kit.tube([f(k * 0.1, 0, 0), f(k * 0.09, 0.84 * h, 0)], [0.07, 0.09], hue(0x262a32), 5)
  globe(kit, ...f(0, 1.65 * h, 0.03), 0.112, skin)
  globe(kit, ...f(0, 1.69 * h, -0.02), 0.118, pick(hairs, seed, 4))
  for (const k of [-1, 1]) {
    const waves = rnd(seed, k, 89) < 0.6
    const path = waves ? [f(k * 0.19, 1.42 * h, 0), f(k * 0.34, 1.6 * h, 0.06), f(k * 0.27, 1.98 * h, 0.12)] : [f(k * 0.19, 1.42 * h, 0), f(k * 0.25, 1.16 * h, 0.05), f(k * 0.1, 1.2 * h, 0.27)]
    kit.tube(path, [0.06, 0.05, 0.045], coat, 5)
    bead(kit, ...path[2], 0.065, skin)
  }
}
// Head and shoulders, for crowds that a rider sees from the air. Rings from the
// upper arms to the crown: height, half the width and the depth, how far the
// surface looks up, paint and its shade. Where nobody stands in front of them they
// are drawn `whole`, down to their shoes.
const legs = hue(0x262a32)
export function bust(kit, [x, y, z], turn, seed, whole = false) {
  const coat = pick(coats, seed, 1),
    hair = pick(hairs, seed, 4)
  const size = 0.93 + 0.1 * rnd(seed, 3, 88)
  const below = [[0, 0.13, 0.11, 0, legs, 0.5], [0.74, 0.16, 0.12, 0, legs, 1], [0.72, 0.21, 0.15, 0.1, coat, 0.6]]
  const rings = [
    ...(whole ? below : []),
    [1.1, 0.25, 0.16, 0.1, coat, whole ? 0.9 : 0.4],
    [1.38, 0.24, 0.145, 0.8, coat, 1],
    [1.47, 0.1, 0.1, 0.9, coat, 0.8],
    [1.5, 0.085, 0.1, 0.1, pick(skins, seed, 2), 0.6],
    [1.62, 0.105, 0.13, 0.35, hair, 1],
    [1.71, 0.078, 0.1, 0.85, hair, 1.15],
    [1.745, 0, 0, 1, hair, 1.2],
  ]
  const c = Math.cos(turn),
    s = Math.sin(turn)
  const first = kit.pos.length / 3
  for (const [j, [h, w, d, lift, paint, k]] of rings.entries()) {
    const flat = Math.sqrt(1 - lift * lift)
    for (let i = 0; i <= 6; i++) {
      const [p, q] = [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)]
      const [across, ahead] = [p * w * size, q * d * size]
      kit.vertex([x + across * c + ahead * s, y + h * size, z + across * s - ahead * c], [(p * c + q * s) * flat, lift, (p * s - q * c) * flat], paint.map((v) => v * k), 0, 0)
      if (!i || !j) continue
      const o = first + j * 7 + i
      kit.index.push(o - 8, o - 7, o, o - 8, o, o - 1)
    }
  }
}
export const beacon = (b, x, y, z) => bead(b, x, y, z, 0.9, [1, 0.09, 0.05])

// A block of masonry in the light of lamps. `load(t)` is their strength from the
// foot (0) to the top (1); it travels in the length of the normal.
function pillar(b, [x, y, z], [w, h, d], turn, tint, load, warm = [1, 0.7, 0.36], rows = 5) {
  const cs = Math.cos(turn),
    sn = Math.sin(turn)
  const at = (i, t, k) => [x + i * w * 0.5 * cs - k * d * 0.5 * sn, y + t * h, z + i * w * 0.5 * sn + k * d * 0.5 * cs]
  for (const [i0, k0, i1, k1] of [
    [-1, 1, 1, 1],
    [1, 1, 1, -1],
    [1, -1, -1, -1],
    [-1, -1, -1, 1],
  ]) {
    const n = [((i0 + i1) / 2) * cs - ((k0 + k1) / 2) * sn, ((i0 + i1) / 2) * sn + ((k0 + k1) / 2) * cs]
    const long = i0 === i1 ? d : w
    const first = b.pos.length / 3
    for (let j = 0; j <= rows; j++) {
      const t = j / rows
      const L = load(t)
      const m = Math.min(1, L)
      const c = tint.map((v, q) => v * (1 + (warm[q] - 1) * m))
      const nn = [n[0] * (1 + L), 0, n[1] * (1 + L)]
      b.vertex(at(i0, t, k0), nn, c, 0, (t * h) / 2.6)
      b.vertex(at(i1, t, k1), nn, c, long / 2.6, (t * h) / 2.6)
      if (!j) continue
      const o = first + j * 2
      b.index.push(o - 2, o - 1, o + 1, o - 2, o + 1, o)
    }
  }
  b.face(at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), tint)
}

// A suspension bridge with strings of lights, from bank to bank. `lanes` takes
// the road with its traffic.
export function suspension(
  { solid, stone, glow, lanes },
  [ax, az],
  [bx, bz],
  { deck, tower, sag = 0.86, wide = 13, first = 0.22, last = 0.78, paint = hue(0xf2ead8), gap = 9, bulb = 0.6, foot = deck - 46, rise = 5, ends = [0, 0], truss = 3.6 },
) {
  const dx = bx - ax,
    dz = bz - az
  const long = Math.hypot(dx, dz)
  const turn = Math.atan2(dx, -dz)
  const at = (f, side, y) => [ax + dx * f + Math.cos(turn) * side, y, az + dz * f + Math.sin(turn) * side]
  // The road rises a little to the middle; its ends may dip to the streets.
  const road = (f) => {
    const t = Math.min(f / first, (1 - f) / (1 - last), 1)
    return deck + rise * (1 - (2 * f - 1) ** 2) + (f < 0.5 ? ends[0] : ends[1]) * (1 - t) ** 1.5
  }
  const rope = (f) => {
    if (f < first) return road(0) + 2 + (tower - road(0) - 2) * (f / first) ** 1.25
    if (f > last) return road(1) + 2 + (tower - road(1) - 2) * ((1 - f) / (1 - last)) ** 1.25
    const t = (2 * (f - first)) / (last - first) - 1
    return tower - (tower - road(0.5) - 3) * sag * (1 - t * t)
  }
  const steel = hue(0x4a5158),
    dark = hue(0x2c3136)
  const n = Math.round(long / gap)
  const half = wide / 2
  for (let i = 0; i < n; i++) {
    const f = i / n,
      g = (i + 1) / n
    const [y0, y1] = [road(f), road(g)]
    for (const k of [-1, 1]) {
      const side = (p, q, r, o, c) => (k > 0 ? solid.face(p, q, r, o, c) : solid.face(q, p, o, r, c))
      // Chords, posts and diagonals of the girder.
      side(at(f, k * half, y0 - truss), at(g, k * half, y1 - truss), at(g, k * half, y1 - truss + 0.6), at(f, k * half, y0 - truss + 0.6), steel)
      side(at(f, k * half, y0 - 0.2), at(g, k * half, y1 - 0.2), at(g, k * half, y1 + 0.7), at(f, k * half, y0 + 0.7), steel)
      const [m, o] = i % 2 ? [f, g] : [g, f]
      const [p, q] = [at(m, k * half, road(m) - truss + 0.4), at(o, k * half, road(o))]
      solid.face(p, [p[0], p[1] + 0.7, p[2]], q, [q[0], q[1] - 0.7, q[2]], steel)
      const e = at(f, k * half, y0 - truss)
      solid.block(e, [0.4, truss, 0.4], turn, steel)
    }
    if (lanes) {
      const o = lanes.pos.length / 3
      const ink = [(half + 3.4) / 100, 0.31, Math.abs(dx) > Math.abs(dz) ? 1 : 0]
      for (const [t, k] of [[f, -1], [f, 1], [g, 1], [g, -1]]) lanes.vertex(at(t, k * half, road(t) + 0.1), [0, 1, 0], ink, k * half, t * long)
      lanes.index.push(o, o + 1, o + 2, o, o + 2, o + 3)
    } else solid.face(at(f, -half, y0), at(f, half, y0), at(g, half, y1), at(g, -half, y1), hue(0x3f3a34))
    // Lamps below the road light its underside in pools.
    const under = solid.pos.length / 3
    for (const [t, k] of [[f, 1], [f, -1], [g, -1], [g, 1]]) {
      const L = Math.round(t * n) % 4 === 0 ? 1.5 : Math.round(t * n) % 2 ? 0.35 : 0.08
      solid.vertex(at(t, k * half, road(t) - truss), [0, -1 - L, 0], [dark[0] * 1.5, dark[1] * 1.25, dark[2]], 0, 0)
    }
    solid.index.push(under, under + 1, under + 2, under, under + 2, under + 3)
    if (i % 4 === 0) bead(glow, ...at(f, 0, y0 - truss - 0.4), bulb * 0.7, [1, 0.72, 0.4])
  }
  for (const k of [-1, 1]) {
    const path = Array.from({ length: 61 }, (_, i) => at(i / 60, k * half, rope(i / 60)))
    solid.tube(path, 0.42, hue(0x7d756a), 4)
    const count = Math.round(long / gap)
    for (let i = 1; i < count; i++) {
      const f = i / count
      const top = rope(f)
      bead(glow, ...at(f, k * half, top + 0.6), bulb, [1, 0.84, 0.58], true)
      if (top - road(f) > 2) solid.block(at(f, k * half, road(f)), [0.16, top - road(f), 0.16], turn, hue(0x4a4844))
      if (i % 3 === 0) bead(glow, ...at(f, k * half * 0.96, road(f) + 6), bulb * 0.8, [1, 0.6, 0.26], true)
    }
  }
  for (const f of [first, last]) {
    // Two legs of masonry in floodlight, joined by portals. They grow slimmer in
    // three steps, as towers of the thirties do.
    const y = road(f)
    const high = tower - y
    const lamp = (from, to, L) => (t) => L * Math.exp(-(from + (to - from) * t) * 2.6) + 0.16
    for (const k of [-1, 1]) {
      const x = k * wide * 0.56
      pillar(stone, at(f, x, foot), [6.8, y - foot + 1, 10], turn, paint, (t) => 0.9 * Math.exp(-t * 4) + 0.5 * t ** 4 + 0.05)
      for (const [p, q, w, d] of [
        [0, 0.5, 5.8, 8.6],
        [0.5, 0.86, 5, 7.4],
        [0.86, 1.06, 4, 5.6],
      ]) {
        pillar(stone, at(f, x, y + high * p), [w, high * (q - p), d], turn, paint, lamp(p, q, 3.2))
        // A ledge at every step and a groove down the middle of each face.
        pillar(stone, at(f, x, y + high * q - 0.8), [w + 0.7, 0.9, d + 0.7], turn, paint, () => 0.5, undefined, 1)
      }
      beacon(glow, ...at(f, x, tower + high * 0.06 + 2))
    }
    for (const [share, h, L] of [
      [0.88, 0.09, 0.45],
      [0.56, 0.06, 0.6],
      [0.24, 0.06, 1.2],
      [-0.12, 0.1, 1.2],
    ])
      pillar(stone, at(f, 0, y + high * share), [wide * 0.86, high * h, 5], turn, paint, () => L, [1, 0.7, 0.36], 1)
  }
}
