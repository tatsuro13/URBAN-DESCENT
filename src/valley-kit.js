import * as T from 'three/webgpu'
import {
  Fn,
  abs,
  attribute,
  cameraPosition,
  dot,
  max,
  mix,
  normalLocal,
  normalWorld,
  normalize,
  positionLocal,
  positionWorld,
  pow,
  sin,
  smoothstep,
  texture,
  uv,
  varying,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { rnd } from './utils.js'
import { paint } from './geometry.js'
import { air } from './valley-air.js'
import { settled } from './valley-far.js'
import { outline, pictures, quarter, relief, solid } from './surface.js'
import { glows } from './rush.js'
import { puddleMaterial } from './puddles.js'
import groundArt from './art/valley/ground.avif'
import corkArt from './art/valley/cork.avif'
import vineArt from './art/valley/vines.avif'
import villageArt from './art/valley/village.avif'
import townArt from './art/stone.avif'
import peopleArt from './art/supporters.avif'

// Banners and boards of the race: port wine, cream and gold. The first strip
// closes the course, then the common one, then one per stretch.
const strips = [
  'CHEGADA',
  'VALE DO DOURO',
  'MOINHOS',
  'SOBREIRAL',
  'SOCALCOS',
  'ALDEIA',
  'CAIS',
  'DESCIDA  ·  DOURO',
]
export const strip = (name) => {
  const i = Math.max(0, strips.indexOf(name))
  return [1 - (i + 0.97) / 16, 1 - (i + 0.03) / 16]
}
// Below the strips lies the sail that hangs over the finish.
const boards = () =>
  paint(1024, 2048, (c, w) => {
    c.textAlign = 'center'
    c.fillStyle = '#f3e7cc'
    c.fillRect(0, 1024, w, 1024)
    for (let i = 1; i < 8; i++) {
      c.fillStyle = i % 2 ? '#e4d3ae' : '#eadbb9'
      c.fillRect(i * 128 - 2, 1024, 4, 1024)
    }
    for (let y = 0; y < 3; y++)
      for (let x = 0; x < 16; x++) {
        c.fillStyle = (x + y) % 2 ? '#1c1a1a' : '#f8f0de'
        c.fillRect(x * 64, 1024 + 852 + y * 58, 64, 58)
      }
    c.fillStyle = '#6f1730'
    c.fillRect(0, 1024 + 846, w, 8)
    c.fillRect(0, 1024, w, 26)
    c.font = 'italic 900 232px Barlow, sans-serif'
    c.fillText('CHEGADA', 512, 1024 + 790, 960)
    // A bunch of grapes with its leaf, the mark of the valley.
    for (let y = 0; y < 5; y++)
      for (let x = 0; x <= 4 - y; x++) {
        c.beginPath()
        c.arc(512 + (x - (4 - y) / 2) * 78, 1024 + 228 + y * 68, 41, 0, 7)
        c.fillStyle = (x + y) % 2 ? '#6f1730' : '#8a2341'
        c.fill()
        c.beginPath()
        c.arc(500 + (x - (4 - y) / 2) * 78, 1024 + 214 + y * 68, 10, 0, 7)
        c.fillStyle = '#c77c90'
        c.fill()
      }
    c.fillStyle = '#d99a2b'
    c.beginPath()
    c.moveTo(512, 1024 + 190)
    c.bezierCurveTo(560, 1024 + 60, 700, 1024 + 50, 742, 1024 + 120)
    c.bezierCurveTo(690, 1024 + 190, 590, 1024 + 210, 512, 1024 + 190)
    c.fill()
    c.strokeStyle = '#7a5a2a'
    c.lineWidth = 14
    c.beginPath()
    c.moveTo(512, 1024 + 200)
    c.quadraticCurveTo(500, 1024 + 120, 440, 1024 + 80)
    c.stroke()
    for (const [i, word] of strips.entries()) {
      const pale = i === 0 || i === 7
      c.fillStyle = pale ? '#f6ecd4' : '#6f1730'
      c.fillRect(0, i * 128, w, 128)
      c.fillStyle = pale ? '#6f1730' : '#e6b04a'
      c.fillRect(0, i * 128 + 7, w, 5)
      c.fillRect(0, i * 128 + 116, w, 5)
      c.fillStyle = pale ? '#6f1730' : '#fbf1dc'
      c.font = 'italic 900 ' + (i === 0 ? 92 : 82) + 'px Barlow, sans-serif'
      c.fillText(word, 512, i * 128 + (i === 0 ? 96 : 93), 760)
      if (i) continue
      for (let y = 0; y < 5; y++)
        for (let x = 0; x < 6; x++)
          if ((x + y) % 2) for (const at of [6, 886]) c.fillRect(at + x * 22, 14 + y * 20, 22, 20)
    }
  })
// Blue and white tiles, sixteen to a picture: a quartered rose with corner leaves.
const azulejo = () => {
  const map = paint(256, 256, (c) => {
    c.fillStyle = '#eef0ea'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(128, 128)
      c.rotate((i * Math.PI) / 2)
      c.fillStyle = '#1d4aa0'
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(18, -40, 60, -46, 58, -92)
      c.bezierCurveTo(34, -78, 10, -70, 0, -100)
      c.bezierCurveTo(-10, -70, -34, -78, -58, -92)
      c.bezierCurveTo(-60, -46, -18, -40, 0, 0)
      c.fill()
      c.fillStyle = '#5b8bd0'
      c.beginPath()
      c.arc(0, -58, 11, 0, 7)
      c.fill()
      c.fillStyle = '#17387f'
      c.beginPath()
      c.moveTo(128, -128)
      c.bezierCurveTo(74, -124, 62, -104, 66, -66)
      c.bezierCurveTo(104, -62, 124, -74, 128, -128)
      c.fill()
      c.restore()
    }
    c.fillStyle = '#e2ab3d'
    c.beginPath()
    c.arc(128, 128, 15, 0, 7)
    c.fill()
    c.strokeStyle = '#c9ccc4'
    c.lineWidth = 3
    c.strokeRect(1, 1, 254, 254)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
// Hollow clay tiles in rows, light on their backs and dark in the channels.
const clay = () => {
  const map = paint(256, 256, (c) => {
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 8; x++) {
        const k = 0.78 + 0.34 * rnd(x, y, 31)
        const g = c.createLinearGradient(x * 32, 0, x * 32 + 32, 0)
        const tone = (f) =>
          'rgb(' + [196, 104, 66].map((v) => Math.min(255, Math.round(v * k * f))).join() + ')'
        g.addColorStop(0, tone(0.36))
        g.addColorStop(0.28, tone(0.86))
        g.addColorStop(0.55, tone(1.12))
        g.addColorStop(0.86, tone(0.72))
        g.addColorStop(1, tone(0.36))
        c.fillStyle = g
        c.fillRect(x * 32, y * 64, 32, 64)
        c.fillStyle = 'rgba(38, 16, 10, 0.55)'
        c.fillRect(x * 32, y * 64 + 58, 32, 6)
      }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}

export async function materials(grain, pause, hidden) {
  // One picture at a time, or painting all of them would hold up the page.
  const done = async (map) => {
    await pause(true)
    return map
  }
  const [soil, cork, vine, village, town, crowd] = await pictures(
    groundArt,
    corkArt,
    vineArt,
    villageArt,
    townArt,
    peopleArt,
  )
  // The painted row of vines goes on for ever.
  vine.wrapS = T.RepeatWrapping
  const gravel = await done(quarter(soil, 0, 0)),
    granite = await done(quarter(soil, 1, 0)),
    straw = await done(quarter(soil, 0, 1)),
    schist = await done(quarter(soil, 1, 1))
  const paving = await done(quarter(town, 0, 0, T.MirroredRepeatWrapping)),
    pine = await done(quarter(town, 1, 1, T.MirroredRepeatWrapping))
  soil.dispose()
  town.dispose()
  hidden.push(gravel, straw)

  const lit = (options = {}) => {
    const material = new T.MeshLambertNodeMaterial({ vertexColors: true, side: T.DoubleSide, ...options })
    material.positionNode = settled(positionLocal)
    return material
  }
  const surfaced = (map, depth, glow = 1) => {
    const material = lit()
    const color = texture(map, uv()).rgb.mul(glow).toVar()
    material.colorNode = solid(color)
    material.normalNode = relief(color, depth)
    return material
  }

  // Trail, straw, bare rock and leaf litter grow into each other. The red and
  // green texture coordinates say how much rock and how much trail there is.
  const earth = lit()
  {
    const at = positionWorld.xz
    const share = uv()
    const color = Fn(() => {
      const patch = texture(grain, at.div(17)).r
      const bits = texture(grain, at.div(2.6)).b
      const loose = patch.mul(0.9).add(bits.mul(0.35)).sub(0.62)
      const path = texture(gravel, at.div(2.3)).rgb
      const grass = texture(straw, at.div(2.9).add(patch.mul(0.12))).rgb
      const rock = texture(granite, at.div(3.1)).rgb
      const c = mix(grass, path, smoothstep(0.38, 0.62, share.y.add(loose.mul(0.8)))).toVar()
      c.assign(mix(c, rock, smoothstep(0.42, 0.58, share.x.add(loose.mul(0.9)))))
      return c.mul(patch.mul(0.5).add(0.76))
    })().toVar()
    earth.colorNode = solid(color)
    earth.normalNode = relief(color, 0.055)
  }
  // Granite is mapped from three sides, so boulders need no coordinates.
  const rock = lit()
  {
    const p = positionWorld.div(2.4)
    const share = pow(normalWorld.abs(), vec3(4)).toVar()
    const grit = texture(granite, p.zy)
      .rgb.mul(share.x)
      .add(texture(granite, p.xz).rgb.mul(share.y))
      .add(texture(granite, p.xy).rgb.mul(share.z))
      .div(share.x.add(share.y).add(share.z))
    // Rain has streaked the old faces. Lift the speckle towards its mean tone.
    const old = texture(grain, vec2(positionWorld.x.add(positionWorld.z).div(5), positionWorld.y.div(13))).r
    const color = mix(grit, vec3(0.36, 0.34, 0.31), 0.42)
      .mul(old.mul(0.9).add(0.72))
      .toVar()
    rock.colorNode = solid(color)
    rock.normalNode = relief(color, 0.06)
  }
  // Limewash with rain streaks and a little sunlight gathered in its bumps.
  const lime = lit()
  {
    const p = positionWorld
    const stain = texture(grain, vec2(p.x.add(p.z).div(3.1), p.y.div(9))).r
    const bits = texture(grain, vec2(p.x.add(p.z).div(1.3), p.y.div(1.3))).b
    lime.colorNode = solid(vec3(1).mul(stain.mul(0.34).add(0.74)).mul(bits.mul(0.12).add(0.92)))
  }

  // Sailcloth and flags: the sun shines through from behind.
  const canvas = lit()
  {
    const ray = normalize(positionWorld.sub(cameraPosition))
    const through = pow(max(dot(ray, air.sun), 0), 2).mul(air.shine)
    canvas.emissiveNode = attribute('color', 'vec3').mul(through.mul(0.6).add(0.05))
  }

  // Painted leaves and people carry their own light.
  const cutout = (map, sway = 0, sheer = 0, crown = false, tone = (rgb) => rgb) => {
    const material = new T.MeshBasicNodeMaterial({
      map,
      vertexColors: true,
      side: T.DoubleSide,
      alphaTest: 0.5,
      alphaToCoverage: true,
    })
    const local = positionLocal
    if (sway) {
      const gust = sin(air.clock.mul(1.7).add(local.x.mul(0.35)).add(local.z.mul(0.27)))
      const free = uv().y
      material.positionNode = settled(
        local.add(vec3(gust.mul(free).mul(sway), 0, gust.mul(free).mul(sway * 0.6))),
      )
    } else material.positionNode = settled(local)
    const image = texture(map, uv())
    const ray = normalize(positionWorld.sub(cameraPosition))
    // A bough seen edge-on would turn into a dark splinter.
    const broad = crown ? smoothstep(0.1, 0.34, abs(dot(ray, varying(normalLocal)))) : 1
    const cover = outline(map, image.a).mul(broad)
    // Leaves between the rider and the sun light up.
    const through = pow(max(dot(ray, air.sun), 0), 3)
      .mul(air.shine)
      .mul(sheer)
    // Around a cut-out the picture is black, which must not darken its rim.
    const paint = crown ? image.rgb.div(max(image.a, 0.3)) : image.rgb
    material.colorNode = vec4(tone(paint).mul(through.add(1)).mul(air.tintNode), cover)
    return material
  }
  // Boughs for the crowns near the rider, cut from the painted oak in ragged
  // outlines, so that no straight edge shows. The first is the top of the crown.
  const boughs = paint(1536, 1024, (c) => {
    const unit = cork.image.width / 700
    const cut = (x, y, w, h, [sx, sy, sw, sh], blobs) => {
      const layer = document.createElement('canvas')
      layer.width = w
      layer.height = h
      const d = layer.getContext('2d')
      d.drawImage(cork.image, sx * unit, sy * unit, sw * unit, sh * unit, 0, 0, w, h)
      d.globalCompositeOperation = 'destination-in'
      d.beginPath()
      for (const [u, v, r] of blobs) {
        d.moveTo(u + r, v)
        d.arc(u, v, r, 0, 7)
      }
      d.fill()
      c.drawImage(layer, x, y)
    }
    const fringe = Array.from({ length: 13 }, (_, i) => [
      40 + i * 79,
      330 + 46 * rnd(i, 21),
      76 + 34 * rnd(i, 22),
    ])
    cut(
      0,
      0,
      1024,
      512,
      [0, 0, 700, 350],
      [...fringe, ...[90, 270, 450, 620, 800, 950].map((u) => [u, 150, 250])],
    )
    const cloud = (seed) => [
      [256, 256, 176],
      ...Array.from({ length: 15 }, (_, i) => {
        const a = (i / 15) * 6.283,
          r = 34 + 34 * rnd(i, seed, 23)
        return [256 + Math.cos(a) * (236 - r), 256 + Math.sin(a) * (236 - r), r]
      }),
    ]
    cut(1024, 0, 512, 512, [115, 6, 230, 205], cloud(1))
    cut(0, 512, 512, 512, [442, 36, 245, 235], cloud(2))
    cut(512, 512, 512, 512, [482, 262, 212, 212], cloud(3))
    cut(1024, 512, 512, 512, [6, 150, 228, 236], cloud(4))
  })
  // Two strips cut from the cork oak: the bare red trunk and the rough grey bark.
  const bark = paint(256, 512, (c) => {
    const cut = (x, y, w, h, top) => {
      for (let i = 0; i < 2; i++) {
        c.save()
        c.translate(i ? 256 : 0, top)
        c.scale(i ? -1 : 1, 1)
        c.drawImage(cork.image, x, y, w, h, 0, 0, 128, 256)
        c.restore()
      }
    }
    cut(404, 640, 96, 150, 0)
    cut(412, 1180, 100, 340, 256)
  })
  bark.wrapS = T.RepeatWrapping
  await pause(true)

  const mats = {
    earth,
    rock,
    lime,
    schist: surfaced(schist, 0.075, vec3(1.62, 1.42, 1.24)),
    cobble: surfaced(paving, 0.05),
    timber: surfaced(pine, 0.016),
    bark: surfaced(bark, 0.05),
    house: lit({ map: village }),
    solid: lit(),
    tile: lit({ map: await done(azulejo()) }),
    roof: surfaced(clay(), 0.05),
    print: lit({ map: await done(boards()) }),
    cloth: canvas,
    glow: glows(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })),
    leaves: cutout(cork, 0.05, 0.35),
    boughs: cutout(boughs, 0.05, 0.35, true),
    // The same boughs in the grey green of olive leaves.
    olive: cutout(boughs, 0.05, 0.5, true, (rgb) =>
      pow(dot(rgb, vec3(0.35, 0.55, 0.1)), 0.72).mul(vec3(1.02, 1.1, 0.74)),
    ),
    vines: cutout(vine, 0.045, 0.75),
    people: cutout(crowd),
    puddle: puddleMaterial(),
  }
  return mats
}
