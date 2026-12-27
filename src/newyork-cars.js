import * as T from 'three/webgpu'
import { hue, Kit, up } from './kit.js'
import { flood } from './newyork-light.js'
import { bead, bulb } from './newyork-parts.js'
import { point, route } from './newyork-plan.js'
import { sign } from './newyork-signs.js'
import { on } from './newyork-steel.js'
import { rnd, smooth } from './utils.js'

export const cab = 0xf2a81d
const chrome = 0xb9bdc0
const glass = [0.02, 0.026, 0.034]

// Stations along a car: metres ahead, half width, height of the belt.
const hull = [
  [2.32, 0.6, 0.62],
  [2.28, 0.76, 0.74],
  [2.1, 0.84, 0.82],
  [1.4, 0.88, 0.9],
  [0.7, 0.9, 0.95],
  [-0.9, 0.9, 0.96],
  [-1.6, 0.88, 0.93],
  [-2.1, 0.83, 0.86],
  [-2.3, 0.74, 0.74],
  [-2.34, 0.6, 0.6],
]
const section = [
  [-0.9, 0.0],
  [-1.0, 0.24],
  [-1.0, 0.62],
  [-0.94, 0.86],
  [-0.72, 0.97],
  [0, 1.02],
  [0.72, 0.97],
  [0.94, 0.86],
  [1.0, 0.62],
  [1.0, 0.24],
  [0.9, 0.0],
]
// A round-shouldered sedan of no particular make. `f(i, h, j)` gives a place in
// metres to the right, up and ahead of the middle of the car.
export function car(b, f, paint, seed, { fine = true, taxi = false, lights = 1, turn = 0 } = {}) {
  const body = Array.isArray(paint) ? paint : hue(paint)
  const low = 0.26
  const rows = fine ? hull : hull.filter((_, i) => [0, 2, 5, 7, 9].includes(i))
  const cut = fine ? section : [section[0], section[2], section[4], section[6], section[8], section[10]]
  b.gloss.sheet(
    rows.map(([j, w, h]) => cut.map(([x, y]) => f(x * w, low + (h - low) * y, j))),
    (i, j) => {
      const m = cut[j][1] < 0.2 ? 0.35 : 1
      return [body.map((v) => v * m), 0, 0]
    },
  )
  // Nose and tail.
  for (const [row, flip] of [
    [rows[0], true],
    [rows.at(-1), false],
  ]) {
    const [j, w, h] = row
    const q = [f(-w, low, j), f(w, low, j), f(w * 0.72, h, j), f(-w * 0.72, h, j)]
    b.gloss.face(...(flip ? [q[1], q[0], q[3], q[2]] : q), body.map((v) => v * 0.8))
  }
  // The cabin: dark glass between thin posts, a roof in the colour of the body.
  const belt = 0.95,
    top = 1.44
  const foot = [
    [-0.78, 0.98],
    [0.78, 0.98],
    [0.78, -1.42],
    [-0.78, -1.42],
  ]
  const head = [
    [-0.6, 0.36],
    [0.6, 0.36],
    [0.6, -0.98],
    [-0.6, -0.98],
  ]
  for (let i = 0; i < 4; i++) {
    const [p, q] = [foot[i], foot[(i + 1) % 4]],
      [r, o] = [head[(i + 1) % 4], head[i]]
    b.gloss.face(f(q[0], belt, q[1]), f(p[0], belt, p[1]), f(o[0], top, o[1]), f(r[0], top, r[1]), glass)
    if (fine) b.gloss.tube([f(p[0], belt, p[1]), f(o[0], top, o[1])], 0.035, body, 4)
  }
  if (fine) {
    for (const k of [-1, 1]) b.gloss.tube([f(k * 0.8, belt, -0.24), f(k * 0.62, top, -0.24)], 0.03, body, 4)
    b.gloss.sheet(
      [0.4, 0.2, -0.3, -0.8, -1.02].map((j, i) => [-0.62, -0.45, 0, 0.45, 0.62].map((x, n) => f(x, top + [0, 0.05, 0.075, 0.05, 0][n] * [0.3, 1, 1, 1, 0.3][i], j))),
      () => [body, 0, 0],
    )
  } else b.gloss.face(f(-0.62, top + 0.04, 0.4), f(-0.62, top + 0.04, -1), f(0.62, top + 0.04, -1), f(0.62, top + 0.04, 0.4), body)
  if (fine) {
    // Wheels, bumpers, grille, trim, door handles.
    for (const k of [-1, 1])
      for (const j of [1.42, -1.42]) {
        const c = f(k * 0.74, 0.32, j),
          o = f(k * 0.915, 0.32, j)
        b.solid.tube([c, o], 0.32, [0.012, 0.012, 0.013], 14)
        b.solid.tube([o, f(k * 0.918, 0.32, j)], [0.32, 0.02], [0.02, 0.02, 0.021], 14)
        b.gloss.tube([f(k * 0.919, 0.32, j), f(k * 0.935, 0.32, j)], [0.17, 0.04], hue(chrome, 0.8), 10)
        // The dark of the wheel arch.
        b.solid.tube([f(k * 0.908, 0.37, j), f(k * 0.909, 0.37, j)], [0.39, 0.02], [0.006, 0.006, 0.007], 16)
      }
    for (const j of [2.36, -2.38]) b.gloss.tube([f(-0.82, 0.46, j - Math.sign(j) * 0.16), f(-0.68, 0.45, j), f(0, 0.44, j + Math.sign(j) * 0.03), f(0.68, 0.45, j), f(0.82, 0.46, j - Math.sign(j) * 0.16)], 0.055, hue(chrome), 7)
    b.gloss.block(f(0, 0.55, 2.33), [0.86, 0.17, 0.04], turn, hue(0x15171a))
    for (let i = 0; i < 4; i++) b.gloss.tube([f(-0.42, 0.575 + i * 0.045, 2.36), f(0.42, 0.575 + i * 0.045, 2.36)], 0.009, hue(chrome), 3)
    for (const k of [-1, 1]) {
      b.gloss.tube([f(k * 0.895, 0.72, 1.9), f(k * 0.925, 0.74, 0), f(k * 0.895, 0.71, -1.9)], 0.012, hue(chrome), 3)
      for (const j of [0.62, -0.26, -1.1]) b.solid.tube([f(k * 0.915, 0.36, j), f(k * 0.915, 0.86, j), f(k * 0.86, 0.95, j)], 0.006, [0.02, 0.015, 0.01], 3)
      if (taxi)
        for (let i = 0; i < 24; i++) {
          const j = 1.02 - i * 0.092
          const [p, q] = [f(k * 0.924, 0.6 + (i % 2) * 0.046, j), f(k * 0.924, 0.6 + (i % 2) * 0.046, j - 0.092)]
          b.solid.face(...(k > 0 ? [p, q, up(q, 0.046), up(p, 0.046)] : [q, p, up(p, 0.046), up(q, 0.046)]), [0.012, 0.012, 0.012])
        }
    }
  }
  if (taxi) {
    const p = f(0, top + 0.07, -0.2)
    b.glow.block(p, [0.46, 0.15, 0.16], turn, rnd(seed, 4) < 0.7 ? [1, 0.78, 0.36] : [0.35, 0.24, 0.12])
  }
  if (!lights) return
  for (const k of [-1, 1]) {
    bead(b.glow, ...f(k * 0.62, 0.68, 2.27), fine ? 0.085 : 0.12, lights > 1 ? [1, 0.95, 0.82] : [0.42, 0.36, 0.26])
    bead(b.glow, ...f(k * 0.7, 0.66, -2.27), fine ? 0.06 : 0.1, [1, 0.06, 0.03])
  }
}

// ------------------------------------------------------------------- trains

export const carLong = 15.2
const windows = 9
const doors = [1, 7]
// One car of the elevated railway, standing at the origin and looking to -z:
// fluted sheets below the windows, riveted belts, two pairs of doors on each side.
export function wagon(b, { fine = true, body = 0x8a2f20, band = 0xe6d3a2, sides = [-1, 1], busy = 0.8, seed = 0 } = {}) {
  const half = carLong / 2 - 0.25,
    w = 1.34
  const c = hue(body),
    pale = hue(band, 0.8)
  const pitch = (half * 2) / windows
  const slot = (i) => [-half + pitch * i + 0.14, -half + pitch * (i + 1) - 0.14]
  for (const k of sides) {
    const side = (kit, x, y0, y1, z0, z1, tint, [u0, v0, u1, v1] = [0, 0, 1, 1], low) => {
      const p = [k * x, y0, k > 0 ? z0 : z1],
        q = [k * x, y0, k > 0 ? z1 : z0]
      kit.face(q, p, up(p, y1 - y0), up(q, y1 - y0), tint, u0, v0, u1, v1, low)
    }
    const steel = (name, x, y0, y1, z0, z1, tint, low = 0, high = 1) => side(b.steel, x, y0, y1, z0, z1, tint, on(name, z0, z1, low, high))
    // Sheets between the doors, belts from end to end.
    let from = -half
    for (const i of [...doors, windows]) {
      const [z0, z1] = i < windows ? slot(i) : [half, half]
      steel('flutes', w, 0.64, 1.36, from, z0, c)
      steel('rivets', w + 0.012, 1.36, 1.5, from, z0, pale)
      steel('rivets', w + 0.012, 0.5, 0.64, from, z0, c.map((v) => v * 0.7))
      from = z1
    }
    steel('rivets', w + 0.012, 2.62, 2.76, -half, half, pale)
    steel('plate', w, 2.76, 3.05, -half, half, c, 0.5, 0.8)
    for (let i = 0; i < windows; i++) {
      const [z0, z1] = slot(i)
      const door = doors.includes(i)
      const foot = door ? 0.62 : 1.5
      steel('plate', w, foot, 2.62, z0 - 0.28, z0, c, 0.1, 0.9)
      if (i === windows - 1) steel('plate', w, 1.5, 2.62, z1, half, c, 0.1, 0.9)
      if (door) {
        steel('plate', w, foot, 2.62, z1, z1 + 0.14, c, 0.1, 0.9)
        steel('plate', w - 0.05, foot, 1.42, z0, z1, c.map((v) => v * 0.85), 0, 0.85)
      }
      const [y0, a0, a1] = [door ? 1.42 : 1.5, z0 - 0.06, z1 + 0.06]
      side(b.saloon, w - 0.09, y0, 2.62, a0, a1, [1, 1, 1], [half + (k > 0 ? -a1 : a0), y0 - 0.62, half + (k > 0 ? -a0 : a1), 2])
      // Passengers stand behind the glass, seen from the waist up, and others a
      // step behind them.
      for (const [row, x, size, shade] of [
        [0, w - 0.08, 0.86, 0.72],
        [1, w - 0.065, 1, 1],
      ]) {
        const r = rnd(i + seed * 20, k, 44 + row)
        if (r > busy || (!fine && !row)) continue
        const u = rnd(i + seed * 20, k, 54 + row) * 0.742,
          wide = 0.243 / size
        side(b.people, x, 1.46, 1.46 + 1.02 * size, z0, z1, [0.62 * shade, 0.54 * shade, 0.46 * shade], r < busy / 2 ? [u, 0.47, u + wide, 0.985] : [u + wide, 0.47, u, 0.985])
      }
      if (!fine) continue
      // Frames throw a shadow on the glass and a rail runs across it.
      const dark = c.map((v) => v * 0.45)
      for (const [z, out] of [[z0, 1], [z1, -1]]) {
        const [p, q] = [[k * w, foot, z], [k * (w - 0.09), foot, z]]
        const [l, m] = k * out > 0 ? [q, p] : [p, q]
        b.steel.face(l, m, up(m, 2.62 - foot), up(l, 2.62 - foot), dark, ...on('flange', 0, 0.4, 0.3, 0.6))
      }
      side(b.gloss, w - 0.03, 2.02, 2.06, z0, z1, pale)
      if (!door) continue
      const mid = (z0 + z1) / 2
      side(b.solid, w - 0.035, 0.62, 2.62, mid - 0.025, mid + 0.025, [0.015, 0.015, 0.016])
      for (const z of [z0 - 0.1, z1 + 0.07]) b.gloss.tube([[k * (w + 0.05), 1, z], [k * (w + 0.05), 2.1, z]], 0.018, hue(0xd9c08a), 5)
    }
    // A lit board tells where the train goes.
    if (fine && b.signs) {
      const { u0, u1, v0, v1 } = sign('HARBOR GATE')
      for (const i of [2, 6]) {
        const [z0] = slot(i)
        side(b.signs, w + 0.004, 2.4, 2.6, z0 + 0.12, z0 + 1.02, [0.9, 0.9, 0.9], [u0, v0, u1, v1])
      }
    }
  }
  for (const k of [-1, 1]) {
    const z = k * half
    const [x0, x1] = k > 0 ? [-w, w] : [w, -w]
    b.steel.face([x0, 0.5, z], [x1, 0.5, z], [x1, 1.5, z], [x0, 1.5, z], c, ...on('flutes', 0, 2.7))
    b.steel.face([x0, 1.5, z], [x1, 1.5, z], [x1, 3.05, z], [x0, 3.05, z], c, ...on('plate', 0, 2.7, 0.1, 0.9))
    for (const [l, r] of [
      [x0 * 0.72, x0 * 0.26],
      [x1 * 0.26, x1 * 0.72],
    ]) {
      const q = [l, r].map((x) => [x, 1.55, z + k * 0.01])
      b.saloon.face(q[0], q[1], up(q[1], 0.95), up(q[0], 0.95), [1, 1, 1], 0.4, 0.93, 1.02, 1.88)
    }
    for (const i of [-1, 1]) bulb(b.glow, [i * 0.92, 1.18, z + k * 0.05], 0.1, k < 0 ? [1, 0.93, 0.78] : [1, 0.08, 0.04], fine)
  }
  // The arched roof with its lantern.
  const arc = [-1, -0.8, -0.42, -0.4, 0.4, 0.42, 0.8, 1]
  const rise = [0, 0.18, 0.27, 0.46, 0.46, 0.27, 0.18, 0]
  b.gloss.sheet(
    [half + 0.08, -half - 0.08].map((z) => arc.map((x, i) => [x * (w + 0.06), 3.03 + rise[i], z])),
    () => [hue(0x3a3d3f), 0, 0],
  )
  b.solid.block([0, 0.02, 0], [2.2, 0.5, half * 2 - 0.6], 0, [0.012, 0.012, 0.013])
  if (fine) for (const z of [-half + 2.4, half - 2.4]) for (const d of [-0.95, 0.95]) for (const k of [-1, 1]) b.gloss.tube([[k * 0.66, 0.4, z + d], [k * 0.8, 0.4, z + d]], 0.4, hue(0x43474a), 10)
}
// The empty batches a car is built into before it is set in its place.
export const wagonKits = () => ({ steel: new Kit(), gloss: new Kit(), saloon: new Kit(), glow: new Kit(), solid: new Kit(), people: new Kit(), signs: new Kit() })

// The track beside the lane, which goes straight on where the lane turns away.
const fork = 1882
const aside = (s) => -(route(s).w + 2.36)
const start = point(fork, aside(fork)),
  { a: way } = route(fork)
export function sideTrack(s) {
  if (s <= fork) return { p: point(s, aside(s)), a: route(s).a }
  const d = s - fork
  return { p: [start[0] + Math.sin(way) * d, start[1] - 0.045 * d, start[2] - Math.cos(way) * d], a: way }
}
export const trackFork = fork

// A train comes up from behind, runs beside the rider for a while and leaves him
// at the junction. Everything follows from the distance, so every ride sees it.
export function train(stage, mats) {
  const cars = 5
  const kits = wagonKits()
  wagon(kits)
  // It rolls through the light of the street lamps, which cannot be laid on it.
  flood(kits.steel, 0, (y) => 0.16 + 0.34 * smooth(0.5, 2.9, y))
  flood(kits.people, 0, () => 0.4)
  const meshes = Object.entries(kits).map(([name, kit]) => {
    const mesh = new T.InstancedMesh(kit.geometry(), mats[name], cars)
    mesh.frustumCulled = false
    return mesh
  })
  const m = new T.Matrix4(),
    q = new T.Quaternion(),
    e = new T.Euler(),
    v = new T.Vector3(),
    one = new T.Vector3(1, 1, 1)
  const group = new T.Group()
  group.add(...meshes)
  group.visible = false
  stage.add(group)
  return {
    // Drawn once while the course is loaded.
    extras: () => meshes.map((mesh) => {
      const copy = new T.InstancedMesh(mesh.geometry, mesh.material, 1)
      copy.setMatrixAt(0, m.makeScale(0, 0, 0))
      return copy
    }),
    update(distance) {
      group.visible = distance > 1560 && distance < 1990
      if (!group.visible) return
      const head = distance - 8 + (distance - 1642) * 0.52
      for (let i = 0; i < cars; i++) {
        const s = head - (i + 0.5) * carLong
        const a = sideTrack(s + 5),
          c = sideTrack(s - 5)
        const run = Math.hypot(a.p[0] - c.p[0], a.p[2] - c.p[2])
        e.set(Math.atan2(a.p[1] - c.p[1], run), -Math.atan2(a.p[0] - c.p[0], c.p[2] - a.p[2]), 0.004 * Math.sin(distance * 0.9 + i), 'YXZ')
        v.set((a.p[0] + c.p[0]) / 2, (a.p[1] + c.p[1]) / 2 - 0.12, (a.p[2] + c.p[2]) / 2)
        m.compose(v, q.setFromEuler(e), one)
        for (const mesh of meshes) mesh.setMatrixAt(i, m)
      }
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true
    },
  }
}
