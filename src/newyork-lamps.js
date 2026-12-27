import { alleyLamps } from './newyork-alley.js'
import { gateLamps } from './newyork-lane.js'
import { nameLamps } from './newyork-name.js'
import { railLamps } from './newyork-rail.js'
import { roofLamps } from './newyork-roofs.js'
import { harbourLamps } from './newyork-harbour.js'
import { squareLamps } from './newyork-square.js'
import { subwayLamps } from './newyork-subway.js'
import { towerLamps } from './newyork-tower.js'

// Lists every lamp of the course before the first stone is laid.
export function light() {
  gateLamps()
  towerLamps()
  nameLamps()
  roofLamps()
  alleyLamps()
  railLamps()
  squareLamps()
  subwayLamps()
  harbourLamps()
}
