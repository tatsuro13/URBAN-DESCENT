import * as T from 'three/webgpu'
import { paint } from './geometry.js'
import { rnd } from './utils.js'
import { wordmark } from './wordmark.js'

// The sheet for all advertising screens: 4 x 3 panels of 512 px, the six
// photographs first and then six painted ones, and four running lines of text
// at the foot. The line of the race itself is one of them.
const px = 512
export const panels = 12
const face = (size, style = '900') => style + ' ' + size + 'px Barlow, sans-serif'

const lines = [
  'URBAN DESCENT  ·  LIVE FROM THE ROOFTOPS  ·  NEXT RIDER ON THE COURSE  ·  STAND CLEAR OF THE TRACK  ·  ',
  'LATE EDITION  ·  RAIN HAS PASSED, CLEAR UNTIL MORNING  ·  FERRIES ON TIME  ·  BRIDGE RAISED AT ELEVEN  ·  ',
]
// Where a line of text lies on the sheet: v0, v1 and how long it is for its height.
export const ticker = (i) => ({ v0: 1 - (1536 + i * 64 + 62) / 2048, v1: 1 - (1536 + i * 64 + 2) / 2048, long: 2048 / 60 })

const rays = (c, x, y, r, n, color, turn = 0) => {
  c.fillStyle = color
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2,
      b = a + Math.PI / n
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
    c.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r)
    c.fill()
  }
}
const ring = (c, x, y, r, wide, color) => {
  c.strokeStyle = color
  c.lineWidth = wide
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.stroke()
}
const disc = (c, x, y, r, color) => {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, 7)
  c.fill()
}
const word = (c, text, x, y, size, color, style, wide = 470) => {
  c.font = face(size, style)
  c.fillStyle = color
  c.fillText(text, x, y, wide)
}

const painted = [
  // Tonight's race, live.
  (c) => {
    c.fillStyle = '#ff6a14'
    c.fillRect(0, 0, px, px)
    c.fillStyle = '#ff8a2c'
    for (let i = 0; i < 7; i++) c.fillRect(0, 90 + i * 62, px, 18)
    for (const [x, y, r] of [
      [150, 320, 104],
      [388, 320, 104],
    ]) {
      ring(c, x, y, r, 22, '#141210')
      ring(c, x, y, r - 18, 4, '#fff3dc')
      disc(c, x, y, 13, '#141210')
      for (let i = 0; i < 12; i++) {
        c.strokeStyle = 'rgba(20, 18, 16, 0.8)'
        c.lineWidth = 3
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + Math.cos((i * Math.PI) / 6) * r, y + Math.sin((i * Math.PI) / 6) * r)
        c.stroke()
      }
    }
    c.strokeStyle = '#141210'
    c.lineWidth = 20
    c.lineJoin = c.lineCap = 'round'
    c.beginPath()
    c.moveTo(150, 320)
    c.lineTo(248, 330)
    c.lineTo(336, 218)
    c.lineTo(206, 226)
    c.lineTo(248, 330)
    c.moveTo(206, 226)
    c.lineTo(190, 190)
    c.moveTo(388, 320)
    c.lineTo(330, 172)
    c.lineTo(296, 166)
    c.stroke()
    c.fillStyle = '#fff6e4'
    wordmark(c, 104, 26, 304)
    word(c, 'LIVE TONIGHT', 256, 482, 62, '#141210', 'italic 900')
  },
  // A theatre with a sunburst.
  (c) => {
    c.fillStyle = '#7d0f12'
    c.fillRect(0, 0, px, px)
    rays(c, 256, 380, 720, 18, '#b81a1a')
    disc(c, 256, 380, 168, '#ffb52e')
    disc(c, 256, 380, 140, '#ffd777')
    c.fillStyle = '#4a0a0c'
    for (let i = 0; i < 9; i++) c.fillRect(0, 392 + i * 15, px, 5 + i)
    word(c, 'ORPHEA', 256, 128, 142, '#fff0c8')
    word(c, 'EIGHT DANCERS, ONE NIGHT', 256, 176, 34, '#ffce6a', '700')
  },
  // The ferry in the moonlight.
  (c) => {
    const g = c.createLinearGradient(0, 0, 0, px)
    g.addColorStop(0, '#07253f')
    g.addColorStop(1, '#2a7fae')
    c.fillStyle = g
    c.fillRect(0, 0, px, px)
    disc(c, 372, 148, 78, '#fff0c4')
    c.fillStyle = '#f4f0e2'
    c.beginPath()
    c.moveTo(60, 300)
    c.lineTo(420, 300)
    c.lineTo(392, 352)
    c.lineTo(96, 352)
    c.fill()
    c.fillRect(128, 254, 220, 46)
    c.fillRect(168, 216, 120, 38)
    c.fillStyle = '#e4481f'
    c.fillRect(206, 168, 34, 50)
    c.fillStyle = '#07253f'
    for (let i = 0; i < 9; i++) c.fillRect(140 + i * 23, 266, 12, 14)
    for (let j = 0; j < 6; j++) {
      c.strokeStyle = ['#0b3a5c', '#8fd0ea'][j % 2]
      c.lineWidth = 9
      c.beginPath()
      for (let x = 0; x <= px; x += 8) c.lineTo(x, 366 + j * 15 + Math.sin(x / 26 + j * 1.8) * 7)
      c.stroke()
    }
    word(c, 'HARBOR LINE', 256, 88, 76, '#fff6e0', '800', 300)
    word(c, 'OUT ON THE WATER BY TEN', 256, 486, 36, '#fff6e0', '700')
  },
  // Donuts.
  (c) => {
    c.fillStyle = '#0f8f8c'
    c.fillRect(0, 0, px, px)
    for (let i = 0; i < 64; i++) if ((i + (i >> 3)) % 2) {
      c.fillStyle = '#17a39d'
      c.fillRect((i % 8) * 64, (i >> 3) * 64, 64, 64)
    }
    ring(c, 256, 236, 122, 104, '#c67f35')
    ring(c, 256, 232, 122, 84, '#ff7f9d')
    ring(c, 250, 224, 134, 10, '#ffc2cf')
    for (let i = 0; i < 46; i++) {
      const a = rnd(i, 1) * 6.28,
        r = 88 + 68 * rnd(i, 2)
      c.save()
      c.translate(256 + Math.cos(a) * r, 232 + Math.sin(a) * r)
      c.rotate(rnd(i, 3) * 6)
      c.fillStyle = ['#fff6e0', '#ffd23e', '#5fd0ff', '#e4361f'][i % 4]
      c.fillRect(-9, -3, 18, 6)
      c.restore()
    }
    word(c, 'LUCKY RING', 256, 474, 96, '#fff6e0', 'italic 900')
  },
  // The radio.
  (c) => {
    c.fillStyle = '#12100e'
    c.fillRect(0, 0, px, px)
    for (let i = 7; i > 0; i--) disc(c, 256, 220, i * 44, ['#f2b23a', '#e2591f', '#a5231a', '#12100e'][(i + 3) % 4])
    disc(c, 256, 220, 26, '#fff3d6')
    c.fillStyle = '#12100e'
    c.fillRect(0, 372, px, 140)
    word(c, 'RADIO ALDER', 256, 448, 82, '#fff3d6')
    word(c, 'JAZZ UNTIL SUNRISE', 256, 492, 38, '#f2b23a', '700')
  },
  // The front page.
  (c) => {
    c.fillStyle = '#f3ead6'
    c.fillRect(0, 0, px, px)
    c.fillStyle = '#16130f'
    c.fillRect(0, 0, px, 96)
    word(c, 'LATE EDITION', 256, 74, 78, '#f3ead6')
    word(c, 'NIGHT RIDERS', 256, 188, 92, '#16130f')
    word(c, 'OVER THE CITY', 256, 268, 88, '#c4221a')
    c.fillStyle = 'rgba(22, 19, 15, 0.75)'
    for (let col = 0; col < 3; col++) for (let i = 0; i < 13; i++) c.fillRect(26 + col * 158, 304 + i * 14.5, 142 - (i % 5 === 4 ? 50 : 8 * rnd(col, i)), 5)
  },
]

export const advertising = (photos) => {
  const map = paint(2048, 2048, (c) => {
    c.fillStyle = '#000'
    c.fillRect(0, 0, 2048, 2048)
    c.textAlign = 'center'
    const w = photos.image.width / 3,
      h = photos.image.height / 2
    for (let i = 0; i < panels; i++) {
      c.save()
      c.beginPath()
      c.rect((i % 4) * px, Math.floor(i / 4) * px, px, px)
      c.clip()
      c.translate((i % 4) * px, Math.floor(i / 4) * px)
      // Photographs and painted ones take turns.
      if (i % 2) painted[(i - 1) / 2](c)
      else c.drawImage(photos.image, ((i / 2) % 3) * w, Math.floor(i / 6) * h, w, h, 0, 0, px, px)
      c.restore()
    }
    // Amber lamps on black, as long as the sheet so that they run on for ever.
    c.textAlign = 'left'
    for (const [i, text] of lines.entries()) {
      c.fillStyle = '#ffb02e'
      c.font = face(56, '700')
      const long = c.measureText(text).width
      c.save()
      c.translate(0, 1536 + i * 64 + 52)
      c.scale(2048 / long, 1)
      c.fillText(text, 0, 0)
      c.restore()
    }
  })
  map.wrapS = T.RepeatWrapping
  return map
}
