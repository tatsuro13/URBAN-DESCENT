import * as T from 'three/webgpu'
import { hue, Kit } from './kit.js'
import { place, water } from './oldtown-land.js'
import { roofPaint, slope } from './oldtown-roofs.js'
import { frame, lathe, shade, span } from './oldtown-shapes.js'

// What stands out of the roofs below the start: the iron bridge over the gorge, a church
// with its tower, and the gulls above it all.
export function bridge(k) {
  const a = place(8.2, 815),
    b = place(20.1, 882)
  const deck = water + 69
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
  const l = Math.hypot(dx, dz)
  const at = (t, y, side = 0) => [a[0] + dx * t - (dz / l) * side, y, a[1] + dz * t + (dx / l) * side]
  const iron = hue(0x36424d)
  const low = (t) => water + 5 + (deck - 12 - water - 5) * (1 - (2 * t - 1) ** 2)
  const high = (t) => water + 17 + (deck - 4 - water - 17) * (1 - Math.abs(2 * t - 1) ** 2.3)
  const n = 22
  for (const side of [-4.5, 4.5]) {
    for (let i = 0; i < n; i++) {
      const [s, t] = [i / n, (i + 1) / n]
      k.solid.tube([at(s, low(s), side), at(t, low(t), side)], 1.05, iron, 4)
      k.solid.tube([at(s, high(s), side), at(t, high(t), side)], 1.05, iron, 4)
      k.solid.tube([at(s, low(s), side), at(t, high(t), side)], 0.55, iron, 4)
      k.solid.tube([at(t, low(t), side), at(s, high(s), side)], 0.55, iron, 4)
      if (i) k.solid.tube([at(s, low(s), side), at(s, deck, side)], 0.6, iron, 4)
    }
    for (let i = -8; i < n + 8; i++) {
      const [s, t] = [i / n, (i + 1) / n]
      k.solid.tube([at(s, deck, side), at(t, deck, side)], 0.8, iron, 4)
      k.solid.tube([at(s, deck + 5, side), at(t, deck + 5, side)], 0.8, iron, 4)
      k.solid.tube([at(s, deck + (i % 2 ? 0 : 5), side), at(t, deck + (i % 2 ? 5 : 0), side)], 0.45, iron, 4)
    }
  }
  k.solid.face(
    at(-0.4, deck + 5, 5),
    at(1.4, deck + 5, 5),
    at(1.4, deck + 5, -5),
    at(-0.4, deck + 5, -5),
    hue(0xb9b2a6),
  )
  // Stepped towers of stone where the arch lands.
  const turn = Math.atan2(dz, dx)
  const stone = hue(0x9c8f7d)
  for (const t of [-0.03, 1.03]) {
    const [x, , z] = at(t, 0)
    for (const [y, h, w, d] of [
      [-3, 21, 11, 15],
      [18, 1.6, 12.4, 16.4],
      [19.6, 25, 8.6, 12.6],
      [44.6, 1.6, 10, 14],
      [46.2, 21, 7.4, 11.4],
      [67.2, 1.8, 9.4, 13.4],
    ])
      k.solid.block([x, water + y, z], [w, h, d], turn, stone, 1, shade(stone, 0.7))
  }
}

// Beside the row of houses that carries the name, on the side of the sea.
export const church = { at: [-44.7, -63.6], foot: -28.3, turn: -0.56, wide: 6, size: 0.8 }
export function belfry(k) {
  const { foot, turn, wide, size } = church
  const [x, z] = church.at
  const at = frame(x, foot, z, turn, size)
  const white = hue(0xf3ead9),
    stone = hue(0xa99a84),
    old = hue(0xa3937c),
    night = hue(0x1c2126)
  const box = (i, y, j, w, h, tint) => k.solid.block(at(i, y, j), [w * size, h * size, w * size], turn, tint)
  const r = wide / 2
  // Whitewashed between corners of granite. The lower half lies in the shade, like the
  // houses beside it.
  const base = -5,
    lit = 17.6,
    top = 28
  const cold = (tint) => tint.map((v, i) => v * [0.34, 0.39, 0.5][i])
  for (const [y, end, tone] of [
    [base, lit, cold],
    [lit, top, (tint) => tint],
  ]) {
    box(0, y, 0, wide - 0.5, end - y, tone(white))
    for (const i of [-1, 1]) for (const j of [-1, 1]) box(i * (r - 0.45), y, j * (r - 0.45), 0.95, end - y, tone(stone))
  }
  for (const [y, over, h] of [
    [12, 0.5, 0.5],
    [20.2, 0.3, 0.3],
    [20.5, 0.6, 0.3],
    [top, 0.5, 0.3],
    [top + 0.3, 0.9, 0.25],
    [top + 0.55, 1.3, 0.3],
  ])
    box(0, y, 0, wide + over, h, y < lit ? cold(stone) : stone)
  // Openings on the sides that one sees.
  const arch = (y, w, h, tint, out) => {
    for (const side of [0, 1, 3]) {
      const c = Math.cos((side * Math.PI) / 2),
        s = Math.sin((side * Math.PI) / 2)
      const p = (u, v) => at(u * c + (r + out) * s, y + v, -u * s + (r + out) * c)
      k.solid.face(p(-w, 0), p(w, 0), p(w, h), p(-w, h), tint)
      const round = span(0, Math.PI, 6).map((a) => p(w * Math.cos(a), h + w * Math.sin(a)))
      for (let n = 1; n < round.length; n++) k.solid.face(p(0, h), round[n - 1], round[n], p(0, h), tint)
    }
  }
  arch(21.6, 1.35, 3.7, old, -0.2)
  arch(21.9, 1.02, 3.4, night, -0.15)
  arch(14, 0.7, 2.2, cold(old), -0.2)
  arch(14.3, 0.45, 1.9, cold(night), -0.15)
  arch(4, 0.5, 1.7, cold(night), -0.15)
  // Pinnacles, the dome and the cross.
  const crest = top + 0.85
  const on = (i, y, j) => frame(...at(i, crest + y, j), turn, size)
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      lathe(k.solid, on(i * (r - 0.1), 0, j * (r - 0.1)), [0, 0.34, 0.5, 0.34, 0.6, 0.2, 2.1, 0.03], old, 6)
  lathe(k.solid, on(0, 0, 0), [0, 2.5, 1.5, 2.5, 1.55, 2.75, 1.9, 2.75], white)
  lathe(k.solid, on(0, 1.9, 0), [0, 2.55, 0.9, 2.45, 1.9, 2, 2.8, 1.2, 3.2, 0.75], hue(0x4d7590), 24, 0.8)
  lathe(k.solid, on(0, 5.1, 0), [0, 0.7, 0.1, 0.62, 1.5, 0.62, 1.6, 0.8, 1.8, 0.75, 2.7, 0.1], old)
  k.solid.tube([at(0, crest + 7.6, 0), at(0, crest + 10.2, 0)], 0.06, night, 4)
  k.solid.tube([at(-0.6, crest + 9.2, 0), at(0.6, crest + 9.2, 0)], 0.05, night, 4)
  // The nave beside it.
  const [i0, i1, d, h] = [-r - 11, -r, 24, 13.5]
  const mid = (i0 + i1) / 2,
    ridge = h + 5
  k.solid.face(at(i0, base, 2), at(i1, base, 2), at(i1, h, 2), at(i0, h, 2), white, 0, 0, 1, 1, shade(white, 0.6))
  k.solid.face(at(i1, base, 2), at(i1, base, -d), at(i1, h, -d), at(i1, h, 2), white)
  k.solid.face(at(i0, base, -d), at(i0, base, 2), at(i0, h, 2), at(i0, h, -d), white)
  k.solid.face(at(i0, h, 2), at(i1, h, 2), at(mid, ridge, 2), at(mid, ridge, 2), white)
  k.solid.tube([at(i0 - 0.3, h - 0.3, 2), at(mid, ridge, 2), at(i1 + 0.3, h - 0.3, 2)], 0.24, stone, 6)
  // Its round window.
  for (const [wheel, out, tint] of [
    [1.3, 2.04, stone],
    [0.95, 2.08, night],
  ]) {
    const rim = span(0, Math.PI * 2, 16).map((a) => at(mid + wheel * Math.cos(a), h + 0.4 + wheel * Math.sin(a), out))
    for (let n = 1; n < rim.length; n++) k.solid.face(at(mid, h + 0.4, out), rim[n - 1], rim[n], rim[n], tint)
  }
  for (const [e, from, to] of [
    [i1 + 0.4, 2.2, -d],
    [i0 - 0.4, -d, 2.2],
  ])
    slope(k.roof, at(e, h - 0.2, from), at(e, h - 0.2, to), at(mid, ridge, to), at(mid, ridge, from), roofPaint(5), 1)
}

// Gulls on the wind: they glide in wide circles and hardly ever beat their wings.
const flock = [
  // Middle of the circle, its radius, seconds for a round, how large, where they begin.
  [-34, 14, -62, 13, 26, 1, 0.1],
  [-30, 17, -70, 17, 33, 1, 0.55],
  [-8, 9, -78, 20, 38, 1, 0.3],
  [-44, 6, -90, 15, 29, 1, 0.8],
  [12, 2, -96, 24, 45, 1, 0.05],
  [-20, 21, -110, 26, 52, 1, 0.45],
]
export function gulls(group, material) {
  const k = new Kit()
  const white = hue(0xf7f5f0),
    grey = hue(0xa9b0b8),
    dark = hue(0x2b2e33)
  k.tube(
    [
      [0, 0, 0.36],
      [0, 0.02, 0.24],
      [0, 0.03, 0],
      [0, 0.02, -0.26],
      [0, 0.02, -0.44],
    ],
    [0.02, 0.07, 0.1, 0.05, 0.03],
    white,
    6,
  )
  for (const s of [-1, 1]) {
    const row = (x, y, front, back) => [
      [s * x, y, front],
      [s * x, y, back],
    ]
    const wing = [
      row(0.05, 0.05, 0.16, -0.12),
      row(0.42, 0.17, 0.2, -0.06),
      row(0.8, 0.13, 0.06, -0.12),
      row(1.02, 0.06, -0.1, -0.17),
    ]
    k.sheet(wing, (i) => [i === 3 ? dark : i ? grey : white, 0, 0], s > 0)
  }
  const mesh = new T.InstancedMesh(k.geometry(), material, flock.length)
  mesh.name = 'gulls'
  mesh.frustumCulled = false
  group.add(mesh)
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    p = new T.Vector3(),
    size = new T.Vector3()
  return (clock) => {
    flock.forEach(([x, y, z, wide, round, big, from], i) => {
      const a = (clock / round + from) * Math.PI * 2 * (i % 2 ? 1 : -1)
      const way = i % 2 ? 0 : Math.PI
      p.set(x + wide * Math.cos(a), y + 1.2 * Math.sin(a * 2 + i), z + wide * 0.8 * Math.sin(a))
      // Nose along the circle, the inner wing down.
      q.setFromEuler(e.set(0, -a + way, i % 2 ? 0.4 : -0.4, 'YXZ'))
      mesh.setMatrixAt(i, m.compose(p, q, size.setScalar(big * 1.25)))
    })
    mesh.instanceMatrix.needsUpdate = true
  }
}
