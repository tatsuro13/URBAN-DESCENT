import * as T from 'three/webgpu'
import { paint } from './geometry.js'
import { rnd } from './utils.js'

// Everything that is painted at load time: roof tiles, bamboo, boughs cut from the
// pictures of whole trees, noren and boards with the names of the stretches.

// A sheet that is worked on pixel by pixel after it has been drawn.
async function sheet(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  await draw(c.getContext('2d', { willReadFrequently: true }), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
const tiled = (map) => {
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
const tone = (rgb, k) => 'rgb(' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join() + ')'

// Smoked clay tiles, four by four: a shallow trough and a round roll on each, the
// lower edge a little proud of the row below. Light is height for the relief.
export const tiles = () =>
  tiled(
    paint(512, 512, (c) => {
      const base = [126, 131, 141]
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 4; x++) {
          const k = 0.76 + 0.3 * rnd(x, y, 31)
          const g = c.createLinearGradient(x * 128, 0, x * 128 + 128, 0)
          for (const [at, v] of [
            [0, 0.4],
            [0.05, 0.62],
            [0.16, 1.02],
            [0.26, 1.24],
            [0.36, 1.02],
            [0.48, 0.66],
            [0.66, 0.5],
            [0.84, 0.6],
            [0.96, 0.74],
            [1, 0.42],
          ])
            g.addColorStop(at, tone(base, k * v))
          c.fillStyle = g
          c.fillRect(x * 128, y * 128, 128, 128)
          // The canvas runs down the roof: shade under the tile above, a bright lip.
          const d = c.createLinearGradient(0, y * 128, 0, y * 128 + 128)
          d.addColorStop(0, 'rgba(12,13,18,0.75)')
          d.addColorStop(0.14, 'rgba(12,13,18,0.12)')
          d.addColorStop(0.8, 'rgba(255,255,255,0)')
          d.addColorStop(0.93, 'rgba(235,238,246,0.2)')
          d.addColorStop(1, 'rgba(14,15,20,0.5)')
          c.fillStyle = d
          c.fillRect(x * 128, y * 128, 128, 128)
        }
      for (let i = 0; i < 260; i++) {
        c.fillStyle = rnd(i, 4, 32) > 0.6 ? 'rgba(96,104,70,0.16)' : 'rgba(30,31,36,0.13)'
        c.beginPath()
        c.ellipse(rnd(i, 1, 32) * 512, rnd(i, 2, 32) * 512, 4 + 26 * rnd(i, 3, 32), 5 + 9 * rnd(i, 5, 32), 0, 0, 7)
        c.fill()
      }
    }),
  )

// Two joints of a bamboo culm with the ring, the white bloom below it and old
// scars.
export const culm = () =>
  tiled(
    paint(128, 512, (c) => {
      c.fillStyle = '#c3c4a6'
      c.fillRect(0, 0, 128, 512)
      for (let i = 0; i < 90; i++) {
        c.fillStyle = rnd(i, 1, 41) > 0.5 ? 'rgba(236,236,206,0.16)' : 'rgba(92,96,62,0.13)'
        c.fillRect(rnd(i, 2, 41) * 128, 0, 1 + 5 * rnd(i, 3, 41), 512)
      }
      for (let i = 0; i < 26; i++) {
        c.fillStyle = 'rgba(70,64,40,0.2)'
        c.beginPath()
        c.ellipse(rnd(i, 5, 41) * 128, rnd(i, 6, 41) * 512, 2 + 7 * rnd(i, 7, 41), 3 + 16 * rnd(i, 8, 41), 0, 0, 7)
        c.fill()
      }
      for (const y of [96, 352]) {
        const g = c.createLinearGradient(0, y - 70, 0, y + 90)
        g.addColorStop(0, 'rgba(96,92,60,0)')
        g.addColorStop(0.36, 'rgba(82,78,50,0.35)')
        g.addColorStop(0.42, 'rgba(52,46,30,0.85)')
        g.addColorStop(0.45, 'rgba(250,246,226,0.95)')
        g.addColorStop(0.5, 'rgba(248,248,236,0.75)')
        g.addColorStop(1, 'rgba(246,246,232,0)')
        c.fillStyle = g
        c.fillRect(0, y - 70, 128, 160)
        c.fillStyle = 'rgba(30,30,18,0.8)'
        c.fillRect(0, y - 3, 128, 4)
      }
    }),
  )

// Boards and beams: fine long fibres along the picture, a few knots and cracks.
// Pale, so that the colour of the wood comes from the piece itself.
export const fibre = () =>
  tiled(
    paint(256, 512, (c) => {
      c.fillStyle = '#c9c4bc'
      c.fillRect(0, 0, 256, 512)
      for (let i = 0; i < 420; i++) {
        const dark = rnd(i, 1, 51) > 0.42
        c.fillStyle = dark ? 'rgba(66,56,48,' + 0.05 * (1 + rnd(i, 6, 51)) + ')' : 'rgba(255,250,240,0.07)'
        const h = 90 + 460 * rnd(i, 2, 51)
        const y = rnd(i, 3, 51) * 512
        const x = rnd(i, 4, 51) * 256,
          w = 1.2 + 9 * rnd(i, 5, 51) ** 2
        c.fillRect(x, y, w, h)
        c.fillRect(x, y - 512, w, h)
      }
      for (let i = 0; i < 9; i++) {
        c.fillStyle = 'rgba(26,20,16,0.5)'
        c.fillRect(rnd(i, 7, 51) * 256, rnd(i, 8, 51) * 512, 1.3, 40 + 120 * rnd(i, 9, 51))
      }
      for (let i = 0; i < 4; i++) {
        const x = 20 + rnd(i, 10, 51) * 216,
          y = rnd(i, 11, 51) * 512
        c.strokeStyle = 'rgba(60,46,36,0.35)'
        for (let r = 2; r < 9; r += 2) {
          c.beginPath()
          c.ellipse(x, y, r, r * 2.4, 0, 0, 7)
          c.stroke()
        }
      }
    }),
  )

// ------------------------------------------------------------------ foliage

const luma = (d, i) => (d[i] * 0.3 + d[i + 1] * 0.55 + d[i + 2] * 0.15) / 255
// Another tree from the same picture: its colours follow the light through a scale.
function recolour(c, x, y, w, h, scale) {
  const image = c.getImageData(x, y, w, h)
  const d = image.data
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue
    // Wood is less colourful than leaves and stays as it is. In the crown a pale spot is no
    // wood but a glint on a leaf, and would stay behind as a white speck.
    const max = Math.max(d[i], d[i + 1], d[i + 2]),
      min = Math.min(d[i], d[i + 1], d[i + 2])
    const vivid = Math.min(1, Math.max(0, ((max - min) / (max + 1) - 0.45) * 5))
    const glint = i < d.length * 0.62 ? Math.min(1, Math.max(0, (luma(d, i) - 0.36) * 6)) : 0
    const leaf = Math.max(vivid, glint)
    const t = Math.min(vivid < glint ? 0.7 : 0.999, luma(d, i) * 1.5) * (scale.length - 1)
    const k = Math.floor(t),
      f = t - k
    for (let j = 0; j < 3; j++) {
      const v = scale[k][j] + (scale[k + 1][j] - scale[k][j]) * f
      d[i + j] += (v - d[i + j]) * leaf
    }
  }
  c.putImageData(image, x, y)
}
const scales = {
  gold: [
    [40, 30, 8],
    [168, 112, 20],
    [236, 178, 44],
    [255, 226, 120],
  ],
  green: [
    [16, 26, 8],
    [52, 78, 24],
    [98, 128, 44],
    [170, 184, 88],
  ],
  rust: [
    [34, 16, 8],
    [128, 56, 20],
    [196, 96, 34],
    [238, 158, 78],
  ],
}
// Around a cut-out the picture is black. Bleed the colour of the leaves outwards, or
// their rims turn dark in the distance.
async function bleed(c, w, h, pause) {
  const image = c.getImageData(0, 0, w, h)
  const small = document.createElement('canvas')
  const sw = (small.width = w >> 4),
    sh = (small.height = h >> 4)
  const pen = small.getContext('2d', { willReadFrequently: true })
  pen.drawImage(c.canvas, 0, 0, sw, sh)
  const lo = pen.getImageData(0, 0, sw, sh).data
  const d = image.data
  for (let y = 0; y < h; y++) {
    await pause()
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      if (d[i + 3] > 200) continue
      const o = ((Math.min(sh - 1, y >> 4) * sw + Math.min(sw - 1, x >> 4)) * 4) | 0
      if (!lo[o + 3]) continue
      const t = 1 - d[i + 3] / 255
      for (let j = 0; j < 3; j++) d[i + j] += (lo[o + j] - d[i + j]) * t
      if (!d[i + 3]) d[i + 3] = 1
    }
  }
  c.putImageData(image, 0, 0)
}

// Where the boughs lie on their sheet of four by three.
const cell = (x, y) => [x / 4 + 0.002, 1 - (y + 1) / 3 + 0.002, (x + 1) / 4 - 0.002, 1 - y / 3 - 0.002]
export const sprays = {
  crimson: [cell(0, 0), cell(1, 0)],
  orange: [cell(2, 0), cell(3, 0)],
  cedar: [cell(0, 1), cell(1, 1)],
  bamboo: [cell(2, 1), cell(3, 1)],
  gold: [cell(0, 2), cell(1, 2)],
  green: [cell(2, 2)],
  // Four fallen leaves.
  leaf: [0, 1, 2, 3].map((i) => {
    const [u0, v0] = cell(3, 2)
    const x = u0 + (i % 2) * 0.1235,
      y = v0 + (i >> 1) * 0.1645
    return [x, y, x + 0.123, y + 0.164]
  }),
}
export const boughs = (maple, cedar, bamboo, pause) =>
  sheet(2048, 1536, async (c, w, h) => {
    const unit = maple.image.width / 1024
    // A ragged cloud of leaves, so that no straight edge shows.
    const cut = async (image, k, x, y, [sx, sy, sw, sh], seed, flat = 1) => {
      const layer = document.createElement('canvas')
      layer.width = layer.height = 512
      const d = layer.getContext('2d')
      d.drawImage(image, sx * k, sy * k, sw * k, sh * k, 0, 0, 512, 512)
      d.globalCompositeOperation = 'destination-in'
      const mask = document.createElement('canvas')
      mask.width = mask.height = 512
      const m = mask.getContext('2d')
      m.beginPath()
      m.ellipse(256, 256, 168, 168 * flat, 0, 0, 7)
      m.fill()
      // Towards the rim it thins out leaf by leaf.
      for (let i = 0; i < 520; i++) {
        const a = rnd(i, seed, 23) * 6.283
        const far = 150 + 102 * rnd(i, seed, 24) ** 1.25 * (0.74 + 0.26 * Math.sin(a * 5 + seed) * Math.sin(a * 2 + seed * 3))
        const r = (11 + 19 * rnd(i, seed, 25)) * (1.25 - far / 420)
        m.save()
        m.translate(256 + Math.cos(a) * far, 256 + Math.sin(a) * far * flat)
        m.rotate(rnd(i, seed, 26) * 6.283)
        m.beginPath()
        for (let j = 0; j < 10; j++) {
          const q = j % 2 ? r * 0.42 : r
          m.lineTo(Math.cos((j / 10) * 6.283) * q, Math.sin((j / 10) * 6.283) * q)
        }
        m.fill()
        m.restore()
      }
      d.drawImage(mask, 0, 0)
      c.drawImage(layer, x * 512, y * 512)
      await pause()
    }
    await cut(maple.image, unit, 0, 0, [30, 250, 400, 400], 1)
    await cut(maple.image, unit, 1, 0, [20, 780, 400, 330], 2)
    await cut(maple.image, unit, 2, 0, [560, 280, 440, 400], 3)
    await cut(maple.image, unit, 3, 0, [560, 800, 440, 340], 4)
    const ck = cedar.image.width / 1024
    await cut(cedar.image, ck, 0, 1, [320, 640, 390, 400], 5)
    await cut(cedar.image, ck, 1, 1, [345, 330, 340, 330], 6)
    const bk = bamboo.image.width / 1536
    await cut(bamboo.image, bk, 2, 1, [30, 10, 420, 420], 7)
    await cut(bamboo.image, bk, 3, 1, [900, 6, 430, 430], 8)
    await cut(maple.image, unit, 0, 2, [500, 60, 400, 400], 9)
    await cut(maple.image, unit, 1, 2, [40, 60, 440, 400], 10)
    await cut(maple.image, unit, 2, 2, [30, 250, 400, 400], 11)
    recolour(c, 0, 1024, 1024, 512, scales.gold)
    await pause()
    recolour(c, 1024, 1024, 512, 512, scales.green)
    await pause()
    // Fallen maple leaves with seven points.
    for (let i = 0; i < 4; i++) {
      const x = 1536 + 128 + (i % 2) * 256,
        y = 1024 + 384 - (i >> 1) * 256
      const tint = [
        [196, 32, 18],
        [226, 86, 22],
        [150, 22, 22],
        [232, 156, 44],
      ][i]
      const g = c.createRadialGradient(x, y + 20, 8, x, y, 124)
      g.addColorStop(0, tone(tint, 1.25))
      g.addColorStop(1, tone(tint, 0.8))
      c.fillStyle = g
      c.beginPath()
      for (let j = -3; j <= 3; j++) {
        const a = -Math.PI / 2 + j * 0.74 + 0.08 * (rnd(i, j, 61) - 0.5)
        const long = (118 - 13 * j * j + 6 * Math.abs(j)) * (0.92 + 0.12 * rnd(i, j, 62))
        const at = (t, off) => [
          x + Math.cos(a + off) * long * t,
          y + 26 + Math.sin(a + off) * long * t,
        ]
        if (j === -3) c.moveTo(...at(0.36, -0.36))
        c.lineTo(...at(0.62, -0.17))
        c.lineTo(...at(1, 0))
        c.lineTo(...at(0.62, 0.17))
        c.lineTo(...at(0.34, 0.37))
      }
      c.lineTo(x + 3, y + 40)
      c.lineTo(x + 5, y + 112)
      c.lineTo(x - 3, y + 112)
      c.lineTo(x - 3, y + 40)
      c.closePath()
      c.fill()
      c.strokeStyle = tone(tint, 0.6)
      c.lineWidth = 2.5
      for (let j = -3; j <= 3; j++) {
        const a = -Math.PI / 2 + j * 0.74
        c.beginPath()
        c.moveTo(x, y + 30)
        c.lineTo(x + Math.cos(a) * 78, y + 26 + Math.sin(a) * 78)
        c.stroke()
      }
    }
    await bleed(c, w, h, pause)
  })

// Whole trees for the distance: maple, cedar, a clump of bamboo, and the maple again
// in gold, rust and green.
export const kinds = {
  maple: [0, 0.5, 0.25, 1, 0.667],
  cedar: [0.25, 0.5, 0.40625, 1, 0.3125],
  bamboo: [0.4375, 0.5, 0.75, 1, 0.625],
  gold: [0, 0, 0.25, 0.5, 0.667],
  rust: [0.25, 0, 0.5, 0.5, 0.667],
  green: [0.5, 0, 0.75, 0.5, 0.667],
  willow: [0.755, 1 / 6 + 0.004, 0.995, 0.498, 1],
}
// Brushwood for fences, on the same sheet.
export const twigs = [0.752, 0.004, 0.998, 1 / 6 - 0.004]
// A clump of bamboo: slender culms of different height that bow over at the top, and at
// every joint a tuft of small leaves, light above and dark below, hanging from thin twigs.
async function clump(c, x0, y0, w, h, pause) {
  const count = 15
  for (let i = 0; i < count; i++) {
    await pause()
    const r = (n) => rnd(i, n, 29)
    const side = ((i * 0.618 + 0.1) % 1) * 2 - 1
    const foot = x0 + w * (0.5 + 0.33 * side)
    const high = h * (0.6 + 0.4 * r(1) - 0.1 * Math.abs(side))
    // Those at the rim lean outwards, and all of them nod at the tip.
    const bend = w * (0.13 * side + 0.16 * (r(2) - 0.5))
    const nod = Math.sign(bend) * w * (0.03 + 0.05 * r(8))
    const at = (t) => [
      Math.max(x0 + 34, Math.min(x0 + w - 34, foot + bend * t ** 2.4 + nod * t ** 9)),
      y0 + h - high * (t - 0.045 * t ** 8),
    ]
    const depth = 0.6 + (0.4 * i) / (count - 1)
    const cane = r(3) < 0.3 ? [138, 132, 74] : [92, 116, 58]
    for (let j = 0; j < 20; j++) {
      const [p, q] = [at(j / 20), at((j + 1) / 20)]
      c.strokeStyle = tone(cane, depth * (0.5 + 0.4 * Math.min(1, j / 9)) * (0.92 + 0.16 * rnd(i, j, 30)))
      c.lineWidth = 6.2 * (1 - 0.043 * j)
      c.beginPath()
      c.moveTo(...p)
      c.lineTo(...q)
      c.stroke()
    }
    const from = 0.36 + 0.12 * r(4)
    for (let j = 0; j < 34; j++) {
      const m = (n) => rnd(i * 40 + j, n, 31)
      const t = from + (1 - from) * ((j + 0.5) / 34)
      const [px, py] = at(t)
      // Longest twigs in the middle of the crown.
      const swell = Math.sin(Math.PI * Math.min(1, 0.16 + (0.84 * (t - from)) / (1 - from))) ** 0.7
      const k = j % 2 ? 1 : -1
      const out = k * (6 + 42 * swell * (0.45 + 0.75 * m(1)))
      const [tx, ty] = [px + out, py - 8 + Math.abs(out) * (0.1 + 0.3 * m(2))]
      c.strokeStyle = tone(cane, depth * 0.7)
      c.lineWidth = 1.2
      c.beginPath()
      c.moveTo(px, py)
      c.quadraticCurveTo(px + out * 0.6, py - 13, tx, ty)
      c.stroke()
      const wide = 13 + 13 * swell * m(3)
      for (let l = 0; l < 44; l++) {
        const q = (n) => rnd(i * 2000 + j * 44 + l, n, 30)
        const a = q(2) * 6.283,
          d = Math.sqrt(q(3))
        const x = tx + Math.cos(a) * d * wide,
          y = ty + 3 + Math.sin(a) * d * wide * 0.62
        const light = depth * (0.72 - 0.27 * Math.sin(a) * d + 0.3 * q(5)) * (0.74 + 0.26 * t)
        c.fillStyle = tone(q(6) < 0.14 ? [190, 174, 92] : q(6) < 0.4 ? [158, 170, 78] : [128, 150, 64], light)
        c.save()
        c.translate(x, y)
        // Leaves point outwards and down.
        c.rotate(-Math.sign(x - px || 1) * (0.25 + 0.95 * q(4)))
        c.beginPath()
        c.ellipse(0, 3.4, 1.25, 3.6 + 1.8 * q(7), 0, 0, 7)
        c.fill()
        c.restore()
      }
    }
  }
}
export const trees = (maple, cedar, pause) =>
  sheet(2048, 1536, async (c, w, h) => {
    const { width: mw, height: mh } = maple.image
    c.drawImage(maple.image, 0, 0, mw, mh, 0, 0, 512, 768)
    const { width: cw, height: ch } = cedar.image
    c.drawImage(cedar.image, cw * 0.27, 0, cw * 0.46, ch, 512, 0, 320, 768)
    await clump(c, 896, 0, 640, 768, pause)
    for (const [i, scale] of [scales.gold, scales.rust, scales.green].entries()) {
      c.drawImage(maple.image, 0, 0, mw, mh, i * 512, 768, 512, 768)
      recolour(c, i * 512, 768, 512, 768, scale)
      await pause()
    }
    // A curtain of willow twigs, already turning yellow.
    for (let i = 0; i < 74; i++) {
      const r = (n) => rnd(i, n, 27)
      const from = 1536 + 22 + r(1) * 468,
        long = 200 + 296 * r(2)
      const at = (y) => from + 6 * Math.sin(y / 74 + i) * (y / 300)
      c.strokeStyle = 'rgb(84,80,40)'
      c.lineWidth = 1.6
      c.beginPath()
      for (let y = 0; y < long; y += 12) c.lineTo(at(y), 768 + y)
      c.stroke()
      const base = r(3) < 0.3 ? [176, 160, 62] : [118, 130, 52]
      for (let y = 4; y < long; y += 7) {
        const q = rnd(i * 97 + y, 4, 27)
        c.fillStyle = tone(base, 0.62 + 0.62 * q)
        c.save()
        c.translate(at(y), 768 + y)
        c.rotate(((y / 7) % 2 < 1 ? 1 : -1) * (0.3 + 0.35 * q))
        c.beginPath()
        c.ellipse(0, 9, 2.5, 11, 0, 0, 7)
        c.fill()
        c.restore()
      }
    }
    await pause()
    // Bundled brushwood with a ragged top.
    c.lineCap = 'round'
    for (let i = 0; i < 560; i++) {
      const r = (n) => rnd(i, n, 28)
      const x = 1536 + 6 + r(1) * 500,
        high = 178 + 70 * r(2) ** 2
      c.strokeStyle = tone(r(3) < 0.25 ? [150, 112, 78] : r(3) < 0.6 ? [98, 70, 48] : [58, 42, 32], 0.7 + 0.6 * r(4))
      c.lineWidth = 1.4 + 3.4 * r(5) ** 2
      c.beginPath()
      c.moveTo(x, 1536)
      c.quadraticCurveTo(x + (r(6) - 0.5) * 16, 1536 - high * 0.5, Math.max(1540, Math.min(2044, x + (r(7) - 0.5) * 34)), 1536 - high)
      c.stroke()
    }
    await bleed(c, w, h, pause)
  })

// The bark of the old cedars, taken from their bare trunk.
export const bark = () =>
  tiled(
    paint(512, 1024, (c, w = 512, h = 1024) => {
      c.fillStyle = '#593a2a'
      c.fillRect(0, 0, w, h)
      // Long spindles of fibre lie over one another and run on across the borders.
      const spindle = (i, seed, long, wide) => {
        const r = (n) => rnd(i, n, seed)
        const x = r(1) * w,
          y = r(2) * h,
          l = long * (0.5 + r(3)),
          m = wide * (0.4 + r(4)),
          bend = (r(5) - 0.5) * l * 0.09
        for (const dx of [0, x > w / 2 ? -w : w])
          for (const dy of [0, -h]) {
            if (y + dy + l < 0) continue
            c.beginPath()
            c.moveTo(x + dx, y + dy)
            c.bezierCurveTo(x + dx + m, y + dy + l * 0.25, x + dx + m + bend, y + dy + l * 0.8, x + dx + bend, y + dy + l)
            c.bezierCurveTo(x + dx - m + bend, y + dy + l * 0.72, x + dx - m, y + dy + l * 0.2, x + dx, y + dy)
            c.fill()
          }
      }
      const tones = ['#80573f', '#91684c', '#6c4430', '#4c2f22', '#a17c5f', '#75503d', '#5e3a2a']
      for (let i = 0; i < 760; i++) {
        // Each strip of bark throws a thin shadow beside it.
        c.globalAlpha = 0.6
        c.fillStyle = '#1b110c'
        c.save()
        c.translate(2.4, 3)
        spindle(i, 1010, 250, 11)
        c.restore()
        c.globalAlpha = 0.86
        c.fillStyle = tones[(rnd(i, 7, 1010) * tones.length) | 0]
        spindle(i, 1010, 250, 11)
      }
      c.globalAlpha = 0.8
      c.fillStyle = '#170e0a'
      for (let i = 0; i < 120; i++) spindle(i, 1011, 270, 4.2)
      for (let i = 0; i < 2600; i++) {
        const r = (n) => rnd(i, n, 1012)
        c.globalAlpha = 0.1 + 0.22 * r(1)
        c.fillStyle = r(2) < 0.5 ? '#c69c7a' : '#20130d'
        c.fillRect(r(3) * w, r(4) * h, 0.8 + r(5), 18 + 90 * r(6))
      }
      c.globalAlpha = 1
    }),
  )

// ------------------------------------------------------------------- boards

// Names on the noren above the lane. The first closes the course, the second is the
// common one, then one for each stretch.
// Every word is drawn as wide as this table says, in pixels, whatever font there is.
const names = [
  ['GOAL', 290],
  ['KYOTO', 336],
  ['OKUSHA', 400],
  ['SENBON TORII', 680],
  ['CHIKURIN', 480],
  ['BUTAI', 316],
  ['ISHIDATAMI', 590],
  ['KAGAI', 320],
  ['YUKA', 262],
]
// Lower and upper end of its strip, and how much of the width the letters take.
export const strip = (name) => {
  const i = Math.max(
    0,
    names.findIndex(([word]) => word === name),
  )
  return [1 - (i * 128 + 126) / 2048, 1 - (i * 128 + 2) / 2048, names[i][1] / 1024]
}
// Squares below the strips: crests and patterns for cloth, screens and lanterns.
export const patch = (i) => {
  const x = (i % 4) / 4,
    y = 1 - (1280 + 256 * (i >> 2)) / 2048
  return [x + 0.004, y - 0.121, x + 0.246, y - 0.004]
}
function mapleLeaf(c, x, y, r) {
  c.beginPath()
  for (let j = -3; j <= 3; j++) {
    const a = -Math.PI / 2 + j * 0.74
    const long = r * (1 - 0.1 * j * j + 0.05 * Math.abs(j))
    for (const [t, off] of [
      [0.36, -0.36],
      [0.62, -0.17],
      [1, 0],
      [0.62, 0.17],
      [0.36, 0.36],
    ])
      c.lineTo(x + Math.cos(a + off) * long * t, y + r * 0.2 + Math.sin(a + off) * long * t)
  }
  c.lineTo(x + r * 0.05, y + r)
  c.lineTo(x - r * 0.05, y + r)
  c.closePath()
  c.fill()
}
export const boards = () =>
  paint(1024, 2048, (c, w) => {
    c.textAlign = 'center'
    const weave = (y, h, k = 1) => {
      for (let i = 0; i < 260 * k; i++) {
        c.fillStyle = rnd(i, y, 71) > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.05)'
        c.fillRect(0, y + rnd(i, y, 72) * h, w, 1 + 1.4 * rnd(i, y, 73))
      }
    }
    for (const [i, [word, long]] of names.entries()) {
      const y = i * 128
      const [ground, ink, trim] =
        i === 0 ? ['#b3201c', '#fff6e4', '#f3c969'] : i === 1 ? ['#f3ead8', '#a3201d', '#a3201d'] : ['#22335c', '#fbf4e6', '#d8a94c']
      c.fillStyle = ground
      c.fillRect(0, y, w, 128)
      weave(y, 128)
      c.fillStyle = trim
      c.fillRect(0, y + 8, w, 4)
      c.fillRect(0, y + 116, w, 4)
      c.fillStyle = ink
      c.font = 'italic 900 ' + (word.length > 10 ? 82 : 94) + 'px Barlow, sans-serif'
      const spaced = word.length > 7 ? word : [...word].join('\u2009')
      c.save()
      c.translate(512, y + (word.length > 10 ? 93 : 97))
      c.scale(long / c.measureText(spaced).width, 1)
      c.fillText(spaced, 0, 0)
      c.restore()
      // A crest on either side: a maple leaf in a ring.
      for (const x of [88, 936]) {
        c.lineWidth = 7
        c.strokeStyle = ink
        c.beginPath()
        c.arc(x, y + 64, 40, 0, 7)
        c.stroke()
        mapleLeaf(c, x, y + 58, 30)
      }
    }
    // 0 indigo cloth with a white ring, 1 red with rings of three, 2 cream with waves,
    // 3 dark brown with a fan, 4 seven coloured stripes, 5 blinds, 6 a painted sheet
    // with grass and moon, 7 tatami.
    const at = (i) => [(i % 4) * 256, 1280 + 256 * (i >> 2)]
    const cloth = (i, color, draw) => {
      const [x, y] = at(i)
      c.save()
      c.beginPath()
      c.rect(x, y, 256, 256)
      c.clip()
      c.fillStyle = color
      c.fillRect(x, y, 256, 256)
      draw(x, y)
      c.restore()
    }
    cloth(0, '#27375f', (x, y) => {
      c.strokeStyle = '#efe8d8'
      c.lineWidth = 15
      c.beginPath()
      c.arc(x + 128, y + 132, 66, 0, 7)
      c.stroke()
      c.fillStyle = '#efe8d8'
      mapleLeaf(c, x + 128, y + 122, 50)
    })
    cloth(1, '#a5231c', (x, y) => {
      c.strokeStyle = '#f6e7cf'
      c.lineWidth = 11
      for (const [u, v] of [
        [128, 92],
        [92, 154],
        [164, 154],
      ]) {
        c.beginPath()
        c.arc(x + u, y + v, 31, 0, 7)
        c.stroke()
      }
    })
    cloth(2, '#e9dfc9', (x, y) => {
      c.strokeStyle = '#41597f'
      c.lineWidth = 4
      for (let j = 0; j < 9; j++)
        for (let i = -1; i < 5; i++)
          for (const r of [30, 20, 10]) {
            c.beginPath()
            c.arc(x + i * 64 + (j % 2) * 32 + 32, y + 40 + j * 30, r, Math.PI, 0)
            c.stroke()
          }
    })
    cloth(3, '#4a2f22', (x, y) => {
      c.fillStyle = '#e8d9b8'
      for (let j = -4; j <= 4; j++) {
        c.beginPath()
        c.moveTo(x + 128, y + 196)
        const a = -Math.PI / 2 + j * 0.21
        c.arc(x + 128, y + 196, 112, a - 0.092, a + 0.092)
        c.fill()
      }
    })
    cloth(4, '#6b2f63', (x, y) => {
      for (const [j, tint] of ['#6b2f63', '#b3261f', '#d98a24', '#e6d5a8', '#3d6b46', '#294a7c', '#e8e2d4'].entries()) {
        c.fillStyle = tint
        c.fillRect(x + j * 36.6, y, 37, 256)
      }
    })
    cloth(5, '#a88a5a', (x, y) => {
      for (let j = 0; j < 64; j++) {
        c.fillStyle = tone([176, 146, 96], 0.72 + 0.5 * rnd(j, 1, 74))
        c.fillRect(x, y + j * 4, 256, 3)
        c.fillStyle = 'rgba(40,28,16,0.5)'
        c.fillRect(x, y + j * 4 + 3, 256, 1)
      }
      c.fillStyle = 'rgba(70,50,34,0.7)'
      for (const u of [40, 126, 212]) c.fillRect(x + u, y, 5, 256)
      c.fillStyle = '#5b3a2a'
      c.fillRect(x, y, 256, 14)
      c.fillRect(x, y + 242, 256, 14)
    })
    cloth(6, '#e3cd98', (x, y) => {
      c.fillStyle = '#f4ead0'
      c.beginPath()
      c.arc(x + 166, y + 92, 44, 0, 7)
      c.fill()
      c.strokeStyle = '#4c5a34'
      for (let j = 0; j < 34; j++) {
        c.lineWidth = 1 + 2.4 * rnd(j, 1, 75)
        c.beginPath()
        const u = x + rnd(j, 2, 75) * 256
        c.moveTo(u, y + 256)
        c.quadraticCurveTo(u + 8, y + 190, u + (rnd(j, 3, 75) - 0.3) * 90, y + 100 + 90 * rnd(j, 4, 75))
        c.stroke()
      }
    })
    cloth(7, '#a9a06a', (x, y) => {
      for (let j = 0; j < 86; j++) {
        c.fillStyle = tone([176, 166, 112], 0.86 + 0.26 * rnd(j, 1, 76))
        c.fillRect(x + j * 3, y, 2.4, 256)
      }
      c.fillStyle = '#28322a'
      c.fillRect(x, y, 256, 12)
      c.fillRect(x, y + 244, 256, 12)
    })
  })
