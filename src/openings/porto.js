// From the viewpoint terrace at the top of the old town, in the shade of a tiled house. The
// name goes down the hill on five narrow houses, one letter each. To the right of it the
// ramp leaves the terrace through the start gate, and behind lie the bridge, the river
// and the sea.
const words = [
  ['P', [-33, 3.2, -54.3], -0.244, 7, {}],
  ['O', [-26.2, 1.7, -52.6], -0.244, 7, {}],
  ['R', [-19.1, 0.2, -50.9], -0.244, 7, {}],
  ['T', [-12.6, -1.3, -49.2], -0.244, 7, {}],
  ['O', [-5.6, -2.8, -47.5], -0.244, 7, {}],
]
export const porto = {
  wide: { eye: [-4, 8, 24], look: [-9.2, 2.2, -25.5], fov: 36, words },
  // From further right, down the row of houses, with the gate below the name.
  tall: { eye: [4, 8.5, 12], look: [-11.2, -3.6, -34.1], fov: 63, words },
  sway: [0.8, 0.2, 0.5],
  through: { wide: [], tall: [] },
  until: 20,
}
