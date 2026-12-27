// The Douro at the first light, from the summit where the ramp begins. The name stands
// across the valley, a kilometre and a half away and as high as a mountain: glass filled
// with port wine, its feet in the sea of mist. In the wide picture it grows towards the sun,
// which comes up in its last O. In the upright one it is a row that runs away towards the
// sun. The rider heads for it along the ridge until the mist of the wood closes. The camera
// looks at a place far away, so while it drifts only the foreground moves.
const glass = { deep: 0.3, edge: 0.05 }
export const douro = {
  wide: { eye: [-2.8, 2.7, 5.2], look: [30.3, -16.4, -87.2], fov: 54,
    words: [
      // Nothing to read, but the sun throws its shadows around the first word.
      ['', [0, -4, -12], 0, 1, { down: true }],
      ['DOURO', [462, -315, -1571], -0.541, 360, glass],
    ] },
  tall: { eye: [-3.2, 4.8, 7.5], look: [46.1, -31.9, -71.4], fov: 68,
    words: [['DOURO', [655, -247, -898], 0.341, 158, glass]] },
  sway: [0.35, 0.14, 0.6],
  through: { wide: [[-1.3, 2.35, 2.6]], tall: [[-1.5, 2.6, 3.4]] },
  until: 720,
}
