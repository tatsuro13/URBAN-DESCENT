import * as T from 'three/webgpu'
import { Kit } from './kit.js'
import { layPuddles } from './puddles.js'

const size = 40

// Scenery that rolls along with the rider. The whole course stands there in a
// light version, and around the rider detailed blocks of 40 m take its place.
//
// `block(kits, start, fine, group)` is a generator that adds one block to a kit
// per material and yields wherever building may pause. A mesh that it yields has
// been put into `group` directly. `airy` materials never throw a shadow, `bright`
// ones never catch one. `extras` are meshes that come into view later on. `pause`
// lets the page breathe, see `pacer`. It is the last thing built, `from` that share on.
export async function rolling(stage, course, pause, { mats, block, airy = [], bright = [], extras = [], ahead = 196, behind = 22, from = 0.75 }) {
  const last = Math.floor((course.finishLine + size) / size)
  const names = Object.keys(mats)
  // Still water in puddles, basins and wells only shows up close.
  const distant = names.filter((name) => name !== 'puddle')
  const kits = (list) => Object.fromEntries(list.map((name) => [name, new Kit()]))
  const meshOf = (kit, name, parent, casts = !airy.includes(name)) =>
    kit.mesh(mats[name], parent, casts, !bright.includes(name))

  // Triangles of the light version are ordered by distance, so everything the
  // detailed blocks replace is skipped with one number.
  const far = kits(distant),
    starts = Object.fromEntries(distant.map((name) => [name, []]))
  for (let i = 0; i <= last; i++) {
    for (const name of distant) starts[name].push(far[name].index.length)
    for (const _ of block(far, i * size, false));
    pause.at(from + (1 - from) * (i / last))
    await pause()
  }
  const corridor = []
  for (const name of distant) {
    const mesh = meshOf(far[name], name, stage, false)
    if (!mesh) continue
    mesh.frustumCulled = false
    corridor.push([mesh, [...starts[name], far[name].index.length]])
    far[name] = null
    await pause()
  }

  // Everything that comes into view later is drawn once with the first frame, as
  // a speck too small to see. Otherwise the ride would wait for its shaders.
  const primer = new T.Group()
  for (const [name, kit] of Object.entries(kits(names))) {
    kit.face([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0])
    meshOf(kit, name, primer)
  }
  if (extras.length) primer.add(...extras)
  for (const mesh of primer.children) mesh.frustumCulled = false
  stage.add(primer)
  let frames = 0
  // Another quality has shaders of its own, so the specks have to show again.
  stage.userData.prime = () => {
    primer.visible = true
    frames = 0
  }

  // A new mesh goes to the graphics card right away, but no more than a corner of
  // it is shown until its block is due.
  const hold = (mesh, on) => {
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere()
    mesh.geometry.setDrawRange(0, on ? 3 : Infinity)
    mesh.frustumCulled = !on
  }
  // Building a detailed block is spread over several frames, well before it is
  // needed.
  const near = new Map()
  const make = (i) => {
    const group = new T.Group()
    const b = kits(names)
    const work = (function* () {
      for (const mesh of block(b, i * size, true, group)) {
        if (mesh) hold(mesh, true)
        yield
      }
      if (b.puddle) layPuddles(b.puddle, i * size, course)
      yield
      for (const [name, kit] of Object.entries(b)) {
        const mesh = meshOf(kit, name, group)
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
  const around = (distance) => [Math.max(0, Math.floor((distance - behind) / size)), Math.min(last, Math.floor((distance + ahead) / size))]
  let shown = -1
  return {
    // Builds the detailed blocks around a place ahead of its first picture.
    async gather(distance) {
      const [first, end] = around(distance)
      for (let i = first; i <= end; i++) {
        if (!near.has(i)) near.set(i, make(i))
        const item = near.get(i)
        while (!item.done) {
          item.done = !!item.work.next().done
          await pause()
        }
      }
    },
    // True while a frame draws a speck of everything.
    get priming() {
      return primer.visible
    },
    update(distance) {
      if (primer.visible && frames++) primer.visible = false
      const [first, end] = around(distance)
      for (const [i, item] of near) {
        if (i >= first && i <= end + 1) continue
        stage.remove(item.group)
        for (const mesh of item.group.children) {
          mesh.geometry?.dispose()
          // Without this the renderer would hold on to every block it ever drew.
          mesh.dispose()
        }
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
    },
  }
}
