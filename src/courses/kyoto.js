import { createCourse, ease } from '../course.js'
import { smooth } from '../utils.js'

const finishLine = 3110
// From the shrine on the mountain to the river: over a flight of stone steps, a
// brook and a ravine among the gates, a fallen bamboo and a stream in the grove,
// off the stage of the temple, down through the old streets and from deck to deck
// above the water.
const jumps = [
  { lip: 170, gap: 16, rise: 0.5, drop: 3 },
  { lip: 458, gap: 11, rise: 0.34, drop: 0.8 },
  { lip: 676, gap: 24, rise: 0.56, drop: 5.8 },
  { lip: 1018, gap: 9, rise: 0.3, drop: 0.5 },
  { lip: 1188, gap: 16, rise: 0.42, drop: 3 },
  { lip: 1562, gap: 50, rise: 0.8, drop: 14, big: '舞台越え' },
  { lip: 1862, gap: 10, rise: 0.3, drop: 0.6 },
  { lip: 2020, gap: 16, rise: 0.42, drop: 3.4 },
  { lip: 2620, gap: 18, rise: 0.46, drop: 4 },
  { lip: 2772, gap: 14, rise: 0.4, drop: 1.6 },
  { lip: 2844, gap: 14, rise: 0.4, drop: 1.8 },
  { lip: 2976, gap: 38, rise: 0.7, drop: 7, big: '川越え' },
]
const stage = jumps[5],
  river = jumps.at(-1)
// The covered market street.
const tunnels = [[2486, 2580, 'アーケード']]

export const kyoto = createCourse({
  id: 'kyoto',
  name: '京都',
  ja: '京都',
  lang: 'ja',
  note: '紅葉の山の社から灯りの川辺へ',
  scene: '秋の夕暮れの京都。山の社から鳥居の道と竹林を抜け、川辺まで駆け下ります。',
  treat: { id: 'dango', name: '団子' },
  practice: [
    ['舞台越え', 1462],
    ['千本鳥居', 282],
    ['花街の路地', 2254],
    ['川越え', 2892],
  ],
  finishLine,
  jumps,
  tunnels,
  // Stone steps on the mountain, log steps in the grove, then the old streets.
  steps: [
    [62, 86],
    [120, 146],
    [242, 268],
    [574, 600],
    [1078, 1104],
    [1768, 1794],
    [1922, 1948],
    [2132, 2156],
    [2438, 2454],
  ],
  // Open ground: shrine yards, the gravel garden and the stage of the temple,
  // small squares in the town, the bank of the river.
  squares: [
    [16, 58],
    [150, 210],
    [446, 484],
    [644, 726],
    [1006, 1040],
    [1288, 1380],
    [1460, 1556],
    [1852, 1884],
    [2008, 2052],
    [2230, 2248],
    [2590, 2650],
    [3020, 3062],
  ],
  // The plank bridge in the gorge, the gallery of the temple, the decks above the
  // river.
  bridges: [
    [1116, 1164],
    [1386, 1460],
    [2690, 2902],
  ],
  water: [[2902, 2976]],
  sprints: [
    [1466, 1562],
    [2892, Infinity],
  ],
  gates: [
    100, 220, 282, 400, 496, 614, 736, 896, 996, 1110, 1282, 1462, 1676, 1756, 1824, 1908, 1988, 2124, 2254, 2342, 2472,
    2590, 2710, 2892, 3054,
  ],
  entry: (gate) => (gate === 1462 || gate >= 2892 ? 23 : 14),
  // Targets in seconds sit just above a clean ride with cornering assist.
  sections: [
    { at: 0, name: '奥社', tile: 'okusha', target: 14.7 },
    { at: 282, name: '千本鳥居', tile: 'torii', target: 25.9 },
    { at: 896, name: '竹林', tile: 'chikurin', target: 16.3 },
    { at: 1282, name: '大舞台', tile: 'butai', target: 18.6 },
    { at: 1756, name: '石畳坂', tile: 'ishidatami', target: 22.1 },
    { at: 2254, name: '花街', tile: 'kagai', target: 19.8 },
    { at: 2710, name: '川床', tile: 'yuka', target: 16.6 },
  ],
  turns: [
    [34, 58, -26],
    [90, 116, 28],
    [212, 240, -18],
    [292, 322, -54],
    [334, 366, 8],
    [374, 404, 44],
    [410, 436, 10],
    [490, 522, -38],
    [532, 566, 20],
    [604, 636, 58],
    [728, 760, 4],
    [818, 848, -26],
    [866, 896, -62],
    [908, 942, -4],
    [956, 990, 42],
    [1040, 1072, -12],
    [1232, 1268, 30],
    [1316, 1352, -14],
    [1396, 1430, 10],
    [1728, 1760, -42],
    [1798, 1824, 6],
    [1884, 1914, 50],
    [1952, 1980, -4],
    [2190, 2224, -50],
    [2256, 2282, 4],
    [2302, 2326, 34],
    [2342, 2366, -6],
    [2406, 2432, -36],
    [2508, 2544, -8],
    [2656, 2688, 26],
    [2800, 2826, 4],
    [2868, 2902, -8],
    [3050, 3096, 0],
  ],
  // It has just stopped raining; format as in porto.js.
  puddles: [
    [28, 0.4, 1.9, 0.8],
    [48, -0.2, 1.8, 0.7],
    [104, 0.1, 1.6, 0.45],
    [154, 0.2, 1.8, 0.7],
    [216, -0.1, 1.9, 0.6],
    [274, 0.1, 1.5, 0.4],
    [328, -0.1, 1.8, 0.45],
    [408, 0.1, 1.8, 0.45],
    [448, 0.1, 1.4, 0.6],
    [484, -0.2, 1.9, 0.6],
    [526, 0.1, 1.7, 0.42],
    [654, -0.1, 2.2, 0.8],
    [716, 0.2, 2, 0.8],
    [764, 0.1, 1.7, 0.45],
    [902, -0.1, 1.9, 0.5],
    [950, 0.1, 2, 0.5],
    [1036, 0.1, 1.8, 0.6],
    [1226, 0.1, 1.9, 0.6],
    [1276, -0.1, 2, 0.6],
    [1366, 0.3, 2.2, 0.8],
    [1752, 0.1, 2.2, 0.6],
    [1832, 0, 1.9, 0.45],
    [1880, -0.2, 2, 0.7],
    [1918, 0.05, 1.6, 0.42],
    [1983, -0.1, 2, 0.45],
    [2046, 0.2, 2.2, 0.8],
    [2120, -0.1, 2.2, 0.55],
    [2170, 0.1, 2.6, 0.6],
    [2236, 0.2, 2, 0.7],
    [2272, 0, 1.9, 0.4],
    [2294, 0.05, 1.9, 0.36],
    [2334, -0.05, 2, 0.36],
    [2398, 0.05, 1.8, 0.36],
    [2478, 0, 2, 0.6],
    [2500, -0.1, 2.4, 0.55],
    [2562, 0.1, 2.4, 0.55],
    [2596, 0.2, 2.2, 0.8],
    [2652, -0.1, 2, 0.7],
    [3036, 0.1, 3, 1.3],
  ],
  // Six treats to a box. On the ground: start, spacing, first and last offset.
  // In the air: the jump's lip and the speed whose arc they follow.
  boxes: [
    [26, 2.8, 0.6, -0.6],
    [92, 2.5, -0.3, 0.3],
    { over: 170, speed: 25.6 },
    [218, 2.6, 0.4, -0.4],
    [300, 2.6, -0.3, 0.3],
    [376, 2.6, 0.3, -0.3],
    { over: 458, speed: 25.2 },
    [500, 2.6, -0.3, 0.3],
    [606, 2.6, 0.3, -0.3],
    { over: 676, speed: 26.3 },
    [732, 2.6, -0.4, 0.4],
    [872, 2.8, 0.4, -0.4],
    [960, 2.8, -0.4, 0.4],
    { over: 1018, speed: 24.8 },
    [1122, 3, 0.4, -0.4],
    { over: 1188, speed: 26.5 },
    [1296, 3.2, 0.6, -0.6],
    [1394, 3, -0.5, 0.5],
    { over: 1562, speed: 31.7 },
    [1736, 3, 0.4, -0.4],
    [1800, 2.4, -0.2, 0.2],
    { over: 1862, speed: 23 },
    [1956, 2.4, 0.2, -0.2],
    { over: 2020, speed: 22.7 },
    [2162, 2.8, 0.3, -0.3],
    [2260, 2.4, -0.18, 0.18],
    [2346, 2.4, 0.16, -0.16],
    [2496, 3, 0.4, -0.4],
    { over: 2620, speed: 24.8 },
    [2696, 3, -0.5, 0.5],
    { over: 2772, speed: 24 },
    { over: 2844, speed: 22.9 },
    { over: 2976, speed: 28 },
    [3050, 4, 0.7, -0.7],
  ],
  // Measured from the centreline to the nearest solid edge: lanterns, gate posts,
  // fences, house fronts, railings.
  widths: [
    [0, 1.5],
    [14, 1.25],
    [24, 2],
    [44, 1.9],
    [60, 1.15],
    [86, 1.05],
    [104, 1.15],
    [122, 1.05],
    [146, 1.05],
    [158, 1.7],
    [196, 1.8],
    [222, 1.15],
    [244, 1],
    [268, 1],
    [284, 0.95],
    [300, 0.88],
    [340, 0.86],
    [430, 0.9],
    [446, 1.6],
    [480, 1.6],
    [494, 0.9],
    [540, 0.84],
    [574, 0.86],
    [600, 0.88],
    [634, 0.92],
    [650, 1.8],
    [718, 1.9],
    [734, 0.92],
    [846, 0.9],
    [862, 1.1],
    [890, 1],
    [920, 0.95],
    [960, 1],
    [994, 1.1],
    [1010, 1.7],
    [1038, 1.6],
    [1054, 1.05],
    [1080, 0.92],
    [1104, 0.94],
    [1118, 1.02],
    [1164, 1.05],
    [1178, 1.6],
    [1208, 1.6],
    [1242, 1.1],
    [1276, 1.2],
    [1292, 2.1],
    [1370, 2.1],
    [1386, 1.3],
    [1456, 1.35],
    [1472, 1.9],
    [1562, 2],
    [1612, 3.6],
    [1686, 2.6],
    [1726, 1.5],
    [1756, 1.05],
    [1770, 0.88],
    [1794, 0.8],
    [1820, 0.74],
    [1842, 0.86],
    [1856, 1.5],
    [1880, 1.5],
    [1896, 0.86],
    [1922, 0.76],
    [1948, 0.72],
    [1976, 0.74],
    [1998, 0.94],
    [2012, 1.6],
    [2050, 1.7],
    [2118, 1.05],
    [2134, 0.92],
    [2156, 0.92],
    [2186, 1],
    [2222, 0.98],
    [2234, 1.4],
    [2246, 1.3],
    [2260, 0.78],
    [2282, 0.68],
    [2306, 0.64],
    [2330, 0.62],
    [2358, 0.64],
    [2408, 0.62],
    [2438, 0.68],
    [2454, 0.72],
    [2472, 1.05],
    [2490, 1.15],
    [2576, 1.1],
    [2592, 1.7],
    [2646, 1.8],
    [2664, 1.15],
    [2694, 1.2],
    [2756, 1.3],
    [2772, 1.4],
    [2790, 1.5],
    [2814, 1.3],
    [2844, 1.4],
    [2864, 1.5],
    [2890, 1.4],
    [2976, 1.9],
    [3016, 4],
    [3062, 3],
    [3090, 2.2],
    [3110, 2.2],
  ],
  // The start ramp and stairs keep their grade. The big jumps come down on a
  // slope that levels out.
  steep(s, on) {
    if (s < 1) return 0.12
    if (s < 14) return 0.48
    if (s < 16) return 0.4
    if (on.stair(s)) return 0.5 + 0.08 * Math.cos(s * 0.09)
    for (const [jump, length, grade] of [
      [stage, 104, 0.42],
      [river, 36, 0.3],
    ]) {
      const apron = s - jump.lip - jump.gap
      if (apron >= 0 && apron < length) return grade * (1 - ease((apron - length + 22) / 22))
    }
  },
  slope(s, on) {
    // The stage slopes down to its edge, and so does the last deck.
    if (s >= 1466 && s < 1556) return 0.26
    if (s >= 2902 && s < 2970) return 0.2
    if (on.tunnel(s)) return 0.1
    if (s >= 2690 && s < 2902) return 0.09
    if (on.bridge(s)) return 0.14
    if (on.plaza(s)) return 0.09
    if (s < 860) return 0.2 + 0.05 * Math.cos(s * 0.07)
    if (s < 1282) return 0.17 + 0.04 * Math.cos(s * 0.08)
    if (s < 2254) return 0.14 + 0.03 * Math.cos(s * 0.08)
    if (s < 3020) return 0.11
    // Behind the line the ground levels out in front of the last shrine.
    return 0.09 * (1 - ease((s - 3112) / 12))
  },
  // Sounds beside the road: where, what (see calls.js) and on which side.
  calls: [
    [4, 'jingle', -1],
    [96, 'crickets', 1],
    [452, 'stream', -1],
    [664, 'stream', -1],
    [908, 'leaves', 1],
    [1052, 'leaves', -1],
    [1105, 'stream', -1],
    [1322, 'bell', -1],
    [1338, 'bamboo', 1],
    [1460, 'drum', -1],
    [2036, 'clappers', -1],
    [2700, 'stream', -1],
    [2856, 'stream', -1],
    [3024, 'crickets', -1],
  ],
  // One evening on the way down: golden sun on the mountain, sunset on the stage,
  // the blue hour with its lanterns in the streets and by the river.
  light(s, on, { w }) {
    let tunnel = 0
    for (const [a, b] of tunnels) tunnel = Math.max(tunnel, smooth(a - 4, a + 6, s) * smooth(b + 3, b - 7, s))
    const dusk = 0.35 + 0.65 * smooth(710, 1576, s)
    const night = smooth(1656, 2306, s)
    const gates = Math.max(
      smooth(282, 300, s) * smooth(446, 434, s),
      smooth(486, 500, s) * smooth(648, 634, s),
      smooth(726, 738, s) * smooth(856, 844, s),
    )
    const grove = smooth(856, 890, s) * smooth(1282, 1246, s)
    const lane = s > 1756 ? 1 - smooth(0.64, 1.65, w) : 0
    const shade = Math.max(0.62 * gates, 0.5 * grove, 0.8 * lane)
    // Standing water is a river where there is one, and wet stone everywhere else.
    const calm = s > 2950 && s < 3024 ? 12 : s > 2650 && s < 2951 ? 60 : 120
    // From the last jump on, the puddle before the finish mirrors the night sky.
    const zenith = s > 2976 ? 0.2 : 0
    return { at: s, tunnel, dusk, shade, night, gates, grove, calm, ashore, zenith, grain: 0.1 }
  },
})
// The puddle in front of the finish can be seen across the river: its place, and how
// far from there the water is no river.
const { x, z } = kyoto.route(3036)
const ashore = [x, z, 5]
