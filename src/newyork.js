import * as T from 'three/webgpu'
import { newyork as course } from './courses/newyork.js'
import { fog, follow, lamps, sky, weather } from './newyork-air.js'
import { block } from './newyork-blocks.js'
import { city } from './newyork-city.js'
import { airy, materials } from './newyork-kit.js'
import { darken } from './newyork-light.js'
import { light as plant } from './newyork-lamps.js'
import { train } from './newyork-cars.js'
import { patrol, pigeons } from './newyork-life.js'
import { nameplate } from './newyork-name.js'
import { harbourScape, water } from './newyork-water.js'
import { avenue } from './newyork-avenue.js'
import { towerBody } from './newyork-tower.js'
import { rolling } from './stage.js'
import { pictures } from './surface.js'
import horizonArt from './art/newyork/horizon.avif'
import groundArt from './art/newyork/ground.avif'
import facadeArt from './art/newyork/facades.avif'
import shopArt from './art/newyork/shops.avif'
import crowdArt from './art/newyork/crowd.avif'
import billboardArt from './art/newyork/billboards.avif'
import plankArt from './art/stone.avif'

// New York by night, from the crown of a tower down to the harbour. Everything
// is made anew on each visit: the view gives all of it back when the rider goes
// to another course.
export async function newyork(stage, pause) {
  const [horizon, ground, facade, shops, crowd, billboards, planks] = await pictures(
    horizonArt,
    groundArt,
    facadeArt,
    shopArt,
    crowdArt,
    billboardArt,
    plankArt,
  )
  pause.at(0.12)
  await pause()
  darken()
  plant()
  sky(stage, horizon)
  await pause()
  const mats = await materials({ sky: horizon, ground, planks, facade, shops, crowd, billboards }, pause)
  await pause()
  pause.at(0.34)
  const town = await city(stage, mats, [towerBody, avenue, harbourScape], pause)
  await pause()
  pause.at(0.62)
  const express = train(stage, mats)
  const flock = pigeons(stage)
  const police = patrol(stage, mats)
  await pause()
  const sea = water(stage, mats)
  await pause()
  const name = await nameplate(stage, mats, pause)
  const blocks = await rolling(stage, course, pause, { mats, block, airy, bright: airy, extras: [...express.extras(), ...flock.extras(), ...police.extras(), ...sea.extras()] })
  return {
    gather: blocks.gather,
    update(camera, distance, light, clock, options) {
      const calm = options.quality === 'low' || options.lean
      blocks.update(distance)
      follow()
      town.update(clock)
      express.update(distance)
      flock.update(distance, clock)
      police.update(distance)
      sea.update(distance, clock, calm)
      name.update(camera, distance)
    },
    letters: name.material,
    weather,
    lamps,
    fog,
    reach: [0.1, 3200],
    sky: { map: horizon, tint: new T.Color(1, 1, 1) },
  }
}
