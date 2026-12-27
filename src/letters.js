import * as T from 'three/webgpu'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { glyphs, kerning } from './outlines.js'

// Solid letters that stand in a place: its name in the opening picture, and the
// numbers before a start. A capital is one unit high, its foot lies on y = 0 and its
// face looks along z.
const area = (list) => {
  let sum = 0
  for (let i = 0; i < list.length; i++) {
    const [a, b] = [list[i], list[(i + 1) % list.length]]
    sum += a.x * b.y - b.x * a.y
  }
  return sum / 2
}
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => new T.Vector2(flat[i * 2], flat[i * 2 + 1]))
const inside = (p, list) => {
  let hit = false
  for (let i = 0, j = list.length - 1; i < list.length; j = i++) {
    const a = list[i],
      b = list[j]
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit
  }
  return hit
}
const heights = (signs) => signs.flatMap((sign) => glyphs[sign][1].flatMap((flat) => flat.filter((_, i) => i % 2)))
const capital = Math.max(...heights(['E']))
// Kanji reach below the line that Latin letters stand on. Here they stand on it.
const isKanji = (sign) => sign > '\u2e80'
const sunk = Math.min(...heights(Object.keys(glyphs).filter(isKanji)))

const cast = new Map()
// `deep` and `edge` are the thickness of a letter and the width of its bevel.
function letterform(sign, deep, edge) {
  const key = [sign, deep, edge].join()
  if (cast.has(key)) return cast.get(key)
  const foot = isKanji(sign) ? sunk : 0
  const contours = glyphs[sign][1].map((flat) =>
    pairs(flat).map(({ x, y }) => new T.Vector2(x, y - foot).divideScalar(capital)),
  )
  const largest = contours.reduce((a, b) => (Math.abs(area(a)) > Math.abs(area(b)) ? a : b))
  const outward = Math.sign(area(largest))
  const shapes = contours.filter((c) => Math.sign(area(c)) === outward).map((c) => new T.Shape(c))
  for (const hole of contours.filter((c) => Math.sign(area(c)) !== outward)) {
    const home = shapes.find((shape) => inside(hole[0], shape.getPoints(1)))
    home?.holes.push(new T.Path(hole))
  }
  const solid = new T.ExtrudeGeometry(shapes, {
    depth: deep - 2 * edge,
    curveSegments: 1,
    bevelEnabled: true,
    bevelThickness: edge,
    bevelSize: edge,
    bevelOffset: -edge,
    bevelSegments: 1,
  })
  solid.translate(0, 0, edge - deep / 2)
  // Round letters are smooth, corners and bevels stay crisp, and a front is flat to its edge.
  const form = toCreasedNormals(solid, 0.42)
  solid.dispose()
  form.computeBoundingBox()
  cast.set(key, form)
  return form
}
// From one letter to the next, where they stand on one line.
const advance = (sign, next) => (glyphs[sign][0] + (kerning[sign + next] ?? 0)) / capital

// How far apart letters stand that are set one below the other.
const step = 1.33
// A word as a group of letters, `deep` thick and with a bevel as wide as `edge`. `align`
// tells which end of it is at 0: 0 the left one, 0.5 the middle, 1 the right one. `down`
// sets the letters one below the other.
export function word(text, material, { deep, edge, gap = 0.08, align = 0.5, down = false } = {}) {
  const group = new T.Group()
  const signs = [...text]
  let along = 0
  for (const [i, sign] of signs.entries()) {
    if (sign === ' ') {
      along += 0.42
      continue
    }
    // Kanji have finer strokes, and thick ones would close up from the side.
    const fine = isKanji(sign)
    const mesh = new T.Mesh(letterform(sign, deep ?? (fine ? 0.15 : 0.2), edge ?? (fine ? 0.011 : 0.015)), material)
    mesh.name = sign
    mesh.castShadow = mesh.receiveShadow = true
    mesh.position.x = along
    along += advance(sign, signs[i + 1]) + gap
    group.add(mesh)
  }
  const { children } = group
  // Measured from edge to edge of what one sees.
  const left = (mesh) => mesh.position.x + mesh.geometry.boundingBox.min.x,
    right = (mesh) => mesh.position.x + mesh.geometry.boundingBox.max.x
  if (down)
    children.forEach((mesh, i) => {
      mesh.position.x -= (left(mesh) + right(mesh)) / 2
      mesh.position.y = (children.length - 1 - i) * (step + gap)
    })
  else {
    const start = left(children[0]),
      width = right(children.at(-1)) - start
    for (const mesh of children) mesh.position.x -= start + width * align
  }
  return group
}

// Their stuff, unless a place brings one of its own: pale plaster that takes whatever
// light there is.
export const plaster = () =>
  Object.assign(new T.MeshStandardNodeMaterial({ color: 0xf4efe6, roughness: 0.62, metalness: 0 }), { name: 'letters' })
