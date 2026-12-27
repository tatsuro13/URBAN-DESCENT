import { clamp } from './utils.js'

// Arc length on the map, lateral offset and altitude are in metres. Heading is
// positive clockwise from north (-Z). Physics and rendering sample the same path,
// so railings and landing edges agree with the tyres.
export const halfBar = 0.43
// The front tyre meets the ground this far ahead of the rider's eyes.
export const frontWheel = 0.7

export function ease(t) {
  const x = clamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}
const inSection = (s, ranges) => ranges.some(([a, b]) => s >= a && s < b)

// Builds one course from its plan. A plan lists where things are; `steep` and
// `slope` give the grade before and after the jumps claim their ramps.
export function createCourse(plan) {
  const { finishLine, jumps, steps, squares, bridges, tunnels, water, turns, widths, gates } = plan
  const stair = (s) => inSection(s, steps)
  const plaza = (s) => inSection(s, squares)
  const bridge = (s) => inSection(s, bridges)
  const tunnel = (s) => inSection(s, tunnels)
  const river = (s) => inSection(s, water)
  const sprint = (s) => inSection(s, plan.sprints)
  const drag = (s) => (sprint(s) ? 0.00195 : 0.00385)
  const gapAt = (s) => jumps.find((j) => s >= j.lip && s < j.lip + j.gap)
  const wood = (s) =>
    s < 16 || bridge(s) || river(s) || jumps.some((j) => s >= j.lip - 6 && s < j.lip + j.gap + 6)
  const kind = { stair, plaza, bridge, tunnel, river }

  // Most courses set off to the north. `heading` turns the start, in degrees.
  const origin = ((plan.heading ?? 0) * Math.PI) / 180
  function headingAt(s) {
    let prev = origin
    for (const [a, b, deg] of turns) {
      if (s < a) break
      const next = (deg * Math.PI) / 180
      if (s < b) return prev + (next - prev) * ease((s - a) / (b - a))
      prev = next
    }
    return prev
  }
  function widthAt(s) {
    let i = 1
    while (i < widths.length && s > widths[i][0]) i++
    if (i === widths.length) return widths.at(-1)[1]
    const [a, x] = widths[i - 1],
      [b, y] = widths[i]
    return x + (y - x) * ease((s - a) / (b - a))
  }
  function gradient(s) {
    const steep = plan.steep(s, kind)
    if (steep !== undefined) return steep
    for (const j of jumps) {
      if (s >= j.lip - 6 && s < j.lip) return (-j.rise * (s - j.lip + 6)) / 18
      if (s >= j.lip && s < j.lip + j.gap) return (j.drop + j.rise) / j.gap
      if (s >= j.lip + j.gap && s < j.lip + j.gap + 9) return 0.055
    }
    return plan.slope(s, kind)
  }
  const samples = []
  const resolution = 10
  let x = 0,
    y = 0,
    z = 0
  for (let i = 0; i <= (finishLine + 44) * resolution; i++) {
    const s = i / resolution,
      a = headingAt(s + 0.05)
    samples.push({ x, y, z, w: widthAt(s), a: headingAt(s) })
    x += Math.sin(a) / resolution
    z -= Math.cos(a) / resolution
    y -= gradient(s + 0.05) / resolution
  }
  function route(s) {
    if (s < 0)
      return { x: s * Math.sin(origin), y: -0.12 * s, z: -s * Math.cos(origin), a: origin, w: widths[0][1] }
    const k = Math.min(s * resolution, samples.length - 2),
      i = Math.floor(k)
    const p = samples[i],
      q = samples[i + 1],
      f = k - i
    return {
      x: p.x + f * (q.x - p.x),
      y: p.y + f * (q.y - p.y),
      z: p.z + f * (q.z - p.z),
      a: p.a + f * (q.a - p.a),
      w: p.w + f * (q.w - p.w),
    }
  }
  function point(s, lateral = 0, h = 0) {
    const p = route(s)
    return [p.x + Math.cos(p.a) * lateral, p.y + h, p.z + Math.sin(p.a) * lateral]
  }
  // Natas come in boxes of six: a row on the ground, or strung along the arc of
  // a jump taken at the given speed. Heights are world altitudes.
  const natas = plan.boxes.flatMap((box, id) => {
    if (Array.isArray(box)) {
      const [from, gap, x0, x1] = box
      return Array.from({ length: 6 }, (_, i) => {
        const s = from + i * gap
        return { box: id, s, x: x0 + (x1 - x0) * ease(i / 5), y: route(s).y + 0.9 }
      })
    }
    // Fly it as the physics would, then hang the six evenly along the way.
    const { lip, rise } = jumps.find((j) => j.lip === box.over)
    const angle = Math.atan(rise / 3),
      dt = 1 / 120
    let v = box.speed * Math.cos(angle),
      up = box.speed * Math.sin(angle)
    const arc = [[lip, route(lip).y]]
    for (;;) {
      const [s, y] = arc.at(-1)
      v -= drag(s) * v * v * dt
      const next = [s + v * dt, y + (up - 4.905 * dt) * dt]
      up -= 9.81 * dt
      if (next[1] <= route(next[0]).y) break
      arc.push(next)
    }
    return Array.from({ length: 6 }, (_, i) => {
      const [s, y] = arc[Math.round(((arc.length - 1) * (i + 1)) / 7)]
      return { box: id, s, x: 0, y: y + 0.9 }
    })
  })
  const curve = (s) => route(s + 0.5).a - route(s - 0.5).a
  const pitchAt = (s, range = 1.2) => Math.atan2(route(s + range).y - route(s - range).y, 2 * range)

  return {
    ...plan,
    ...kind,
    sprint,
    drag,
    gapAt,
    wood,
    gradient,
    route,
    point,
    curve,
    pitchAt,
    natas,
    puddles: plan.puddles.map(([s, x, length, width]) => ({ s, x, length, width })),
    drop: Math.round(-route(finishLine).y),
    light: (s) => plan.light(s, kind, route(s)),
  }
}
