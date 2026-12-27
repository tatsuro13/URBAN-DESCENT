import * as T from 'three/webgpu'
import { kyoto as course } from './courses/kyoto.js'
import { Kit } from './kit.js'
import { rolling } from './stage.js'
import { smooth } from './utils.js'
import { pictures } from './surface.js'
import { air, fog, lamps, reflected, weather } from './kyoto-air.js'
import { block, pagoda, plants } from './kyoto-blocks.js'
import { adrift } from './kyoto-drift.js'
import { ending } from './kyoto-end.js'
import { basin, speckle } from './kyoto-far.js'
import { materials } from './kyoto-kit.js'
import { beamAt } from './kyoto-plan.js'
import { Tufts, woods } from './kyoto-plants.js'
import { floating } from './kyoto-river.js'
import { stand } from './kyoto-shrine.js'
import { plots, roofs } from './kyoto-roofs.js'
import { spots } from './kyoto-woods.js'
import { kyoto as opening } from './openings/kyoto.js'
import horizon from './art/kyoto/horizon.avif'

const airy = ['leaves', 'glow', 'lantern', 'glass', 'water', 'falls', 'puddle', 'people', 'print', 'trees']
const bright = ['glow', 'lantern', 'glass', 'water', 'falls', 'puddle', 'people', 'boughs', 'leaves', 'trees']

// Kyoto on an autumn evening. Everything is built anew on every visit, because the
// scenery is thrown away when the rider goes somewhere else.
export async function kyoto(stage, pause) {
  const [map] = await pictures(horizon)
  pause.at(0.1)
  await pause()
  const grain = await speckle(pause)
  const far = await basin(stage, map, grain, pause)
  await pause()
  pause.at(0.34)
  const { mats, letters, lampsOn, treeMap, tileMap } = await materials(grain, far.skyAt, pause)
  await pause()
  pause.at(0.7)
  const forest = woods(stage, treeMap, await spots(pause))
  await pause()
  const quarter = roofs(stage, tileMap, grain, plots())
  await pause()
  const boats = floating(stage, grain)
  const drift = adrift(stage, { map: mats.boughs.map, grain })

  // The pagoda is seen from almost everywhere, so it stands there all the time, and the
  // shrine at the end from the evening on.
  const landmark = (build, names) => {
    const group = new T.Group()
    const kits = Object.fromEntries(names.map((name) => [name, new Kit()]))
    for (const _ of build(kits));
    for (const [name, kit] of Object.entries(kits)) kit.mesh(mats[name], group, false, !bright.includes(name))
    stage.add(group)
    return group
  }
  const solids = ['wall', 'plaster', 'timber', 'lacquer', 'roof', 'solid', 'stone', 'lantern', 'trees']
  landmark(pagoda, solids)
  await pause()
  const shrine = landmark(ending, [...solids, 'earth', 'front', 'cloth', 'people'])
  await pause()

  const frame = landmark((kits) => [stand(kits, opening.tall.words)], ['timber', 'stone'])
  await pause()

  const leaf = plants(lampsOn)
  const extras = new T.Group()
  const sample = new Tufts('fern')
  sample.add([0, 0, 0], 0, [0, 0, 0], 0)
  sample.mesh(leaf, extras)
  const blocks = await rolling(stage, course, pause, { mats, block, airy, bright, extras: [...extras.children] })

  // Leaves are full of holes. Drawn after everything solid, and the sky last of all,
  // they cost no more than what shows of them.
  const layer = new Map([
    [mats.boughs, 1],
    [mats.people, 1],
    [mats.trees, 2],
    [forest[0].material, 3],
  ])
  const arrange = (group) => {
    for (const child of group.children) {
      if (child.isGroup) arrange(child)
      else if (layer.has(child.material)) child.renderOrder = layer.get(child.material)
      else if (child.renderOrder === -100) child.renderOrder = 9
    }
  }

  // The name of the city shines on the yard as long as it stands there, and it stands
  // elsewhere in an upright picture.
  const boxes = ['wide', 'tall'].map((shape) => {
    const box = new T.Box3()
    for (const [text, [x, y, z], , high, { down }] of opening[shape].words)
      if (text) {
        const half = 0.62 * high * (down ? 1 : text.length)
        box.expandByPoint(new T.Vector3(x - half, y, z))
        box.expandByPoint(new T.Vector3(x + half, y + high * (down ? 2.6 : 1.2), z))
      }
    return box
  })
  const shine = (camera, distance) => {
    const box = boxes[camera.aspect < 1 ? 1 : 0]
    box.getCenter(air.name.value)
    box.getSize(air.span.value).multiplyScalar(0.5)
    air.shown.value = 1.5 * smooth(opening.until, opening.until - 14, distance)
    frame.visible = blocks.priming || (camera.aspect < 1 && distance < opening.until)
  }

  return {
    letters,
    gather: blocks.gather,
    update(camera, distance, _, clock, options) {
      blocks.update(distance)
      arrange(stage)
      const warm = blocks.priming
      far.update(warm)
      for (const mesh of forest) mesh.visible = warm || distance < 1900
      for (const mesh of quarter) mesh.visible = warm || distance > 700
      for (const mesh of boats) mesh.visible = warm || distance > (mesh === boats[0] ? 2500 : 2840)
      shrine.visible = warm || distance > 2560
      drift(camera, distance, warm, options)
      shine(camera, distance)
    },
    weather: (lights, light, height, clock) => weather(lights, light, height, clock, blocks.priming),
    lamps: (kit, light, yaw, clock) => lamps(kit, light, yaw, clock, beamAt(light.at)),
    fog,
    reach: [0.05, 9000],
    shadow: [26, 34],
    sky: { map, tint: reflected },
  }
}
