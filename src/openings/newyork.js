// From above the start line over the terrace of the tower: its gate and the lane that
// drops along the golden wall on the left, the name on its boom over the avenues, the
// bridge and the harvest moon.
const degrees = Math.PI / 180
const ahead = ([x, y, z], yaw, pitch, d = 100) => [
  x + Math.sin(yaw * degrees) * Math.cos(pitch * degrees) * d,
  y + Math.sin(pitch * degrees) * d,
  z - Math.cos(yaw * degrees) * Math.cos(pitch * degrees) * d,
]
const wide = [-30, 13, 18],
  tall = [-24, 13, 6]
export const newyork = {
  wide: {
    eye: wide,
    look: ahead(wide, 89, -8.5),
    fov: 48,
    words: [['NEW YORK', [63.1, 6.6, -12.3], -56 * degrees, 14, { align: 0 }]],
  },
  tall: {
    eye: tall,
    look: ahead(tall, 92.3, -8),
    fov: 70,
    words: [
      ['NEW', [66.9, 23.9, -5.5], -60 * degrees, 12.5, { align: 0 }],
      ['YORK', [64, 9.5, -10.5], -60 * degrees, 12.5, { align: 0 }],
    ],
  },
  sway: [1.3, 0.35, 2],
  // Down into the middle of the lane before the gate, so that its posts frame the numbers.
  through: { wide: [[-18, 9, 6.4], [-8, 4.2, 0.4]], tall: [[-16, 8.6, 2.6], [-8, 4.2, 0.2]] },
  until: 88,
}
