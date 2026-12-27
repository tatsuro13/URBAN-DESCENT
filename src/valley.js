import * as T from 'three/webgpu'
import { douro } from './courses/douro.js'
import { Kit } from './kit.js'
import { rolling } from './stage.js'
import { smooth } from './utils.js'
import { air, fog, weather } from './valley-air.js'
import { openCountry, speckle } from './valley-far.js'
import { daylight, shafts } from './valley-light.js'
import { materials } from './valley-kit.js'
import { block } from './valley-blocks.js'
import { Tufts, tuftMaterial } from './valley-plants.js'
import { train } from './valley-rail.js'
import { boats, farHouses } from './valley-river.js'
import { sails } from './valley-sights.js'
import { shade } from './valley-summit.js'
import { glassOfWine } from './valley-wine.js'
import { douro as opening } from './openings/douro.js'
import horizon from './art/valley/horizon.avif'

// Materials that never throw a shadow, or that never catch one.
const airy = ['earth', 'cobble', 'glow', 'puddle', 'print'],
  bright = ['leaves', 'boughs', 'olive', 'vines', 'people', 'puddle', 'glow']

export async function valley(stage, pause) {
  // The view gives back every picture that it finds in the nodes of a material. Those that are
  // only read inside of a shader function stay hidden from it, so they are kept in a list.
  const hidden = []
  stage.dispose = () => hidden.forEach((it) => it.dispose())
  const map = await new T.TextureLoader().loadAsync(horizon)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  pause.at(0.1)
  const grain = await speckle(pause)
  const mats = await materials(grain, pause, hidden)
  await pause()
  pause.at(0.3)
  const country = await openCountry(stage, map, grain, pause, hidden)
  pause.at(0.62)
  await pause()

  const tuft = new Tufts('straw')
  tuft.add([0, 0, 0], 0, [0, 0, 0], 0)
  const extras = [tuft.mesh(tuftMaterial(), new T.Group()), country.mirrored]
  const blocks = await rolling(stage, douro, pause, { mats, block, airy, bright, extras })

  const abroad = { solid: new Kit() }
  farHouses(abroad)
  abroad.solid.mesh(mats.solid, stage, false, false).frustumCulled = false

  const wheels = sails(mats.cloth, stage)
  const ride = train(mats.solid, mats.solid, stage),
    fleet = boats(mats, stage)
  const lights = [shafts(stage), daylight(stage)]
  const flag = shade(stage)

  // The name colours the mist in front of it, and it stands elsewhere in an upright picture.
  const shine = (camera, distance) => {
    const tall = camera.aspect < 1
    const [, at, turn, high] = opening[tall ? 'tall' : 'wide'].words.at(-1)
    air.name.value.set(...at)
    air.turn.value.set(Math.cos(turn), Math.sin(turn))
    air.high.value = high
    air.brim.value = tall ? 0 : 1
    air.shown.value = smooth(opening.until - 10, opening.until - 80, distance)
  }

  const update = (camera, distance, _, clock, options) => {
    blocks.update(distance)
    shine(camera, distance)
    flag.visible = distance < 40
    country.update(camera, distance, options)
    for (const { mesh, mill } of wheels) mesh.rotation.z = -clock * mill.pace
    for (const light of lights) light(distance, blocks.priming)
    ride(distance)
    fleet(clock)
  }
  return {
    letters: glassOfWine(hidden),
    gather: blocks.gather,
    update,
    prepare: country.prepare,
    fog,
    weather,
    reach: [0.07, 5600],
    shadow: [36, 30],
    sky: { map, tint: new T.Color(1, 1, 1) },
  }
}
