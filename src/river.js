import * as T from 'three/webgpu'
import { Batch, paint } from './geometry.js'
import { route, point, riverJump, finishLine } from './courses/porto.js'
import { glows, mirrors } from './rush.js'

// The river runs across the line of flight. The floor of the valley stays
// in world space, so the roofs and bridge move with proper parallax.
export function estuary(scene, mats) {
  const center = riverJump.lip + 32
  const at = (d, x, h) => {
    const p = point(center, x)
    const a = route(center).a
    return [p[0] + Math.sin(a) * d, route(finishLine).y - 6 + h, p[2] - Math.cos(a) * d]
  }
  const group = new T.Group()
  scene.add(group)
  const water = new Batch(),
    stone = new Batch(),
    windows = new Batch(),
    lights = new Batch()
  const salt = paint(512, 512, (c) => {
    c.fillStyle = '#16566c'
    c.fillRect(0, 0, 512, 512)
    let seed = 171
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (let i = 0; i < 11000; i++) {
      c.fillStyle = i % 3 ? '#ffefb82f' : '#06232e48'
      c.fillRect(rand() * 512, rand() * 512, 1 + rand() * 17, rand() * 1.6)
    }
  })
  salt.wrapS = salt.wrapT = T.RepeatWrapping
  water.quad(
    at(-52, -220, 0),
    at(-52, 220, 0),
    at(52, 220, 0),
    at(52, -220, 0),
    [0x97c2eb, 0xffb582, 0xffe1a6, 0x9dc7ee],
    0,
    0,
    10,
    12,
  )
  water.mesh(
    mirrors(new T.MeshBasicMaterial({ map: salt, side: T.DoubleSide, vertexColors: true }), 1),
    group,
    false,
    false,
  )
  const hues = [0xffdb96, 0xf6e8d6, 0xf4b595, 0x92bfcc, 0xcfe4ed, 0xfff6e8]
  const roof = new Batch(),
    trees = new Batch(),
    quay = new Batch()
  let seed = 8305
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pick = (list) => list[Math.floor(random() * list.length)]
  const row = (x, d, k, w, base, h) => {
    const tone = pick(hues),
      edge = pick([0x8b3722, 0xa64524, 0xf0915b, 0xd36039, 0xc9542c, 0x963e32])
    const u = 0.002 + Math.floor(random() * 4) / 4
    const top = base + h
    const back = d + 7.2 * k
    const peak = top + 1.3 + random() * 1.3
    const mid = d + 3.5 * k
    quay.quad(
      at(d, x, 3),
      at(d, x + w, 3),
      at(d, x + w, base),
      at(d, x, base),
      0xa19380,
      0,
      0,
      w / 3,
      (base - 3) / 3,
    )
    windows.quad(
      at(d, x, base),
      at(d, x + w, base),
      at(d, x + w, top),
      at(d, x, top),
      tone,
      u,
      0,
      u + 0.246,
      1,
    )
    for (const sx of [x, x + w]) {
      quay.quad(
        at(d, sx, 3),
        at(back, sx, 3),
        at(back, sx, base),
        at(d, sx, base),
        0xb4a28b,
        0,
        0,
        2.4,
        (base - 3) / 3,
      )
      windows.quad(
        at(d, sx, base),
        at(back, sx, base),
        at(back, sx, top),
        at(d, sx, top),
        tone,
        u,
        0,
        u + 0.246,
        1,
      )
      stone.quad(at(d, sx, top), at(back, sx, top), at(mid, sx, peak), at(mid, sx, peak), tone)
    }
    for (const end of [d, back]) {
      roof.quad(
        at(end, x, top),
        at(end, x + w, top),
        at(mid, x + w, peak),
        at(mid, x, peak),
        edge,
        0,
        0,
        w / 2,
        2,
      )
    }
    if (random() < 0.54) stone.box(...at(mid, x + w * 0.72, peak + 0.52), 0.65, 1.4, 0.65, 0xe6c7a4)
    if (random() < 0.7) {
      const wx = x + w * 0.26,
        wy = base + h * 0.68
      lights.quad(
        at(d - k * 0.1, wx, wy),
        at(d - k * 0.1, wx + 0.65, wy),
        at(d - k * 0.1, wx + 0.65, wy + 1.2),
        at(d - k * 0.1, wx, wy + 1.2),
        0xffc46d,
      )
    }
  }
  for (const k of [-1, 1]) {
    // Irregular terraces climb away from a tree-lined stone quay. Keep the
    // finish street clear of the buildings nearest the landing ramp.
    for (const side of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        let start = (k > 0 ? (j < 4 ? 7 : 16) : 4) + random() * 5
        while (start < 166) {
          const w = 4.5 + random() * 5
          const x = side === 1 ? start : -start - w
          const hill = 1 + 0.53 * Math.cos(x * 0.071) + 0.3 * Math.sin(x * 0.034 + j * 0.67)
          const base = 4 + j * 2.8 * hill * Math.min(1, Math.abs(x) / 40)
          const d = k * (56 + j * 10 + Math.sin(0.092 * x + j * 0.63) * 3 + random() * 2.3)
          if (random() < 0.93) row(x, d, k, w, base, 6 + random() * 9)
          start += w + 0.1 + random() ** 4 * 3
        }
      }
    }
    for (let i = -21; i <= 21; i++) {
      const x = i * 7.7,
        h = 5 + random() * 4
      if (Math.abs(x) < 5 || random() < 0.24) continue
      trees.quad(
        at(53 * k, x - h * 0.35, 4),
        at(53 * k, x + h * 0.35, 4),
        at(53 * k, x + h * 0.35, 4 + h),
        at(53 * k, x - h * 0.35, 4 + h),
        0xc8ad82,
      )
      lights.rod(at(k * 51, x, 4), at(k * 51, x, 4.7), 0.12, 0xffca73)
      const width = 1 + random() * 2
      lights.quad(
        at(k * 49, x, 0.08),
        at(k * 49, x + width, 0.08),
        at(k * 50, x + width, 0.08),
        at(k * 50, x, 0.08),
        0xf6ae72,
      )
    }
    quay.quad(
      at(k * 51, -180, -1),
      at(k * 51, 180, -1),
      at(k * 51, 180, 4),
      at(k * 51, -180, 4),
      0x867467,
      0,
      0,
      72,
      2,
    )
    quay.quad(
      at(k * 51, -180, 4),
      at(k * 51, 180, 4),
      at(k * 169, 180, 4),
      at(k * 169, -180, 4),
      0xb29272,
      0,
      0,
      72,
      24,
    )
    for (let i = -9; i <= 9; i++) {
      const d = i * 6
      const x = 49 * k
      const y = 21 - (d * d) / 155
      const y2 = 21 - (d + 6) ** 2 / 155
      stone.rod(at(d, x, y), at(d + 6, x, y2), 0.62, 0x43332d)
      stone.rod(at(d, x, 25), at(d + 6, x, 25), 0.45, 0x332d28)
      stone.rod(at(d, x, y), at(d, x, 25), 0.27, 0x423a36)
      stone.rod(at(d, x, y), at(d + 6, x, 25), 0.21, 0x29252a)
      lights.rod(at(d, x, 26), at(d, x, 26.4), 0.19, 0xffe3a4)
    }
    for (let j = 0; j < 3; j++) {
      const p = at(22 * k - j * 7, k * (17 + j * 11), 0.45)
      stone.box(...p, 10, 1.6, 2.6, 0x322427)
      stone.box(p[0], p[1] + 1, p[2], 5, 1.2, 2.2, 0xffe7c3)
      stone.rod(p, [p[0], p[1] + 8, p[2]], 0.06, 0x362d23)
    }
  }
  // The disc sits behind the roofs and is occluded by the bridge and rider.
  const glow = paint(512, 512, (c) => {
    const g = c.createRadialGradient(256, 256, 0, 256, 256, 256)
    for (const [r, color] of [
      [0, '#fffff3'],
      [0.086, '#fff4b9'],
      [0.094, '#ffc863d4'],
      [0.22, '#ffa84787'],
      [0.55, '#ff94243c'],
      [1, '#ff913500'],
    ])
      g.addColorStop(r, color)
    c.fillStyle = g
    c.fillRect(0, 0, 512, 512)
  })
  const sun = new Batch()
  sun.quad(at(260, 21, 15), at(260, 171, 15), at(260, 171, 165), at(260, 21, 165))
  sun.mesh(
    new T.MeshBasicMaterial({
      map: glow,
      transparent: true,
      depthWrite: false,
      fog: false,
      side: T.DoubleSide,
    }),
    group,
    false,
    false,
  )
  windows.mesh(mats.house, group, false, false)
  trees.mesh(mats.tree, group, false, false)
  roof.mesh(mats.pine, group, false, false)
  quay.mesh(mats.stone, group, false, false)
  stone.mesh(new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), group, false, false)
  lights.mesh(glows(new T.MeshBasicMaterial({ vertexColors: true })), group, false, false)
  return group
}
