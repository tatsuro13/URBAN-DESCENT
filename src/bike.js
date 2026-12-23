import * as T from 'three/webgpu'
import { Batch } from './geometry.js'

const black = 0x141823,
  rubber = 0x161517,
  grey = 0x434653,
  silver = 0xb5b6b1
const ring = (batch, at, r, t, c) =>
  batch.shape(new T.TorusGeometry(r, t, 8, 44), at, [1, 1, 1], c, [0, Math.PI / 2, 0])

export function makeWheel() {
  const b = new Batch()
  ring(b, [0, 0, 0], 0.328, 0.036, rubber)
  ring(b, [0, 0, 0], 0.294, 0.017, black)
  ring(b, [0, 0, 0], 0.303, 0.012, grey)
  ring(b, [-0.055, 0, 0], 0.093, 0.009, silver)
  b.rod([-0.071, 0, 0], [0.071, 0, 0], 0.029, grey)
  for (let j = 0; j < 32; j++) {
    const t = (j * Math.PI) / 16
    const y = Math.cos(t),
      z = Math.sin(t)
    b.rod([0.042 * (j % 2 ? 1 : -1), -0.019 * z, 0.019 * y], [0, 0.29 * y, 0.29 * z], 0.0017, 0x939595)
    if (j % 4 === 0) b.rod([-0.055, 0, 0], [-0.055, 0.092 * y, 0.092 * z], 0.005, silver)
  }
  for (let j = 0; j < 66; j++) {
    const t = (j * Math.PI) / 33
    for (const k of [-1, 1]) {
      const s = t + k * 0.018
      b.box(k * 0.017, 0.359 * Math.cos(s), 0.359 * Math.sin(s), 0.031, 0.016, 0.018, 0x242329, [s, 0, 0])
    }
  }
  return b
}
