import * as T from 'three/webgpu'
import { paint, paintSlowly } from './geometry.js'
import { rnd } from './utils.js'

// Everything that is written in this city is painted here, with invented names.
const face = (size, style = '800') => style + ' ' + size + 'px Barlow, sans-serif'

const red = '#ff3a22',
  orange = '#ff7a1e',
  amber = '#ffb12e',
  white = '#ffeccb',
  // White tubes glow so much that their letters would run together.
  ivory = '#9c8a68',
  green = '#3fe58c',
  blue = '#5aa8ff',
  teal = '#4fdcd6',
  rose = '#ff5a6e'

// Signs that hang along a wall: text, colour, width of 128 px high strips, make.
const across = [
  ['OPEN ALL NIGHT', red, 704, 'tube'],
  ['BLUE FINCH', blue, 576, 'script'],
  ['ORPHEA', amber, 512, 'bulbs'],
  ['BAR', red, 256, 'tube'],
  ['MIRABEL', white, 512, 'bulbs'],
  ['LUCKY RING DONUTS', rose, 832, 'script'],
  ['BILLIARDS', green, 512, 'tube'],
  ['LAUNDRY', teal, 448, 'tube'],
  ['NOODLES', orange, 448, 'tube'],
  ['OYSTERS', ivory, 448, 'tube'],
  ['COCKTAILS', rose, 512, 'script'],
  ['LIQUORS', red, 448, 'tube'],
  ['TAILOR', amber, 384, 'box'],
  ['LOANS', amber, 320, 'tube'],
  ['FLOWERS', green, 448, 'script'],
  ['CAMERAS', white, 448, 'box'],
  ['RECORDS', orange, 448, 'tube'],
  ['PIZZA', red, 320, 'tube'],
  ['THE LAST FERRY', white, 640, 'marquee'],
  ['PAPER MOTH', white, 512, 'marquee'],
  ['TONIGHT 8 PM', white, 576, 'marquee'],
  ['MOON OVER ALDER STREET', white, 896, 'marquee'],
  ['TICKETS', amber, 384, 'bulbs'],
  ['SUBWAY', white, 448, 'enamel'],
  ['HARBOR GATE', white, 576, 'enamel'],
  ['ALDER STREET', white, 576, 'enamel'],
  ['arrow', amber, 384, 'arrow'],
  ['HOT DOGS', amber, 448, 'box'],
  ['STAGE DOOR', white, 512, 'box'],
  ['ROOMS', red, 320, 'tube'],
  ['DELICATESSEN', ivory, 576, 'tube'],
  ['LUNCHEONETTE', teal, 640, 'tube'],
  ['BAKERY', amber, 384, 'script'],
  ['FLORIST', rose, 384, 'script'],
  ['FRUIT', orange, 320, 'tube'],
  ['PIANOS', blue, 384, 'script'],
]
// Blades that stand out over the street, letters one below the other.
const down = [
  ['HOTEL', red, 'tube'],
  ['LORELEI', amber, 'bulbs'],
  ['DANCE', rose, 'tube'],
  ['MIRABEL', white, 'bulbs'],
  ['ORPHEA', orange, 'bulbs'],
  ['JAZZ', blue, 'tube'],
  ['STEAKS', red, 'tube'],
  ['PARKING', green, 'tube'],
  ['BALLROOM', white, 'bulbs'],
  ['TANGO', amber, 'tube'],
  ['DINER', teal, 'tube'],
  ['THEATRE', red, 'bulbs'],
]
const size = 2048
const high = 128,
  deep = 896
const places = new Map()
{
  // The blades fill the foot of the sheet, the strips lie in nine rows above, the
  // longest first, each in the first row that has room for it.
  const rows = []
  for (const [name, , w] of [...across].sort((a, b) => b[2] - a[2])) {
    let row = rows.findIndex((x) => x + w <= size)
    if (row < 0) row = rows.push(0) - 1
    places.set(name, [rows[row], row * high, w, high])
    rows[row] += w
  }
  for (const [i, [name]] of down.entries()) places.set('|' + name, [i * 168, size - deep, 160, deep])
}
// The place of a sign on the sheet: u0, v0, u1, v1 and how wide it is for its height.
export function sign(name) {
  const [x, y, w, h] = places.get(name)
  return { u0: (x + 1) / size, u1: (x + w - 1) / size, v0: 1 - (y + h - 1) / size, v1: 1 - (y + 1) / size, wide: w / h }
}

const tubeText = (c, draw, color) => {
  c.lineJoin = c.lineCap = 'round'
  // The glow on the panel, the coloured tube, and its nearly white heart.
  c.shadowColor = color
  c.shadowBlur = 26
  c.strokeStyle = color
  c.lineWidth = 11
  c.globalAlpha = 0.55
  draw()
  c.globalAlpha = 1
  c.shadowBlur = 9
  c.lineWidth = 8
  draw()
  c.shadowBlur = 0
  c.strokeStyle = 'rgba(255, 246, 226, 0.9)'
  c.lineWidth = 2.6
  draw()
}
const bulbRow = (c, x0, y0, x1, y1, color, gap = 17) => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / gap))
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n,
      y = y0 + ((y1 - y0) * i) / n
    const g = c.createRadialGradient(x, y, 0, x, y, 8.5)
    g.addColorStop(0, '#fff6dc')
    g.addColorStop(0.34, color)
    g.addColorStop(1, 'rgba(255, 150, 40, 0)')
    c.fillStyle = g
    c.fillRect(x - 9, y - 9, 18, 18)
  }
}
const frame = (c, w, h, color) => {
  bulbRow(c, 11, 11, w - 11, 11, color)
  bulbRow(c, 11, h - 11, w - 11, h - 11, color)
  bulbRow(c, 11, 11, 11, h - 11, color)
  bulbRow(c, w - 11, 11, w - 11, h - 11, color)
}
const makes = {
  tube(c, text, color, w, h) {
    c.fillStyle = '#0d0b0d'
    c.fillRect(0, 0, w, h)
    c.font = face(82, '700')
    tubeText(c, () => c.strokeText(text, w / 2, h / 2 + 30, w - 64), color)
    tubeText(
      c,
      () => {
        c.beginPath()
        c.roundRect(12, 12, w - 24, h - 24, 18)
        c.stroke()
      },
      color === red ? amber : red,
    )
  },
  script(c, text, color, w, h) {
    c.fillStyle = '#0b0d14'
    c.fillRect(0, 0, w, h)
    c.font = face(90, 'italic 600')
    tubeText(c, () => c.strokeText(text, w / 2, h / 2 + 26, w - 70), color)
    tubeText(
      c,
      () => {
        c.beginPath()
        c.moveTo(40, h - 20)
        c.quadraticCurveTo(w / 2, h - 40, w - 40, h - 18)
        c.stroke()
      },
      white,
    )
  },
  bulbs(c, text, color, w, h) {
    c.fillStyle = '#3a0d0b'
    c.fillRect(0, 0, w, h)
    c.font = face(88, '900')
    c.shadowColor = color
    c.shadowBlur = 20
    c.fillStyle = color
    c.fillText(text, w / 2, h / 2 + 31, w - 62)
    c.shadowBlur = 0
    c.fillStyle = 'rgba(255, 250, 232, 0.75)'
    c.font = face(82, '700')
    c.fillText(text, w / 2, h / 2 + 29, w - 70)
    frame(c, w, h, amber)
  },
  box(c, text, color, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#b9a47c')
    g.addColorStop(0.5, color === white ? '#d9c9a6' : '#dcb970')
    g.addColorStop(1, '#a88c5c')
    c.fillStyle = '#17120e'
    c.fillRect(0, 0, w, h)
    c.fillStyle = g
    c.fillRect(8, 8, w - 16, h - 16)
    c.font = face(80, '900')
    c.fillStyle = color === white ? '#20303f' : '#7c1c12'
    c.fillText(text, w / 2, h / 2 + 28, w - 50)
  },
  marquee(c, text, color, w, h) {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#c4b088')
    g.addColorStop(0.5, '#e2d2ab')
    g.addColorStop(1, '#b79c6a')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    c.fillStyle = 'rgba(70, 44, 20, 0.5)'
    for (const y of [2, 24, 104, 124]) c.fillRect(0, y, w, 2)
    c.font = face(84, '700')
    c.fillStyle = '#1d1512'
    c.fillText(text, w / 2, h / 2 + 30, w - 40)
  },
  enamel(c, text, color, w, h) {
    c.fillStyle = '#123f36'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#f3ead2'
    c.lineWidth = 5
    c.strokeRect(9, 9, w - 18, h - 18)
    c.font = face(80, '700')
    c.fillStyle = '#fdf5df'
    c.fillText(text, w / 2, h / 2 + 28, w - 48)
  },
  arrow(c, text, color, w, h) {
    c.fillStyle = '#0d0b0d'
    c.fillRect(0, 0, w, h)
    const path = () => {
      c.beginPath()
      c.moveTo(26, 44)
      c.lineTo(w - 128, 44)
      c.lineTo(w - 128, 18)
      c.lineTo(w - 24, 64)
      c.lineTo(w - 128, 110)
      c.lineTo(w - 128, 84)
      c.lineTo(26, 84)
      c.closePath()
      c.stroke()
    }
    tubeText(c, path, red)
    bulbRow(c, 48, 64, w - 60, 64, color, 22)
  },
}

export const neon = (pause) =>
  paintSlowly(size, size, async (c) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, size, size)
    c.textAlign = 'center'
    const into = ([x, y, w, h], draw) => {
      c.save()
      c.beginPath()
      c.rect(x, y, w, h)
      c.clip()
      c.translate(x, y)
      draw(w, h)
      c.restore()
    }
    // Every tube has a halo of its own, which is slow to paint.
    for (const [text, color, , make] of across) {
      into(places.get(text), (w, h) => makes[make](c, text, color, w, h))
      await pause(true)
    }
    for (const [text, color, make] of down) {
      into(places.get('|' + text), (w, h) => {
        c.fillStyle = make === 'bulbs' ? '#33100c' : '#0f0c0e'
        c.fillRect(0, 0, w, h)
        const pitch = (h - 70) / text.length
        const px = Math.min(pitch * 1.12, 168)
        for (const [i, letter] of [...text].entries()) {
          const y = 35 + pitch * (i + 0.5) + px * 0.35
          if (make === 'tube') {
            c.font = face(px, '700')
            tubeText(c, () => c.strokeText(letter, w / 2, y, w - 44), color)
          } else {
            c.font = face(px, '900')
            c.shadowColor = color
            c.shadowBlur = 24
            c.fillStyle = color
            c.fillText(letter, w / 2, y, w - 44)
            c.shadowBlur = 0
            c.fillStyle = 'rgba(255, 250, 232, 0.6)'
            c.font = face(px * 0.93, '700')
            c.fillText(letter, w / 2, y - 3, w - 50)
          }
        }
        if (make === 'bulbs') frame(c, w, h, amber)
        else
          tubeText(
            c,
            () => {
              c.beginPath()
              c.roundRect(12, 12, w - 24, h - 24, 22)
              c.stroke()
            },
            color === red ? amber : red,
          )
      })
      await pause(true)
    }
  })

// Letters cut out of the air, for signs on open scaffolding.
const cutouts = ['HOTEL ALDER', 'LORELEI', 'ORPHEA', 'MIRABEL']
export const cutout = (name) => {
  const i = cutouts.indexOf(name)
  return { u0: 0, u1: 1, v0: 1 - (i + 1) / 4, v1: 1 - i / 4, wide: 4 }
}
export const plates = () =>
  paint(1024, 1024, (c) => {
    c.clearRect(0, 0, 1024, 1024)
    c.textAlign = 'center'
    for (const [i, text] of cutouts.entries()) {
      const color = [red, amber, orange, white][i]
      c.font = face(222, '900')
      c.fillStyle = color
      c.fillText(text, 512, i * 256 + 206, 1000)
      c.font = face(212, '700')
      c.fillStyle = 'rgba(255, 244, 220, 0.55)'
      c.fillText(text, 512, i * 256 + 203, 985)
    }
  })

// ------------------------------------------------------------ printed boards

// Strips of 1024 x 128 px. The race of this night prints white on black and amber.
const strips = [
  'FINISH',
  'URBAN DESCENT  ·  NEW YORK',
  'SKYLINE',
  'ROOFTOPS',
  'FIRE ESCAPE',
  'THE EL',
  'BROADWAY',
  'SUBWAY',
  'PIER',
  'chevrons',
  'hazard',
  'mosaic',
]
export const strip = (name) => {
  const i = Math.max(0, strips.indexOf(name))
  return { u0: 0, u1: 1, v0: 1 - (i + 0.97) / 16, v1: 1 - (i + 0.03) / 16 }
}
// Posters stand in a row at the foot of the sheet.
export const poster = (i) => {
  const n = ((i % 6) + 6) % 6
  return { u0: (n * 170.6 + 3) / 1024, u1: (n * 170.6 + 167) / 1024, v0: 0.004, v1: 0.246 }
}
const playbills = [
  ['PAPER', 'MOTH', '#e9dcbd', '#a3271a'],
  ['THE LAST', 'FERRY', '#173247', '#f0c169'],
  ['LORELEI', 'BAND', '#7c1a16', '#f6e3b6'],
  ['NIGHT', 'RIDE', '#111314', '#ff7a1e'],
  ['ALDER ST', 'FAIR', '#d8b257', '#21324a'],
  ['BLUE', 'FINCH', '#0f2233', '#8fc6ef'],
]
export const boards = () =>
  paint(1024, 2048, (c, w) => {
    c.textAlign = 'center'
    for (const [i, word] of strips.entries()) {
      const y = i * 128
      if (word === 'chevrons') {
        c.fillStyle = '#f1ece0'
        c.fillRect(0, y, w, 128)
        c.fillStyle = '#d0231a'
        for (let x = -128; x < w; x += 128) {
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + 64, y)
          c.lineTo(x + 128, y + 64)
          c.lineTo(x + 64, y + 128)
          c.lineTo(x, y + 128)
          c.lineTo(x + 64, y + 64)
          c.fill()
        }
        continue
      }
      if (word === 'hazard') {
        c.fillStyle = '#e8a417'
        c.fillRect(0, y, w, 128)
        c.fillStyle = '#17130f'
        for (let x = -128; x < w; x += 128) {
          c.beginPath()
          c.moveTo(x, y + 128)
          c.lineTo(x + 64, y + 128)
          c.lineTo(x + 192, y)
          c.lineTo(x + 128, y)
          c.fill()
        }
        continue
      }
      if (word === 'mosaic') {
        // Small glazed stones: a frieze of waves between two borders.
        for (let j = 0; j < 12; j++)
          for (let k = 0; k < 96; k++) {
            const wave = 6 + 2.6 * Math.sin((k / 16) * Math.PI * 2)
            const border = j < 1 || j > 10
            const tone = border ? [188, 128, 48] : j > wave ? [30, 92, 104] : j > wave - 1.6 ? [226, 214, 180] : [120, 38, 30]
            const m = 0.78 + 0.34 * rnd(j, k, 5)
            c.fillStyle = 'rgb(' + tone.map((v) => Math.min(255, v * m) | 0).join(',') + ')'
            c.fillRect((k * w) / 96 + 1, y + (j * 128) / 12 + 1, w / 96 - 1.6, 128 / 12 - 1.6)
          }
        continue
      }
      const finish = i === 0,
        race = i === 1
      c.fillStyle = finish ? '#f4efe2' : race ? '#ff7a1e' : '#101315'
      c.fillRect(0, y, w, 128)
      c.fillStyle = finish ? '#101315' : race ? '#101315' : '#ff9d2e'
      c.fillRect(0, y + 7, w, 5)
      c.fillRect(0, y + 116, w, 5)
      c.fillStyle = finish || race ? '#101315' : '#fbf0da'
      c.font = face(finish ? 104 : race ? 66 : 88, 'italic 900')
      c.fillText(word, 512, y + (finish ? 100 : race ? 87 : 95), 760)
      if (finish)
        for (let a = 0; a < 5; a++)
          for (let b = 0; b < 6; b++) if ((a + b) % 2) for (const at of [6, 886]) c.fillRect(at + b * 22, y + 14 + a * 20, 22, 20)
    }
    for (const [i, [top, foot, ground, ink]] of playbills.entries()) {
      const x = i * 170.6 + 2,
        y = 1544
      c.save()
      c.beginPath()
      c.rect(x, y, 167, 502)
      c.clip()
      c.translate(x, y)
      c.fillStyle = ground
      c.fillRect(0, 0, 167, 502)
      c.fillStyle = c.strokeStyle = ink
      c.font = face(54, '900')
      c.fillText(top, 83, 70, 146)
      c.font = face(66, 'italic 900')
      c.fillText(foot, 83, 470, 146)
      c.lineWidth = 7
      if (i === 0) for (const k of [-1, 1]) for (const r of [34, 56]) {
        c.beginPath()
        c.ellipse(83 + k * r * 0.9, 250 - r * 0.6, r, r * 0.62, k * 0.6, 0, 7)
        c.stroke()
      }
      else if (i === 1) {
        c.beginPath()
        c.arc(83, 210, 52, 0, 7)
        c.fill()
        for (let j = 0; j < 5; j++) c.fillRect(20 + j * 9, 300 + j * 18, 127 - j * 18, 6)
      } else if (i === 2) for (let j = 0; j < 9; j++) c.fillRect(20 + j * 15, 370 - 170 * Math.abs(Math.sin(j * 1.1 + 0.5)), 9, 170 * Math.abs(Math.sin(j * 1.1 + 0.5)) + 10)
      else if (i === 3) for (const k of [48, 118]) {
        c.beginPath()
        c.arc(k, 280, 32, 0, 7)
        c.stroke()
      }
      else if (i === 4) for (let j = 0; j < 12; j++) {
        c.save()
        c.translate(83, 250)
        c.rotate((j * Math.PI) / 6)
        c.fillRect(-4, 20, 8, 62)
        c.restore()
      }
      else {
        c.beginPath()
        c.moveTo(20, 300)
        c.quadraticCurveTo(70, 160, 140, 190)
        c.quadraticCurveTo(110, 240, 150, 330)
        c.quadraticCurveTo(80, 300, 20, 300)
        c.fill()
      }
      // Rain and paste have aged them.
      for (let j = 0; j < 26; j++) {
        c.fillStyle = 'rgba(20, 16, 12, ' + 0.05 * rnd(i, j, 3) + ')'
        c.fillRect(rnd(i, j, 1) * 167, 0, 3 + 14 * rnd(i, j, 2), 502)
      }
      c.restore()
    }
  })

// ---------------------------------------------------------------- painted walls

// Advertisements that were painted on bare brick long ago, three metres wide for
// every two high. Alpha is how thick the paint still is.
const ads = [
  { ground: '#1f4a3c', ink: '#efdfb4', top: 'HOTEL', word: 'ALDER', foot: '200 ROOMS  ·  EVERY ONE WITH BATH' },
  { ground: '#c98a2e', ink: '#1e2a3c', top: 'BLUE FINCH', word: 'COFFEE', foot: 'ROASTED EVERY NIGHT', mark: 'cup' },
  { ground: '#23375c', ink: '#f1e6c6', top: 'MIRABEL', word: 'SOAP', foot: 'WHITE AS THE MOON', mark: 'moon' },
  { ground: '#d9c79c', ink: '#5e1c14', top: 'ORPHEA', word: 'PIANOS', foot: 'EASY TERMS  ·  TWO FLIGHTS UP', mark: 'keys' },
  { ground: '#8c2a1c', ink: '#f3dfae', top: 'LUCKY RING', word: 'DONUTS', foot: 'ALWAYS WARM', mark: 'ring' },
  { ground: '#e0b23a', ink: '#191a1c', top: 'ALDER STREET', word: 'GARAGE', foot: 'DAY AND NIGHT', mark: 'arrow' },
]
export const mural = (i) => ({ u0: (i % 2) / 2 + 0.002, u1: ((i % 2) + 1) / 2 - 0.002, v0: 1 - (Math.floor(i / 2) + 1) / 3 + 0.002, v1: 1 - Math.floor(i / 2) / 3 - 0.002 })
export const murals = () =>
  paint(1536, 1536, (c) => {
    c.clearRect(0, 0, 1536, 1536)
    c.textAlign = 'center'
    for (const [i, { ground, ink, top, word, foot, mark }] of ads.entries()) {
      c.save()
      c.translate((i % 2) * 768, Math.floor(i / 2) * 512)
      c.fillStyle = ground
      c.fillRect(6, 6, 756, 500)
      c.strokeStyle = c.fillStyle = ink
      c.lineWidth = 9
      c.strokeRect(26, 26, 716, 460)
      c.lineWidth = 3
      c.strokeRect(40, 40, 688, 432)
      const left = mark ? 280 : 384,
        room = mark ? 440 : 640
      c.font = face(92, 'italic 900')
      c.fillText(top, left, 150, room)
      c.font = face(mark ? 168 : 214, '900')
      c.fillText(word, left, mark ? 318 : 338, room)
      c.fillRect(60, 368, 648, 8)
      c.font = face(58, '700')
      c.fillText(foot, 384, 442, 640)
      const ring = (x, y, r, wide) => {
        c.lineWidth = wide
        c.beginPath()
        c.arc(x, y, r, 0, 7)
        c.stroke()
      }
      if (mark === 'cup') {
        c.beginPath()
        c.moveTo(538, 196)
        c.lineTo(688, 196)
        c.quadraticCurveTo(682, 318, 613, 322)
        c.quadraticCurveTo(544, 318, 538, 196)
        c.fill()
        ring(692, 238, 24, 11)
        c.fillRect(520, 332, 186, 12)
        c.lineWidth = 9
        for (const x of [580, 613, 646]) {
          c.beginPath()
          c.moveTo(x, 172)
          c.bezierCurveTo(x - 22, 142, x + 22, 122, x, 88)
          c.stroke()
        }
      } else if (mark === 'moon') {
        c.beginPath()
        c.arc(616, 216, 104, 0, 7)
        c.fill()
        c.fillStyle = ground
        c.beginPath()
        c.arc(656, 194, 92, 0, 7)
        c.fill()
      } else if (mark === 'keys') {
        c.fillRect(520, 92, 196, 250)
        c.fillStyle = ground
        for (let j = 0; j < 6; j++) c.fillRect(526 + j * 31.5, 100, 26, 234)
        c.fillStyle = ink
        for (const j of [0, 1, 3, 4]) c.fillRect(549 + j * 31.5, 92, 19, 150)
      } else if (mark === 'ring') {
        ring(616, 214, 76, 62)
        c.strokeStyle = ground
        for (let j = 0; j < 14; j++) {
          const a = j * 2.4,
            r = 56 + 38 * rnd(j, 71)
          c.lineWidth = 7
          c.beginPath()
          c.moveTo(616 + Math.cos(a) * r, 214 + Math.sin(a) * r)
          c.lineTo(616 + Math.cos(a + 0.2) * (r + 8), 214 + Math.sin(a + 0.2) * (r + 8))
          c.stroke()
        }
      } else if (mark === 'arrow') {
        c.beginPath()
        c.moveTo(520, 176)
        c.lineTo(620, 176)
        c.lineTo(620, 122)
        c.lineTo(716, 222)
        c.lineTo(620, 322)
        c.lineTo(620, 268)
        c.lineTo(520, 268)
        c.fill()
      }
      c.restore()
    }
    // Rain runs down from the top and takes the paint with it.
    c.globalCompositeOperation = 'destination-out'
    for (let j = 0; j < 260; j++) {
      const x = rnd(j, 72) * 1536,
        y = Math.floor(rnd(j, 73) * 3) * 512 + 512 * rnd(j, 74) ** 2
      c.fillStyle = 'rgba(0, 0, 0, ' + (0.1 + 0.25 * rnd(j, 75)) + ')'
      c.fillRect(x, y, 2 + 16 * rnd(j, 76) ** 2, 60 + 300 * rnd(j, 77))
    }
    c.globalCompositeOperation = 'source-over'
  })

// White glazed tiles in running bond, 8 x 16 to a picture.
export const tiles = () => {
  const map = paint(512, 512, (c) => {
    c.fillStyle = '#55564f'
    c.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 8; i++) {
        const x = i * 64 + (j % 2) * 32
        const n = ((i + 8) % 8) + j * 8
        const v = 218 + 26 * rnd(n, 1) - (rnd(n, 2) < 0.05 ? 60 : 0)
        c.fillStyle = 'rgb(' + [v, v * (0.975 - 0.03 * rnd(n, 3)), v * (0.9 - 0.05 * rnd(n, 4))].map((k) => k | 0).join(',') + ')'
        c.fillRect(x + 1.5, j * 32 + 1.5, 61, 29)
        c.fillStyle = 'rgba(255, 255, 255, 0.4)'
        c.fillRect(x + 3, j * 32 + 3, 58, 2.5)
        c.fillStyle = 'rgba(60, 56, 44, 0.22)'
        c.fillRect(x + 3, j * 32 + 26, 58, 3)
      }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
