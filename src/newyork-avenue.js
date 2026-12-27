import { hue, up } from './kit.js'
import { bead, tier } from './newyork-parts.js'
import { flood, shine } from './newyork-light.js'
import { amberLight, blade, blueLight, board, bulbLight, bulbs, crowds, iron, pine, planks, sweep } from './newyork-lane.js'
import { edge, point, route, street } from './newyork-plan.js'
import { cutout } from './newyork-signs.js'
import { clamp, rnd } from './utils.js'

// The first big jump: the run-up between bulbs, the canyon of the avenue and the
// grand hall on its other side, whose glass roof takes the landing.
const ramp = [884, 970]
const hall = { x: -46.7, half: 52, from: 1022, to: 1088, z0: -811.5 }

export function avenueLamps() {
  for (let s = ramp[0]; s < 976; s += 2.6) for (const k of [-1, 1]) shine(edge(s, k, -0.12, 0.86), 'bulb', 0.95, 5.5, 0.5)
  for (let s = 1026; s < 1088; s += 5) for (const k of [-1, 1]) shine(edge(s, k, -0.1, 0.8), k < 0 ? 'gold' : 'blue', 1.1, 7, 0.7)
  for (let s = 1026; s < 1090; s += 8) shine(point(s, 0, 5.5), 'white', 9, 14, 1.4)
}

// The long run-up to the avenue between two rows of bulbs.
export function bulbRamp(b, from, to, fine) {
  planks(b, from, to, { fine, tint: 0xc9a87e })
  for (const k of [-1, 1]) {
    sweep(b.timber, from, to, k, [
      [0, -0.3],
      [0, 0.62],
      [0.08, 0.62],
      [0.08, -0.6],
    ], { stride: fine ? 1.3 : 6, tint: hue(pine, 0.86), scale: 1.5 })
    for (let s = Math.ceil(from / 0.65) * 0.65; s < to; s += fine ? 0.65 : 1.95) bead(b.glow, ...edge(s, k, 0.03, 0.72), fine ? 0.048 : 0.075, bulbLight)
    // Trestles down to the roofs.
    for (let s = Math.ceil(from / 4) * 4; s < to; s += 4) {
      const p = edge(s, k, 0.16, -0.2)
      b.solid.block(up(p, -9), [0.16, 9, 0.16], route(s).a, hue(0x5a4c3c))
      if (fine) b.solid.tube([edge(s, k, 0.16, -0.5), edge(Math.min(s + 4, 976), k, 0.16, -4)], 0.05, hue(0x5a4c3c), 4)
    }
  }
  if (fine && to > 940)
    for (const k of [-1, 1]) board(b, Math.max(from, 952), Math.min(to, 975), k, { n: -0.01, h: 0.06, high: 0.5, repeat: 2.4, back: false })
  // Stands for the crowd close to the edge.
  const [a, c] = [Math.max(from, 936), Math.min(to, 970)]
  if (c > a)
    for (const k of [-1, 1])
      for (let row = 0; row < 3; row++) {
        sweep(b.timber, a, c, k, [
          [0.5 + row * 0.9, row * 0.45 - 1.1],
          [0.5 + row * 0.9, row * 0.45],
          [1.4 + row * 0.9, row * 0.45],
          [1.4 + row * 0.9, -6],
        ], { stride: 4, tint: hue(0x5d5143), scale: 2 })
        crowds(b, a, c, k, 0.54 + row * 0.9, { rows: 1, h: row * 0.45, fine, thin: fine ? 0.06 : 0.3, turn: 0.62 })
      }
}

// The glass roof of the grand hall, with the track laid down its slope.
export function* hallRoof(b, from, to, fine) {
  planks(b, from, to, { fine, tint: 0xbfa27c, rim: 0.05 })
  for (const k of [-1, 1]) {
    sweep(b.timber, from, to, k, [
      [0, -0.4],
      [0, 0.7],
      [0.08, 0.7],
      [0.08, -0.5],
    ], { stride: fine ? 1.4 : 6, tint: hue(pine, 0.8), scale: 1.5 })
    sweep(b.glow, from, to, k, [
      [-0.004, 0.58],
      [-0.004, 0.63],
    ], { stride: 3, tint: k < 0 ? amberLight : blueLight })
    const reach = (s) => hall.half - route(s).w
    const cuts = fine ? [0.1, 6, 13, 22, 34] : [0.1, 16, 34]
    for (let j = 0; j + 1 <= cuts.length; j++) {
      const n0 = cuts[j],
        n1 = cuts[j + 1]
      sweep(b.glass, from, to, k, [
        [n0, (s) => route(s).y - 0.3 - n0 * 0.05],
        [n1 ?? reach, (s) => route(s).y - 0.3 - (n1 ?? 48) * 0.05],
      ], { stride: fine ? 4 : 11, tint: [2.5, 2.3, 2], scale: 1, v0: n0 })
    }
    // Iron ribs every few metres.
    for (let s = Math.ceil(from / 5.5) * 5.5; s < to; s += 5.5) {
      const p = edge(s, k, 0.1, -0.24),
        q = edge(s, k, 48, -0.24 - 2.4)
      b.solid.tube([p, q], 0.11, hue(0x39453f), fine ? 5 : 3)
      if (fine && Math.round(s / 5.5) % 2) bead(b.glow, ...edge(s, k, 7, 0.1), 0.13, bulbLight)
    }
    yield
    if (fine) crowds(b, Math.max(from, 1030), Math.min(to, 1086), k, 0.5, { rows: 2, h: -0.25, thin: 0.25, above: true })
    yield
  }
  for (let s = 1026; s < 1090; s += 8) if (s >= from && s < to)
    for (const k of [-1, 1]) {
      const p = edge(s, k, 0.2, -0.3)
      b.solid.tube([p, up(p, 5.7)], 0.06, hue(iron), fine ? 6 : 3)
      if (k < 0) bulbs(b, up(p, 5.6), edge(s, 1, 0.2, 5.4), { dip: 0.7, gap: 0.55, fine })
    }
}

// The hall and the canyon in front of it stand there from the start.
export function avenue(out) {
  const { x, half, z0 } = hall
  const ground = street(-800)
  const y = route(1022.01).y
  const stone = hue(0xc9b58c)
  const z1 = route(1088).z
  // Its lower floors are offices.
  const spec = { ground, seed: 5100, style: 0, paint: hue(0xbca983), near: true, flood: 1.5 }
  tier(out.close, [x - half, x + half], [z1, z0], ground, y - 43, spec)
  // Side walls up to the glass.
  for (const k of [-1, 1]) {
    const p = [x + k * half, 0, z0],
      q = [x + k * half, 0, z1]
    const at = (e, h) => [e[0], h, e[2]]
    const f = [at(p, y - 43), at(q, y - 43), at(q, route(1088).y - 3), at(p, y - 2.8)]
    out.stone.face(...(k > 0 ? f : [f[1], f[0], f[3], f[2]]), hue(0xb8a57f, 0.55), 0, 0, 20, 14)
  }
  // Nine tall arches full of light above the avenue.
  const n = 9,
    pitch = (half * 2) / n,
    low = y - 42,
    top = y - 9.5,
    band = y - 3.4
  const face = (z, x0, y0, x1, y1, kit, c, u0 = 0, v0 = 0, u1 = 1, v1 = 1) => kit.face([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, u0, v0, u1, v1)
  const lit = (load, draw) => {
    const kits = [out.stone, out.solid].map((kit) => [kit, kit.pos.length / 3])
    draw()
    for (const [kit, first] of kits) flood(kit, first, load)
  }
  const wall = (x0, x1, y0, y1, rows = 5) => {
    for (let j = 0; j < rows; j++) {
      const [p, q] = [y0 + ((y1 - y0) * j) / rows, y0 + ((y1 - y0) * (j + 1)) / rows]
      face(z0 + 0.5, x0, p, x1, q, out.stone, stone, x0 / 6, p / 6, x1 / 6, q / 6)
    }
  }
  const golden = [1.15, 1.02, 0.86]
  for (let i = 0; i < n; i++) {
    const c = x - half + pitch * (i + 0.5),
      r = pitch * 0.36
    face(z0 + 0.1, c - r, low, c + r, top - r, out.glass, golden, 0, 0, r * 2, top - r - low)
    const steps = 10
    lit((h) => 2.2 * Math.exp(-(h - low) / 9) + 0.5 + 0.9 * Math.exp(-Math.abs(h - top) / 3), () => {
      for (let j = 0; j < steps; j++) {
        const [p, q] = [j, j + 1].map((e) => (e / steps) * Math.PI)
        const rim = (e, out2 = 0.1) => [c + Math.cos(e) * r, top - r + Math.sin(e) * r, z0 + out2]
        out.glass.face(rim(q), [c, top - r, z0 + 0.1], rim(p), rim(p), golden, r + Math.cos(q) * r, 20, r + Math.cos(p) * r, 20 + Math.sin(p) * r)
        // Stone around the arch.
        const g = (e) => [c + clamp(Math.cos(e) * 1.6, -1, 1) * pitch * 0.5, top - r + clamp(Math.sin(e) * 1.6, 0, 1) * (r + 1.4), z0 + 0.5]
        out.stone.face(rim(q, 0.5), rim(p, 0.5), g(p), g(q), stone, 0, 0, 1, 1)
      }
      for (const [e0, e1] of [[c - pitch / 2, c - r], [c + r, c + pitch / 2]]) wall(e0, e1, low, top - r)
    })
    for (const f of [-0.5, 0, 0.5]) out.solid.block([c + f * r * 1.1, low, z0 + 0.35], [0.3, top - r - low + r * Math.sqrt(1 - (f * 1.1) ** 2), 0.3], 0, hue(0x37332b))
    for (const h of [0.33, 0.66]) out.solid.block([c, low + (top - r - low) * h, z0 + 0.35], [r * 2, 0.35, 0.3], 0, hue(0x37332b))
  }
  // The attic above them in floodlight, with a shield over every pier.
  lit((h) => 1.5 * Math.exp(-(h - top - 1.4) / 2.2) + 0.12, () => {
    wall(x - half, x + half, top + 1.4, band, 5)
    for (let i = 0; i <= n; i++) if (Math.abs(i - n / 2) > 1) out.stone.block([x - half + pitch * i, top + 1.4, z0 + 0.8], [1.9, band - top - 1.4, 0.9], 0, stone, 4)
  })
  // Long panels of bronze between the piers, a cornice with teeth above them.
  for (let i = 0; i < n; i++) if (i !== (n - 1) / 2) {
    const c = x - half + pitch * (i + 0.5)
    lit(() => 0.9, () => {
      face(z0 + 0.72, c - pitch * 0.33, top + 2.6, c + pitch * 0.33, band - 0.9, out.solid, hue(0x5a4022))
      for (let j = -3; j <= 3; j++) out.solid.block([c + j * pitch * 0.086, top + 2.8, z0 + 0.8], [0.32, band - top - 3.9, 0.25], 0, hue(0xb58d52, 0.9 - 0.14 * Math.abs(j)))
    })
  }
  lit(() => 0.55, () => out.stone.block([x, band, z0 + 0.6], [half * 2 + 1.6, 1.2, 2.4], 0, stone, 4))
  for (let j = 0; j < 86; j++) out.solid.block([x - half + 0.6 + j * 1.21, band - 0.55, z0 + 1], [0.6, 0.55, 1], 0, hue(0xc9b58c, 0.55))
  lit(() => 1.1, () => out.stone.block([x, low - 1.6, z0 + 0.7], [half * 2 + 1, 1.6, 2.4], 0, stone, 4))
  // Doors and shop windows on the avenue under one long canopy of light.
  for (let i = 0; i < n * 2; i++) {
    const c = x - half + (pitch / 2) * (i + 0.5)
    face(z0 + 0.4, c - 2.2, ground + 0.3, c + 2.2, ground + 6.4, out.glass, [1.3, 1.12, 0.9], 0, 0, 4.4, 6)
    face(z0 + 0.4, c - 1.9, ground + 9, c + 1.9, ground + 14, out.glass, [0.8, 0.66, 0.48], 0, 0, 3.8, 5)
  }
  out.solid.block([x, ground + 7, z0 + 2.4], [half * 1.7, 0.7, 5], 0, hue(0x3a3024))
  for (let j = 0; j < 60; j++) bead(out.glow, x - half * 0.84 + j * 1.48, ground + 7.1, z0 + 4.95, 0.32, bulbLight)
  for (let i = 0; i <= n; i++) bead(out.glow, x - half + pitch * i, y - 1.4, z0 + 0.8, 0.55, bulbLight)
  clock(out, [x, y - 6.4, z0 + 1.1], 3.1)
  // Neon over the avenue: blades on both walls of the canyon.
  const near = -767,
    beyond = -809
  const list = ['|HOTEL', '|LORELEI', '|DANCE', '|MIRABEL', '|ORPHEA', '|JAZZ', '|STEAKS', '|BALLROOM', '|TANGO', '|THEATRE', '|PARKING', '|DINER']
  for (let i = 0; i < 34; i++) {
    const r = (m) => rnd(i, m, 55)
    const south = i % 3 === 0
    const px = -226 + i * 11.2 + r(1) * 5
    if (!south && Math.abs(px - x) < half + 4) continue
    if (south && Math.abs(px - x) < 9) continue
    const high = south ? 13 + 9 * r(2) : 17 + 15 * r(2),
      foot = ground + (south ? 9 + 30 * r(3) : 16 + 34 * r(3))
    const z = south ? near : beyond
    blade(out, list[(i * 5) % 12], [px, foot, z + (south ? -0.4 : 0.4)], [0, 0, south ? -high / 6 : high / 6], high, { deep: 0.6, k: 1.3 })
  }
  // Screens as large as houses on the roofs across the avenue.
  for (const [px, w, first] of [
    [-122, 24, 2],
    [34, 26, 4],
    [96, 20, 0],
    [-196, 22, 5],
  ]) {
    const [base, h, pz] = [ground + 58 + 9 * rnd(first, 3), w * 0.62, beyond - 1]
    out.screens.face([px - w / 2, base, pz], [px + w / 2, base, pz], [px + w / 2, base + h, pz], [px - w / 2, base + h, pz], [1.1, 1.1, 1.1], first * 2, 0, first * 2 + 1, 1)
    out.solid.block([px, base - 0.8, pz - 0.8], [w + 1.4, h + 1.6, 1.2], 0, hue(0x17181a))
    for (let i = 0; i <= 4; i++) out.solid.tube([[px - w / 2 + (w * i) / 4, base - 12, pz - 1], [px - w / 2 + (w * i) / 4, base, pz - 1]], 0.25, hue(iron), 3)
  }
  // Letters on the roof across the way, small against the towers.
  for (const [name, px, pz, h, w] of [
    ['HOTEL ALDER', 60, -872, 9, 36],
    ['ORPHEA', -168, -846, 8, 32],
    ['LORELEI', 160, -640, 8, 32],
  ]) {
    const { u0, u1, v0, v1 } = cutout(name)
    const base = street(pz) + 74
    out.letters.face([px - w / 2, base, pz], [px + w / 2, base, pz], [px + w / 2, base + h, pz], [px - w / 2, base + h, pz], [1, 1, 1], u0, v0, u1, v1)
    for (let i = 0; i <= 6; i++) out.solid.tube([[px - w / 2 + (w * i) / 6, base - 8, pz - 0.5], [px - w / 2 + (w * i) / 6, base + h, pz - 0.5]], 0.12, hue(iron), 3)
  }
}

// A lit dial of milk glass in a ring of bronze, five minutes past eleven.
function clock({ glow, solid }, [x, y, z], r) {
  const ring = (radius, out, count = 28) => Array.from({ length: count + 1 }, (_, i) => [x + Math.sin((i / count) * Math.PI * 2) * radius, y + Math.cos((i / count) * Math.PI * 2) * radius, z + out])
  const rim = ring(r, 0)
  for (let i = 0; i < 28; i++) glow.face([x, y, z], rim[i + 1], rim[i], rim[i], [0.5, 0.4, 0.25])
  solid.tube(ring(r + 0.18, 0.05), 0.32, hue(0x6a5030), 6)
  const hand = (turn, from, to, wide, c = hue(0x16120e)) => {
    const [i, j] = [Math.sin(turn), Math.cos(turn)]
    const at = (d, side) => [x + i * d + j * side, y + j * d - i * side, z + 0.08]
    solid.face(at(from, wide), at(from, -wide), at(to, -wide * 0.6), at(to, wide * 0.6), c)
    solid.face(at(from, -wide), at(from, wide), at(to, wide * 0.6), at(to, -wide * 0.6), c)
  }
  for (let i = 0; i < 12; i++) hand((i / 6) * Math.PI, r * 0.8, r * 0.94, i % 3 ? 0.06 : 0.13)
  hand((11.08 / 6) * Math.PI, -0.4, r * 0.55, 0.16)
  hand((1 / 6) * Math.PI, -0.5, r * 0.8, 0.1)
}
