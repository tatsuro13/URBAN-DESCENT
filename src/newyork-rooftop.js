import { add, hue, lerp, up } from './kit.js'
import { bead, bulb, tank, tankSize } from './newyork-parts.js'
import { shine } from './newyork-light.js'
import { armLamp, bulbLight, bulbs, crowd, iron, pine, sweep, vapour } from './newyork-lane.js'
import { edge, nearest, point, route } from './newyork-plan.js'
import { bar } from './newyork-steel.js'
import { rnd } from './utils.js'

// What stands on the old flat roofs beside the lane: tanks, chimneys, skylights,
// laundry, a pigeon loft, late guests under strings of bulbs, a winter garden.

// All of it is laid out first, because its lamps have to be known before anything
// is built. `lots` are the roofs, see `newyork-roofs.js`.
export function furnish(lots) {
  const things = []
  for (const lot of lots) {
    const step = 7.2
    for (const k of [-1, 1])
      for (let s = lot.from + 3.4; s < lot.to - 2.6; s += step) {
        const r = (n) => rnd(Math.round(s * 3), k, 400 + n)
        const at = s + (r(1) - 0.5) * 2
        // Room between the fence and the parapet of the house.
        const lane = edge(at, k, 0)
        const room = k < 0 ? lane[0] - lot.xs[0] : lot.xs[1] - lane[0]
        const near = 1.5 + r(2) * Math.max(0, Math.min(room, 9) - 4.6)
        const dice = r(3)
        const pick = [
          ['skylight', 0.21, 1.5],
          ['tank', 0.4, 3],
          ['shed', 0.54, 2.2],
          ['chimney', 0.66, 0.7],
          ['fan', 0.77, 1.2],
          ['laundry', 0.88, 1.4],
          ['party', 1, 2.4],
        ].find(([, share]) => dice < share)
        const [kind, , half] = pick
        const n = near + half
        const p = edge(at, k, n)
        if (p[0] - half < lot.xs[0] + 0.5 || p[0] + half > lot.xs[1] - 0.5 || p[2] - half < lot.zs[0] + 0.5 || p[2] + half > lot.zs[1] - 0.5) continue
        const hit = nearest(p[0], p[2], 380, 1150)
        if (hit.d - half - route(hit.s).w < 1.1) continue
        things.push({ kind, s: at, k, n, x: p[0], y: lot.y, z: p[2], seed: Math.round(at * 7), r })
      }
  }
  return things
}

export function furnitureLamps(things) {
  for (const { kind, x, y, z, k, r, seed } of things) {
    if (kind === 'tank') {
      shine([x - k * 2.1, y + 0.4, z + 0.8], 'bulb', 9, 9, 1)
      const { legs } = tankSize(wide(r), seed)
      shine(flood(x, y + legs, z, k, wide(r)), 'sodium', 5, 7, 0.9)
    }
    else if (kind === 'shed') shine([x - k * 2.3, y + 2.3, z], 'bulb', 7, 9.5, 0.8)
    else if (kind === 'skylight') shine([x, y + 1.7, z], 'candle', 5, 8, 1.5)
    else if (kind === 'party') for (const q of [-1.7, 1.7]) shine([x + q, y + 2.6, z], 'bulb', 7, 10, 1)
    else if (kind === 'chimney' && r(5) < 0.5) shine([x - k * 0.9, y + 0.3, z], 'sodium', 3, 6, 0.8)
  }
}

const wide = (r) => 1.9 + 0.5 * r(4)
// Where the lamp stands that shines up the side of a tank.
const flood = (x, y, z, k, r) => [x - k * (r + 0.75), y + 0.35, z + 0.9]
// A water tank close by: staves of cedar held by hoops, on a frame of riveted steel.
function vat(b, { x, y, z, k, seed }, r) {
  const { legs, high } = tankSize(r, seed)
  const n = 20
  const at = (i, h, far = 1) => [x + Math.cos((i / n) * Math.PI * 2) * r * far, y + legs + h, z + Math.sin((i / n) * Math.PI * 2) * r * far]
  const steel = hue([0x5b5f5c, 0x6e4a3a, 0x4a5f58][(seed >>> 0) % 3], 0.8)
  for (let i = 0; i < n; i++) {
    const m = 0.62 + 0.5 * rnd(seed, i, 2)
    const v = Math.floor(rnd(seed, i, 3) * 7) / 9,
      u = rnd(seed, i, 4)
    const rows = [0, 0.3, 0.65, 1].map((f) => [f * high, 1 - 0.05 * f])
    // Wet and dark at the foot, bleached by the sun above.
    for (let j = 0; j < 3; j++) {
      const [[h0, f0], [h1, f1]] = [rows[j], rows[j + 1]]
      b.timber.face(at(i, h0, f0), at(i, h1, f1), at(i + 1, h1, f1), at(i + 1, h0, f0), hue(0xb39a80, m * (0.62 + 0.24 * j)), u + h0 / 2.16, v, u + h1 / 2.16, v + 3 / 9)
    }
    // The cone overhangs a little, its boards run up to the point. A face finds its
    // normal from the first three corners, so the double one comes last.
    const top = [x, y + legs + high + r * 0.62, z]
    b.timber.face(top, at(i + 1, high - 0.08, 1.05), at(i, high - 0.08, 1.05), top, hue(0x8a8580, 0.5 + 0.3 * rnd(seed, i, 5)), u + 0.9, v + 3 / 9, u, v)
  }
  const hoops = [0.06, 0.2, 0.36, 0.54, 0.75, 0.95]
  for (const f of hoops)
    for (let i = 0; i < n; i++) {
      const far = 1.014 - 0.05 * f
      const [p, q] = [at(i + 1, f * high, far), at(i, f * high, far)]
      b.gloss.face(p, q, up(q, 0.055), up(p, 0.055), hue(0x6a5346, 0.8))
    }
  // The frame: four posts, two rings of beams, braces.
  const c = r * 0.72
  const post = [
    [-c, -c],
    [c, -c],
    [c, c],
    [-c, c],
  ].map(([i, j]) => [x + i, y, z + j])
  for (const [i, p] of post.entries()) {
    const q = post[(i + 1) % 4]
    const side = i % 2 ? [0, 0, 1] : [1, 0, 0]
    bar(b.steel, up(p, -0.4), up(p, legs), [1, 0, 0], 0.2, 0.2, steel)
    for (const h of [legs * 0.5, legs - 0.12]) bar(b.steel, up(p, h), up(q, h), [0, 1, 0], h > legs * 0.6 ? 0.24 : 0.12, 0.12, steel)
    b.solid.tube([up(p, 0.1), up(q, legs * 0.5)], 0.022, steel, 4)
    b.solid.tube([up(q, 0.1), up(p, legs * 0.5)], 0.022, steel, 4)
    // The deck of thick beams below the tank.
    const mid = lerp(p, q, 0.5)
    b.timber.block(up(mid, legs - 0.02), side[0] ? [c * 2.5, 0.1, 0.3] : [0.3, 0.1, c * 2.5], 0, hue(pine, 0.42), 1.6)
  }
  // Pipe down the middle, a ladder on the side of the lane.
  b.gloss.tube([[x, y - 0.2, z], [x, y + legs, z]], 0.16, hue(0x7b7a72, 0.7), 8)
  const lx = x - k * (r + 0.05)
  for (const j of [-0.2, 0.2]) b.solid.tube([[lx, y, z - 0.7 + j], [lx, y + legs + high - 0.1, z - 0.7 + j]], 0.022, hue(0x6c7270), 4)
  for (let h = 0.3; h < legs + high - 0.2; h += 0.34) b.solid.tube([[lx, y + h, z - 0.9], [lx, y + h, z - 0.5]], 0.014, hue(0x6c7270), 3)
  const f = flood(x, y + legs, z, k, r)
  b.gloss.block([f[0], f[1] - 0.24, f[2]], [0.3, 0.16, 0.34], 0, hue(iron))
  b.solid.tube([[f[0], f[1] - 0.2, f[2]], [x - k * c, f[1] - 0.35, f[2]]], 0.03, hue(iron), 4)
  bead(b.glow, ...up(f, -0.05), 0.09, [1, 0.72, 0.4])
}

function shed(b, x, y, z, k, seed, fine) {
  const [w, d, high] = [2.7 + rnd(seed, 1), 2.8 + rnd(seed, 2), 2.75]
  const brick = seed % 3 === 0
  const paint = hue([0xd0a08c, 0xd8cdb8, 0x9aa09c][seed % 3], 0.9)
  const kit = brick ? b.brick : b.stone
  kit.block([x, y - 0.3, z], [w, high + 0.3, d], 0, paint, brick ? 1.05 : 2.6)
  b.roof.block([x, y + high, z], [w + 0.4, 0.12, d + 0.4], 0, hue(0x787670))
  if (!fine) return
  // The door towards the lane, with a lamp above and a warm crack of light.
  const fx = x - k * (w / 2 + 0.02)
  b.solid.block([fx, y, z], [0.06, 2.05, 0.95], 0, hue(0x5d7468, 0.9))
  b.glow.block([fx - k * 0.02, y + 0.02, z + 0.5], [0.05, 2, 0.05], 0, [1, 0.66, 0.3])
  armLamp(b, [fx, y + 2.42, z], [-k * 0.42, 0, 0], { fine, size: 1.3 })
  b.gloss.tube([[x - w * 0.3, y + high, z], [x - w * 0.3, y + high + 1.5, z], [x - w * 0.3 + 0.3, y + high + 1.8, z]], 0.13, hue(0x8b9296, 0.8), 7)
  b.solid.tube([[x + w * 0.3, y + high, z - d * 0.3], [x + w * 0.3, y + high + 3.4, z - d * 0.3]], 0.03, hue(0x8a8d8f), 4)
}
function skylight(b, x, y, z, seed, fine) {
  const [w, d, h, rise] = [1.5 + 0.7 * rnd(seed, 1), 1.2 + 0.6 * rnd(seed, 2), 0.45, 0.7]
  b.solid.block([x, y - 0.2, z], [w * 2, h + 0.2, d * 2], 0, hue(0x55574f))
  const c = [1.05, 0.9, 0.72]
  const g = (i, j, high) => [x + i * w, y + high, z + j * d]
  b.glass.face(g(-1, 1, h), g(1, 1, h), g(1, 0, h + rise), g(-1, 0, h + rise), c, 0, 0, w * 2, 1.4)
  b.glass.face(g(1, -1, h), g(-1, -1, h), g(-1, 0, h + rise), g(1, 0, h + rise), c, 0, 0, w * 2, 1.4)
  if (!fine) return
  for (const i of [-1, 1]) b.glow.face(g(i, i, h), g(i, -i, h), g(i, 0, h + rise), g(i, 0, h + rise), [0.86, 0.5, 0.2])
  b.solid.tube([g(-1.03, 0, h + rise + 0.02), g(1.03, 0, h + rise + 0.02)], 0.05, hue(0x4a5a52), 4)
}
function chimney(b, x, y, z, seed, fine) {
  const high = 2 + 1.4 * rnd(seed, 3)
  b.brick.block([x, y - 0.2, z], [1.2, high, 0.8], 0, hue(0xe0b8a4, 0.9), 1.05)
  b.stone.block([x, y + high - 0.2, z], [1.4, 0.14, 1], 0, hue(0xd8cbb2))
  for (const q of [-0.32, 0.32]) b.solid.tube([[x + q, y + high - 0.1, z], [x + q, y + high + 0.5, z]], [0.15, 0.12], hue(0xa8603c), fine ? 8 : 4)
  if (rnd(seed, 6) < 0.6) vapour(b, [x + 0.32, y + high + 0.5, z], { size: 1.3, count: fine ? 6 : 3, climb: 0.2, seed, color: [0.3, 0.28, 0.3] })
}
function cooler(b, x, y, z, seed, fine) {
  const metal = hue(0x9aa3a6, 0.7)
  b.gloss.block([x, y + 0.25, z], [2, 1.15, 1.4], 0, metal)
  for (const i of [-0.8, 0.8]) for (const j of [-0.5, 0.5]) b.solid.block([x + i, y - 0.1, z + j], [0.1, 0.36, 0.1], 0, hue(iron))
  if (fine) {
    for (const i of [-0.48, 0.48]) {
      b.solid.tube([[x + i, y + 1.4, z], [x + i, y + 1.48, z]], [0.42, 0.42], hue(0x15171a), 14)
      b.gloss.tube([[x + i, y + 1.47, z], [x + i, y + 1.5, z]], [0.44, 0.44], metal, 14)
    }
    for (let j = 0; j < 6; j++) for (const q of [-1, 1]) b.solid.block([x, y + 0.42 + j * 0.14, z + q * 0.705], [1.7, 0.05, 0.02], 0, hue(0x2b2f31))
    b.gloss.tube([[x + 1, y + 0.7, z], [x + 1.6, y + 0.7, z], [x + 1.6, y, z]], 0.07, hue(0xb08a5a), 6)
  }
  vapour(b, [x, y + 1.5, z], { size: 1.7, count: fine ? 7 : 3, seed, color: [0.4, 0.35, 0.32] })
}
const cloth = [0xe9e4d8, 0xb8472f, 0xd9d2c0, 0x3f5f86, 0xdba444, 0xf0ece2, 0x6d7d5a, 0xc9b9a4]
export function laundry(b, from, to, seed, fine, high = 2.1, poles = true) {
  const [p, q] = [up(from, high), up(to, high)]
  if (poles) for (const e of [from, to]) b.solid.tube([e, up(e, high + 0.1)], 0.045, hue(0x5a4a3a), 5)
  b.solid.tube([p, up(lerp(p, q, 0.5), -0.12), q], 0.008, hue(iron), 3)
  const long = Math.hypot(q[0] - p[0], q[2] - p[2])
  let at = 0.25
  for (let i = 0; at < long - 0.6 && (fine || i < 3); i++) {
    const wide = 0.4 + 0.7 * rnd(seed, i, 1),
      deep = 0.5 + 0.7 * rnd(seed, i, 2)
    const a = up(lerp(p, q, at / long), -0.1),
      c = up(lerp(p, q, (at + wide) / long), -0.1)
    const sway = 0.12 * Math.sin(seed + i * 1.3)
    const low = (e) => [e[0] + sway, e[1] - deep, e[2] + sway * 0.6]
    b.solid.face(low(a), low(c), c, a, hue(cloth[(seed + i) % 8], 0.9), 0, 0, 1, 1, hue(cloth[(seed + i) % 8], 0.75))
    at += wide + 0.12 + 0.2 * rnd(seed, i, 3)
  }
}
// Late guests: a deck with a table, chairs and bulbs on four posts.
function party(b, { x, y, z, s, k, n }, fine) {
  const half = 2.2
  b.timber.block([x, y - 0.05, z], [half * 2, 0.16, half * 2], 0, hue(pine, 0.8), 2.16)
  const posts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * half, y, z + j * half])
  for (const p of posts) b.solid.tube([p, up(p, 2.8)], 0.035, hue(0x4d4438), fine ? 5 : 3)
  for (let i = 0; i < 4; i++) bulbs(b, up(posts[i], 2.75), up(posts[(i + 1) % 4], 2.75), { dip: 0.3, gap: 0.5, fine })
  bulbs(b, up(posts[0], 2.75), up(posts[2], 2.75), { dip: 0.5, gap: 0.5, fine })
  if (!fine) return
  b.solid.tube([[x, y, z], [x, y + 0.72, z]], 0.05, hue(iron), 5)
  b.timber.block([x, y + 0.72, z], [0.9, 0.04, 0.9], 0, hue(pine, 0.9), 2.16)
  for (const [i, j] of [[-0.9, 0.2], [0.85, -0.3]]) {
    b.solid.block([x + i, y + 0.42, z + j], [0.42, 0.04, 0.42], 0, hue(0x9c3b28))
    b.solid.block([x + i * 1.22, y + 0.1, z + j], [0.04, 0.8, 0.42], 0, hue(0x9c3b28))
  }
  bead(b.glow, x + 0.1, y + 0.84, z, 0.05, [1, 0.6, 0.2])
  crowd(b, s - 0.9, k, n - 0.7, { h: y - route(s).y + 0.1, row: 3 })
}

export function thing(b, item, fine) {
  const { kind, x, y, z, k, seed, r } = item
  if (kind === 'tank') {
    if (fine) vat(b, item, wide(r))
    else tank(b.solid, x, y, z, wide(r), seed, false)
    if (fine) b.gloss.block([x - k * 2.1, y, z + 0.8], [0.3, 0.2, 0.3], 0, hue(iron))
    bead(b.glow, x - k * 2.1, y + 0.24, z + 0.8, 0.09, bulbLight)
  } else if (kind === 'shed') shed(b, x, y, z, k, seed, fine)
  else if (kind === 'skylight') skylight(b, x, y, z, seed, fine)
  else if (kind === 'chimney') chimney(b, x, y, z, seed, fine)
  else if (kind === 'fan') cooler(b, x, y, z, seed, fine)
  else if (kind === 'laundry') {
    laundry(b, [x - 1.4, y, z - 1.3], [x + 1.2, y, z + 1.5], seed, fine)
    if (fine) laundry(b, [x - 0.6, y, z - 1.5], [x + 1.7, y, z + 0.9], seed + 5, fine)
  } else party(b, item, fine)
}

// A sodium lamp on a pole that leans over the lane.
export function pole(b, s, k, fine) {
  const p = edge(s, k, 0.2, -0.3)
  const y = 3.35
  b.solid.tube([p, up(p, y + 0.3)], fine ? 0.045 : 0.07, hue(0x3d5a52), 5)
  const lane = point(s)
  const out = [(lane[0] - p[0]) * 0.32, 0, (lane[2] - p[2]) * 0.32]
  armLamp(b, up(p, y), out, { fine, size: 1.6, light: [1, 0.7, 0.36] })
}
// Two masts with floodlights where a jump comes down.
export function masts(b, s, fine) {
  for (const k of [-1, 1]) {
    const p = edge(s, k, 0.9, -0.4)
    const c = hue(0x8b9398, 0.8)
    for (const q of [0, 0.34]) b.solid.tube([up(edge(s + q, k, 0.9), -0.4), up(edge(s + q, k, 0.9), 6.4)], 0.035, c, fine ? 5 : 3)
    if (fine) for (let h = 0.3; h < 6; h += 0.7) b.solid.tube([edge(s, k, 0.9, h), edge(s + 0.34, k, 0.9, h + 0.7)], 0.018, c, 3)
    const a = route(s).a
    const lane = point(s + 3)
    const dir = [lane[0] - p[0], 0, lane[2] - p[2]]
    const long = Math.hypot(dir[0], dir[2])
    for (const h of [5.2, 6]) {
      const f = add(up(edge(s + 0.17, k, 0.9), h), dir, 0.2 / long)
      b.solid.block(f, [0.16, 0.5, 1.1], a, hue(iron))
      for (const j of [-0.28, 0.28]) {
        const g = add(f, dir, 0.12 / long)
        const along = [Math.sin(a) * j, 0, -Math.cos(a) * j]
        b.glow.block(up(add(g, along), 0.07), [0.06, 0.36, 0.4], a, [1, 0.95, 0.84])
      }
    }
  }
}

const leafs = [0x4d7b38, 0x5f8a3b, 0x3b6a3a, 0x7a9a44, 0x688a50]
// A pointed leaf, folded along the middle: one half catches more light. `dir`
// has the length of one, `side` points to the edge where the leaf is widest.
function leaf(kit, p, dir, side, long, c) {
  const broad = add(p, dir, long * 0.4)
  const first = kit.vertex(p, [0, 1, 0], c.map((v) => v * 0.6), 0, 0)
  kit.vertex(add(broad, side), add([0, 0.8, 0], side, 0.6 / long), c.map((v) => v * 1.2), 1, 0)
  kit.vertex(add(p, dir, long), [0, 1, 0], c, 1, 1)
  kit.vertex(add(broad, side, -1), add([0, 0.8, 0], side, -0.6 / long), c.map((v) => v * 0.75), 0, 1)
  kit.index.push(first, first + 1, first + 2, first, first + 2, first + 3)
}
// Loose leaves that fill a box.
export function leaves(b, [x, y, z], [w, h, d], count, seed, turn = 0) {
  for (let i = 0; i < count; i++) {
    const r = (n) => rnd(seed, i, n) - 0.5
    const [i0, j0] = [r(1) * w, r(3) * d]
    const p = [x + i0 * Math.cos(turn) - j0 * Math.sin(turn), y + (r(2) + 0.5) * h, z + i0 * Math.sin(turn) + j0 * Math.cos(turn)]
    const long = 0.13 + 0.12 * (r(4) + 0.5)
    const a = r(5) * 6.3,
      lift = r(6) * 1.7
    const dir = [Math.cos(a) * Math.cos(lift), Math.sin(lift), Math.sin(a) * Math.cos(lift)]
    const side = [-Math.sin(a) * long * 0.32, 0.03, Math.cos(a) * long * 0.32]
    leaf(b.solid, p, dir, side, long, hue(leafs[i % 5], 0.7 + 0.7 * (r(7) + 0.5)))
  }
}
// A tomato plant on its cane: shoots all around that hang over at the end, with
// leaves on both sides of them. `lane` points from the stem to the edge of the
// lane: a shoot that grows that way ends before it.
function plant(b, p, high, seed, fine, lane) {
  const green = hue(0x4f6b34, 0.8)
  const free = Math.hypot(lane[0], lane[2])
  const r = (i, n) => rnd(seed, i, n)
  const top = up(add(p, [(r(0, 1) - 0.5) * 0.24, 0, (r(0, 2) - 0.5) * 0.24]), high)
  if (fine) {
    b.solid.tube([p, up(p, high + 0.22)], 0.011, hue(0xb89c62), 3)
    b.solid.tube([p, top], 0.013, green, 3)
  }
  const shoots = fine ? 10 : 5
  for (let i = 0; i < shoots; i++) {
    const t = (i + 0.7) / shoots
    const o = lerp(p, top, t)
    const a = i * 2.4 + r(i, 3) * 0.9
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const towards = (c * lane[0] + s * lane[2]) / free
    const room = towards > 0.05 ? Math.max(0.05, (free - 0.14) / towards - (fine ? 0.24 : 0.42)) : 1
    const long = Math.min(room, (0.54 - 0.26 * t) * (0.8 + 0.4 * r(i, 4)))
    const at = (f) => [o[0] + c * long * f, o[1] + long * (0.7 * f - 0.85 * f * f), o[2] + s * long * f]
    if (fine) b.solid.tube([o, at(0.5), at(1)], 0.006, green, 3)
    const paint = hue(leafs[(seed + i) % 5], 0.75 + 0.55 * r(i, 5))
    const count = fine ? 7 : 3
    for (let m = 0; m < count; m++) {
      const last = m === count - 1
      const k = last ? 0 : m % 2 ? 1 : -1
      const [x, y, z] = [c * (last ? 1 : 0.5) - s * k * 0.8, -0.2 - 0.35 * r(i, 6 + m), s * (last ? 1 : 0.5) + c * k * 0.8]
      const n = 1 / Math.hypot(x, y, z)
      const size = (0.14 + 0.09 * r(i, 14 + m)) * (fine ? 1 : 1.9)
      leaf(b.solid, at(last ? 1 : 0.25 + (0.7 * m) / count), [x * n, y * n, z * n], [-z * n * size * 0.3, 0.02, x * n * size * 0.3], size, paint)
    }
    // Tomatoes, lemons, a few red flowers hang below the shoots.
    if (fine && i % 3 === 1) {
      const f = at(0.55)
      b.solid.tube([up(f, -0.1), up(f, -0.06), up(f, -0.02)], [0.02, 0.042, 0.02], hue([0xc8402a, 0xe0a030, 0xd8583a][(seed + i) % 3]), 6)
    }
  }
}
export const glasshouse = [598, 621]
export function gardenLamps() {
  for (let s = 600; s < 621; s += 3.4) shine(point(s, 0, 3.4), 'bulb', 7.5, 9, 1)
}
// A winter garden on the roof: the lane runs down its middle aisle.
export function* greenhouse(b, from, to, fine) {
  const white = hue(0xdfe3d8, 0.85)
  const high = 2.5,
    ridge = 4.7,
    out = 1.5
  const frame = (s, thick) => {
    const l = edge(s, -1, out),
      r = edge(s, 1, out),
      top = point(s, 0, ridge)
    for (const [p, q] of [
      [l, up(l, high)],
      [r, up(r, high)],
      [up(l, high), top],
      [up(r, high), top],
    ])
      b.solid.tube([p, q], thick, white, 4)
  }
  for (let s = glasshouse[0]; s <= glasshouse[1] + 0.01; s += fine ? 1.15 : 4.6) if (s >= from && s < to) frame(s, Math.round((s - glasshouse[0]) / 1.15) % 4 ? 0.022 : 0.05)
  for (const k of [-1, 1]) {
    // Benches full of green stand right at the edge.
    sweep(b.timber, from, to, k, [
      [0, -0.3],
      [0, 0.72],
      [0.9, 0.72],
    ], { stride: 2, tint: hue(pine, 0.7), scale: 1.4 })
    sweep(b.solid, from, to, k, [
      [out, high],
      [out + 0.05, high],
      [out + 0.05, high - 0.08],
    ], { stride: 4, tint: white })
    for (let s = Math.ceil(from); s < to - 0.5; s += fine ? 0.8 : 3) {
      const p = edge(s + 0.4, k, 0.62, 0.72)
      const r = rnd(Math.round(s * 5), k, 4)
      if (fine) b.solid.tube([p, up(p, 0.24)], [0.13, 0.17], hue(0xb0623c), 8)
      const lane = add(edge(s + 0.4, k, 0, 0.72), p, -1)
      plant(b, up(p, 0.2), 0.75 + 0.95 * r, Math.round(s * 10) + (k > 0 ? 7 : 0), fine, lane)
      if (fine) yield
    }
  }
  for (let s = 600; s < 621; s += 3.4) if (s >= from && s < to) {
    const p = point(s, 0, 3.6)
    b.solid.tube([up(p, 1.05), p], 0.01, hue(iron), 3)
    bulb(b.glow, p, 0.12, bulbLight, fine)
  }
  // The panes hold some of the lamp light, so the house glows from afar.
  const film = [0.13, 0.095, 0.05]
  for (let s = from; s < to - 0.1; s += 4) {
    const t = Math.min(to, s + 4)
    for (const k of [-1, 1]) {
      b.beam.face(edge(s, k, out, high), edge(t, k, out, high), point(t, 0, ridge), point(s, 0, ridge), film, 0.2, 0.05, 0.8, 0.4)
      b.beam.face(edge(s, k, out), edge(t, k, out), edge(t, k, out, high), edge(s, k, out, high), film, 0.2, 0.05, 0.8, 0.4)
    }
  }
}

// The loft of the pigeons that fly up when the rider comes, see `newyork-life.js`.
export const loft = { s: 559, k: -1, n: 2.6 }
export function pigeonLoft(b, y, fine) {
  const { s, k, n } = loft
  const [x, , z] = edge(s, k, n)
  const wood = hue(0x7f9a92, 0.8)
  for (const [i, j] of [[-1.3, -1], [1.3, -1], [1.3, 1], [-1.3, 1]]) b.solid.block([x + i, y - 0.1, z + j], [0.1, 1, 0.1], 0, hue(pine, 0.5))
  b.timber.block([x, y + 0.8, z], [2.8, 0.1, 2.2], 0, hue(pine, 0.7), 2.16)
  // Wire in front, towards the lane, and small doors in two rows behind it.
  const f = -k
  b.timber.block([x - f * 0.7, y + 0.9, z], [1.3, 1.5, 2.1], 0, wood, 2.16)
  const low = [y + 2.65, y + 2.25],
    [h0, h1] = f > 0 ? low : [low[1], low[0]]
  b.roof.face([x - 1.55, h0, z + 1.25], [x + 1.55, h1, z + 1.25], [x + 1.55, h1, z - 1.25], [x - 1.55, h0, z - 1.25], hue(0x8d8a84))
  if (!fine) return
  for (let i = 0; i < 9; i++) b.solid.tube([[x + f * 1.35, y + 0.9, z - 1 + i * 0.25], [x + f * 1.35, y + 2.3, z - 1 + i * 0.25]], 0.008, hue(0x9aa0a5), 3)
  for (let i = 0; i < 5; i++) b.solid.tube([[x + f * 1.35, y + 1 + i * 0.3, z - 1], [x + f * 1.35, y + 1 + i * 0.3, z + 1]], 0.008, hue(0x9aa0a5), 3)
  for (let i = 0; i < 4; i++) for (const h of [1.1, 1.65]) b.solid.block([x - f * 0.04, y + h, z - 0.75 + i * 0.5], [0.03, 0.34, 0.26], 0, hue(0x14110f))
}
export const loftLamp = () => shine(edge(loft.s, loft.k, 0.9, 2.4), 'bulb', 7, 9, 0.9)
