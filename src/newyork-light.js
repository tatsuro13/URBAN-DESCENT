import { hue } from './kit.js'

// Lamp light of the whole course. Every lamp, lit window and neon sign that throws
// light on its surroundings is listed here before anything is built, and `bake`
// lays that light onto the vertices of whatever stands around. The strength
// travels in the length of the normal, the colour is mixed into the paint, so the
// geometry keeps its ordinary attributes.
export const tones = {
  // Old street lamps, light bulbs, gas and candle warmth, cold tubes.
  sodium: hue(0xffa04a),
  bulb: hue(0xffc27c),
  candle: hue(0xff9238),
  tube: hue(0xdbe9ff),
  white: hue(0xfff0dc),
  red: hue(0xff2a1a),
  pink: hue(0xff4f70),
  blue: hue(0x2f7dff),
  cyan: hue(0x4fd8ff),
  green: hue(0x35e884),
  gold: hue(0xffbf4a),
}
for (const tone of Object.values(tones)) {
  const top = Math.max(...tone)
  for (let i = 0; i < 3; i++) tone[i] /= top
}

// Emptied at the start of every visit.
let lamps = [],
  grid = null
export function darken() {
  lamps = []
  grid = null
}
const cell = 14
const key = (i, j) => i * 4096 + j

// `power` is the light on a surface that faces the lamp from one metre away,
// `reach` where it ends, `size` how large the source is.
export function shine([x, y, z], tone, power, reach, size = 0.5) {
  const [r, g, b] = Array.isArray(tone) ? tone : tones[tone]
  lamps.push({ x, y, z, r: r * power, g: g * power, b: b * power, reach, far: reach * reach, core: size * size })
  grid = null
}
function survey() {
  grid = new Map()
  for (const lamp of lamps) {
    const { x, z, reach } = lamp
    for (let i = Math.floor((x - reach) / cell); i <= Math.floor((x + reach) / cell); i++)
      for (let j = Math.floor((z - reach) / cell); j <= Math.floor((z + reach) / cell); j++) {
        const at = key(i, j)
        if (!grid.has(at)) grid.set(at, [])
        grid.get(at).push(lamp)
      }
  }
}

// The light around the clock that the bake expects, see `newyork-air.js`.
const around = 0.1
const most = 5

// Lays lamp light on the vertices of a kit from number `first` on and returns the
// next one. `both` is for thin things that are lit from either side.
export function bake(kit, first = 0, both = false, limit = Infinity) {
  if (!grid) survey()
  const { pos, normals, rgb } = kit
  const end = Math.min(pos.length, first * 3 + limit * 3)
  let list = null,
    ci = NaN,
    cj = NaN
  for (let i = first * 3; i < end; i += 3) {
    const x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2]
    const gi = Math.floor(x / cell),
      gj = Math.floor(z / cell)
    if (gi !== ci || gj !== cj) {
      list = grid.get(key(gi, gj))
      ci = gi
      cj = gj
    }
    if (!list) continue
    // Floodlight may have been painted on before, see `flood`.
    const had = Math.hypot(normals[i], normals[i + 1], normals[i + 2]) || 1
    const nx = normals[i] / had,
      ny = normals[i + 1] / had,
      nz = normals[i + 2] / had
    let r = 0,
      g = 0,
      b = 0
    for (const lamp of list) {
      const dx = lamp.x - x,
        dy = lamp.y - y,
        dz = lamp.z - z
      const dd = dx * dx + dy * dy + dz * dz
      if (dd >= lamp.far) continue
      let facing = (nx * dx + ny * dy + nz * dz) / Math.sqrt(dd + 0.0001)
      if (both) facing = Math.abs(facing)
      facing = facing * 0.84 + 0.16
      if (facing <= 0) continue
      const fade = 1 - dd / lamp.far
      const e = (facing * fade * fade) / (lamp.core + dd)
      r += lamp.r * e
      g += lamp.g * e
      b += lamp.b * e
    }
    let top = Math.max(r, g, b)
    if (top < 0.003) continue
    const share = top / (top + around)
    rgb[i] *= 1 + (r / top - 1) * share
    rgb[i + 1] *= 1 + (g / top - 1) * share
    rgb[i + 2] *= 1 + (b / top - 1) * share
    // Bright spots level off like on film.
    top = (most * top) / (most + top)
    normals[i] = nx * (had + top)
    normals[i + 1] = ny * (had + top)
    normals[i + 2] = nz * (had + top)
  }
  return end / 3
}

// Floodlight painted onto everything that a kit has received since vertex
// `first`: `load` gives its strength at a height, `warm` its colour.
export function flood(kit, first, load, warm = [1.05, 0.87, 0.6]) {
  const { pos, normals, rgb } = kit
  for (let i = first * 3; i < pos.length; i += 3) {
    const L = load(pos[i + 1])
    const share = Math.min(1, L / 1.4)
    for (let k = 0; k < 3; k++) {
      normals[i + k] *= 1 + L
      rgb[i + k] *= 1 + (warm[k] - 1) * share
    }
  }
}
