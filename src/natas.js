import * as T from 'three/webgpu'
import {
  attribute,
  dot,
  materialColor,
  materialEmissive,
  max,
  min,
  mix,
  normalView,
  normalize,
  positionView,
  pow,
  uniform,
  vec3,
} from 'three/tsl'
import { paint } from './geometry.js'
import { glows } from './rush.js'

// The treats on the courses, larger than on a real plate so they read at speed:
// pastéis de nata in Portugal, doughnuts in New York, dango in 京都. They share one
// picture and one material, so no shader has to be built when the place changes.
const TAU = Math.PI * 2
const rows = 3
// Uneven waves: how often around, how much, and where they begin. Equal teeth
// would turn the pastry into a cog.
const wavy =
  (...waves) =>
  (a, shift = 0) =>
    waves.reduce((sum, [n, size, from]) => sum + size * Math.sin(a * n + from + shift), 0)

// Builds a shape from skins. A skin is a grid of points around and along;
// `at(a, t)` with both from 0 to 1 gives position, place on its row of the
// picture, and how wet it looks.
function shape(row, ...skins) {
  const pos = [],
    map = [],
    gloss = [],
    index = [],
    seams = []
  for (const [around, along, at] of skins) {
    for (let j = 0; j <= along; j++) {
      const start = pos.length / 3
      seams.push([start, start + around])
      for (let i = 0; i <= around; i++) {
        const [x, y, z, u, v, wet = 0] = at(i / around, j / along)
        pos.push(x, y, z)
        map.push(u, (rows - 1 - row + v) / rows)
        gloss.push(wet)
        const k = start + i,
          next = k + around + 1
        if (i < around && j < along) index.push(k, next, k + 1, k + 1, next, next + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(map, 2))
  g.setAttribute('gloss', new T.Float32BufferAttribute(gloss, 1))
  g.setIndex(index)
  g.computeVertexNormals()
  // The first and the last column are the same line.
  const n = g.attributes.normal,
    a = new T.Vector3(),
    b = new T.Vector3()
  for (const [i, j] of seams) {
    a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, j)).normalize()
    n.setXYZ(i, a.x, a.y, a.z)
    n.setXYZ(j, a.x, a.y, a.z)
  }
  return g
}

// Pastel de nata -------------------------------------------------------------
// A cup of thin pastry around flat, glossy custard with a few burnt patches.
const brim = 0.14,
  custard = 0.108
const ripple = wavy([3, 0.016, 0.4], [5, 0.02, 2.2], [8, 0.014, 4.1], [13, 0.007, 1.3])
// Burnt patches: place and size as parts of the custard, then their shape. Some
// run into each other.
const burns = [
  [-0.36, -0.34, 0.23, 1],
  [-0.14, -0.47, 0.15, 3.7],
  [-0.56, -0.14, 0.09, 5],
  [0.43, -0.12, 0.2, 2.4],
  [0.54, 0.13, 0.12, 0.9],
  [-0.08, 0.45, 0.22, 4.4],
  [0.17, 0.57, 0.14, 2.2],
  [-0.62, 0.3, 0.11, 3.1],
  [0.3, -0.66, 0.1, 0.3],
  [0.05, 0.03, 0.08, 2],
]
// The tart from above on the left half of its row, its wall on the right.
function paintTart(c, w, h) {
  const half = h / 2,
    edge = (custard / brim) * half
  const wall = c.createLinearGradient(0, 0, 0, h)
  wall.addColorStop(0, '#efc478')
  wall.addColorStop(0.55, '#d69a4c')
  wall.addColorStop(1, '#9a5a24')
  c.fillStyle = wall
  c.fillRect(half * 2, 0, w, h)
  c.fillStyle = '#eabb6c'
  c.fillRect(0, 0, half * 2, h)
  // Sheets of pastry show as fine lines, on the wall and along the brim.
  const leaf = (i) => (i % 2 ? 'rgba(255, 228, 166, 0.7)' : 'rgba(158, 88, 30, 0.5)')
  for (let i = 0; i < 12; i++) {
    c.strokeStyle = leaf(i)
    c.lineWidth = 2.5 + (i % 3) * 1.5
    c.beginPath()
    for (let x = half * 2; x <= w; x += 8)
      c.lineTo(x, 14 + i * 20 + 7 * Math.sin(x * 0.045 + i * 1.9) + 4 * Math.sin(x * 0.11 + i))
    c.stroke()
    const from = i * 2.4
    c.beginPath()
    for (let a = 0; a < 2.6; a += 0.1) {
      const r = edge + 5 + ((i * 7) % 24) + 2.5 * Math.sin(a * 5 + i)
      c.lineTo(half + Math.cos(from + a) * r, half + Math.sin(from + a) * r)
    }
    c.stroke()
  }
  const glaze = c.createRadialGradient(half, half, 0, half, half, edge)
  glaze.addColorStop(0, '#ffd566')
  glaze.addColorStop(0.75, '#ffc243')
  glaze.addColorStop(1, '#e58f1e')
  c.fillStyle = glaze
  c.strokeStyle = 'rgba(140, 78, 24, 0.7)'
  c.lineWidth = 4
  c.beginPath()
  c.arc(half, half, edge, 0, 7)
  c.fill()
  c.stroke()
  // Dark in the middle, then caramel that melts into the yellow.
  for (const [grow, tint, soft, blur] of [
    [0.96, '#96501a', 'rgba(204, 112, 24, 0.95)', 14],
    [0.7, '#4a200a', '#4a200a', 9],
  ])
    for (const [x, y, size, form] of burns) {
      c.fillStyle = tint
      c.shadowColor = soft
      c.shadowBlur = blur
      c.beginPath()
      for (let a = 0; a < 6.28; a += 0.15) {
        const uneven =
          0.2 * Math.sin(2 * a + form) + 0.13 * Math.sin(3 * a + 2.3 * form) + 0.1 * Math.sin(5 * a + 4 * form)
        const r = size * grow * (1 + uneven)
        c.lineTo(half + (x + Math.cos(a) * r) * edge, half + (y + Math.sin(a) * r) * edge)
      }
      c.fill()
    }
}
function tart() {
  // Radius, height, how far the pastry waves, and for the wall the height on its
  // picture. The brim comes twice, as the end of the wall and the start of the top.
  const rings = [
    [0, -0.055, 0, 0],
    [0.086, -0.055, 0, 0.08],
    [0.103, -0.018, 0.4, 0.42],
    [0.121, 0.022, 0.8, 0.74],
    [0.135, 0.048, 1, 1],
    [0.135, 0.048, 1],
    [0.137, 0.054, 1],
    [0.129, 0.057, 0.9],
    [0.118, 0.047, 0.5],
    [0.11, 0.034, 0.1],
    [0.1, 0.036, 0],
    [0.06, 0.042, 0],
    [0, 0.045, 0],
  ]
  const last = rings.length - 1
  return shape(0, [
    48,
    last,
    (turn, t) => {
      const [radius, height, sway, wall] = rings[Math.round(t * last)]
      const a = turn * TAU,
        r = radius * (1 + sway * ripple(a))
      // The picture of the wall runs halfway around and back again, without a seam.
      const [u, v] =
        wall === undefined
          ? [0.25 + (Math.cos(a) * radius) / brim / 4, 0.5 + (Math.sin(a) * radius) / brim / 2]
          : [0.51 + 0.48 * Math.abs(1 - 2 * turn), wall]
      const wet = wall === undefined && radius < 0.105 ? 1 : 0
      return [Math.cos(a) * r, height + 0.1 * sway * ripple(a, 2), Math.sin(a) * r, u, v, wet]
    },
  ])
}

// Doughnut -------------------------------------------------------------------
// Risen dough with the pale line around its middle, pink icing that has run down
// a little further here and there, and sprinkles.
const iced = 0.4
const bulge = wavy([2, 0.035, 1.9], [3, 0.03, 0.7], [5, 0.018, 3.1])
const run = wavy([3, 0.12, 0.2], [5, 0.13, 2.6], [8, 0.07, 1.1])
const sprinkles = ['#ffffff', '#ffe65e', '#77d8f0', '#ffffff', '#8be3a4', '#c2347f']
function paintDoughnut(c, w, h) {
  const crust = h * iced
  // Dough at the bottom of the row: top of the ring, hole, underside, outside, top.
  const dough = c.createLinearGradient(0, h, 0, h - crust)
  for (const [at, tint] of [
    [0, '#b9702c'],
    [0.2, '#d9984e'],
    [0.32, '#c27a34'],
    [0.5, '#a35c22'],
    [0.64, '#c17a34'],
    [0.71, '#f2d29a'],
    [0.79, '#f0cc90'],
    [0.86, '#cd8a41'],
    [1, '#b9702c'],
  ])
    dough.addColorStop(at, tint)
  c.fillStyle = dough
  c.fillRect(0, h - crust, w, crust)
  for (let i = 0; i < 260; i++) {
    c.fillStyle = i % 2 ? 'rgba(255, 226, 170, 0.16)' : 'rgba(110, 56, 14, 0.13)'
    c.beginPath()
    c.ellipse((i * 197.3) % w, h - ((i * 61.7) % crust), 3 + (i % 5) * 2, 1.5 + (i % 3), 0, 0, 7)
    c.fill()
  }
  // The icing is thickest and lightest on top of the ring.
  const deep = h - crust
  const icing = c.createLinearGradient(0, 0, 0, deep)
  icing.addColorStop(0, '#e2588f')
  icing.addColorStop(0.16, '#f77fb0')
  icing.addColorStop(0.5, '#ff9ec5')
  icing.addColorStop(0.84, '#f77fb0')
  icing.addColorStop(1, '#e2588f')
  c.fillStyle = icing
  c.fillRect(0, 0, w, deep)
  for (let i = 0; i < 46; i++) {
    const x = (i * 0.618034 * w) % w,
      y = deep * (0.13 + 0.74 * ((i * 0.3819 + 0.11 * Math.sin(i * 5)) % 1))
    const angle = i * 2.4 + Math.sin(i * 3.7),
      half = 6.5 + (i % 3)
    // Drawn twice where the picture closes around the ring.
    for (const shift of [0, x < 20 ? w : x > w - 20 ? -w : 0]) {
      const line = (dx, dy, wide, tint) => {
        c.strokeStyle = tint
        c.lineWidth = wide
        c.beginPath()
        c.moveTo(x + shift + dx - Math.cos(angle) * half, y + dy - Math.sin(angle) * half)
        c.lineTo(x + shift + dx + Math.cos(angle) * half, y + dy + Math.sin(angle) * half)
        c.stroke()
      }
      c.lineCap = 'round'
      line(1.5, 2, 6.5, 'rgba(150, 30, 84, 0.4)')
      line(0, 0, 5.6, sprinkles[i % sprinkles.length])
      line(-0.8, -1, 1.6, 'rgba(255, 255, 255, 0.55)')
    }
  }
}
function doughnut() {
  // Around the ring by `turn`; `lean` goes from the outside over the top into the hole.
  const point = (turn, lean, thick) => {
    const a = turn * TAU
    const swell = 1 + bulge(a),
      r = 0.0885 + (0.0505 * swell + thick) * Math.cos(lean)
    const up = Math.sin(lean)
    // It has been lying on its underside.
    const y = (0.046 * (1 + bulge(a, 2)) + thick) * (up < 0 ? up * 0.8 : up)
    return [Math.cos(a) * r, y, Math.sin(a) * r]
  }
  return shape(
    1,
    [40, 14, (turn, t) => [...point(turn, Math.PI / 2 + t * TAU, 0), turn, t * iced]],
    [
      40,
      12,
      (turn, t) => {
        const a = turn * TAU
        const from = 0.3 + run(a),
          to = Math.PI + 0.1 - 0.6 * run(a, 1.7)
        // A round edge at both ends.
        const thick = 0.0055 * Math.sqrt(Math.min(1, 9 * Math.min(t, 1 - t)))
        return [...point(turn, from + (to - from) * t, thick), turn, 1 - t * (1 - iced), t > 0 && t < 1 ? 1 : 0]
      },
    ],
  )
}

// Dango ----------------------------------------------------------------------
// Three balls of rice dough on a skewer: pink at the tip, white, green with mugwort.
const balls = [
  ['#f59ab4', '#fbb9cb', '#d9708f'],
  ['#fbf5e8', '#ffffff', '#d8cdb8'],
  ['#a5c062', '#bdd37f', '#7b9640'],
]
const across = 0.3
function paintDango(c, w, h) {
  for (const [i, [tint, light, deep]] of balls.entries()) {
    const x = i * 0.32 * w,
      wide = 0.31 * w
    // Darker where one ball touches the next.
    const base = c.createLinearGradient(0, 0, 0, h)
    base.addColorStop(0, deep)
    base.addColorStop(0.2, tint)
    base.addColorStop(0.5, light)
    base.addColorStop(0.8, tint)
    base.addColorStop(1, deep)
    c.fillStyle = base
    c.fillRect(x, 0, wide, h)
    // Uneven dough, and flecks of leaf in the green one.
    for (let k = 0; k < 60; k++) {
      const px = x + ((k * 37.7 + i * 11) % wide),
        py = (k * 83.3) % h
      c.fillStyle = k % 2 ? 'rgba(255, 255, 255, 0.13)' : i === 2 ? 'rgba(62, 88, 22, 0.32)' : 'rgba(150, 90, 70, 0.05)'
      c.beginPath()
      c.ellipse(px, py, i === 2 && k % 2 === 0 ? 2.2 : 9, i === 2 && k % 2 === 0 ? 1.6 : 6, k, 0, 7)
      c.fill()
    }
  }
  c.fillStyle = '#c99a55'
  c.fillRect(0.96 * w, 0, w, h)
  c.fillStyle = '#e2bd7c'
  c.fillRect(0.975 * w, 0, 0.012 * w, h)
}
const lumps = wavy([2, 0.022, 0.6], [3, 0.018, 2.4])
function dango() {
  const size = 0.049,
    step = 0.0905,
    shift = -0.025
  return shape(
    2,
    ...balls.map((_, i) => [
      18,
      12,
      (turn, t) => {
        const a = turn * TAU,
          lean = t * Math.PI
        const r = size * (1 + Math.sin(lean) * lumps(a, i * 2.1)) * (i === 1 ? 1.03 : 1)
        const x = (i - 1) * step + shift - 0.95 * r * Math.cos(lean),
          out = r * Math.sin(lean)
        return [x, Math.cos(a) * out, Math.sin(a) * out, i * 0.32 + 0.005 + across * Math.abs(1 - 2 * turn), t, 0.45]
      },
    ]),
    [
      6,
      1,
      (turn, t) => {
        const a = turn * TAU
        return [shift - 0.155 + t * 0.375, Math.cos(a) * 0.0055, Math.sin(a) * 0.0055, 0.965 + 0.03 * turn, t]
      },
    ],
  )
}

// `glow` is the light they carry themselves, `soft` how much of it falls from above.
// At night that alone has to show a round shape, and `take`, the share they take of
// other light, stays low there: a few metres ahead they hang right in the headlamp.
// Where that is the only light, `dark` keeps it from getting stronger closer than 4 m,
// or it would burn them out to white. `turned` places the next one.
const TREATS = {
  nata: { form: tart, glow: 0.2, soft: 0, take: 1, turned: (i) => i * 2.4 },
  donut: { form: doughnut, glow: 0.48, soft: 1, take: 0.14, dark: 1, turned: (i) => i * 2.4 },
  // Skewers always lie across the view, a little different every time.
  dango: { form: dango, glow: 0.48, soft: 0.75, take: 0.6, turned: (i) => 0.7 + 0.35 * Math.sin(i * 2.4) },
}
const picture = () =>
  paint(512, 256 * rows, (c, w, h) => {
    for (const [i, draw] of [paintTart, paintDoughnut, paintDango].entries()) {
      c.save()
      c.translate(0, (i * h) / rows)
      c.beginPath()
      c.rect(0, 0, w, h / rows)
      c.clip()
      draw(c, w, h / rows)
      c.restore()
    }
  })

// Draws the treats ahead of the rider. They face the rider, turn slowly and bob.
export function natas(scene) {
  const room = 36
  const map = picture()
  const material = glows(
    new T.MeshPhongNodeMaterial({
      map,
      emissiveMap: map,
      emissive: 0xffffff,
      shininess: 48,
      side: T.DoubleSide,
    }),
    0.12,
  )
  // Custard, icing and rice dough shine. Apart from the lamps they mirror a patch
  // of bright sky above the rider, which slides over them as they turn.
  const wet = attribute('gloss', 'float')
  const sheen = pow(max(dot(normalView, normalize(vec3(-0.12, 0.69, 0.72))), 0), 130)
  const share = uniform(1)
  material.specularNode = vec3(0.5, 0.45, 0.35).mul(wet).add(0.02).mul(share)
  const near = uniform(0)
  material.colorNode = materialColor.mul(mix(1, min(positionView.length().div(4), 1).pow(1.45), near))
  const above = uniform(0)
  const own = materialEmissive.mul(mix(1, normalView.y.mul(0.5).add(0.62), above))
  material.emissiveNode = own.add(vec3(0.085, 0.082, 0.07).mul(sheen).mul(wet))
  const kinds = {}
  for (const [id, { form }] of Object.entries(TREATS)) {
    const mesh = (kinds[id] = new T.InstancedMesh(form(), material, room))
    mesh.frustumCulled = false
    mesh.castShadow = true
    mesh.visible = false
    scene.add(mesh)
  }
  const m = new T.Matrix4(),
    at = new T.Vector3(),
    size = new T.Vector3(),
    turn = new T.Quaternion(),
    spin = new T.Quaternion(),
    axis = new T.Vector3(0, 1, 0),
    angle = new T.Euler()
  let place = null

  return (race, clock, fresh) => {
    const { basket, course, player } = race
    for (const mesh of Object.values(kinds)) mesh.visible = false
    if (!basket || fresh) place = null
    if (!basket) return
    const { id } = course.treat
    const mesh = kinds[id],
      { glow, soft, take, dark = 0, turned } = TREATS[id]
    material.emissiveIntensity = glow
    material.color.setScalar(take)
    share.value = take * take
    above.value = soft
    near.value = dark
    let shown = 0
    for (let i = 0; i < course.natas.length && shown < room; i++) {
      const { s, x, y } = course.natas[i]
      if (basket.taken[i] || s < player.s - 1) continue
      if (s > player.s + 95) break
      const wave = clock * 2.6 + i * 0.7
      const [px, , pz] = course.point(s, x)
      at.set(px, y + 0.035 * Math.sin(wave), pz)
      angle.set(1.02, -course.route(s).a + 0.42 * Math.sin(wave * 0.6), 0, 'YXZ')
      // Grow into view instead of popping up at the end of the row.
      size.setScalar(1.5 * Math.min(1, (player.s + 95 - s) / 14))
      turn.setFromEuler(angle).multiply(spin.setFromAxisAngle(axis, turned(i)))
      mesh.setMatrixAt(shown++, m.compose(at, turn, size))
    }
    // Another place or quality needs another shader. A speck in the first picture gets
    // it built before the ride, also where the first treat hangs far away.
    if (course !== place && !shown) mesh.setMatrixAt(shown++, m.makeScale(0, 0, 0))
    place = course
    mesh.count = shown
    mesh.visible = shown > 0
    mesh.instanceMatrix.needsUpdate = true
  }
}
