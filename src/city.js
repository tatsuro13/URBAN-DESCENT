import pavement from './art/asphalt.webp'
import skyline from './art/bay.webp'
import housing from './art/facades.webp'
import foliage from './art/tree.webp'
import * as T from 'three'
import { Batch, paint } from './geometry.js'
import { center, elevation, length, ramps, rampLength, barricades } from './race.js'

const orange = 0xff5210,
  ink = 0x181d23,
  steel = 0x46494d,
  offwhite = 0xe8e4d7
const point = (s, x, y = 0) => [center(s) + x, elevation(s) + y, -s]
const tint = (a, b) => [a, b, b, a]
const panel = (b, s, x, y, w, h, c, v = 0, v2 = 1) => {
  b.quad(
    point(s, x - w / 2, y),
    point(s, x + w / 2, y),
    point(s, x + w / 2, y + h),
    point(s, x - w / 2, y + h),
    c,
    0,
    v,
    1,
    v2,
  )
}
const floor = (b, s, t, x, x2, y, c, uv) => {
  b.quad(point(s, x, y), point(s, x2, y), point(t, x2, y), point(t, x, y), c, ...(uv || []))
}
const wall = (b, s, t, x, y, h, c, ...uv) => {
  b.quad(point(s, x, y), point(t, x, y), point(t, x, y + h), point(s, x, y + h), c, ...uv)
}
const signMap = () =>
  paint(1024, 1024, (ctx, w) => {
    const rect = (x, y, l, h, c) => {
      ctx.fillStyle = c
      ctx.fillRect(x, y, l, h)
    }
    function stripe(x, y, c) {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.moveTo(x, y + 128)
      ctx.lineTo(x + 98, y)
      ctx.lineTo(x + 177, y)
      ctx.lineTo(x + 79, y + 128)
      ctx.fill()
    }
    rect(0, 0, w, 1024, '#161a20')
    ctx.textAlign = 'center'
    ctx.font = 'italic 900 111px Barlow,sans-serif'
    ctx.fillStyle = 'white'
    ctx.fillText('URBAN', 298, 165)
    ctx.fillStyle = '#ff5414'
    ctx.fillText('DESCENT', 736, 165)
    rect(0, 256, w, 256, '#ff5014')
    ctx.fillStyle = '#0b1016'
    ctx.font = 'italic 900 132px Barlow,sans-serif'
    ctx.fillText('CHECKPOINT', 512, 428)
    rect(0, 512, w, 256, '#faf5e7')
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 512, w, 256)
    ctx.clip()
    for (let i = -1; i < 6; i++) {
      stripe(i * 197, 640, '#ef270a')
      stripe(i * 197 + 98, 512, '#ef270a')
    }
    ctx.restore()
    ctx.fillStyle = 'white'
    ctx.font = 'italic 900 164px Barlow,sans-serif'
    ctx.fillText('FINISH', 512, 950)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        if ((i + j) % 2 === 0) {
          for (const k of [0, 828]) rect(k + 35 + i * 36, 824 + j * 36, 36, 36, 'white')
        }
  })
function buildBlock(scene, start, mats, random) {
  const group = new T.Group()
  scene.add(group)
  const road = new Batch(),
    solids = new Batch(),
    paintwork = new Batch()
  const facades = new Batch(),
    leaves = new Batch(),
    signs = new Batch()
  const end = start + 90
  // Where the street follows the hillside the right-hand side opens onto the bay.
  const lookout = start === 270 || (start >= 1260 && start <= 1530)
  for (let s = start; s < end; s += 2) {
    const t = s + 2
    const cross = s >= start + 40 && s < start + 50
    const width = cross ? 50 : 6.1
    const strips = [-width, -5.2, -2.9, 0, 2.9, 5.2, width]
    const tones = [0x8b8e94, 0xcccccc, 0xf6f5f3, 0xdddddd, 0xf6f5f3, 0xcccccc, 0x8b8e94]
    for (let i = 0; i < strips.length - 1; i++) {
      const a = strips[i],
        b = strips[i + 1]
      floor(road, s, t, a, b, 0, tint(tones[i], tones[i + 1]), [a / 8, s / 8, b / 8, t / 8])
    }
    for (const k of [-1, 1]) {
      if (cross && !(lookout && k === 1)) continue
      const line = k * 0.145
      floor(paintwork, s, t, line - 0.066, line + 0.066, 0.011, 0xffb630)
      floor(paintwork, s, t, k * 4.97 - 0.062, k * 4.97 + 0.062, 0.01, offwhite)
      const a = k * 5.96,
        b = k * 10.9
      wall(solids, s, t, a, 0, 0.19, s % 18 < 6 ? 0xae382c : 0x94918d)
      floor(
        solids,
        s,
        t,
        Math.min(a, b),
        Math.max(a, b),
        0.19,
        k === 1 ? tint(0xbab4a8, 0x746e66) : tint(0x746e66, 0xbab4a8),
      )
      floor(solids, s, s + 0.024, Math.min(a, b), Math.max(a, b), 0.196, 0x625d59)
      floor(solids, s, t, k * 6.28 - 0.015, k * 6.28 + 0.015, 0.196, 0x56575b)
      if (s % 6 === 0 && k === 1) solids.box(...point(s, 0, 0.016), 0.09, 0.035, 0.17, 0xffdc61)
      if (s % 18 === 0) {
        for (let j = 0; j < 8; j++)
          floor(paintwork, s + 0.095 * j, s + 0.095 * j + 0.06, k * 5.78 - 0.15, k * 5.78 + 0.15, 0.012, ink)
      }
    }
  }
  for (const s of [start + 40, start + 48]) {
    for (let j = -6; j < 6; j++) floor(paintwork, s, s + 2, j + 0.22, j + 0.81, 0.017, 0xdeddd3)
    floor(paintwork, s - 0.5, s - 0.22, -5.95, 5.95, 0.022, 0xe3e2da)
  }
  for (const k of [-1, 1]) {
    if (lookout && k === 1) {
      for (let s = start; s < end; s += 5) {
        wall(solids, s, s + 5, 8.35, 0, 0.81, 0x8d8782)
        solids.rod(point(s, 8.35, 0.81), point(s + 5, 8.35, 0.81), 0.078, steel)
        solids.rod(point(s, 8.35, 1.36), point(s + 5, 8.35, 1.36), 0.055, steel)
        solids.box(...point(s, 8.35, 0.93), 0.11, 0.99, 0.12, steel)
      }
    }
    // Stepped row houses. Fold the facade texture around the projecting bays.
    for (let j = 0; j < 10; j++) {
      if (lookout && k === 1) break
      if (j === 4 || j === 5) continue
      const s = start + 9 * j + 4.5
      const height = (start >= 540 && start < 1170 ? 19 : 11) + random() * 6
      const y = elevation(s + 4) - 0.33
      const kind = Math.floor(random() * 4)
      const x = 9.8 + random() * 0.78
      const wrap = (u, h = 0, depth = 0) => {
        const t = s + (u - 0.5) * 9
        return [center(t) + k * (x - depth), y + h, -t]
      }
      const shape =
        kind % 2 === 0
          ? [
              [0, 0],
              [0.052, 0],
              [0.126, 0.64],
              [0.341, 0.64],
              [0.426, 0],
              [0.556, 0],
              [0.652, 0.64],
              [0.851, 0.64],
              [0.94, 0],
              [1, 0],
            ]
          : [
              [0, 0],
              [1, 0],
            ]
      for (let n = 1; n < shape.length; n++) {
        const [u, d] = shape[n - 1],
          [v, g] = shape[n]
        const tone = [0xffffff, 0xdcd9d6, 0xcbd7df, 0xf5e5d4][(j + kind) % 4]
        facades.quad(
          wrap(u, 0, d),
          wrap(v, 0, g),
          wrap(v, height, g),
          wrap(u, height, d),
          tone,
          (kind + u * 0.982 + 0.009) / 4,
          0.002,
          (kind + v * 0.982 + 0.009) / 4,
          0.998,
        )
      }
      const sideColor = [0x767e74, 0x775041, 0xb4a28f, 0x4c545a][kind]
      for (const u of [0, 1]) {
        const a = wrap(u),
          b = wrap(u, height)
        solids.quad(a, [a[0] + k * 23, y, a[2]], [a[0] + k * 23, b[1], a[2]], b, sideColor)
        if (j === 6 || j === 0)
          for (let l = 0; l < 2; l++) {
            const x1 = a[0] + k * (l * 9 + 0.04)
            facades.quad(
              [x1, y, a[2] + 0.02],
              [x1 + k * 9, y, a[2] + 0.02],
              [x1 + k * 9, y + height, a[2] + 0.02],
              [x1, y + height, a[2] + 0.02],
              0xc2bcad,
              0.256,
              0,
              0.494,
              1,
            )
          }
      }
      const cap = (h, d, thick, c) => {
        const a = wrap(0, h, d),
          b = wrap(1, h, d)
        solids.quad(a, b, wrap(1, h + thick, d), wrap(0, h + thick, d), c)
        solids.quad(wrap(0, h, -0.25), wrap(1, h, -0.25), b, a, c)
      }
      cap(height - 0.24, 0.67, 0.26, 0xbebab1)
      cap(height * 0.267, 0.72, 0.13, sideColor)
      if (kind % 2 === 1) {
        for (let f = 1; f < 4; f++) cap(height * f * 0.23 + 0.29, 0.22, 0.113, steel)
      }
      if (j === 6 || j === 0) {
        for (let n = 0; n < 2; n++) {
          const t = s - 4.5 + n * 2
          const a = point(t, k * 6.01, 0.01),
            b = point(t, k * 9.6, 0.01)
          solids.quad(a, b, point(t, k * 9.6, 0.19), point(t, k * 6.01, 0.19), 0x8c8780)
        }
      }
      if (start >= 540 && start < 1170) {
        const h = height * (0.5 + random())
        const base = wrap(0, height, -1),
          far = wrap(1, height, -1)
        for (let n = 0; n < 2; n++) {
          const b = base.slice(),
            a = far.slice()
          b[1] += n * h * 0.5
          a[1] += n * h * 0.5
          facades.quad(
            b,
            a,
            [a[0], a[1] + h * 0.5, a[2]],
            [b[0], b[1] + h * 0.5, b[2]],
            0xb2b9c0,
            0.76,
            0.277,
            0.997,
            1,
          )
        }
        for (const corner of [base, far]) {
          const [x1, y1, z1] = corner
          for (let n = 0; n < 2; n++) {
            const y2 = y1 + n * h * 0.5
            facades.quad(
              [x1, y2, z1],
              [x1 + 11 * k, y2, z1],
              [x1 + 11 * k, y2 + h * 0.5, z1],
              [x1, y2 + h * 0.5, z1],
              0x898a89,
              0.76,
              0.277,
              0.997,
              1,
            )
          }
        }
      }
    }
    for (let i = 0; i < 3; i++) {
      const s = start + i * 30 + (k === 1 ? 4 : 9)
      const x = k * 7.15
      const a = point(s, x, 0.06)
      solids.rod(a, point(s, x, 9), 0.101, steel, 0.079)
      solids.rod(point(s, x, 0.16), point(s, x, 1.2), 0.166, ink)
      solids.rod(point(s, x, 8.74), point(s, x - k * 2, 9.42), 0.052, steel)
      solids.box(...point(s, x - k * 2.24, 9.42), 0.81, 0.135, 0.33, steel)
      solids.box(...point(s, x - k * 2.24, 9.34), 0.59, 0.045, 0.27, 0xffffff)
      if (i === 1) {
        solids.box(...point(s, x, 4.12), 0.54, 1.46, 0.39, ink)
        for (let j = 0; j < 3; j++)
          solids.rod(
            point(s, x, 3.7 + 0.42 * j),
            point(s - 0.23, x, 3.7 + 0.42 * j),
            0.159,
            j === 0 ? 0x00ffa4 : 0x302d2c,
          )
        solids.rod(point(s, x, 5.5), point(s, x - k * 5.3, 5.5), 0.071, steel)
        solids.box(...point(s, x - k * 4.9, 5.21), 0.5, 1.15, 0.36, ink)
        solids.rod(point(s, x - k * 4.9, 4.88), point(s - 0.21, x - k * 4.9, 4.88), 0.14, 0x18ed95)
      }
      for (let n = 0; n < 2; n++) {
        for (let j = 0; j < 4; j++) {
          const wire = (f) =>
            point(s + 30 * f, x + k * n * 0.64, 8.41 - n * 0.7 - 0.76 * Math.sin(f * Math.PI))
          solids.rod(wire(j / 4), wire((j + 1) / 4), 0.018, ink)
        }
      }
      if (k === 1) solids.rod(point(s, x, 8.34), point(s + 5, -x, 8.34), 0.018, ink)
    }
    if (start < 540 || start >= 1080 || random() > 0.32)
      for (const offs of lookout && k === 1 ? [26] : [13, 26, 57, 78]) {
        const s = start + offs + random() * 5,
          size = 6 + random() * 4
        const a = point(s, 7.56 * k, 0.15)
        floor(solids, s - 0.65, s + 0.65, 7.56 * k - 0.65, 7.56 * k + 0.65, 0.202, 0x494032)
        for (let bar = 0; bar < 11; bar++) {
          const bx = 7.56 * k - 0.62 + bar * 0.12
          floor(solids, s - 0.64, s + 0.64, bx, bx + 0.08, 0.21, steel)
        }
        for (let n = 0; n < 2; n++) {
          const angle = n * 1.57 + random() * 0.38
          const w = size * 0.325 * Math.cos(angle),
            d = size * 0.325 * Math.sin(angle)
          const leaf = (dir, h) => [a[0] + dir * w, a[1] + h, a[2] + dir * d]
          leaves.quad(leaf(-1, 0), leaf(1, 0), leaf(1, size), leaf(-1, size))
        }
      }
    // Low race fencing along the kerb and at each intersection.
    for (let j = 0; j < 18; j++) {
      const s = start + 5 * j
      if (j % 5 === 0 || j === 2 || j === 13) continue
      const x = k * 5.75
      wall(solids, s, s + 5, x, 0, 0.81, 0x313136)
      wall(
        signs,
        s + 0.08,
        s + 4.92,
        x - 0.03 * k,
        0.07,
        0.68,
        0xffffff,
        k === -1 ? 0 : 1,
        0.752,
        k === -1 ? 1 : 0,
        0.997,
      )
      solids.box(...point(s, x, 0.42), 0.114, 0.98, 0.11, 0x808386)
      solids.rod(point(s, x, 0.84), point(s + 5, x, 0.84), 0.04, 0xc0bebb)
    }
    for (const off of [1, 52]) {
      const s = start + off,
        kx = k * 5.83
      solids.rod(point(s, kx, 0), point(s, kx, 4.57), 0.043, ink)
      const a = point(s, kx, 0.84),
        d = point(s, kx, 4.5)
      const b = point(s, kx + k * 0.55, 1.12),
        c = point(s, kx + k * 0.8, 4.87)
      if (k === 1) signs.quad(b, c, d, a, 0xffffff, 0, 0.753, 1, 0.999)
      else signs.quad(a, d, c, b, 0xffffff, 0, 0.753, 1, 0.999)
      solids.quad(d, c, [c[0], c[1] + 0.4, c[2]], [d[0], d[1] + 0.4, d[2]], orange)
    }
  }
  for (const b of barricades) {
    if (b.s < start || b.s >= end) continue
    const { s, x, width: w } = b
    for (const k of [-1, 1]) {
      solids.box(...point(s, x + k * (w / 2 - 0.19), 0.417), 0.11, 0.86, 0.13, steel)
      solids.box(...point(s, x + k * (w / 2 - 0.19), 0.061), 0.29, 0.1, 0.72, ink)
      solids.box(...point(s, x + k * (w / 2 - 0.19), 0.891), 0.16, 0.13, 0.14, orange)
      const cx = x + k * (w / 2 + 0.17)
      solids.box(...point(s - 0.94, cx, 0.044), 0.36, 0.09, 0.36, ink)
      solids.rod(point(s - 0.94, cx, 0.09), point(s - 0.94, cx, 0.71), 0.178, orange, 0.034)
      solids.rod(point(s - 0.94, cx, 0.34), point(s - 0.94, cx, 0.48), 0.127, offwhite, 0.09)
    }
    solids.box(...point(s, x, 0.55), w, 0.55, 0.129, ink)
    panel(signs, s - 0.068, x, 0.31, w, 0.485, 0xffffff, 0.251, 0.499)
    for (let j = 0; j < 3; j++)
      floor(paintwork, s - 4.5 - j * 1.35, s - 4.1 - j * 1.35, x - w * 0.4, x + w * 0.4, 0.017, 0xe9d7ac)
  }
  for (const r of ramps) {
    if (r.s < start || r.s >= end) continue
    const { s, x, width } = r,
      w = width / 2
    const top = (u, t, h = 0) => point(s - rampLength * (1 - t), x + u, 0.015 + t * 0.95 + h)
    solids.quad(top(-w, 0), top(w, 0), top(w, 1), top(-w, 1), ink)
    for (const k of [-1, 1]) {
      const u = k * w
      solids.quad(top(u, 0), top(u * 0.86, 0), top(u * 0.86, 1, 0.005), top(u, 1, 0.005), orange)
      solids.quad(top(u, 0), top(u, 1, -0.95), top(u, 1), top(u, 0), orange)
      for (let j = 0; j < 3; j++) {
        const t = 0.12 + j * 0.26
        solids.quad(
          top(k * 0.94, t, 0.012),
          top(0, t + 0.11, 0.012),
          top(0, t + 0.218, 0.012),
          top(k * 0.94, t + 0.108, 0.012),
          orange,
        )
      }
    }
  }
  for (const s of [600, 1200]) {
    if (s < start || s >= end) continue
    for (const k of [-1, 1]) {
      solids.box(...point(s, k * 5.88, 3.19), 0.56, 6.5, 0.56, ink)
      solids.box(...point(s, k * 5.88, 1.17), 0.63, 2.34, 0.64, orange)
    }
    solids.box(...point(s, 0, 5.92), 12.36, 1.38, 0.55, ink)
    panel(signs, s - 0.32, 0, 5.33, 8, 1.14, 0xffffff, 0.502, 0.748)
    for (const k of [-1, 1]) floor(paintwork, s + k * 0.31, s + k * 0.31 + 0.14, -5.8, 5.8, 0.024, orange)
  }
  if (start === length || start === 0) {
    const s = start || -6
    for (const k of [-1, 1]) {
      solids.box(...point(s, k * 5.95, 2.89), 0.57, 5.8, 0.72, orange)
      solids.box(...point(s, k * 5.95, 1.3), 0.68, 2.6, 0.86, ink)
    }
    solids.box(...point(s, 0, 5.22), 12.6, 1.94, 0.74, ink)
    panel(signs, s - 0.38, 0, 4.3, 10.8, 1.8, 0xffffff, start ? 0 : 0.75, start ? 0.25 : 1)
    for (let j = -14; j < 14; j++)
      for (let k = 0; k < 3; k++) {
        floor(
          paintwork,
          start + k * 0.41,
          start + (k + 1) * 0.41,
          j * 0.41,
          (j + 1) * 0.41,
          0.021,
          (j + k) % 2 ? ink : offwhite,
        )
      }
  }
  road.mesh(mats.road, group, false)
  solids.mesh(mats.solids, group)
  paintwork.mesh(mats.paint, group, false)
  facades.mesh(mats.facades, group)
  leaves.mesh(mats.tree, group, true, false)
  signs.mesh(mats.signs, group, false)
  group.visible = false
  return group
}

export async function city(scene) {
  const loader = new T.TextureLoader()
  const [asphalt, facades, tree, bay] = await Promise.all(
    [pavement, housing, foliage, skyline].map(async (url) => {
      const tex = await loader.loadAsync(url)
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = url === pavement ? 8 : 4
      return tex
    }),
  )
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  const opts = { vertexColors: true, side: T.DoubleSide }
  const mats = {
    road: new T.MeshPhongMaterial({ ...opts, map: asphalt, specular: 0x252328, shininess: 12 }),
    paint: new T.MeshLambertMaterial(opts),
    solids: new T.MeshLambertMaterial(opts),
    facades: new T.MeshLambertMaterial({ ...opts, map: facades }),
    tree: new T.MeshBasicMaterial({ map: tree, side: T.DoubleSide, alphaTest: 0.47 }),
    signs: new T.MeshLambertMaterial({ ...opts, map: signMap() }),
  }
  // A distant cylindrical skyline, so the view tracks the camera's heading.
  const sky = new Batch()
  for (let j = 0; j < 96; j++) {
    const skyPoint = (u, y) => [
      500 * Math.sin((u - 0.5) * 3.85 - 0.29),
      y,
      -500 * Math.cos((u - 0.5) * 3.85 - 0.29),
    ]
    const u = j / 96,
      v = (j + 1) / 96
    sky.quad(skyPoint(u, -350), skyPoint(v, -350), skyPoint(v, 350), skyPoint(u, 350), 0xffffff, u, 0, v, 1)
  }
  const skyMesh = sky.mesh(
    new T.MeshBasicMaterial({ map: bay, fog: false, side: T.DoubleSide, depthWrite: false }),
    scene,
    false,
    false,
  )
  skyMesh.renderOrder = -100
  const blocks = []
  let seed = 7579
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let s = -90; s <= length + 90; s += 90) {
    blocks.push({ s, object: buildBlock(scene, s, mats, random) })
    if (s % 450 === 0) await new Promise((resolve) => setTimeout(resolve, 0))
  }
  return (camera, s) => {
    skyMesh.position.copy(camera.position)
    for (const b of blocks) b.object.visible = b.s < s + 305 && b.s + 90 > s - 32
  }
}
