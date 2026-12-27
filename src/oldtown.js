import * as T from 'three/webgpu'
import { Batch, paint } from './geometry.js'
import { estuary } from './river.js'
import { glows } from './rush.js'
import { layPuddles, puddleMaterial } from './puddles.js'
import { Kit } from './kit.js'
import { daylight, fog, heaven } from './oldtown-air.js'
import { square } from './oldtown-finish.js'
import { lettering } from './oldtown-letters.js'
import { roofing, roofPaint, slope } from './oldtown-roofs.js'
import { lookout } from './oldtown-row.js'
import { vista } from './oldtown-vista.js'
import { wordmark } from './wordmark.js'
import {
  porto,
  route,
  point,
  stair,
  wood,
  plaza,
  gapAt,
  bridge,
  overRiver as river,
  tunnel,
  finishLine,
  gates,
} from './courses/porto.js'
import port from './art/port.avif'
import houses from './art/houses.avif'
import stone from './art/stone.avif'
import people from './art/supporters.avif'
import tree from './art/tree.avif'

const dark = 0x29282b,
  iron = 0x53595c,
  ivory = 0xeee6cf,
  flame = 0xff5115
const smooth = (a, b) => [a, b, b, a]
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const lift = ([x, y, z], h) => [x, y + h, z]
const edge = (s, k, d = 0, h = 0) => point(s, k * (route(s).w + d), h)
const viewSide = (s, k) =>
  s < 16 ||
  (k === 1 && s < 40) ||
  (k === -1 && s >= 144 && s < 164) ||
  (k === 1 && s >= 286 && s < 310) ||
  bridge(s) ||
  river(s) ||
  (k === 1 &&
    ((s >= 458 && s < 516) ||
      (s >= 606 && s < 648) ||
      (s >= 916 && s < 964) ||
      (s >= 1410 && s < 1448) ||
      (s >= 1780 && s < 1848) ||
      s >= 2284)) ||
  (k === -1 &&
    ((s >= 680 && s < 728) ||
      (s >= 840 && s < 876) ||
      (s >= 1048 && s < 1076) ||
      (s >= 1328 && s < 1396) ||
      (s >= 1512 && s < 1608) ||
      (s >= 1972 && s < 2020) ||
      (s >= 2164 && s < 2220) ||
      s >= 2356))
// Alternate enclosed drops with views over the city. Build the stairwell
// in metre-long panels on the same curve as the tyre contact surface.
const openView = (s, k) =>
  viewSide(s, k) &&
  !(
    (s >= 16 && s < 32) ||
    (s >= 148 && s < 162) ||
    (s >= 296 && s < 314) ||
    (s >= 486 && s < 508) ||
    (s >= 612 && s < 628) ||
    (s >= 850 && s < 872) ||
    (s >= 1056 && s < 1072) ||
    (s >= 1372 && s < 1396) ||
    (s >= 1880 && s < 1904) ||
    (s >= 2184 && s < 2212) ||
    (s >= 2288 && s < 2305)
  )
const wall = (s, k) =>
  !openView(s, k) &&
  !plaza(s) &&
  ((route(s).w < 0.86 &&
    (stair(s) ||
      (s >= 48 && s < 68) ||
      (s >= 166 && s < 200) ||
      (s >= 322 && s < 360) ||
      (s >= 1190 && s < 1278))) ||
    (s >= 40 && s < 62 && k === 1) ||
    (s >= 144 && s < 186 && k === 1) ||
    (s >= 164 && s < 182) ||
    (s >= 278 && s < 300 && k === -1) ||
    (s >= 310 && s < 348 && k === 1) ||
    (s >= 352 && s < 374 && k === -1) ||
    (s >= 480 && s < 516 && k === -1) ||
    (s >= 708 && s < 752 && k === 1) ||
    (s >= 836 && s < 872 && k === 1) ||
    (s >= 1000 && s < 1068 && k === 1) ||
    (s >= 1196 && s < 1224) ||
    (s >= 1348 && s < 1406 && k === 1) ||
    (s >= 1692 && s < 1744) ||
    (s >= 1876 && s < 1908 && k === 1) ||
    (s >= 1970 && s < 2010 && k === 1) ||
    (s >= 2156 && s < 2192 && k === 1))
const palette = [0xf04d22, 0xffbf2d, 0xf4ebe1, 0x188397, 0x1373b9]
const portal = (s) => [78, 186, 322, 496, 734, 756, 1080, 1188, 1364, 1704, 1882, 1912, 2172].includes(s)

// A shared atlas for the course's temporary signage: the boards on the rails, which show
// 4 m of it, the boards over the checkpoints, flags and the finish.
function signs() {
  return paint(1024, 1024, (ctx, w) => {
    const strip = (y, bg, fg, word, size) => {
      ctx.fillStyle = bg
      ctx.fillRect(0, y, w, 256)
      ctx.textAlign = 'center'
      ctx.fillStyle = fg
      ctx.font = 'italic 900 ' + size + 'px Barlow, sans-serif'
      ctx.fillText(word, 512, y + 128 + size * 0.35)
    }
    // Over a checkpoint the letters are orange, because white signs of the game pass there.
    for (const [y, rim, ink, size] of [
      [0, 35, '#fff8e9', 350],
      [256, 0, '#ff541b', 320],
    ]) {
      ctx.fillStyle = '#181c1c'
      ctx.fillRect(0, y, w, 256)
      ctx.fillStyle = '#ff541b'
      for (const line of [rim, 247 - rim]) ctx.fillRect(0, y + line, w, 9)
      ctx.fillStyle = ink
      wordmark(ctx, 512 - size / 2, y + 128 - 0.185 * size, size)
    }
    strip(512, '#fff7e6', '#20282c', 'PORTO    /    DH', 116)
    strip(768, '#141a1c', '#fff7e6', 'FINISH', 177)
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++)
        if ((i + j) % 2 === 0) for (const x of [32, 832]) ctx.fillRect(x + j * 40, 816 + i * 40, 40, 40)
  })
}

function pavement(b, s, t, step) {
  const board = wood(s)
  const material = board ? b.pine : b.cobble
  const w = route(s).w,
    v = route(t).w
  const a = route(s),
    end = route(t)
  const bands = [-1, -0.89, -0.74, 0.74, 0.89, 1]
  const tint = board
    ? [0xaaa091, 0xcbc3bc, 0xfffffb, 0xfffffb, 0xc9c3ba, 0xada599]
    : [0x908d8b, 0xc2beb8, 0xeae7df, 0xeae7df, 0xc2beb8, 0x908d8b]
  const scale = board ? 2.35 : 2.74
  const cut = step ? a.y - end.y : 0
  for (let i = 0; i < bands.length - 1; i++) {
    const l = bands[i],
      r = bands[i + 1]
    const c = point(t, r * v, cut),
      d = point(t, l * v, cut)
    material.quad(
      point(s, l * w),
      point(s, r * w),
      c,
      d,
      river(s) && s > 2493 ? 0x827770 : smooth(tint[i], tint[i + 1]),
      (l + 1) * 0.5 * 1.3,
      s / scale,
      (r + 1) * 0.5 * 1.3,
      t / scale,
    )
    // The ramp at the start falls away from the sun, which only grazes it.
    if (s < 16) for (let n = 1; n <= 12; n++) material.rgb[material.rgb.length - n] *= 1.6
    if (step) b.stone.quad(point(t, l * v), point(t, r * v), c, d, 0x969288, l, 0, r, 0.09)
  }
  if (step) {
    const a = point(t, -v, cut + 0.004),
      d = point(t, v, cut + 0.004)
    b.light.quad(point(t - 0.04, -v, cut - 0.011), point(t - 0.04, v, cut - 0.011), d, a, 0xd1c5b0)
  }
  if (river(s) && s > 2493) {
    for (const k of [-1, 1]) {
      b.solid.quad(
        edge(s, k, -0.62, 0.019),
        edge(s, k, 0, 0.018),
        edge(t, k, 0, 0.018),
        edge(t, k, -0.62, 0.019),
        s % 2 === 0 ? dark : flame,
      )
    }
  }
  if (board) {
    for (const k of [-1, 1]) {
      b.light.quad(
        edge(s, k, -0.09, 0.012),
        edge(s, k, -0.015, 0.012),
        edge(t, k, -0.015, 0.012),
        edge(t, k, -0.09, 0.012),
        flame,
      )
    }
    if (s % 2 === 0 && s > 0 && !bridge(s) && (!river(s) || (s > 2418 && s < 2501))) {
      for (const k of [-1, 1]) {
        b.light.quad(
          point(s, k * 0.51, 0.021),
          point(s + 0.32, 0, 0.021),
          point(s + 0.48, 0, 0.021),
          point(s + 0.16, k * 0.51, 0.021),
          0xf8eed1,
        )
      }
    }
    for (const k of [-1, 1])
      b.pine.quad(
        edge(s, k, 0, -0.3),
        edge(t, k, 0, -0.3),
        edge(t, k),
        edge(s, k),
        0xb5a090,
        s / 3,
        0,
        t / 3,
        0.21,
      )
  }
}
function railing(b, s, k) {
  const a = edge(s, k),
    d = edge(s + 1, k)
  const high = s < 16 ? 1.04 : 0.91
  const type = s < 16 || plaza(s) || bridge(s) || river(s)
  const h = type ? 0.95 : 0.68
  const low = type ? -0.13 : -2.2
  if (!type) {
    b.stone.quad(lift(a, low), lift(d, low), lift(d, h), lift(a, h), 0xd4d2cb, s / 3.2, 0, (s + 1) / 3.2, 1)
    b.solid.quad(lift(a, h), lift(d, h), edge(s + 1, k, 0.35, h), edge(s, k, 0.35, h), ivory)
  }
  b.solid.rod(lift(a, high), lift(d, high), 0.035, iron)
  b.solid.rod(lift(a, low), lift(a, high), 0.029, iron)
  if (type) {
    for (let j = 1; j < 7; j++) {
      const p = mix(a, d, j / 7)
      b.solid.rod(p, lift(p, high), 0.009, iron)
    }
    if (river(s)) {
      if (s % 4 === 0) {
        b.glow.rod(lift(a, 0.24), lift(a, 0.93), 0.052, 0xff6616)
        if (s > 2494 && s < 2530) {
          b.solid.rod(a, lift(a, 4.8), 0.055, dark)
          const x = edge(s, k, 1.05)
          b.print.quad(lift(a, 1.2), lift(a, 4.8), lift(x, 4.8), lift(x, 1.2), 0xffffff, 0, 0.254, 1, 0.496)
        }
      }
      return
    }
    if (bridge(s)) return
    const outside = -k
    const u = ((s % 4) + 4) % 4
    const [v0, v1] = s < 16 || s % 8 < 4 ? [0.784, 0.966] : [0.254, 0.496]
    const p = edge(s, k, -0.042, 0.12),
      q = edge(s + 1, k, -0.042, 0.12)
    // On an upright start screen the names of the modes stand in front of the left wall of the
    // chute. Wherever the camera drifts, only its first two boards come behind them: no letters.
    const plain = k === -1 && s < 8
    const left = plain ? 0 : outside === 1 ? u / 4 : 1 - u / 4
    b.print.quad(
      p,
      q,
      lift(q, 0.73),
      lift(p, 0.73),
      0xffffff,
      left,
      v0,
      left + outside * 0.25,
      v1,
    )
  } else {
    b.solid.rod(lift(a, 0.8), lift(d, 0.8), 0.017, iron)
  }
}
function retaining(b, s, k) {
  const h = k === 1 ? 2.84 : 2.16
  const a = edge(s, k),
    d = edge(s + 1, k)
  const plaster =
    (k === 1 && s >= 16 && s < 40) ||
    (k === -1 && s >= 144 && s < 164) ||
    (k === 1 && s > 1180 && s < 1244) ||
    (s >= 40 && s < 62) ||
    (s >= 164 && s < 182) ||
    (s >= 352 && s < 374) ||
    (s >= 836 && s < 1068) ||
    (s >= 1876 && s < 1908)
  const mat = plaster ? b.plaster : b.stone
  const white = 0xfff9ed
  mat.quad(
    lift(a, -0.2),
    lift(d, -0.2),
    lift(d, h),
    lift(a, h),
    [0x86817c, 0x86817c, white, white],
    s / 3,
    0,
    (s + 1) / 3,
    1,
  )
  b.solid.quad(lift(a, h), lift(d, h), edge(s + 1, k, 0.3, h), edge(s, k, 0.3, h), ivory)
  b.solid.quad(
    edge(s, k, -0.035, h - 0.12),
    edge(s + 1, k, -0.035, h - 0.12),
    edge(s + 1, k, -0.035, h),
    edge(s, k, -0.035, h),
    0xa49781,
  )
  if (plaster) {
    // Small blue and white ceramic squares along the plaster walls.
    b.tile.quad(
      edge(s, k, -0.015, 0.87),
      edge(s + 1, k, -0.015, 0.87),
      edge(s + 1, k, -0.015, 1.06),
      edge(s, k, -0.015, 1.06),
      ivory,
      0,
      0,
      5,
      1,
    )
  }
  if (plaster)
    b.stone.quad(
      lift(a, -0.075),
      lift(d, -0.075),
      edge(s + 1, k, -0.022, 0.32),
      edge(s, k, -0.022, 0.32),
      0xbfbab5,
      s / 2,
      0,
      (s + 1) / 2,
      0.24,
    )
}
function house(b, s, t, k, offset, height, index, random) {
  // Keep the facades vertical while their foundations step down with the hill.
  const gap = gapAt(s)
  const base = gap && gap.gap > 15 ? route(gap.lip + gap.gap).y - 12.5 : route(t).y - 0.29
  const a = edge(s, k, offset),
    d = edge(t, k, offset)
  const pos = (u, h, dx = 0) => {
    const p = mix(a, d, u),
      angle = route(s + (t - s) * u).a
    return [p[0] + k * dx * Math.cos(angle), base + h, p[2] + k * dx * Math.sin(angle)]
  }
  const tone = [0xfff7ec, 0xeeeef1, 0xe5d5c1, 0xe8ece9][Math.floor(random() * 4)]
  const left = 0.002 + index * 0.25
  b.house.quad(pos(0, 0), pos(1, 0), pos(1, height), pos(0, height), tone, left, 0.002, left + 0.246, 0.998)
  for (const u of [0, 1]) {
    // Keep neighbouring buildings from leaving gaps on the outside of curves.
    const start = pos(u, 0),
      end = pos(u, 0, 5)
    if (offset > 1 || (u === 0 && s % 8 === 0)) {
      const side = 0.002 + ((index + 1) % 4) * 0.25
      b.house.quad(start, end, lift(end, height), lift(start, height), tone, side, 0.002, side + 0.246, 0.998)
    } else
      b.plaster.quad(
        start,
        end,
        lift(end, height),
        lift(start, height),
        index === 2 ? 0xf3b5a2 : 0xeee8d1,
        0,
        0,
        1.4,
        3,
      )
  }
  const ledge = (h, depth, thickness, c) => {
    b.solid.quad(pos(0, h, -depth), pos(1, h, -depth), pos(1, h, 0), pos(0, h, 0), c)
    b.solid.quad(
      pos(0, h, -depth),
      pos(1, h, -depth),
      pos(1, h + thickness, -depth),
      pos(0, h + thickness, -depth),
      c,
    )
  }
  ledge(height - 0.15, 0.32, 0.16, 0xc8b9a1)
  ledge(height * 0.31, 0.115, 0.095, ivory)
  b.solid.rod(pos(0.032, 0, -0.06), pos(0.032, height, -0.06), 0.04, 0x61584a)
  if (offset < 1 && s % 3 !== 1) {
    const mount = 3.26 + (a[1] - d[1]) * 0.77
    const lamp = pos(0.23, mount, -0.46)
    b.solid.rod(lamp, pos(0.23, mount), 0.028, iron)
    b.solid.rod(lamp, lift(lamp, -0.32), 0.105, ivory, 0.073)
    b.solid.rod(lamp, lift(lamp, 0.116), 0.174, dark, 0.048)
    b.solid.rod(lift(lamp, -0.32), lift(lamp, -0.39), 0.108, dark, 0.029)
  }
  if (index === 1 || index === 3) {
    const h = height * 0.52
    ledge(h, 0.4, 0.075, 0xc5b9a4)
    b.solid.rod(pos(0, h + 0.76, -0.4), pos(1, h + 0.76, -0.4), 0.027, dark)
    for (let i = 0; i <= 22; i++) b.solid.rod(pos(i / 22, h, -0.4), pos(i / 22, h + 0.76, -0.4), 0.014, dark)
  }
  if (index !== 1 && offset > 1) {
    const sill = height * 0.58
    for (const u of [0, 1]) {
      const p = pos(u, sill, 1.4),
        q = pos(u, sill, 3.5)
      b.tile.quad(p, q, lift(q, 1.7), lift(p, 1.7), ivory, 0, 0, 9, 7)
    }
  }
  // Seen from above as well: tiles, gables in the colour of the house, and a back.
  const ridge = height + 1.43
  const clay = roofPaint(s * 2 + k, 1.05)
  const wash = [0xeab04a, 0xe9e4da, 0xcf7a62, 0xefe4cd][index]
  slope(b.roof, pos(0, height, -0.3), pos(1, height, -0.3), pos(1, ridge, 2.6), pos(0, ridge, 2.6), clay, s)
  slope(b.roof, pos(1, height, 5.5), pos(0, height, 5.5), pos(0, ridge, 2.6), pos(1, ridge, 2.6), clay, s + 1)
  b.solid.quad(pos(1, 0, 5), pos(0, 0, 5), pos(0, height, 5), pos(1, height, 5), wash)
  for (const u of [0, 1]) {
    b.solid.quad(pos(u, height, 0), pos(u, height, 5.2), pos(u, ridge, 2.6), pos(u, ridge, 2.6), wash)
    for (const far of [-0.3, 5.5]) b.solid.rod(pos(u, height, far), pos(u, ridge, 2.6), 0.075, 0xb9694a)
    // A small window under the roof.
    for (const [out, half, low, top, tone] of [
      [0.02, 0.42, 0.16, 0.95, 0xd8ccb4],
      [0.04, 0.3, 0.26, 0.85, 0x39424a],
    ]) {
      const v = u ? 1 + out / 4 : -out / 4
      const p = (y, z) => pos(v, height + y, 2.6 + z)
      b.solid.quad(p(low, -half), p(low, half), p(top, half), p(top, -half), tone)
    }
  }
  b.solid.rod(pos(0, ridge, 2.6), pos(1, ridge, 2.6), 0.12, 0xa9573a)
  const chimney = pos(0.7, ridge - 0.2, 2.98)
  b.solid.box(...chimney, 0.57, 1.5, 0.57, ivory)
  b.solid.box(...lift(chimney, 0.81), 0.71, 0.1, 0.71, ivory)
  b.solid.box(...lift(chimney, 1), 0.46, 0.28, 0.46, 0xa64a29)
}
function festival(b, s) {
  const left = edge(s, -1, 0.55, 4.13),
    right = edge(s + 0.5, 1, 0.55, 4.24)
  const rope = (f) => lift(mix(left, right, f), -0.8 * Math.sin(f * Math.PI))
  for (let j = 0; j < 16; j++) {
    const a = rope(j / 16),
      d = rope((j + 1) / 16)
    b.solid.rod(a, d, 0.008, dark)
    const tip = lift(mix(a, d, 0.48), -0.36)
    tip[2] -= 0.09 * Math.sin(j + 1)
    b.solid.quad(mix(a, d, 0.06), mix(a, d, 0.94), tip, tip, palette[(s + j) % 5])
  }
}
function arch(b, s) {
  const w = route(s).w
  const onArc = (t, d) => point(s + d, Math.cos(t) * w, 2.18 + 1.32 * Math.sin(t))
  for (let j = 0; j < 20; j++) {
    const a = (Math.PI * j) / 20,
      c = (Math.PI * (j + 1)) / 20
    const x = onArc(a, 0),
      y = onArc(c, 0)
    const roof = route(s).y + 7.65
    b.stone.quad(
      x,
      y,
      [y[0], roof, y[2]],
      [x[0], roof, x[2]],
      ivory,
      j * 0.096,
      x[1] / 2.5,
      (j + 1) * 0.096,
      roof / 2.5,
    )
    b.stone.quad(x, y, onArc(c, 2.25), onArc(a, 2.25), 0xbeb7a9, j * 0.1, 0, j * 0.1 + 0.1, 1)
    b.solid.quad(lift(x, 0.18), lift(y, 0.18), y, x, 0xcdc1ae)
  }
}
function roadside(b, s, k) {
  // Extend the cobbles under the stepped foundations. The elevated start
  // ramp has a separate terrace underneath, visible through its railings.
  const rise = s < 16 ? -2.15 : -0.046
  const outer = s < 16 ? 9 : openView(s, k) ? 0.3 : 3.1
  b.cobble.quad(
    edge(s, k, -0.16, rise),
    edge(s, k, outer, rise),
    edge(s + 1, k, outer, rise),
    edge(s + 1, k, -0.16, rise),
    0xa8a29b,
    0,
    s / 3,
    outer / 3,
    (s + 1) / 3,
  )
  if (s < 16) {
    b.stone.quad(
      edge(s, k, 0, rise),
      edge(s + 1, k, 0, rise),
      edge(s + 1, k, 0, -0.28),
      edge(s, k, 0, -0.28),
      0xaca7a1,
      s / 3,
      0,
      (s + 1) / 3,
      0.68,
    )
    for (const offset of [0, 1.3]) b.solid.rod(edge(s, k, offset, rise), edge(s, k, 0, -0.26), 0.092, dark)
  }
}
function spectators(b, s, k, random) {
  const offset = 0.95 + random() * 0.55
  const width = 1.9 + random() * 1.1
  const a = edge(s, k, offset),
    d = edge(s + width, k, offset + 0.16)
  const u = random() * 0.5,
    v = u + width * 0.159
  const reverse = random() < 0.5
  const h = 1.88 + random() * 0.24
  const tone = random() < 0.5 ? 0xe8ded2 : 0xd4d4de
  b.people.quad(a, d, lift(d, h), lift(a, h), tone, reverse ? v : u, 0, reverse ? u : v, 1)
  // No flag where the rider comes to a stop. It would hide half of the square.
  if ((s + 3 * k) % 12 !== 0 || s > finishLine + 30) return
  const post = edge(s, k, 0.37)
  const top = lift(post, 4.37)
  const tip = edge(s, k, 1.16, 4.37)
  b.solid.rod(post, top, 0.035, dark)
  b.solid.rod(top, tip, 0.023, dark)
  const [a1, a2] = k < 0 ? [top, tip] : [tip, top]
  b.print.quad(lift(a1, -3.1), a1, a2, lift(a2, -3.1), 0xffffff, 0, 0.254, 1, 0.496)
}
function steelwork(b, s) {
  const primary = s < 1000 ? 0x873d29 : s < 2100 ? 0x274455 : 0x69442e
  const h = 5.3
  for (const k of [-1, 1]) {
    const beam = (d, y) => edge(s + d, k, 0.22, y)
    b.solid.rod(beam(0, 0), beam(0, h), 0.145, primary)
    b.solid.rod(beam(0, 0), beam(0, 1.27), 0.16, dark)
    b.solid.rod(beam(0, 1.27), beam(0, 1.58), 0.16, 0xea7731)
    if (bridge(s + 4)) {
      b.solid.rod(beam(0, h), beam(4, h), 0.137, primary)
      b.solid.rod(beam(0, s % 8 ? h : 0), beam(4, s % 8 ? 0 : h), 0.088, primary)
      b.solid.rod(beam(0, 0.31), beam(4, 0.31), 0.065, primary)
    }
    b.solid.rod(beam(0, h - 1.38), point(s, k * 1.34, h), 0.1, primary)
  }
  b.solid.rod(edge(s, -1, 0.22, h), edge(s, 1, 0.22, h), 0.144, primary)
}
function vault(b, s) {
  // Continuous masonry vault with dark ribs, lit pockets and amber guide strips.
  const arc = (t, i) => {
    const a = (i * Math.PI) / 10
    return point(t, route(t).w * Math.cos(a), 1.7 + 2.25 * Math.sin(a))
  }
  for (const k of [-1, 1]) {
    const p = edge(s, k),
      q = edge(s + 1, k)
    b.stone.quad(
      lift(p, -0.09),
      lift(q, -0.09),
      lift(q, 1.7),
      lift(p, 1.7),
      0x888480,
      s / 3,
      0,
      (s + 1) / 3,
      0.56,
    )
    b.solid.rod(lift(p, 0.65), lift(q, 0.65), 0.056, iron)
    b.glow.quad(
      edge(s, k, -0.025, 0.31),
      edge(s + 1, k, -0.025, 0.31),
      edge(s + 1, k, -0.025, 0.356),
      edge(s, k, -0.025, 0.356),
      0xe5a65b,
    )
    if (s % 8 === 0) {
      b.solid.rod(p, lift(p, 1.7), 0.104, iron)
      b.glow.rod(edge(s, k, -0.114, 1.17), edge(s, k, -0.114, 1.7), 0.055, 0xffd491)
    }
  }
  for (let i = 0; i < 10; i++) {
    const a = arc(s, i),
      q = arc(s, i + 1)
    b.stone.quad(
      a,
      q,
      arc(s + 1, i + 1),
      arc(s + 1, i),
      0x656566,
      i * 0.25,
      s / 3,
      (i + 1) * 0.25,
      (s + 1) / 3,
    )
    if (s % 8 === 0) b.solid.rod(a, q, 0.1, iron)
  }
  if (s % 8 === 0) {
    b.solid.rod(point(s, -0.88, 3.61), point(s, 0.88, 3.61), 0.13, dark)
    b.glow.rod(point(s, -0.7, 3.53), point(s, 0.7, 3.53), 0.08, 0xffeed0)
  }
}
function canopy(b, s, k) {
  for (let i = 0; i < 10; i++) {
    const a = s + i * 0.4,
      d = a + 0.4
    const c = i % 2 ? ivory : palette[Math.floor(s / 4) % 5]
    const p = edge(a, k, 2.46, 2.82),
      q = edge(d, k, 2.46, 2.82)
    b.solid.quad(p, q, edge(d, k, 5.95, 3.72), edge(a, k, 5.95, 3.72), c)
    b.solid.quad(p, q, lift(q, -0.23), lift(p, -0.23), c)
  }
  b.solid.rod(edge(s, k, 2.46), edge(s, k, 2.46, 2.85), 0.037, dark)
}

// Whether a material casts and receives shadows.
const shading = (name) => [
  !['cobble', 'light', 'print', 'puddle'].includes(name),
  !['tree', 'people', 'puddle'].includes(name),
]
function section(scene, materials, start, random) {
  const group = new T.Group()
  scene.add(group)
  const b = {}
  for (const name of Object.keys(materials)) b[name] = new Kit()
  for (let s = start; s < start + 40; s++) {
    const step = stair(s),
      jump = gapAt(s)
    if (!jump) {
      const n = step ? 3 : wood(s) ? 4 : 2
      for (let j = 0; j < n; j++) pavement(b, s + j / n, s + (j + 1) / n, step)
    }
    if (tunnel(s)) {
      vault(b, s)
      if (portal(s)) arch(b, s)
      continue
    }
    if (bridge(s) && s % 4 === 0) steelwork(b, s)
    if (river(s)) {
      if (!jump)
        for (const k of [-1, 1]) {
          railing(b, s, k)
          if (s % 6 === 0) {
            const base = edge(s, k, 0.13)
            b.solid.rod(base, lift(base, route(finishLine).y - base[1] - 6), 0.16, iron)
            b.solid.rod(lift(base, -7), point(s, 0, -0.4), 0.12, dark)
          }
        }
      if (!gates.includes(s)) continue
    }
    if (plaza(s)) {
      const lower = jump ? route(jump.lip + jump.gap).y - (jump.gap > 15 ? 12 : 3.4) : undefined
      for (const k of [-1, 1]) {
        const at = (t, x) => {
          const q = edge(t, k, x, -0.045)
          if (jump) q[1] = lower
          return q
        }
        const inner = (t) => at(t, jump ? -route(t).w : -0.08)
        b.cobble.quad(inner(s), at(s, 8), at(s + 1, 8), inner(s + 1), 0xb5b2ad, 0, s / 3, 2.4, (s + 1) / 3)
        if (jump) {
          for (const t of [s, s + 1]) {
            if (t !== jump.lip && t !== jump.lip + jump.gap) continue
            const h = route(t).y - lower
            b.stone.quad(inner(t), at(t, 8), lift(at(t, 8), h), lift(inner(t), h), 0xc8c1b7, 0, 0, 3.5, h / 3)
          }
        }
        if (!jump)
          b.stone.quad(
            edge(s, k, 0, -4),
            edge(s + 1, k, 0, -4),
            edge(s + 1, k),
            edge(s, k),
            0x999999,
            s / 3,
            0,
            (s + 1) / 3,
            1,
          )
      }
    }
    if (!river(s))
      for (const k of [-1, 1]) {
        if (!plaza(s) && !bridge(s)) roadside(b, s, k)
        if (!jump) {
          if (plaza(s) || openView(s, k)) railing(b, s, k)
          if (wall(s, k)) retaining(b, s, k)
          if (step && !openView(s, k) && !wall(s, k)) {
            b.solid.rod(edge(s, k, 0.031, 0.83), edge(s + 1, k, 0.031, 0.83), 0.031, iron)
            b.solid.rod(edge(s, k, 0.031, 0.83), edge(s, k, 0.031), 0.021, iron)
          }
        }
        if (plaza(s) && !jump && s % 3 === 0 && !gapAt(s + 2) && plaza(s + 2)) {
          spectators(b, s, k, random)
        }
        if (s % 4 === 0 && !bridge(s)) {
          if (plaza(s) && !openView(s, k) && !jump && s >= 880 && s < 1510 && plaza(s + 3) && !gapAt(s + 3))
            canopy(b, s, k)
          const high = plaza(s) ? 5.85 : wall(s, k) ? 0.55 : 0.16
          const t = s + 4
          if (jump && jump.gap > 15) {
            house(b, s, t, k, 5.3, 14 + random() * 3, Math.floor(random() * 4), random)
          } else if (!openView(s, k)) {
            const [x, , z] = edge(s + 2, k, high + 2.6)
            // The first houses stay low, so that one looks over them from the start.
            const most = s < 48 ? lookout(x, z) - route(t).y : Infinity
            house(b, s, t, k, high, Math.min(8.55 + random() * 4.6, most), Math.floor(random() * 4), random)
          }
          if (s > 15 && !jump && (wall(s, k) || plaza(s) || openView(s, k)) && s % 12 === 0 && !gapAt(s + 2)) {
            const tree = edge(s, k, plaza(s) || s === 0 ? 4.7 : 2.5, openView(s, k) ? -4.5 : 0)
            const size = 5.5 + random() * 5
            // In the opening picture the edge of a sheet would be a green line in the gate.
            for (const angle of s < 48 ? [0.75, 2.4] : [0.32, 1.8]) {
              const r = size * 0.33
              const left = tree.map((v, i) => v + [-r * Math.cos(angle), 0, -r * Math.sin(angle)][i])
              const right = mix(left, tree, 2)
              b.tree.quad(left, right, lift(right, size), lift(left, size))
            }
          }
        }
      }
    if (!jump && ((s >= 12 && s % 16 === 0 && !wood(s)) || s === 7 || s === 13)) festival(b, s)
    if (portal(s)) arch(b, s)
    if (gates.includes(s) || s === finishLine) {
      for (const k of [-1, 1]) {
        b.solid.rod(edge(s, k, 0.13), edge(s, k, 0.13, 3.93), 0.075, dark)
        b.solid.rod(edge(s, k, 0.13), edge(s, k, 0.13, 1.54), 0.132, flame)
      }
      // The word at the finish fills its board. Over a checkpoint the strip is as long as it
      // is high, and a wider lane shows more of it.
      const [half, v] = s === finishLine ? [0.5, 0] : [0.269 * route(s).w, 0.5]
      b.print.quad(
        edge(s, -1, 0, 3.02),
        edge(s, 1, 0, 3.02),
        edge(s, 1, 0, 3.92),
        edge(s, -1, 0, 3.92),
        0xffffff,
        0.5 - half,
        v + 0.004,
        0.5 + half,
        v + 0.246,
      )
      const cols = 20
      for (let j = 0; j < cols; j++)
        for (let n = 0; n < 2; n++) {
          const cell = (i, m) => edge(s + 0.25 * m, 1, 2 * route(s).w * (i / cols - 1), 0.024)
          b.light.quad(
            cell(j, n),
            cell(j + 1, n),
            cell(j + 1, n + 1),
            cell(j, n + 1),
            (j + n) % 2 ? ivory : dark,
          )
        }
    }
  }
  layPuddles(b.puddle, start, porto)
  for (const [name, material] of Object.entries(materials)) {
    b[name].mesh(material, group, ...shading(name))
  }
  return group
}

export async function oldtown(scene, pause) {
  const loader = new T.TextureLoader()
  const load = async (url) => {
    const map = await loader.loadAsync(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  const [bay, facade, atlas, crowd, foliage] = await Promise.all(
    [port, houses, stone, people, tree].map(load),
  )
  const lit = (map = null) => new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map })
  const cutout = (map) =>
    new T.MeshBasicMaterial({ side: T.DoubleSide, map, vertexColors: true, alphaTest: 0.52 })
  function tile(x, y) {
    const img = atlas.image,
      sz = img.width / 2
    const map = paint(640, 640, (c) =>
      c.drawImage(img, x * sz + 3, y * sz + 3, sz - 6, sz - 6, 0, 0, 640, 640),
    )
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping
    return lit(map)
  }
  const azulejo = paint(128, 128, (c) => {
    c.fillStyle = '#163c78'
    c.fillRect(0, 0, 128, 128)
    c.fillStyle = '#fbf4d9'
    c.fillRect(4, 4, 120, 120)
    c.translate(64, 64)
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2)
      c.fillStyle = '#2c65a2'
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(-35, -36, 2, -62, 0, -57)
      c.bezierCurveTo(18, -42, 31, -29, 0, 0)
      c.fill()
      c.fillStyle = '#183877'
      c.fillRect(28, 28, 22, 22)
    }
    c.fillStyle = '#ffa025'
    c.fillRect(-11, -11, 22, 22)
  })
  azulejo.wrapS = azulejo.wrapT = T.RepeatWrapping
  const banners = signs()
  const mats = {
    glow: glows(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })),
    solid: lit(),
    tile: lit(azulejo),
    light: lit(),
    cobble: tile(0, 0),
    stone: tile(1, 0),
    plaster: tile(0, 1),
    pine: tile(1, 1),
    house: lit(facade),
    tree: cutout(foliage),
    people: cutout(crowd),
    print: lit(banners),
    puddle: puddleMaterial(),
  }
  // Surface relief comes from the same texels as the paving and granite.
  for (const [key, relief] of [
    ['cobble', 0.034],
    ['stone', 0.043],
    ['pine', 0.009],
  ]) {
    const { map } = mats[key]
    mats[key].dispose()
    mats[key] = new T.MeshPhongMaterial({
      map,
      bumpMap: map,
      bumpScale: relief,
      vertexColors: true,
      side: T.DoubleSide,
      specular: 0x282425,
      shininess: 18,
    })
  }
  atlas.dispose()
  mats.roof = roofing()
  await pause(true)
  pause.at(0.3)
  const outlook = await vista(scene, mats, pause)
  const sky = new Batch()
  for (let j = 0; j < 160; j++) {
    const at = (u, height) => [
      260 * Math.sin((u - 0.5) * 5.38 + 0.06),
      height,
      -260 * Math.cos((u - 0.5) * 5.38 + 0.06),
    ]
    const u = j / 160,
      v = (j + 1) / 160
    sky.quad(at(u, 213), at(v, 213), [0, 360, 0], [0, 360, 0], 0xffffff, u, 1, v, 1)
    sky.quad(at(u, -261), at(v, -261), [0, -360, 0], [0, -360, 0], 0xada592, u, 0, v, 0)
    sky.quad(at(u, -261), at(v, -261), at(v, 213), at(u, 213), 0xffffff, u, 0, v, 1)
  }
  const horizon = sky.mesh(heaven(bay), scene, false, false)
  horizon.renderOrder = -100
  // Keep a rolling window of blocks. Scenery is seeded by distance so that
  // a recovery recreates exactly the same buildings without keeping the entire course in memory.
  const sections = new Map()
  // Build the riverfront while the course loads and draw all of it once, together
  // with a speck of every material. Otherwise the first tunnel lamp or the first
  // look at the river would stop the ride to compile its shader.
  const valley = estuary(scene, mats)
  square(valley, mats)
  const specks = new T.Group()
  scene.add(specks)
  for (const [name, material] of Object.entries(mats)) {
    const speck = new Batch()
    speck.quad(point(1, 0, -3), point(1, 0.01, -3), point(1.01, 0.01, -3), point(1.01, 0, -3))
    speck.mesh(material, specks, ...shading(name))
  }
  const banks = []
  for (const group of [valley, specks]) group.traverse((mesh) => mesh.isMesh && banks.push(mesh))
  let primed = false
  // Another quality has shaders of its own, so everything is drawn once again.
  scene.userData.prime = () => (primed = false)
  const noon = new T.Color(0xfafaff)
  const evening = new T.Color(0xffb293)
  let shadowMap = null
  const update = (camera, distance, { dusk }, clock) => {
    horizon.material.color.copy(noon).lerp(evening, dusk)
    mats.people.color.copy(horizon.material.color)
    mats.tree.color.copy(horizon.material.color)
    for (const mesh of banks) mesh.frustumCulled = primed
    valley.visible = !primed || distance > 2280
    specks.visible = !primed
    outlook(distance, clock, shadowMap?.enabled ?? true, !primed)
    primed = true
    daylight(scene.parent, camera, distance, horizon)
    const first = Math.max(0, Math.floor((distance - 22) / 40) * 40)
    const last = Math.min(finishLine, Math.floor((distance + 192) / 40) * 40)
    for (const [s, group] of sections) {
      if (s >= first && s <= last) continue
      scene.remove(group)
      for (const mesh of group.children) {
        mesh.geometry.dispose()
        mesh.dispose()
      }
      sections.delete(s)
    }
    for (let s = first; s <= last; s += 40) {
      if (!sections.has(s)) {
        let seed = 19339 + 7919 * s
        const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
        sections.set(s, section(scene, mats, s, random))
      }
      sections.get(s).visible = s <= distance + (distance > 2320 ? 188 : 151)
    }
  }
  // The puddles look up the horizon for whatever lies outside the frame.
  return {
    update,
    fog,
    reach: [0.08, 14000],
    sky: { map: bay, tint: horizon.material.color },
    letters: lettering(),
    prepare: (renderer) => void (shadowMap = renderer.shadowMap),
  }
}
