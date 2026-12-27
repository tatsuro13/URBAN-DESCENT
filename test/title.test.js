import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three/webgpu'
import { courses } from '../src/courses/index.js'
import { plaster, word } from '../src/letters.js'
import { openings } from '../src/openings/index.js'
import { title } from '../src/title.js'

const names = { porto: 'PORTO', douro: 'DOURO', newyork: 'NEWYORK', kyoto: '京都' }
const screens = [
  [1440, 900],
  [2560, 1080],
  [1024, 768],
  [844, 390],
  [390, 844],
  [768, 1024],
]
// The rider at the line, where every flight ends.
function rider({ route }, w, h) {
  const { x, y, z, a } = route(0)
  const camera = new T.PerspectiveCamera(76, w / h, 0.045, 500)
  camera.position.set(x, y + 1.48, z)
  camera.rotation.set(0, -a, 0, 'YXZ')
  return camera
}

test('every opening picture spells the name of its place', () => {
  for (const { id } of courses)
    for (const shape of ['wide', 'tall']) {
      const { words } = openings[id][shape]
      assert.equal(words.map(([text]) => text.replace(/\s/g, '')).join(''), names[id], id + ' ' + shape)
    }
})

test('letters stand on their foot, a capital one unit high, and are solid', () => {
  const box = new T.Box3()
  for (const sign of 'PORTDUNEWYK京都123') {
    const { geometry } = word(sign, plaster()).children[0]
    box.copy(geometry.boundingBox)
    assert.ok(Math.abs(box.min.y) < 0.02, sign + ' stands at ' + box.min.y)
    assert.ok(box.max.y > 0.98 && box.max.y < 1.35, sign + ' is ' + box.max.y + ' high')
    assert.ok(Math.abs(box.max.z + box.min.z) < 1e-6 && box.max.z > 0.05, sign + ' is thick on both sides alike')
    // What a closed surface holds, with its faces turned outwards.
    const at = geometry.attributes.position
    const [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()]
    let holds = 0
    for (let i = 0; i < at.count; i += 3) {
      for (const [k, corner] of [a, b, c].entries()) corner.fromBufferAttribute(at, i + k)
      holds += a.dot(b.cross(c)) / 6
    }
    assert.ok(holds > 0.02, sign + ' holds ' + holds)
  }
})

test('letters set one below the other do not touch, and the last one stands on the ground', () => {
  const [upper, lower] = word('京都', plaster(), { down: true }).children
  assert.equal(lower.position.y, 0)
  assert.ok(upper.position.y > lower.geometry.boundingBox.max.y)
})

test('the live picture is cut like a photograph that covers the screen', () => {
  for (const course of courses)
    for (const [w, h] of screens) {
      const opening = title()
      opening.raise(course)
      const camera = rider(course, w, h)
      opening.film(camera, w, h, 0, 0)
      const shape = w >= h ? 'wide' : 'tall'
      const { eye, fov } = openings[course.id][shape]
      assert.ok(camera.position.distanceTo(new T.Vector3(...eye)) < 1e-9)
      const shown = Math.tan((camera.fov * Math.PI) / 360),
        whole = Math.tan((fov * Math.PI) / 360),
        ratio = shape === 'wide' ? 1.5 : 9 / 16
      // Either the full height or the full width of the photograph is on the screen, never more.
      const [tall, wide] = [shown / whole, (shown * (w / h)) / (whole * ratio)]
      assert.ok(Math.abs(Math.max(tall, wide) - 1) < 1e-9, course.id + ' at ' + w + 'x' + h)
    }
})

test('the flight ends in the eyes of the rider, without a jump', () => {
  for (const course of courses)
    for (const [w, h] of [screens[0], screens[4]]) {
      const opening = title()
      opening.raise(course)
      const end = rider(course, w, h)
      let last = null
      for (let i = 0; i <= 180; i++) {
        const camera = rider(course, w, h)
        opening.film(camera, w, h, i / 180, 0)
        const told = course.id + ' ' + w + 'x' + h + ' at ' + (i / 180).toFixed(2)
        assert.ok(camera.position.toArray().every(Number.isFinite) && camera.fov > 5 && camera.fov < 130, told)
        // 1.5 seconds in 180 steps: 2 m in one of them are 240 m/s.
        if (last) assert.ok(camera.position.distanceTo(last) < 2, told + ' moves ' + camera.position.distanceTo(last))
        last = camera.position.clone()
      }
      assert.ok(last.distanceTo(end.position) < 1e-6, course.id)
    }
})
