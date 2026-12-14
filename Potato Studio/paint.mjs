// Potato Studio • original pixel drawings. Optional authoring tool, Node 18+.
// Run "node paint.mjs" in a COPY of this folder to repaint the art and preview.
// No dependencies. Pixel coordinates refer to a 96 x 96 canvas.
import { writeFileSync, mkdirSync } from 'node:fs'
import { deflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
mkdirSync('art', { recursive: true })
const ink = 0x171128,
  skin = 0xffbf60,
  amber = 0xe59b4a,
  umber = 0xb66543,
  light = 0xffe497,
  freckle = 0xa75742,
  blush = 0xfa7750,
  lip = 0x482439,
  green = 0x55c785,
  mint = 0xb8ff96,
  white = 0xfff0d2
const round = Math.round
// A tiny integer-pixel canvas. Every command writes straight RGBA bytes.
// It runs in Node so artists can rebuild the compact PNGs without a graphics library.
function raster(w, h) {
  const pix = Buffer.alloc(w * h * 4)
  function dot(x, y, c) {
    x = round(x)
    y = round(y)
    if (x < 0 || y < 0 || x >= w || y >= h) return
    pix.writeUInt32BE(c * 256 + 255, (y * w + x) * 4)
  }
  function rect(x, y, a, b, c) {
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) dot(x + i, y + j, c)
  }
  function path(pts, c, d = 1) {
    for (let i = 1; i < pts.length; i++) {
      const [x, y] = pts[i - 1],
        [u, v] = pts[i],
        n = Math.max(1, Math.abs(x - u), Math.abs(y - v)) * 2
      for (let j = 0; j <= n; j++) {
        let a = round(x + ((u - x) * j) / n),
          b = round(y + ((v - y) * j) / n)
        if (d <= 2) rect(a, b, d, d, c)
        else
          for (let dx = -d; dx <= d; dx++)
            for (let dy = -d; dy <= d; dy++)
              if (dx * dx + dy * dy <= (d * d) / 4 + 0.5) dot(a + dx, b + dy, c)
      }
    }
  }
  // Fill one horizontal scan line at a time, between pairs of edge crossings.
  function poly(pts, c) {
    for (let y = 0; y < h; y++) {
      let cross = []
      for (let i = 0; i < pts.length; i++) {
        const [a, b] = pts[i],
          [x, z] = pts[(i + 1) % pts.length]
        if ((b <= y && z > y) || (z <= y && b > y))
          cross.push(round(a + ((y - b) * (x - a)) / (z - b)))
      }
      cross.sort((a, b) => a - b)
      for (let i = 1; i < cross.length; i += 2)
        rect(cross[i - 1], y, cross[i] - cross[i - 1] + 1, 1, c)
    }
    path([...pts, pts[0]], c)
  }
  function box(x, y, a, b, d, c) {
    for (let j = 0; j < b; j++) {
      const trim = Math.max(0, d - Math.min(j, b - j - 1))
      rect(x + trim, y + j, a - trim * 2, 1, c)
    }
  }
  function paste(src, x, y) {
    for (let j = 0; j < src.h; j++)
      for (let i = 0; i < src.w; i++) {
        let val = src.pix.readUInt32BE((j * src.w + i) * 4)
        if (val & 255) dot(x + i, y + j, val >>> 8)
      }
  }
  // Pack RGBA rows into a PNG. The on-disk checksums keep corrupt sheets detectable.
  function save(file) {
    function num(x) {
      const n = Buffer.alloc(4)
      n.writeUInt32BE(x >>> 0)
      return n
    }
    function chunk(label, data) {
      const all = Buffer.concat([Buffer.from(label), data])
      let crc = 0xffffffff
      for (const v of all) {
        crc ^= v
        for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
      }
      return Buffer.concat([num(data.length), all, num(~crc)])
    }
    const scan = Buffer.alloc((w * 4 + 1) * h)
    for (let y = 0; y < h; y++) pix.copy(scan, y * (w * 4 + 1) + 1, w * y * 4, w * (y + 1) * 4)
    writeFileSync(
      file,
      Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk('IHDR', Buffer.concat([num(w), num(h), Buffer.from([8, 6, 0, 0, 0])])),
        chunk('IDAT', deflateSync(scan, { level: 9 })),
        chunk('IEND', Buffer.alloc(0)),
      ]),
    )
  }
  return { pix, w, h, dot, rect, path, box, poly, paste, save }
}
// Each position specifies the left & right eye centers, mouth x, mouth width,
// top shoot position and the outline changes at the two edges and crown.
// The far eye disappears behind the silhouette on profiles.
const turns = [
  [28, null, 19, 7, 36, 4, -6, -6],
  [35, 18, 25, 9, 39, 2, -3, -5],
  [41, 20, 30, 11, 43, 1, -2, -4],
  [24, 51, 37, 13, 47, 0, -1, -2],
  [33, 62, 48, 14, 52, 0, 0, 0],
  [45, 72, 59, 13, 57, 1, 1, 2],
  [55, 75, 65, 11, 61, 3, 1, 4],
  [61, 77, 70, 9, 64, 5, 1, 5],
  [68, null, 78, 7, 67, 7, 1, 6],
]
const pitches = { up: -1, level: 0, down: 1 }
function paint(row, yaw, mask) {
  const p = pitches[row],
    k = Math.abs(yaw),
    sign = Math.sign(yaw)
  const [a, b, m, w, s, l, r, t] = turns[yaw + 4]
  const img = raster(96, 96),
    { dot, rect, path, box, poly } = img
  const top = 24 - p,
    low = 81 - 2 * p,
    tip = 59 + p * 2
  // Repaint the silhouette, light planes, freckles and sprout for each view.
  const shape = [
    [8 + l, tip],
    [12 + l, 48 + p],
    [21 + t, 39],
    [30 + t, 28 - p],
    [42 + t, top],
    [61 + t, top],
    [73 + r, 30 - p],
    [80 + r, 41 + p],
    [84 + r, 61 + p],
    [79 + r, 72 - p],
    [69 + r, 78 - 2 * p],
    [53, low],
    [24 + l, low - 1],
    [14 + l, 76 - 2 * p],
    [8 + l, 69 - p],
  ]
  path(
    [...shape, shape[0]].map(([x, y]) => [x, y + 1]),
    ink,
    6,
  )
  poly(shape, umber)
  poly(
    [
      [9 + l, 56 + p],
      [13 + l, 48 + p],
      [22 + t, 39],
      [31 + t, 28 - p],
      [42 + t, top],
      [61 + t, top],
      [73 + r, 30 - p],
      [80 + r, 42 + p],
      [80 + r, 58 + p],
      [73 + r, 68 + p],
      [60, 73],
      [34 + l, 75],
      [16 + l, 70],
      [9 + l, 61 + p],
    ],
    amber,
  )
  poly(
    [
      [11 + l, 54 + p],
      [20 + t, 41],
      [32 + t, 28 - p],
      [42 + t, top],
      [61 + t, top],
      [72 + r, 31 - p],
      [76 + r, 42 + p],
      [68 + r, 59 + 3 * p],
      [52, 67 + 3 * p],
      [28 + l, 66 + 3 * p],
      [15 + l, 60 + 3 * p],
    ],
    skin,
  )
  path(
    [
      [23 + t, 41],
      [32 + t, 31 - p],
      [43 + t, 27 - p],
      [57 + t, 27 - p],
    ],
    light,
    2,
  )
  const mx = m - sign * (p > 0 ? 2 : p < 0 ? (k === 4 ? 3 : 2) : 0),
    my = 55 + p * 9 - (k === 4 ? 1 : 0),
    eyeY = 48 + p * 9
  let eyes =
    k === 4
      ? [[a, 0]]
      : [
          [Math.min(a, b), 0],
          [Math.max(a, b), 1],
        ]
  if (k === 4 && sign < 0) eyes[0][1] = 1
  if (k === 3 && p) throw Error('No extreme tilt on this row.')
  const freckles = [
    [15 + l, 60],
    [19 + l, 63],
    [33 + yaw * 3, 70],
    [64 + t, 36],
    [60 + t, 35],
    [69 + r, 66],
    [72 + r, 64],
    [42 + t, 32],
    [27 + t, 41],
    [28 + t, 37],
    [47 + yaw * 4, 44],
    [52 + yaw * 3, 49],
  ]
  for (let i = 0; i < (k >= 2 ? 12 : 10); i++) {
    let [x, y] = freckles[i]
    y += round(p * (i < 2 ? 2 : 0)) + (i === 7 ? -p * 3 : 0)
    if (Math.abs(x - mx) < w / 2 + 4 && Math.abs(y - my - 3) < 9) continue
    if (eyes.some(([e]) => Math.abs(e - x) < 9 && Math.abs(eyeY - y) < 13)) continue
    if (img.pix.readUInt32BE((y * 96 + x) * 4) >>> 8 === ink) continue
    rect(x, y, 2, 2, freckle)
    dot(x + 1, y + 2, light)
  }
  // Blank passes omit eyes, blush and mouth. Their coordinates are still exported
  // as editable attachment points. Animated layers never cover an old painted pupil.
  // Leave forehead room for the highest brow in the look-up drawings.
  const faceDrop = p < 0 ? 4 : 0
  const mount = { eyes: [null, null], mouth: [mx, my + 2 + faceDrop, w] }
  for (let [x, side] of eyes) {
    const far = sign === 1 ? side === 1 : side === 0 && sign !== 0
    const width = far && k === 3 ? 4 : far && k === 2 ? 6 : 8
    const y = eyeY + (far && k > 1 ? -1 : 0)
    if (p < 0) x -= sign * (far ? (k === 2 ? 5 : 3) : k === 4 ? 4 : 2)
    if (p > 0) x -= sign * (k >= 2 ? 2 : 1)
    // A wider eye needs a few spare pixels toward the bridge in a deep turn.
    if (mask === -1) {
      const inward = k === 4 ? 1 : k === 3 ? 2 : k === 2 ? 1 : 0
      mount.eyes[side] = [
        x -
          (far || k === 4 ? sign * inward : 0) +
          (yaw === -2 && p === -1 && far ? 3 : 0) +
          (p === 0 && yaw === -2 && far ? 3 : 0) +
          (p === 0 && yaw === -1 && far ? 2 : 0),
        y + faceDrop,
        width,
      ]
      continue
    }
    const x0 = x - Math.floor((width - 1) / 2)
    if (mask & (2 << side))
      path(
        [
          [x0 - 1, y],
          [x0 + 1, y + 2],
          [x0 + width - 3, y + 2],
          [x0 + width - 1, y],
        ],
        ink,
        2,
      )
    else {
      box(x0, y - 4, width, p ? 9 : 10, width === 4 ? 1 : 2, ink)
      rect(x0 + 1, y - 3, width === 4 ? 2 : 3, 3, white)
    }
    rect(x0 - (far && k >= 2 ? 1 : 3), y + 7, far && k >= 2 ? 5 : 10, 3, blush)
  }
  const x = mx - Math.floor(w / 2)
  if (mask === -1) {
    // Keep a small margin between the animated lip and the edge of the cheek.
    if (k === 4) mount.mouth[0] -= sign
    anchors.push(mount)
  } else if (mask & 1) {
    box(x, my, w + 1, p === 1 ? 10 : 11, k > 2 ? 2 : 3, lip)
    rect(x + 2, my + 6, w - 3, p === 1 ? 3 : 4, 0xff8076)
    rect(x + 3, my + 6, w - 5, 1, 0xffce8a)
  } else
    path(
      [
        [x + 1, my],
        [x + 3, my + 3],
        [x + w - 3, my + 3],
        [x + w - 1, my],
      ],
      lip,
      2,
    )
  const bend = p * 4,
    leaf = (pts) =>
      pts.map(([u, v]) => [
        s + round((u - 52) * (1 - k * 0.093) + yaw * (25 - v) * 0.044),
        round(v + bend * (v <= 17 ? 1 : 0.5)),
      ])
  const stemY = 27 + (p === 1 ? 4 : p === -1 ? -2 : 0)
  const twig = leaf([
    [50, 26],
    [47, 18],
    [36, 18],
    [32, 9],
    [44, 9],
    [50, 14],
    [55, 6],
    [69, 5],
    [67, 16],
    [60, 20],
    [55, 20],
    [54, 26],
  ])
  twig[0][1] = twig.at(-1)[1] = stemY
  if (p === -1) for (let v of twig) v[1] = Math.max(v[1], 2)
  poly(twig, ink)
  const sprout = leaf([
    [51, 24],
    [49, 16],
    [37, 16],
    [35, 11],
    [43, 11],
    [50, 17],
    [56, 8],
    [67, 7],
    [65, 14],
    [59, 18],
    [54, 18],
    [52, 24],
  ])
  sprout[0][1] = sprout.at(-1)[1] = stemY - 2
  if (p === -1) for (let v of sprout) v[1] = Math.max(v[1], 4)
  poly(sprout, green)
  path(
    leaf([
      [54, 13],
      [58, 9],
      [65, 9],
    ]).map(([x, y]) => [x, Math.max(4, y)]),
    mint,
    2,
  )
  path(
    leaf([
      [37, 12],
      [43, 12],
      [47, 15],
    ]),
    mint,
  )
  return img
}
// The animator uses a blank plate at every angle. Also keep the original
// flattened drawings for people who just want two PNGs or a fixed sprite sheet.
const plates = raster(96, 96 * 19),
  anchors = []
const sheet = raster(96 * 9, 96 * 3),
  atlas = raster(96 * 8, 96 * 19)
let i = 0
for (let [j, row] of Object.keys(pitches).entries())
  for (let y = -4; y <= 4; y += j === 1 ? 1 : 2) {
    const name = row + '-' + (y < 0 ? 'left' + -y : y > 0 ? 'right' + y : 'center')
    const plate = paint(row, y, -1)
    plates.paste(plate, 0, i * 96)
    if (i === 9) plate.save('art/blank-potato.png')
    for (let mask = 0; mask < 8; mask++) {
      const im = paint(row, y, mask)
      atlas.paste(im, mask * 96, i * 96)
      if (mask === 0) sheet.paste(im, (y + 4) * 96, j * 96)
      if (mask <= 1) im.save('art/' + name + (mask ? '-talk' : '') + '.png')
    }
    i++
  }
plates.save('art/bodies.png')
writeFileSync('art/anchors.json', JSON.stringify(anchors, null, 2) + '\n')
// Pocket CRT is a second, standalone example. Its face panel is intentionally
// empty so learners can place the same rig on a single, front-facing drawing.
const tv = raster(96, 96),
  shell = 0x615893
tv.path(
  [
    [34, 6],
    [46, 21],
    [63, 7],
  ],
  ink,
  3,
)
tv.box(30, 3, 7, 7, 2, ink)
tv.box(60, 3, 7, 7, 2, ink)
tv.rect(32, 5, 3, 3, 0xff884e)
tv.rect(62, 5, 3, 3, mint)
for (const x of [17, 66]) {
  tv.box(x, 76, 14, 10, 2, ink)
  tv.rect(x + 3, 78, 8, 5, shell)
}
tv.box(5, 18, 86, 63, 8, ink)
tv.box(8, 21, 80, 57, 6, shell)
tv.box(9, 21, 77, 51, 6, 0xc6b8db)
tv.path(
  [
    [11, 33],
    [11, 27],
    [15, 23],
    [56, 23],
  ],
  white,
  2,
)
tv.box(13, 26, 70, 44, 6, ink)
tv.box(16, 29, 64, 38, 5, 0x54baba)
tv.box(16, 31, 63, 36, 5, 0x9ff5d9)
tv.path(
  [
    [18, 39],
    [18, 36],
    [21, 33],
    [33, 33],
  ],
  white,
  1,
)
for (const x of [17, 22, 27, 32]) tv.rect(x, 73, 3, 3, ink)
for (const [i, col] of [0xff713d, 0xffc646, 0x69edda].entries())
  tv.rect(58 + i * 7, 73, 6, 3, col)
tv.save('art/pocket-crt.png')
sheet.save('art/all-views.png')
atlas.save('art/expressions.png')
console.log(i + ' head angles • 38 PNGs • 152 poses with winks and speech')
