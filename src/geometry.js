import * as T from 'three/webgpu'

const box = new T.BoxGeometry()
const ball = new T.SphereGeometry(1, 16, 12)
const rod = new T.CylinderGeometry(1, 1, 1, 10)
const v = new T.Vector3(),
  n = new T.Vector3(),
  color = new T.Color()
const dir = new T.Vector3(),
  up = new T.Vector3(0, 1, 0)
const m = new T.Matrix4(),
  normal = new T.Matrix3(),
  q = new T.Quaternion(),
  euler = new T.Euler()
const position = new T.Vector3(),
  scale = new T.Vector3()

// Collect static shapes by material. Preserve shared vertices, normals and UVs.
export class Batch {
  pos = []
  normals = []
  rgb = []
  uv = []
  index = []
  shape(g, xyz, size, c, rot) {
    const start = this.pos.length / 3
    if (Array.isArray(rot)) q.setFromEuler(euler.set(...rot, 'YXZ'))
    else if (!rot) q.identity()
    m.compose(position.fromArray(xyz), q, scale.fromArray(size))
    normal.getNormalMatrix(m)
    color.set(c)
    const attr = g.attributes
    for (let i = 0; i < attr.position.count; i++) {
      v.fromBufferAttribute(attr.position, i).applyMatrix4(m)
      n.fromBufferAttribute(attr.normal, i).applyNormalMatrix(normal)
      this.pos.push(v.x, v.y, v.z)
      this.normals.push(n.x, n.y, n.z)
      this.rgb.push(color.r, color.g, color.b)
      this.uv.push(attr.uv.getX(i), attr.uv.getY(i))
    }
    for (const x of g.index.array) this.index.push(start + x)
  }
  box(x, y, z, w, h, d, c, rot) {
    this.shape(box, [x, y, z], [w, h, d], c, rot)
  }
  ball(x, y, z, w, h, d, c, rot) {
    this.shape(ball, [x, y, z], [w, h, d], c, rot)
  }
  rod(a, b, r, c, r2 = r) {
    dir.fromArray(b).sub(v.fromArray(a))
    const len = dir.length()
    q.setFromUnitVectors(up, dir.normalize())
    const geom = r2 === r ? rod : new T.CylinderGeometry(r2 / r, 1, 1, 14)
    this.shape(geom, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, len, r], c, q)
  }
  quad(a, b, c, d, tint = 0xffffff, u = 0, v0 = 0, u1 = 1, v1 = 1) {
    const i = this.pos.length / 3
    this.pos.push(...a, ...b, ...c, ...d)
    dir.fromArray(a)
    n.fromArray(b).sub(dir).cross(v.fromArray(c).sub(dir)).normalize()
    const colors = Array.isArray(tint) ? tint : null
    for (let j = 0; j < 4; j++) {
      color.set(colors ? colors[j] : tint)
      this.rgb.push(color.r, color.g, color.b)
      this.normals.push(n.x, n.y, n.z)
    }
    this.uv.push(u, v0, u1, v0, u1, v1, u, v1)
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  mesh(material, parent, cast = true, receive = true) {
    if (!this.index.length) return
    const g = new T.BufferGeometry()
    for (const [attr, values, num] of [
      ['position', this.pos, 3],
      ['normal', this.normals, 3],
      ['color', this.rgb, 3],
      ['uv', this.uv, 2],
    ]) {
      g.setAttribute(attr, new T.Float32BufferAttribute(values, num))
    }
    g.setIndex(this.index)
    const mesh = new T.Mesh(g, material)
    mesh.castShadow = cast
    mesh.receiveShadow = receive
    parent.add(mesh)
    return mesh
  }
}
const easel = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
const framed = (canvas) => {
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export function paint(w, h, draw) {
  const c = easel(w, h)
  draw(c.getContext('2d'), w, h)
  return framed(c)
}
// The same for a sheet so full that its painter takes breaks.
export async function paintSlowly(w, h, draw) {
  const c = easel(w, h)
  await draw(c.getContext('2d'), w, h)
  return framed(c)
}
