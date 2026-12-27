import { hue } from './kit.js'
import {
  beyond,
  clamp,
  corner,
  head,
  mouth,
  nearest,
  noise,
  place,
  polar,
  quay,
  rnd,
  shore,
  smooth,
  town,
  water,
} from './oldtown-land.js'
import { gable, hip, roofPaint } from './oldtown-roofs.js'
import { frame, front, shade } from './oldtown-shapes.js'

// The town below the start: rows of houses that follow the hill, looking uphill. Only
// what one sees from the start is there: fronts, sides and roofs, but no backs.
const washes = [0xffffff, 0xffffff, 0xfff1d8, 0xf7cfc4, 0xf9dfa2, 0xd5e4cb, 0xcbdcec, 0xf3e3cf].map((c) => hue(c))
const plains = [0xf4ede0, 0xf0e2c8, 0xf1cdbf, 0xf5d99a, 0xd9e2ea, 0xe7dccd].map((c) => hue(c))
const lime = hue(0xf1e8d8),
  pot = hue(0xb0593a),
  cloth = [0xf7f4ec, 0xf7f4ec, 0x3f73b4, 0xd8452e, 0xf2c14b, 0x9fc4d8].map((c) => hue(c))
const same = (tint) => tint

function dwelling(k, { x, y, z, turn, w, d, h, seed, r, fine, tone = same }) {
  const dice = (n) => rnd(seed, n, 401)
  const at = frame(x, y, z, turn)
  const kind = dice(1)
  const index = kind < 0.17 ? 0 : kind < 0.34 ? 1 : kind < 0.5 ? 2 : 3
  const wash = tone(index === 3 ? washes[(dice(2) * washes.length) | 0] : hue(0xffffff, 0.86 + 0.2 * dice(2)))
  const low = shade(wash, 0.42)
  const foot = -4.5
  const many = w > 7.4 ? 2 : 1
  const cut = clamp(1 - h / 13.5, 0, 0.62)
  for (let i = 0; i < many; i++) {
    const [a, b] = [-w / 2 + (w * i) / many, -w / 2 + (w * (i + 1)) / many]
    front(k.house, index, at(a, foot, d / 2), at(b, foot, d / 2), at(b, h, d / 2), at(a, h, d / 2), wash, low, cut)
  }
  const plain = tone(index === 0 ? hue(0xf0c36a) : index === 2 ? hue(0xd98a72) : plains[(dice(3) * plains.length) | 0])
  const sideOf = (s) => {
    const [a, b] =
      s > 0 ? [at(w / 2, foot, d / 2), at(w / 2, foot, -d / 2)] : [at(-w / 2, foot, -d / 2), at(-w / 2, foot, d / 2)]
    const [c, e] = s > 0 ? [at(w / 2, h, -d / 2), at(w / 2, h, d / 2)] : [at(-w / 2, h, d / 2), at(-w / 2, h, -d / 2)]
    if (dice(4 + s) < 0.45) front(k.house, (index + (dice(6) < 0.5 ? 0 : 3)) % 4, a, b, c, e, wash, low, cut)
    else k.solid.face(a, b, c, e, plain, 0, 0, 1, 1, shade(plain, 0.4))
  }
  sideOf(1)
  sideOf(-1)
  const paint = tone(roofPaint(seed))
  const roof = dice(8)
  const pitch = 0.42 + 0.16 * dice(9)
  let top = h
  if (roof < 0.68) top = hip(k.roof, at, w, d, h, paint, { pitch, seed, back: fine })
  else if (roof < 0.92) {
    top = gable(k.roof, at, w, d, h, paint, { pitch, seed })
    k.solid.face(at(-w / 2, h, d / 2), at(w / 2, h, d / 2), at(0, top, d / 2), at(0, top, d / 2), plain)
  } else {
    // A flat roof with a parapet, where people dry their washing.
    const lid = hue(0xc9896a, 0.8 + 0.3 * dice(11))
    k.solid.face(
      at(-w / 2, h - 0.8, d / 2),
      at(w / 2, h - 0.8, d / 2),
      at(w / 2, h - 0.8, -d / 2),
      at(-w / 2, h - 0.8, -d / 2),
      lid,
    )
    k.solid.face(
      at(-w / 2, h - 0.8, -d / 2 + 0.2),
      at(w / 2, h - 0.8, -d / 2 + 0.2),
      at(w / 2, h, -d / 2 + 0.2),
      at(-w / 2, h, -d / 2 + 0.2),
      plain,
    )
    k.solid.face(
      at(w / 2 - 0.2, h - 0.8, d / 2),
      at(w / 2 - 0.2, h - 0.8, -d / 2),
      at(w / 2 - 0.2, h, -d / 2),
      at(w / 2 - 0.2, h, d / 2),
      plain,
    )
    k.solid.face(
      at(-w / 2 + 0.2, h - 0.8, -d / 2),
      at(-w / 2 + 0.2, h - 0.8, d / 2),
      at(-w / 2 + 0.2, h, d / 2),
      at(-w / 2 + 0.2, h, -d / 2),
      plain,
    )
    if (r < 150)
      for (const j of [-0.2, 0.15]) {
        const line = h + 1.2
        for (const s of [-0.42, 0.42])
          k.solid.tube([at(s * w, h - 0.8, j * d), at(s * w, line + 0.1, j * d)], 0.04, lime, 4)
        for (let i = 0; i < 6; i++) {
          const from = (-0.38 + i * 0.13) * w,
            long = 0.7 + 0.8 * dice(60 + i + 10 * j)
          k.solid.face(
            at(from, line - long, j * d),
            at(from + 0.1 * w, line - long, j * d + 0.1),
            at(from + 0.1 * w, line, j * d),
            at(from, line, j * d),
            cloth[(dice(70 + i + 10 * j) * cloth.length) | 0],
          )
        }
      }
  }
  if (r < 330 && dice(12) < 0.62) {
    const [cx, cz] = [(dice(13) - 0.5) * w * 0.62, (dice(14) - 0.5) * d * 0.4]
    chimney(k, at(cx, top - 0.9, cz), turn, 1.7 + 0.8 * dice(15), r < 130, tone)
  }
}
export function chimney(k, [x, y, z], turn, h, fine, tone = same) {
  k.solid.block([x, y, z], [0.72, h, 0.5], turn, tone(lime), 1, tone(shade(lime, 0.7)))
  if (fine) k.solid.block([x, y + h, z], [0.9, 0.12, 0.68], turn, tone(lime))
  k.solid.block([x, y + h + (fine ? 0.12 : 0), z], [0.6, 0.34, 0.4], turn, tone(pot))
}

const leaves = [0x4f6d2f, 0x3f5f2c, 0x5f7a35, 0x4a6a3a, 0x6d8240].map((c) => hue(c, 0.8))
function crown(k, x, y, z, r, seed, fine = false) {
  const tint = leaves[(rnd(seed, 1, 88) * leaves.length) | 0]
  k.leaf.rock(
    x,
    y + r * 0.7,
    z,
    [r, r * (0.8 + 0.3 * rnd(seed, 2, 88)), r * 0.95],
    rnd(seed, 3, 88) * 6,
    seed,
    tint,
    fine,
  )
}

// A tree far away.
export function tuft(k, x, y, z, r, h, tint) {
  const rows = [
    [0, 0.5, 0.55],
    [0.42, 1, 0.85],
    [0.8, 0.66, 1.05],
    [1, 0.05, 1.15],
  ].map(([up, wide, light]) =>
    Array.from({ length: 7 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 + r
      return [x + r * wide * Math.cos(a), y + h * up, z - r * wide * Math.sin(a), light]
    }),
  )
  k.leaf.sheet(rows, (i, j) => [shade(tint, rows[i][j][3]), 0, 0])
}

// Rows of houses along the hill. `keep(x, z, room)` says whether a place is still free,
// `ceiling` how high a house may be there, and `tone` changes its colours in the shade.
export async function townscape(k, keep, ceiling, tone, pause) {
  let row = 0
  for (let r = 14; r < 640; r += r < 120 ? 14.5 : r < 300 ? 16 : 18.5) {
    row++
    const reach = r < 60 ? 80 : 66
    let along = -reach
    let i = 0
    while (along < reach) {
      const seed = row * 1000 + i++
      const dice = (n) => rnd(seed, n, 77)
      const w = 5.2 + 4.2 * dice(1) + (r > 300 ? 1.5 : 0)
      const gap = dice(2) < 0.14 ? 2.4 + 2 * dice(3) : 0.05
      const bearing = along + ((w / 2) * 57.3) / r
      along += ((w + gap) * 57.3) / r
      const wave = 7 * noise(bearing / 9, row * 0.37, 12) + 4 * noise(bearing / 3.1, row * 0.7, 13)
      const at = r + wave
      const limit = bearing < mouth ? quay(bearing) - 12 : 640
      if (at > limit) continue
      const [x, z] = place(bearing, at)
      const { d } = nearest(x, z)
      const deep = 9 + 3 * dice(4)
      if (d < 15.5 + 0.35 * w || !keep(x, z, w)) continue
      const y = town(bearing, at)
      const bend = noise((bearing + 0.6) / 9, row * 0.37, 12) - noise((bearing - 0.6) / 9, row * 0.37, 12)
      const turn = bearing / 57.3 + Math.atan2(7 * bend, (1.2 * r) / 57.3) + (dice(5) - 0.5) * 0.12
      const garden = noise(x / 46, z / 46, 90) > 0.62 && r > 70
      if (garden) {
        for (let n = 0; n < 3; n++) {
          const [a, b] = [x + (dice(20 + n) - 0.5) * w * 1.3, z + (dice(30 + n) - 0.5) * 9]
          const [y, size] = [town(...polar(a, b)), 2.4 + 2.2 * dice(40 + n)]
          if (r < 240) crown(k, a, y - 0.5, b, size, seed * 3 + n)
          else tuft(k, a, y - 0.5, b, size, 1.9 * size, leaves[(dice(50 + n) * leaves.length) | 0])
        }
        continue
      }
      let h = 7.4 + 5.4 * dice(6) + (dice(7) < 0.08 ? 3.5 : 0)
      if (r < 110) h = Math.min(h, ceiling(x, z) - y - 1.6 * dice(10))
      if (h < 3) continue
      dwelling(k, { x, y, z, turn, w, d: deep, h, seed, r: at, fine: r < 140, tone: tone(x, z) })
      if (dice(8) < 0.1) {
        const [a, b] = place(bearing, at + deep * 0.75)
        crown(k, a, y - 2, b, 2 + 2 * dice(9), seed)
      }
    }
    await pause()
  }
}

// The far bank: long roofs of the wine lodges by the water, then houses and trees.
export async function farBank(k, pause) {
  let row = 0
  for (let inland = 16; inland < 760; inland += 17 + inland * 0.02) {
    row++
    let i = 0
    for (let bearing = head + 0.6; bearing < corner + 6.5;) {
      const seed = 700000 + row * 1000 + i++
      const dice = (n) => rnd(seed, n, 78)
      const r = shore(clamp(bearing, head, corner)) + inland + 6 * noise(bearing / 4, row, 14)
      const lodge = inland < 150 && inland > 30 && noise(bearing / 4, row * 0.4, 15) > 0
      const w = lodge ? 9 + 3 * dice(1) : 6.5 + 6 * dice(1)
      const at = bearing + ((w / 2) * 57.3) / r
      bearing += ((w + (dice(2) < 0.2 ? 5 : 0.2)) * 57.3) / r
      const [x, z] = place(at, r)
      const y = beyond(at, r)
      if (y < water + 3) continue
      const dense = 0.78 - 0.45 * smooth(120, 700, inland) + 0.4 * noise(x / 120, z / 120, 16)
      if (dice(3) > dense) {
        if (dice(4) < (inland < 300 ? 0.75 : 0.4))
          tuft(k, x, y - 2, z, 4.5 + 5 * dice(5), 9 + 6 * dice(9), leaves[(dice(10) * leaves.length) | 0])
        continue
      }
      const turn = at / 57.3 + (dice(6) - 0.5) * 0.3
      dwelling(k, {
        x,
        y,
        z,
        turn,
        w,
        d: lodge ? 26 : 10,
        h: lodge ? 6 : 7 + 6 * dice(7) + (dice(8) < 0.04 ? 14 : 0),
        seed: lodge ? seed + 0.5 : seed,
        r,
        fine: false,
      })
    }
    await pause()
  }
}
