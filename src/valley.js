import * as T from 'three/webgpu'
import { douro } from './courses/douro.js'
import { fog, weather } from './valley-air.js'
import { openCountry, speckle } from './valley-far.js'
import { daylight, shafts } from './valley-light.js'
import { Kit, materials } from './valley-kit.js'
import { block } from './valley-blocks.js'
import { Tufts, tuftMaterial } from './valley-plants.js'
import { train } from './valley-rail.js'
import { boats, farHouses } from './valley-river.js'
import { sails } from './valley-sights.js'
import { layPuddles } from './puddles.js'
import horizon from './art/valley/horizon.avif'

const { finishLine } = douro
const size = 40
// How far ahead of the rider the detailed blocks begin, and how far behind they go.
const ahead = 196,
  behind = 22
const last = Math.floor((finishLine + 40) / size)
// Materials that never throw a shadow, or that never catch one.
const airy = ['earth', 'cobble', 'glow', 'puddle', 'print'],
  bright = ['leaves', 'boughs', 'olive', 'vines', 'people', 'puddle', 'glow']

export async function valley(stage) {
  const map = await new T.TextureLoader().loadAsync(horizon)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const grain = speckle()
  const mats = await materials(grain)
  const country = openCountry(stage, map, grain)

  // The whole course in a light version. Triangles are ordered by distance, so
  // everything the detailed blocks replace is skipped with one number.
  const far = {},
    starts = {}
  const names = Object.keys(mats).filter((name) => name !== 'puddle')
  for (const name of names) {
    far[name] = new Kit()
    starts[name] = []
  }
  for (let i = 0; i <= last; i++) {
    for (const name of names) starts[name].push(far[name].index.length)
    for (const _ of block(far, i * size, false));
  }
  const corridor = []
  for (const name of names) {
    const mesh = far[name].mesh(mats[name], stage, false, !bright.includes(name))
    if (!mesh) continue
    mesh.frustumCulled = false
    corridor.push([mesh, [...starts[name], far[name].index.length]])
    far[name] = null
  }

  const abroad = { solid: new Kit() }
  farHouses(abroad)
  abroad.solid.mesh(mats.solid, stage, false, false).frustumCulled = false

  const wheels = sails(mats.cloth, stage)
  const ride = train(mats.solid, mats.solid, stage),
    fleet = boats(mats, stage)
  const lights = [shafts(stage), daylight(stage)]

  // Everything that comes into view later is drawn once with the first frame, as
  // a speck too small to see. Otherwise the ride would wait for its shaders.
  const primer = new T.Group()
  const speck = Object.fromEntries(Object.keys(mats).map((name) => [name, new Kit()]))
  for (const [name, kit] of Object.entries(speck)) {
    kit.face([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0])
    kit.mesh(mats[name], primer, !airy.includes(name), !bright.includes(name))
  }
  const tuft = new Tufts('straw')
  tuft.add([0, 0, 0], 0, [0, 0, 0], 0)
  tuft.mesh(tuftMaterial(), primer)
  primer.add(country.mirrored)
  for (const mesh of primer.children) mesh.frustumCulled = false
  stage.add(primer)
  let frames = 0

  // A new mesh goes to the graphics card right away, but no more than a corner of
  // it is shown until its block is due.
  const hold = (mesh, on) => {
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
    mesh.geometry.setDrawRange(0, on ? 3 : Infinity)
    mesh.frustumCulled = !on
  }
  // Detailed blocks come and go with the rider. Building one is spread over
  // several frames, well before it is needed.
  const near = new Map()
  const make = (i) => {
    const group = new T.Group()
    const b = Object.fromEntries(Object.keys(mats).map((name) => [name, new Kit()]))
    const work = (function* () {
      for (const mesh of block(b, i * size, true, group)) {
        if (mesh) hold(mesh, true)
        yield
      }
      layPuddles(b.puddle, i * size, douro)
      yield
      for (const [name, kit] of Object.entries(b)) {
        const mesh = kit.mesh(mats[name], group, !airy.includes(name), !bright.includes(name))
        if (!mesh) continue
        hold(mesh, true)
        yield
      }
    })()
    stage.add(group)
    return { group, work, done: false, shown: false }
  }
  const finish = (item, budget = Infinity) => {
    const until = performance.now() + budget
    while (!item.done) {
      item.done = !!item.work.next().done
      if (performance.now() > until) break
    }
  }
  let shown = -1
  const update = (camera, distance, _, clock, options) => {
    if (primer.parent && frames++) stage.remove(primer)
    country.update(camera, distance, options)
    const first = Math.max(0, Math.floor((distance - behind) / size)),
      end = Math.min(last, Math.floor((distance + ahead) / size))
    for (const [i, item] of near) {
      if (i >= first && i <= end + 1) continue
      stage.remove(item.group)
      for (const mesh of item.group.children) mesh.geometry?.dispose()
      near.delete(i)
    }
    for (let i = first; i <= Math.min(last, end + 1); i++) {
      if (!near.has(i)) near.set(i, make(i))
      const item = near.get(i)
      if (item.done) continue
      // The next block may take its time. Whatever is already due may not.
      if (i <= end) finish(item)
      else finish(item, 2)
    }
    if (end !== shown) {
      shown = end
      for (const [mesh, at] of corridor) {
        const from = at[Math.min(end + 1, last + 1)]
        mesh.geometry.setDrawRange(from, Infinity)
        mesh.visible = from < at[last + 1]
      }
    }
    for (const [i, item] of near) {
      if (item.shown || i > end) continue
      item.shown = true
      for (const mesh of item.group.children) hold(mesh, false)
    }
    for (const { mesh, mill } of wheels) mesh.rotation.z = -clock * mill.pace
    for (const light of lights) light(distance, !!primer.parent)
    ride(distance)
    fleet(clock)
  }
  return {
    update,
    fog,
    weather,
    reach: [0.07, 5600],
    shadow: [36, 30],
    sky: { map, tint: new T.Color(1, 1, 1) },
  }
}
