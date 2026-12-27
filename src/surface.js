import * as T from 'three/webgpu'
import {
  attribute,
  clamp,
  dFdx,
  dFdy,
  dot,
  faceDirection,
  float,
  fwidth,
  length,
  max,
  normalView,
  normalize,
  positionView,
  smoothstep,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { paint } from './geometry.js'

export async function pictures(...urls) {
  const loader = new T.TextureLoader()
  return Promise.all(
    urls.map(async (url) => {
      const map = await loader.loadAsync(url)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      return map
    }),
  )
}

// One of the four surfaces painted on a square sheet, as a picture that repeats.
export function quarter(map, x, y, wrap = T.RepeatWrapping) {
  const size = map.image.width / 2
  const tile = paint(640, 640, (c) =>
    c.drawImage(map.image, x * size, y * size, size, size, 0, 0, 640, 640),
  )
  tile.wrapS = tile.wrapT = wrap
  return tile
}

// What the corners of a triangle say is read at the middle of a pixel, even if only a rim
// of the pixel is covered. For a triangle thinner than that the middle lies far outside,
// where a colour runs up beyond every lamp: the pixel sparkles. This one is read where the
// triangle is.
export const inside = (node) => varying(node).setInterpolation('perspective', 'centroid')
export const painted = inside(attribute('color', 'vec3'))

// The shadow pass asks every colour for its opacity. One answer for all solid
// things lets them share a program there, instead of bringing one each.
export const solid = (color) => Object.defineProperty(vec4(color, 1), 'a', { value: float(1) })

// The surface tilts where its picture gets lighter or darker, which is enough
// relief for gravel, slate and bark under a low sun.
export function relief(color, depth) {
  const height = dot(color, vec3(0.33, 0.5, 0.17)).mul(depth)
  const sx = dFdx(positionView),
    sy = dFdy(positionView)
  const r1 = sy.cross(normalView),
    r2 = normalView.cross(sx)
  const det = sx.dot(r1).mul(faceDirection)
  const tilt = r1
    .mul(dFdx(height))
    .add(r2.mul(dFdy(height)))
    .mul(det.sign())
  const near = smoothstep(55, 12, length(positionView))
  return normalize(det.abs().mul(normalView).sub(tilt.mul(near)))
}

// Coverage of a painted cut-out. Its outline is measured against the pixel, or
// thin leaves would vanish in the distance.
export function outline(map, alpha) {
  const size = vec2(map.image.width, map.image.height)
  const blur = max(
    length(fwidth(uv().mul(size)))
      .mul(0.5)
      .log2(),
    0,
  )
  return clamp(alpha.mul(blur.mul(0.22).add(1)), 0, 1)
}
