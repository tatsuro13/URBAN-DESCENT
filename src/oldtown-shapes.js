// What the houses, the terrace and the sights at the start share.
export const shade = (tint, k) => tint.map((v) => v * k)
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)

// A frame of its own for a thing at x, y, z: points right of, above and in front of it.
export const frame = (x, y, z, turn = 0, size = 1) => {
  const c = Math.cos(turn) * size,
    s = Math.sin(turn) * size
  return (i, j, k) => [x + i * c - k * s, y + j * size, z + i * s + k * c]
}

// A block that one sees from below as well. The kit's own has no underside.
export function beam(kit, at, [w, h, d], turn, tint) {
  kit.block(at, [w, h, d], turn, tint)
  const p = frame(...at, turn)
  const [i, k] = [w / 2, d / 2]
  kit.face(p(-i, 0, -k), p(i, 0, -k), p(i, 0, k), p(-i, 0, k), shade(tint, 0.6))
}

// Something turned on a lathe. `profile` is height, radius, height, radius and so on
// from below, and `ribs` darkens every other side.
export function lathe(kit, at, profile, tint, sides = 8, ribs = 1) {
  const rows = []
  for (let n = 0; n < profile.length; n += 2) {
    const [h, r] = [profile[n], profile[n + 1]]
    rows.push(
      span(0, 1, sides).map((u) => {
        const a = (u + 0.5 / sides) * Math.PI * 2
        return at(r * Math.cos(a), h, -r * Math.sin(a))
      }),
    )
  }
  kit.sheet(rows, (_, i) => [i % 2 ? shade(tint, ribs) : tint, 0, 0])
}

// One of the four painted fronts. `cut` leaves out its lowest part, for lower houses.
export function front(kit, index, a, b, c, d, tint, low = tint, cut = 0) {
  const left = 0.002 + index * 0.25
  kit.face(a, b, c, d, tint, left, 0.002 + cut * 0.996, left + 0.246, 0.998, low)
}
