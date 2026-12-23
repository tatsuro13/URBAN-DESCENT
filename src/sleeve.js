import * as T from 'three/webgpu'
import { Batch, paint } from './geometry.js'

// A ridged textile tube from cuff to elbow. Stitch lines follow the folds.
export function textile() {
  const cloth = paint(128, 128, (c) => {
    c.fillStyle = '#f1f0ec'
    c.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 128; y += 4) {
      for (let x = 0; x < 128; x += 4) {
        c.fillStyle = '#b5b4b0'
        c.fillRect(x, y, 2, 2)
        c.fillStyle = '#ffffff'
        c.fillRect(x + 2, y + 2, 2, 2)
      }
    }
  })
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping
  return new T.MeshPhongMaterial({ map: cloth, vertexColors: true, shininess: 6, specular: 0x121316 })
}

export function sleeve(scene, material, k) {
  const b = new Batch()
  const at = (u, v) => {
    const theta = Math.PI * 2 * u
    const wrinkle = Math.sin(51 * v + Math.sin(theta * 3 + v * 7) * 1.8)
    const radius =
      0.052 +
      0.044 * Math.sqrt(v) +
      (0.005 * wrinkle + 0.002 * Math.sin(131 * v + theta)) * Math.min(1, v * 8)
    return [radius * Math.cos(theta), radius * 0.88 * Math.sin(theta), v * 0.52]
  }
  const cols = 36,
    rows = 90
  for (let j = 0; j < rows; j++) {
    const v = j / rows,
      next = (j + 1) / rows
    for (let i = 0; i < cols; i++) {
      const u = i / cols,
        right = (i + 1) / cols
      const panel = k === 1 ? i : 17 - i
      const slash = j + panel * 0.72
      const color =
        j < 8
          ? 0x151a20
          : j < 10
            ? 0xf2d8a1
            : panel < 0 || panel > 14
              ? 0x20242b
              : (slash > 18 && slash < 21) || (slash > 24 && slash < 27)
                ? 0x14191d
                : panel === 2
                  ? 0xff9354
                  : 0xeb4c16
      b.quad(at(u, v), at(right, v), at(right, next), at(u, next), color, u * 3, v * 3, right * 3, next * 3)
    }
  }
  const mesh = b.mesh(material, scene, false, false)
  const target = new T.Vector3()
  const wrist = new T.Vector3(k * 0.409, 0.038, 0.116)
  return (fork, lean, load, reach) => {
    mesh.position.copy(wrist).applyQuaternion(fork.quaternion).add(fork.position)
    target.set(k * (0.66 + 0.075 * load) + 0.24 * lean, -0.16 + reach * 0.06, 0.54)
    mesh.lookAt(target)
    mesh.scale.z = mesh.position.distanceTo(target) / 0.52
  }
}
