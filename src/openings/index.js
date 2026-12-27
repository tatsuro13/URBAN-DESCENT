// The opening picture of every course: where the camera stands, what it looks at, and
// where the name of the place stands. `wide` is made for a picture of 3:2 and `tall`
// for one of 9:16; other screens cut it like a poster that covers them.
//
// `eye` and `look` are places on the map, `fov` the height of the view in degrees.
// `words` are [text, where the middle of its foot stands, turn, height of a capital,
// options for word()]. `sway` is how far the camera drifts to the right, up and ahead.
// `through` are the places the flight to the start line passes, for each of the two.
// The name stays up until the rider is `until` metres down the course, and without it
// only as long as the opening picture.
import { porto } from './porto.js'
import { douro } from './douro.js'
import { newyork } from './newyork.js'
import { kyoto } from './kyoto.js'

export const openings = { porto, douro, newyork, kyoto }
