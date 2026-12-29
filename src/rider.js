import { halfBar } from './course.js'
import { grip } from './descent.js'
import { clamp } from './utils.js'

// A rider who makes no mistakes, for scenery that has to know where people fly, for the tests
// and for whoever draws a new course. It gives every bend what that takes, a moment ahead
// because the bars follow the hand, and steers back to the middle of the lane or towards
// `aim`, as far as the lane goes here. Without help it brakes as well.
export const rider = (course, { assist = true, aim } = {}) => (r) => {
  const { route, curve } = course
  const { w } = route(r.s)
  const tight = clamp((1.42 - w) / 0.83, 0, 1),
    room = 0.9 * (w - halfBar)
  const need = (curve(r.s + 0.1 * r.v) * r.v ** 2) / grip
  const off = r.x - clamp(aim?.(r) ?? 0, -room, room)
  let brake = false
  for (let d = 0; !assist && d < 60; d += 2) {
    brake ||= r.v ** 2 > (0.9 * grip) / (Math.abs(curve(r.s + d)) + 0.0001) + 24 * d
  }
  return { pedal: true, brake, drag: need - (0.7 * off) / (1 - 0.65 * tight) }
}

// Goes for the next treat as soon as it is near.
export const hungry = ({ natas }) => (r) => {
  const next = natas.find((n) => n.s > r.s + 1.5)
  return next && next.s - r.s < 16 ? next.x : 0
}
