import { createCourse, ease } from '../course.js'
import { smooth } from '../utils.js'

const finishLine = 3068
// From the crown of a tower to the harbour: around its terraces and off its
// shoulder, over two alleys, across an avenue, down to the elevated railway and
// over a gap in it, then off the viaduct, over a row of cabs and finally across
// an open drawbridge.
const jumps = [
  { lip: 142, gap: 15, rise: 0.46, drop: 2.6 },
  { lip: 378, gap: 26, rise: 0.56, drop: 6.4 },
  { lip: 582, gap: 11, rise: 0.32, drop: 0.8 },
  { lip: 726, gap: 15, rise: 0.42, drop: 3.2 },
  { lip: 794, gap: 15, rise: 0.42, drop: 3.4 },
  { lip: 976, gap: 46, rise: 0.78, drop: 12, big: '大通り越え' },
  { lip: 1296, gap: 9, rise: 0.3, drop: 0.5 },
  { lip: 1438, gap: 10, rise: 0.32, drop: 0.9 },
  { lip: 1606, gap: 17, rise: 0.44, drop: 3.4 },
  { lip: 1840, gap: 17, rise: 0.46, drop: 2.2 },
  { lip: 2000, gap: 24, rise: 0.54, drop: 6 },
  { lip: 2128, gap: 14, rise: 0.5, drop: 0.3 },
  { lip: 2856, gap: 48, rise: 0.8, drop: 10, big: 'はね橋越え' },
]
const avenue = jumps[5],
  harbour = jumps.at(-1)
// The subway, from the stairs in the street to the waterfront.
const tunnels = [[2432, 2666, '地下鉄']]

export const newyork = createCourse({
  id: 'newyork',
  name: 'New York',
  ja: 'ニューヨーク',
  lang: 'en',
  note: '摩天楼の屋上から夜の港へ',
  scene: '夜のニューヨーク。摩天楼の屋上から路地と高架線を抜け、港の桟橋まで駆け下ります。',
  treat: { id: 'donut', name: 'ドーナツ' },
  practice: [
    ['はね橋越え', 2718],
    ['大通り越え', 880],
    ['高架線', 1554],
    ['ネオン街', 2040],
  ],
  finishLine,
  // The start faces east, with the tower on the left.
  heading: 90,
  jumps,
  tunnels,
  // Terrace steps on the tower, iron stairs behind the houses, then the way down
  // to the trains.
  steps: [
    [100, 122],
    [232, 256],
    [650, 672],
    [1150, 1178],
    [1216, 1242],
    [1350, 1376],
    [1490, 1514],
    [2406, 2430],
    [2502, 2522],
  ],
  // Open ground: terraces, roofs, the station, the neon square, the quay.
  squares: [
    [16, 52],
    [126, 170],
    [258, 294],
    [410, 452],
    [572, 612],
    [716, 830],
    [1026, 1128],
    [1286, 1318],
    [1414, 1462],
    [1590, 1630],
    [1754, 1796],
    [2028, 2194],
    [2296, 2398],
    [2672, 2724],
    [2908, 2976],
  ],
  // A gangway between two roofs, then the deck of the elevated railway.
  bridges: [
    [486, 532],
    [1630, 1754],
    [1796, 1994],
  ],
  // The pier.
  water: [[2980, finishLine + 60]],
  sprints: [
    [2718, Infinity],
  ],
  gates: [
    82, 204, 300, 436, 536, 624, 680, 760, 880, 1070, 1184, 1250, 1326, 1554, 1648, 1778, 1880, 2040, 2162, 2328, 2444,
    2598, 2718, 2976,
  ],
  entry: (gate) => (gate === 880 || gate >= 2718 ? 23 : 14),
  // Targets in seconds sit just above a clean ride with cornering assist.
  sections: [
    { at: 0, name: 'Skyline', target: 15.5 },
    { at: 300, name: 'Rooftops', target: 33 },
    { at: 1070, name: 'Fire Escape', target: 22.1 },
    { at: 1554, name: 'The El', target: 21.8 },
    { at: 2040, name: 'Broadway', target: 18.1 },
    { at: 2444, name: 'Subway', target: 10.9 },
    { at: 2718, name: 'Pier', target: 12.1 },
  ],
  turns: [
    [52, 96, 0],
    [180, 224, -90],
    [296, 338, -12],
    [452, 482, 32],
    [536, 562, -4],
    [614, 644, -42],
    [676, 706, 6],
    [820, 846, 38],
    [848, 876, 0],
    [1110, 1142, -52],
    [1180, 1206, 2],
    [1246, 1272, 58],
    [1318, 1346, -2],
    [1378, 1404, -44],
    [1458, 1486, 14],
    [1516, 1542, -30],
    [1552, 1580, 0],
    [1652, 1694, 28],
    [1728, 1772, -4],
    [1894, 1936, 24],
    [2168, 2202, -22],
    [2314, 2346, 30],
    [2372, 2396, 22],
    [2450, 2484, -14],
    [2600, 2636, 18],
    [2676, 2712, -4],
    [2984, 3038, 6],
  ],
  // Rain on flat roofs and worn asphalt; format as in porto.js.
  puddles: [
    [32, 0.4, 2, 0.8],
    [74, -0.1, 1.9, 0.6],
    [130, 0.2, 1.7, 0.7],
    [168, -0.3, 1.9, 0.8],
    [198, 0.1, 2, 0.6],
    [264, 0.2, 2.2, 0.8],
    [284, -0.4, 1.8, 0.6],
    [320, 0.1, 2, 0.6],
    [424, 0.3, 2.4, 0.9],
    [440, -0.4, 2.2, 0.8],
    [468, 0.1, 1.8, 0.6],
    [548, -0.1, 1.9, 0.6],
    [606, 0.2, 2.2, 0.8],
    [632, -0.1, 1.9, 0.6],
    [692, 0.1, 1.8, 0.55],
    [712, -0.2, 2, 0.8],
    [754, 0.1, 2.4, 0.9],
    [776, -0.3, 2.2, 0.8],
    [822, 0.2, 2.2, 0.8],
    [858, 0, 2, 0.6],
    [1118, 0.2, 2.4, 0.8],
    [1146, -0.1, 1.5, 0.45],
    [1192, 0.05, 1.8, 0.42],
    [1208, -0.05, 1.6, 0.4],
    [1258, 0.1, 1.8, 0.42],
    [1282, 0.1, 2, 0.6],
    [1322, -0.1, 1.9, 0.5],
    [1388, 0.05, 1.8, 0.4],
    [1408, -0.05, 1.8, 0.4],
    [1574, 0.1, 2.2, 0.7],
    [2045, 0.4, 2.6, 1.1],
    [2062, -0.5, 3, 1.1],
    [2090, 0.3, 3, 1.2],
    [2112, -0.4, 2.4, 1],
    [2158, 0.2, 2.8, 1],
    [2182, -0.2, 2.4, 0.8],
    [2216, 0.1, 2.6, 0.9],
    [2306, 0.3, 2.6, 0.9],
    [2338, -0.2, 2.6, 0.9],
    [2364, 0.3, 2.6, 0.9],
    [2392, 0, 2.2, 0.7],
    [2458, 0.1, 2.6, 0.55],
    [2488, -0.1, 2.6, 0.6],
    [2594, 0.1, 2.6, 0.55],
    [2626, -0.1, 2.8, 0.55],
    [2650, 0.1, 2.6, 0.5],
    [2684, 0.1, 2.4, 0.8],
    [2710, -0.3, 2.4, 0.8],
    [2964, 0, 3, 1.4],
  ],
  // Six treats to a box. On the ground: start, spacing, first and last offset.
  // In the air: the jump's lip and the speed whose arc they follow.
  boxes: [
    [28, 2.6, 0.7, -0.7],
    [80, 2.4, -0.3, 0.3],
    { over: 142, speed: 24.9 },
    [204, 2.6, 0.4, -0.4],
    [262, 3.2, -0.5, 0.5],
    { over: 378, speed: 27.2 },
    [420, 3.6, 0.6, -0.6],
    [492, 3, -0.4, 0.4],
    { over: 582, speed: 25 },
    [622, 2.6, 0.4, -0.4],
    { over: 726, speed: 24 },
    { over: 794, speed: 23 },
    [836, 2.6, 0.4, -0.4],
    { over: 976, speed: 28.9 },
    [1090, 3.4, 0.6, -0.6],
    [1190, 2.4, -0.2, 0.2],
    [1254, 2.4, 0.22, -0.22],
    [1388, 2.4, -0.18, 0.18],
    { over: 1606, speed: 24 },
    [1668, 3, 0.5, -0.5],
    [1758, 3.4, -0.6, 0.6],
    { over: 1840, speed: 23.3 },
    [1908, 3, 0.4, -0.4],
    { over: 2000, speed: 23 },
    [2050, 4, -0.8, 0.8],
    { over: 2128, speed: 23.3 },
    [2212, 3.4, 0.6, -0.6],
    [2346, 3.4, -0.6, 0.6],
    [2456, 2.8, 0.4, -0.4],
    [2602, 3, -0.4, 0.4],
    [2732, 4, 0.7, -0.7],
    { over: 2856, speed: 31.6 },
    [2990, 4.4, -0.8, 0.8],
  ],
  // Measured from the centreline to the nearest solid edge: parapets, walls,
  // rails, parked cars.
  widths: [
    [0, 1.5],
    [14, 1.3],
    [24, 2],
    [48, 1.9],
    [66, 1.3],
    [96, 1.15],
    [122, 1.05],
    [134, 1.6],
    [168, 1.8],
    [184, 1.3],
    [226, 1.05],
    [254, 1],
    [266, 1.8],
    [288, 1.8],
    [304, 1.25],
    [336, 1.2],
    [360, 1.4],
    [404, 1.9],
    [416, 2.2],
    [446, 2.1],
    [464, 1.25],
    [484, 1.05],
    [530, 1],
    [546, 1.2],
    [570, 1.7],
    [608, 1.8],
    [628, 1.1],
    [650, 0.95],
    [672, 0.95],
    [698, 1.2],
    [716, 1.7],
    [826, 1.8],
    [844, 1.15],
    [872, 1.2],
    [900, 1.7],
    [976, 1.8],
    [1026, 3.4],
    [1080, 2.6],
    [1110, 1.8],
    [1136, 1.05],
    [1152, 0.8],
    [1178, 0.72],
    [1200, 0.66],
    [1216, 0.68],
    [1242, 0.66],
    [1268, 0.74],
    [1284, 1.4],
    [1316, 1.4],
    [1334, 0.84],
    [1352, 0.72],
    [1376, 0.68],
    [1396, 0.64],
    [1408, 0.74],
    [1424, 1.25],
    [1454, 1.25],
    [1474, 0.76],
    [1492, 0.68],
    [1514, 0.66],
    [1534, 0.61],
    [1552, 0.68],
    [1566, 0.92],
    [1584, 1.3],
    [1628, 1.4],
    [1648, 1.1],
    [1742, 1.1],
    [1760, 1.7],
    [1792, 1.7],
    [1810, 1.15],
    [1840, 1.3],
    [1868, 1.3],
    [1886, 1.05],
    [1978, 1.15],
    [2000, 1.4],
    [2028, 2.4],
    [2124, 2.5],
    [2148, 2.4],
    [2172, 1.5],
    [2204, 1.5],
    [2288, 1.9],
    [2312, 1.7],
    [2348, 1.6],
    [2368, 2],
    [2392, 1.6],
    [2408, 1.05],
    [2432, 0.95],
    [2450, 1.2],
    [2488, 1.4],
    [2502, 1.1],
    [2524, 1.1],
    [2608, 1.05],
    [2648, 1],
    [2672, 1.3],
    [2694, 1.7],
    [2728, 1.9],
    [2856, 2],
    [2908, 4],
    [2954, 3.2],
    [2980, 1.8],
    [3048, 1.7],
    [3068, 1.9],
  ],
  // The start ramp and stairs keep their grade. Both big jumps come down on a
  // slope that levels out.
  steep(s, on) {
    if (s < 1) return 0.12
    if (s < 14) return 0.48
    if (s < 16) return 0.4
    if (on.stair(s)) return 0.5 + 0.08 * Math.cos(s * 0.09)
    for (const [jump, length, grade] of [
      [avenue, 66, 0.4],
      [harbour, 62, 0.34],
    ]) {
      const apron = s - jump.lip - jump.gap
      if (apron >= 0 && apron < length) return grade * (1 - ease((apron - length + 22) / 22))
    }
  },
  slope(s, on) {
    // Down a glass roof, for speed: off the tower, over the avenue.
    if (s >= 336 && s < 372) return 0.5
    if (s >= 884 && s < 970) return 0.34
    if (s >= 2726 && s < 2850) return 0.2
    if (on.river(s)) return 0.012
    if (on.tunnel(s)) return 0.1
    if (s >= 1630 && s < 1994) return 0.075 + 0.025 * Math.cos(s * 0.05)
    if (on.bridge(s)) return 0.19
    if (s >= 2028 && s < 2398) return 0.08
    if (on.plaza(s)) return 0.09
    if (s < 1070) return 0.17 + 0.04 * Math.cos(s * 0.07)
    return 0.14 + 0.03 * Math.cos(s * 0.08)
  },
  // Sounds beside the road: where, what (see calls.js) and on which side.
  calls: [
    [536, 'wings', -1],
    [985, 'horn', 0],
    [1181, 'steam', -1],
    [1262, 'steam', -1],
    [1448, 'steam', 1],
    [1640, 'train', -1],
    [1705, 'train', -1],
    [1765, 'train', -1],
    [1800, 'siren', 1],
    [2062, 'horn', -1],
    [2099, 'steam', 1],
    [2215, 'steam', -1],
    [2306, 'steam', 1],
    [2372, 'steam', -1],
    [2618, 'steam', 1],
    [2846, 'ship', -1],
  ],
  // Night all the way. `under` is 1 below ground and `tunnel` a part of it, so that
  // lamps keep some of their glow in the bright stations. `neon` tells how much
  // coloured light fills the street, `alley` how close the walls are. All standing
  // water is wet ground here: `calm` keeps it from being drawn as a river, `grain`
  // blurs what the damp asphalt mirrors, and `zenith` is the glow of the sky in the
  // puddles on the pier, seen from the jump over the drawbridge.
  light(s, on, { w }) {
    let tunnel = 0
    for (const [a, b] of tunnels) tunnel = Math.max(tunnel, smooth(a - 4, a + 6, s) * smooth(b + 3, b - 7, s))
    const neon = Math.max(
      smooth(800, 940, s) * smooth(1130, 1060, s) * 0.24,
      smooth(1968, 2048, s) * smooth(2448, 2388, s),
    )
    const alley = smooth(1110, 1170, s) * smooth(1598, 1558, s)
    const shade = Math.max(alley * (1 - 0.3 * smooth(0.64, 1.65, w)), 0.4 * neon)
    const zenith = s > 2800 ? 0.8 : 0
    return { tunnel: tunnel * 0.6, under: tunnel, dust: tunnel * smooth(2646, 2604, s), dusk: 0, shade, night: 1, neon, alley, calm: 400, grain: 0.015, zenith }
  },
})
