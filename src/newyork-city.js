import * as T from 'three/webgpu'
import { hue, Kit, up } from './kit.js'
import { lids, rivers, roads, walls, yards } from './newyork-far.js'
import { avenues, bank, boulevard, bridges, broad, crossings, land, roadwork, searchlights, span } from './newyork-land.js'
import { beacon, bead, cover, lid, rim, tank, tier } from './newyork-parts.js'
import { nearest, street } from './newyork-plan.js'
import { clamp, rnd, smooth } from './utils.js'

// The city around the course: some thousand buildings on a rectangular grid, all
// in a handful of meshes that stand still.

const gold = [1, 0.62, 0.26],
  pale = [0.94, 0.95, 1]

// How high the district grows. Towers stand in clusters, the north towards the
// harbour stays low.
const hill = (x, z, cx, cz, r) => Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r))
const district = (x, z) =>
  clamp(
    1.05 * hill(x, z, 730, 0, 250) +
      0.8 * hill(x, z, 330, -470, 260) +
      0.75 * hill(x, z, -480, -330, 280) +
      0.55 * hill(x, z, -620, 420, 300) +
      0.6 * hill(x, z, -420, -1250, 260) +
      0.45 * hill(x, z, 420, -1500, 300),
    0,
    1,
  )

const stones = [0xb9a98f, 0xa99a86, 0x8f8375],
  bricks = [0x8a5646, 0x74473a, 0x6f5c50]
const roofs = [0x3a3d45, 0x45423e, 0x33353b, 0x4d4a46]

// One plot of land. Everything about it follows from its place.
function building(out, xs, zs, seed, near) {
  const { walls, tops, solid, glow } = out
  const x = (xs[0] + xs[1]) / 2,
    z = (zs[0] + zs[1]) / 2
  const ground = street(z)
  const r = (i) => rnd(seed, i, 11)
  const grow = district(x, z)
  const lane = nearest(x, z)
  let high = 14 + 24 * r(1) + 185 * grow * r(2) ** 1.25 + 36 * r(3) ** 4
  const wide = Math.min(xs[1] - xs[0], zs[1] - zs[0])
  high = Math.min(high, wide * 9)
  // The first half of the ride looks far over the roofs, so the neighbours keep
  // below the rider or stand well aside.
  if (lane.s < 1130 && lane.d < 230) {
    const top = lane.y - ground
    const lift = lane.d < 60 ? -4 - 26 * r(4) : -30 + 62 * r(4) ** 2 * smooth(50, 120, lane.d)
    high = clamp(high, top * 0.45, top + lift)
  }
  // From the start one looks over low houses down into the boulevard, then over
  // taller ones that make room for the river.
  if (x > 20 && z > boulevard - 62 && z < boulevard) high = Math.min(high, 15 + 8 * r(2))
  else if (x > -60 && z > boulevard) {
    const away = Math.hypot(x, z)
    high = Math.min(Math.max(high, 34 + 62 * r(4)), Math.max(14 + 10 * r(2), 246 - away * 0.39))
  }
  const glass = high > 60 && r(5) < 0.24
  const style = glass ? 2 : r(6) < 0.45 ? 0 : r(6) < 0.8 ? 1 : 3
  const k = 0.75 + 0.5 * r(7)
  const paint = hue(glass ? 0x59626c : style === 1 ? bricks[(r(8) * 3) | 0] : style === 3 ? 0x7d7f78 : stones[(r(8) * 3) | 0], k)
  const roofPaint = hue(roofs[(r(9) * 4) | 0], 0.75 + 0.5 * r(10))
  const spec = { ground, seed, style: near ? style : glass ? 1 : 0, paint, near }
  const steps = high < 46 || glass ? 1 : high < 90 ? 2 : 3 + (r(12) < 0.4 ? 1 : 0)
  let y = ground,
    [x0, x1] = xs,
    [z0, z1] = zs
  const flooded = high > 105 && !glass && r(13) < 0.75
  const warm = r(15) < 0.8 ? gold : pale
  for (let i = 0; i < steps; i++) {
    const top = i === steps - 1 ? ground + high : ground + high * (0.36 + 0.5 * (i / steps) + 0.12 * r(20 + i))
    const crown = flooded && i === steps - 1
    tier(walls, [x0, x1], [z0, z1], y, top, { ...spec, flood: crown ? 1.7 + 1.4 * r(14) : 0, warm })
    cover(tops, [x0, x1], [z0, z1], top, roofPaint)
    if (near) rim(solid, [x0, x1], [z0, z1], top, paint)
    y = top
    if (i < steps - 1) {
      const a = (x1 - x0) * (0.09 + 0.1 * r(30 + i)),
        c = (z1 - z0) * (0.09 + 0.1 * r(40 + i))
      x0 += a
      x1 -= a
      z0 += c
      z1 -= c
    }
  }
  const top = ground + high
  // Bulkheads, tanks and lamps on the roofs that the rider can make out.
  const fromStart = Math.hypot(x, z)
  if (lane.d < 420 || fromStart < 700) {
    const w = x1 - x0,
      d = z1 - z0
    const bx = x0 + w * (0.25 + 0.4 * r(50)),
      bz = z0 + d * (0.25 + 0.4 * r(51))
    solid.block([bx, top - 0.1, bz], [Math.min(6, w * 0.3), 3 + r(52), Math.min(5, d * 0.35)], 0, paint.map((v) => v * 0.8))
    if (r(53) < 0.62 && high < 120)
      tank(solid, x0 + w * (r(54) < 0.5 ? 0.22 : 0.76), top, z0 + d * (r(55) < 0.5 ? 0.24 : 0.74), 1.8 + r(56), seed, near)
    if (r(57) < 0.42) {
      const c = hue(r(58) < 0.8 ? 0xffb15c : 0xe6efff, 0.85)
      const sx = x0 + w * (0.3 + 0.4 * r(59)),
        sz = z0 + d * (0.3 + 0.4 * r(60))
      solid.block([sx, top, sz], [3.2, 0.5, 2.2], 0, hue(0x2b2c2e))
      lid(glow, [sx - 1.4, sx + 1.4], [sz - 0.9, sz + 0.9], top + 0.55, c)
    }
  }
  // Spires, masts and a red light at the very top.
  if (high > 120) {
    const mast = 12 + 26 * r(61)
    if (flooded) {
      const q = (x1 - x0) * 0.5,
        cx = (x0 + x1) / 2,
        cz = (z0 + z1) / 2
      const lantern = [
        [cx - q * 0.5, cx + q * 0.5],
        [cz - q * 0.5, cz + q * 0.5],
      ]
      tier(walls, ...lantern, top, top + q * 0.9, { ...spec, flood: 3.4, warm })
      cover(tops, ...lantern, top + q * 0.9, roofPaint)
      solid.tube([[cx, top + q * 0.9, cz], [cx, top + q * 0.9 + mast, cz]], [q * 0.12, 0.15], hue(0x8a8d92), 5)
      beacon(glow, cx, top + q * 0.9 + mast, cz)
    } else beacon(glow, x0 + 3, top + 2.4, z0 + 3)
  }
}

// Is there room for a building? The plots along the course are built by hand.
const strip = (s) => (s < 296 ? 34 : s < 1100 ? 25 : s < 1560 ? 34 : s < 2040 ? 30 : s < 2440 ? 46 : 30)
// The towers of the skyline stand on plots of their own, see below.
const heroes = [
  // x, z, half the width, height, light, crown
  [628, 75, 21, 318, gold, 'steps'],
  [468, 116, 16, 211, gold, 'pyramid'],
  [858, 128, 18, 262, pale, 'lantern'],
  [800, -44, 23, 286, gold, 'lantern'],
  [540, -38, 17, 236, pale, 'steps'],
  [216, -118, 17, 252, gold, 'pyramid'],
  [-452, -170, 22, 300, gold, 'steps'],
  [330, -500, 20, 246, gold, 'steps'],
  [-300, -690, 18, 196, gold, 'pyramid'],
  [420, -880, 18, 188, gold, 'lantern'],
  [-640, -420, 18, 214, gold, 'lantern'],
]
function free(x0, x1, z0, z1) {
  if (x1 > -64 && x0 < 88 && z0 < 9 && z1 > -200) return false
  for (const [x, z, half] of heroes) if (x1 > x - half && x0 < x + half && z1 > z - half && z0 < z + half) return false
  // The other line of the elevated railway goes on here.
  if (x1 > -104 && x0 < -52 && z0 < -1590 && z1 > -1740) return false
  // The way up to the bridge at the end of the boulevard.
  if (x1 > span[0][0] - 22 && z1 > boulevard - 4) return false
  const x = (x0 + x1) / 2,
    z = (z0 + z1) / 2
  // Nor under the approach of the great bridge.
  if (z < -2050 && Math.abs((x + 26) * 0.9367 + (z + 2318) * 0.35) < 26) return false
  const hit = nearest(x, z)
  const half = Math.hypot(x1 - x0, z1 - z0) / 2
  return hit.d - half * 0.86 > strip(hit.s) - 10 && z0 > -2300
}

// Towers that the ride looks at, each with a crown of its own in floodlight.
const skyline = (out) => heroes.forEach((plan, i) => landmark(out, plan, 4401 + i))
export function landmark({ walls, tops, solid, glow }, [x, z, half, high, warm, crown], seed, ground = street(z)) {
  const spec = { ground, seed, style: 0, paint: hue(warm === pale ? 0xa3a8ae : 0xb7a88e, 0.95), warm }
  const cap = hue(0x4a4843)
  let y = ground
  const raise = (share, k, flood) => {
    const w = half * k
    const top = ground + high * share
    const plan = [
      [x - w, x + w],
      [z - w, z + w],
    ]
    tier(walls, ...plan, y, top, { ...spec, flood })
    cover(tops, ...plan, top, cap)
    if (flood > 1) for (const p of [-1, 1]) for (const q of [-1, 1]) bead(glow, x + p * w, top + 1, z + q * w, 0.7, [1, 0.8, 0.5])
    y = top
    return w
  }
  let tip
  if (crown === 'steps') {
    for (const part of [[0.36, 1, 0], [0.64, 0.8, 0], [0.82, 0.62, 1], [0.91, 0.46, 2.6]]) raise(...part)
    const w = raise(0.97, 0.3, 3.8)
    tip = ground + high * 1.17
    solid.tube([[x, y, z], [x, y + high * 0.05, z], [x, tip, z]], [w, w * 0.24, 0.25], hue(0xa9a49a), 8)
  } else if (crown === 'pyramid') {
    for (const part of [[0.5, 1, 0], [0.76, 0.84, 0.5]]) raise(...part)
    const w = raise(0.86, 0.68, 2.4)
    // A steep roof of copper, brightest at its foot: sheets of several ages between
    // the ribs, and three rows of dormers with somebody still at work.
    const peak = ground + high * 1.06
    const copper = hue(0x7d8f82, 0.85)
    const rows = [[0, 1.5], [0.12, 0.95], [0.34, 0.45], [0.66, 0.26], [1, 0.2]]
    const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
    for (const [i, a] of corners.entries()) {
      const b = corners[(i + 1) % 4]
      const n = [(a[0] + b[0]) / 2, 0.45, (a[1] + b[1]) / 2]
      // A place on this side: across from 0 to 1, up from 0 to 1, metres off the roof.
      const at = (u, h, off = 0) => {
        const k = w * (1 - h * 0.92) + off
        return [x + (a[0] + (b[0] - a[0]) * u) * k, y + (peak - y) * h, z + (a[1] + (b[1] - a[1]) * u) * k]
      }
      for (let col = 0; col < 9; col++) {
        const age = 0.8 + 0.4 * rnd(seed, i, col)
        const first = solid.pos.length / 3
        for (const [h, L] of rows) {
          const paint = copper.map((v, q) => v * age * [1.25, 1, 0.72][q] ** Math.min(1, L))
          for (const u of [col / 9, (col + 1) / 9]) solid.vertex(at(u, h), n.map((v) => v * (1 + L)), paint, 0, h)
        }
        for (let j = 0; j + 1 < rows.length; j++) {
          const o = first + j * 2
          solid.index.push(o, o + 1, o + 3, o, o + 3, o + 2)
        }
      }
      solid.tube([at(0, 0, 0.1), at(0, 1, 0.1)], 0.45, copper.map((v) => v * 1.7), 4)
      for (const [h, count] of [[0.1, 3], [0.29, 2], [0.48, 1]])
        for (let j = 0; j < count; j++) {
          const u = 0.5 + (j - (count - 1) / 2) * (0.24 + h * 0.3),
            half = 0.045 + h * 0.05
          // Seen from half a kilometre away, the pane needs a good step off its frame.
          const [p, q] = [at(u - half, h, 1.6), at(u + half, h, 1.6)]
          const [r, s] = [at(u + half * 1.5, h, 0.6), at(u - half * 1.5, h, 0.6)]
          solid.face(s, r, up(r, 4.4), up(s, 4.4), copper.map((v) => v * 0.5))
          glow.face(p, q, up(q, 3.4), up(p, 3.4), warm.map((v) => v * 0.95))
        }
    }
    tip = peak + high * 0.07
    solid.tube([[x, peak - 1, z], [x, tip, z]], [0.9, 0.2], hue(0xd8b36a), 5)
  } else {
    for (const part of [[0.42, 1, 0], [0.76, 0.86, 0], [0.9, 0.7, 1.4]]) raise(...part)
    // An open hall of columns with the light inside.
    const w = half * 0.52,
      hall = high * 0.075
    lid(glow, [x - w * 0.8, x + w * 0.8], [z - w * 0.8, z + w * 0.8], y + 0.6, warm)
    for (let k = 0; k <= 6; k++)
      for (const s of [-1, 1]) {
        const t = -w + (w * k) / 3
        for (const [p, q] of [[t, s * w], [s * w, t]]) solid.block([x + p, y, z + q], [1.4, hall, 1.4], 0, cap)
        if (k < 6) for (const [p, q, a, c] of [[t + w / 6, s * w * 0.86, w / 3, 0.2], [s * w * 0.86, t + w / 6, 0.2, w / 3]]) glow.block([x + p, y + 0.5, z + q], [a * 0.8, hall - 1, c < 0.3 ? 0.2 : c * 0.8], 0, warm.map((v) => v * 0.95))
      }
    solid.block([x, y + hall, z], [w * 2.3, 1.8, w * 2.3], 0, hue(0xb7a88e))
    tip = y + hall + high * 0.14
    solid.tube([[x, y + hall, z], [x, y + hall + high * 0.03, z], [x, tip, z]], [w * 0.7, 1, 0.25], hue(0x8d9390), 6)
  }
  beacon(glow, x, tip, z)
}

async function layout(pause) {
  const out = Object.fromEntries(
    ['walls', 'close', 'tops', 'lanes', 'solid', 'glow', 'stone', 'brick', 'glass', 'signs', 'letters', 'screens', 'gloss', 'timber'].map((name) => [name, new Kit()]),
  )
  for (let i = 0; i < avenues.length; i++) {
    const west = avenues[i] + broad,
      east = i + 1 < avenues.length ? avenues[i + 1] - broad : avenues[i] + 190
    for (let j = 0; j + 1 < crossings.length; j++) {
      const top = crossings[j][0] - crossings[j][1],
        foot = crossings[j + 1][0] + crossings[j + 1][1]
      if (top - foot < 9) continue
      const rows = top - foot > 44 ? 2 : 1
      for (let row = 0; row < rows; row++) {
        const z1 = top - ((top - foot) * row) / rows,
          z0 = top - ((top - foot) * (row + 1)) / rows
        const gap = rows === 2 ? 2.4 : 0
        let x = west,
          n = 0
        const distant = Math.hypot((west + east) / 2, (z0 + z1) / 2 + 900) > 1500 && Math.hypot((west + east) / 2, (z0 + z1) / 2) > 700
        while (x < east - 8) {
          const seed = i * 7919 + j * 631 + row * 97 + n++
          let wide = (distant ? 34 : 17) + (distant ? 40 : 27) * rnd(seed, 1)
          if (east - x - wide < 14) wide = east - x
          const q = x + wide
          const zs = row ? [z0, z1 - gap * rnd(seed, 2)] : [z0 + gap * rnd(seed, 2), z1]
          if (q < Math.min(bank(z0), bank(z1)) - 14 && free(x, q, z0, z1)) {
            const d = nearest((x + q) / 2, (z0 + z1) / 2).d
            building(d < 125 ? { ...out, walls: out.close } : out, [x, q - 0.15], zs, seed, d < 125)
          }
          x = q
        }
      }
      await pause()
    }
  }
  skyline(out)
  return out
}

// Puts up the whole city. The meshes stand still and are never culled.
export async function city(stage, mats, landmarks, pause) {
  const group = new T.Group()
  const out = await layout(pause)
  for (const raise of [...landmarks, bridges]) {
    raise(out)
    await pause()
  }
  roadwork(out.lanes)
  await pause()
  const { ground, waters } = land(out)
  await pause()
  const own = { walls: walls(), lanes: roads(), tops: lids(), yards: yards(), sound: rivers(...span), western: rivers([-1044, -560], [-1444, -640]) }
  await pause()
  const put = async (kit, material) => {
    if (!kit.index.length) return
    const mesh = new T.Mesh(kit.geometry(), material)
    mesh.frustumCulled = false
    // After the houses at the lane, which hide most of it.
    if (!material.transparent) mesh.renderOrder = 1
    group.add(mesh)
    await pause()
  }
  const { close, ...rest } = out
  await put(close, mats.facade)
  for (const [name, kit] of Object.entries(rest)) await put(kit, own[name] ?? mats[name])
  await put(ground, own.yards)
  await put(waters[0], own.sound)
  await put(waters[1], own.western)
  stage.add(group)
  const sweep = searchlights(group, mats.beam)
  return { update: sweep }
}
