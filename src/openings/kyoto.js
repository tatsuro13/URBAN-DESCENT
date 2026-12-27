// 京都 from the hall of the shrine, where the ride begins: two lanterns as high as a house
// stand left and right of the way, at the far end of the yard.
const foot = -9.9,
  far = -46
const stuff = { deep: 0.2, edge: 0.03 }
export const kyoto = {
  wide: {
    eye: [0, 2.4, 5],
    look: [0, 0.99, -5],
    fov: 52,
    words: [
      // Nothing to read, but the sun throws its shadows around the first word.
      ['', [0, -8, -28], 0, 1, { down: true }],
      ['京', [-15.3, foot - 0.2, far], 0, 12.6, stuff],
      ['都', [12.2, foot, far], 0, 12.6, stuff],
    ],
  },
  tall: {
    eye: [0, 2.6, 5.5],
    // As far away as the signs, so that they keep their place while the camera drifts.
    look: [0.85, -9.9, -44.5],
    fov: 60,
    // Side by side they would fill the picture, one below the other they would get too small.
    words: [
      ['京', [-5.4, -3.5, -58], 0, 8.75, stuff],
      ['都', [5.75, -7.25, -44], 0, 7.55, stuff],
    ],
  },
  sway: [0.35, 0.12, 0.6],
  through: { wide: [[0, 1.95, 2.4]], tall: [[0, 1.95, 2.4]] },
  until: 76,
}
