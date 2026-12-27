import * as T from 'three/webgpu'
import { attribute, cameraPosition, dot, float, floor, fract, hash, length, max, mix, normalize, positionWorld, pow, reflect, select, smoothstep, transformNormalToView, varying, vec2, vec3, vec4 } from 'three/tsl'
import { noise, rnd, smooth } from './utils.js'
import { air } from './kyoto-air.js'
import { cover, groveAt, hills, shore } from './kyoto-land.js'

// The city in its basin as it looks from the mountain: thousands of plain blocks in the
// old grid of streets, taller ones along the avenues, dark groves around the temples.
// Close to the lane kyoto-roofs.js puts real houses in their place.

const grid = [80, 60]
function lots() {
  const list = []
  let i = 0
  for (let z = -1520; z > -5900; z -= grid[1] / 2)
    for (let x = -2700; x < 3700; x += grid[0] / 2) {
      i++
      const r = (n) => rnd(i, n, 930)
      const far = -z - 2440
      // Every second plot is enough far away, where haze lies over them.
      if (r(1) < 0.3 + 0.35 * smooth(900, 3000, far)) continue
      if (x < 485 && z > (x > -345 ? -3270 : -2440)) continue
      const px = x + (r(2) - 0.5) * 16,
        pz = z + (r(3) - 0.5) * 10
      const bank = shore(px, pz)
      if (bank.d < 26) continue
      const y = hills(px, pz, bank)
      const [wood, city] = cover(px, pz, y, bank)
      if (wood > 0.25 || city < 0.5) continue
      const grove = groveAt(px, pz)
      if (grove > 0.35) {
        // Crowns of old trees, close together.
        list.push({ x: px, y: y - 3, z: pz, turn: r(4) * 3, w: 34 + 22 * r(5), d: 26 + 16 * r(6), h: 13 + 9 * r(7), top: 0.45, tone: 0.75 + 0.5 * r(8), kind: 1, seed: r(9) })
        continue
      }
      // Avenues with taller houses, and districts that are higher than others.
      const avenue = Math.abs(((px + 40) % 320) - 160) < 24 || Math.abs(((pz - 30) % 240) + 120) < 18
      const dense = 0.5 + 0.5 * noise(px / 700, pz / 700, 931)
      const tall = r(4) < 0.12 + 0.3 * dense + (avenue ? 0.32 : 0)
      const temple = !tall && r(5) > 0.985
      const h = temple ? 17 : tall ? 13 + 17 * r(6) ** 1.6 : 6.5 + 3.5 * r(6)
      const w = temple ? 34 : tall ? 15 + 24 * r(7) : 24 + 14 * r(7)
      const d = temple ? 24 : tall ? 12 + 12 * r(8) : 15 + 9 * r(8)
      list.push({ x: px, y: y - 1, z: pz, turn: (r(9) - 0.5) * 0.05 + (r(10) > 0.7 ? Math.PI / 2 : 0), w, d, h, top: temple ? 0.34 : tall ? 1 : 0.7, tone: 0.6 + 0.7 * r(11), kind: tall ? 0 : 0.5, seed: r(12) })
    }
  return list
}

export function skyline(stage) {
  const pos = [],
    normal = [],
    index = []
  const quad = (a, b, c, d, n) => {
    const i = pos.length / 3
    pos.push(...a, ...b, ...c, ...d)
    for (let j = 0; j < 4; j++) normal.push(...n)
    index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  const e = 0.5
  quad([-e, 0, e], [e, 0, e], [e, 1, e], [-e, 1, e], [0, 0, 1])
  quad([e, 0, -e], [-e, 0, -e], [-e, 1, -e], [e, 1, -e], [0, 0, -1])
  quad([e, 0, e], [e, 0, -e], [e, 1, -e], [e, 1, e], [1, 0, 0])
  quad([-e, 0, -e], [-e, 0, e], [-e, 1, e], [-e, 1, -e], [-1, 0, 0])
  quad([-e, 1, e], [e, 1, e], [e, 1, -e], [-e, 1, -e], [0, 1, 0])
  const list = lots()
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  g.setIndex(index)
  const pack = (f) => new T.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), 4)
  g.setAttribute('root', pack((p) => [p.x, p.y, p.z, p.turn]))
  g.setAttribute('size', pack((p) => [p.w, p.d, p.h, p.top]))
  g.setAttribute('look', pack((p) => [p.tone, p.kind, p.seed, 0]))
  g.instanceCount = list.length

  const material = new T.MeshLambertNodeMaterial({ name: 'skyline' })
  const root = attribute('root', 'vec4'),
    size = attribute('size', 'vec4'),
    look = attribute('look', 'vec4'),
    corner = attribute('position', 'vec3'),
    face = attribute('normal', 'vec3')
  const c = root.w.cos(),
    s = root.w.sin()
  const shrink = select(corner.y.greaterThan(0.5), size.w, float(1))
  const x = corner.x.mul(size.x).mul(shrink),
    z = corner.z.mul(size.y).mul(shrink)
  material.positionNode = root.xyz.add(vec3(x.mul(c).sub(z.mul(s)), corner.y.mul(size.z), x.mul(s).add(z.mul(c))))
  // Leaning sides look up a little: roofs of tiles and crowns of trees.
  const lean = normalize(vec3(face.x, face.y.add(size.w.oneMinus().mul(1.4)), face.z))
  const turned = vec3(lean.x.mul(c).sub(lean.z.mul(s)), lean.y, lean.x.mul(s).add(lean.z.mul(c)))
  material.normalNode = transformNormalToView(turned)
  const out = varying(turned),
    tone = varying(look.x),
    kind = varying(look.y),
    seed = varying(look.z),
    flat = varying(face.y),
    local = varying(vec3(x, corner.y.mul(size.z), z))
  const eye = normalize(positionWorld.sub(cameraPosition))
  const tiles = vec3(0.105, 0.108, 0.125),
    lime = vec3(0.36, 0.33, 0.3)
  const block = mix(lime, vec3(0.2, 0.2, 0.21), flat),
    house = mix(tiles, tiles.mul(0.8), flat)
  const built = mix(block, house, smoothstep(0.2, 0.3, kind)).mul(tone)
  const leaf = mix(vec3(0.035, 0.05, 0.022), vec3(0.17, 0.07, 0.024), smoothstep(0.72, 0.8, seed)).mul(tone)
  const tree = smoothstep(0.7, 0.8, kind)
  material.colorNode = vec4(mix(built, leaf, tree), 1)
  // The last sun runs over flat and tiled roofs, and windows light up one after the other.
  const glint = pow(max(dot(reflect(eye, out), air.sun), 0), 7).mul(air.shine)
  const along = select(out.x.abs().greaterThan(out.z.abs()), local.z, local.x)
  const cell = vec2(floor(along.div(3.4).add(40)), floor(local.y.div(3.1).add(3)))
  const dice = hash(cell.x.add(cell.y.mul(91)).add(floor(seed.mul(9973))))
  const inner = fract(along.div(3.4).add(40)).sub(0.5).abs().lessThan(0.3).select(1, 0).mul(fract(local.y.div(3.1).add(3)).sub(0.45).abs().lessThan(0.26).select(1, 0))
  const early = air.first.mul(0.09).add(air.night.mul(0.42)).min(0.42)
  const away = length(positionWorld.sub(cameraPosition))
  // Windows finer than a pixel would sparkle. From afar their light lies on the whole wall.
  const lamp = mix(smoothstep(0, 0.02, early.sub(dice)).mul(inner), early.mul(0.3), smoothstep(450, 900, away)).mul(flat.oneMinus()).mul(tree.oneMinus())
  material.emissiveNode = air.gold
    .mul(glint.mul(0.34))
    .add(air.sheen.mul(0.1).mul(flat))
    .mul(tree.oneMinus())
    .add(vec3(1, 0.6, 0.28).mul(lamp).mul(0.9))
  const mesh = new T.Mesh(g, material)
  mesh.frustumCulled = false
  stage.add(mesh)
  return mesh
}
