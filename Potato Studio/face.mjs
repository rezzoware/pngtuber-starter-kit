/**
 * Render a complete frame from a blank painted body and three face anchors.
 * All artwork is on a 96 px grid. Rotation and lean happen AFTER painting, so
 * eyes, brows, mouth and sprout always move together. See motion.mjs.
 */
import { views, center, rest } from './tracking.mjs'
const ink = '#171128',
  paper = '#fff0d2',
  tongue = '#ff8076',
  lip = '#482439'
const rnd = Math.round

// A single drawing can act as a simple puppet. Its face travels on a small arc
// as it turns. Only a 19-view strip can change the character's silhouette.
export function defaultMounts() {
  return views.map(({ turn, row }) => {
    const y = 47 + (row === 'up' ? -6 : row === 'down' ? 6 : 0)
    const k = Math.abs(turn),
      x = 48 + turn * 3.9
    const gap = 13 - k * 0.95
    return {
      eyes: [
        turn === -4 ? null : [x - gap, y, turn < -1 ? 6 : 8],
        turn === 4 ? null : [x + gap, y, turn > 1 ? 6 : 8],
      ],
      mouth: [x + turn * 0.7, y + 9, 14 - k * 1.6],
    }
  })
}

// Presets affect the resting shape. A real blink or a speaking mouth still wins.
// Expression IDs match the keyboard row in tracking.mjs.
export function expressionFace(sample, override = -1) {
  const p = { ...sample }
  if (override >= 0) {
    p.expression = override
    if (override === 2) p.high = 0
    p.smile = 0
    p.frown = 0
  }
  switch (p.expression) {
    case 1:
      p.browL = p.browR = 0.38
      p.smile = 1
      break
    case 2:
      p.browL = p.high ? -0.36 : 1
      p.browR = p.high ? 1 : -0.36
      break
    case 3:
      p.browL = p.browR = 1
      break
    case 4:
      p.browL = p.browR = -0.72
      break
    case 5:
      p.browL = p.browR = 0.24
      break
  }
  return p
}

// Rasterize the face one pixel at a time to keep eyes crisp at a 6x zoom.
export function paintFace(c, art, index, mask, sample) {
  const p = sample || rest(),
    m = art.anchors[index]
  const mode = p.expression
  const rounded = mode === 3 || p.round > 0.35
  const open = Boolean(mask & 1),
    big = p.speech > 0.55
  const tile = art.sheet.height / 19
  c.clearRect(0, 0, 96, 96)
  c.imageSmoothingEnabled = false
  c.drawImage(art.sheet, 0, index * tile, tile, tile, 0, 0, 96, 96)
  function rect(x, y, w, h, col) {
    c.fillStyle = col
    c.fillRect(rnd(x), rnd(y), Math.max(1, rnd(w)), Math.max(1, rnd(h)))
  }
  function box(x, y, w, h, cut, col) {
    for (let j = 0; j < h; j++) {
      let d = Math.max(0, cut - Math.min(j, h - 1 - j))
      rect(x + d, y + j, w - d * 2, 1, col)
    }
  }
  function curve(x, y, w, amp, slope, col, thick = 2) {
    for (let j = 0; j < w; j++) {
      let t = (2 * j) / (w - 1) - 1
      rect(x + j, y + amp * (1 - t * t) + slope * t, 1, thick, col)
    }
  }
  // Match the two-pixel pencil in paint.mjs for the classic smile and blinks.
  function stroke(points, color) {
    for (let i = 1; i < points.length; i++) {
      const [x, y] = points[i - 1],
        [u, v] = points[i]
      const n = 2 * Math.max(1, Math.abs(x - u), Math.abs(y - v))
      for (let j = 0; j <= n; j++)
        rect(x + ((u - x) * j) / n, y + ((v - y) * j) / n, 2, 2, color)
    }
  }
  m.eyes.forEach((mount, i) => {
    if (!mount) return
    const [cx, cy, base] = mount
    const width = rnd(base),
      h = rnd(base * (views[index].row === 'level' ? 1.25 : 1.125))
    const small = width < 6,
      side = i === 0 ? 1 : -1,
      brow = i ? p.browR : p.browL
    const closed = mask & (2 << i)
    // A glance moves the entire ink dot AND its cream glint. No eye whites.
    // The far eye has less room on a turn. Blush and brows stay on the face.
    const x0 = rnd(cx) - Math.floor((width - 1) / 2)
    const dx = rnd(p.lookX * (Math.abs(views[index].turn) >= 2 || width <= 6 ? 1 : 2))
    const dy = rnd(p.lookY)
    const x = x0 + dx,
      y = rnd(cy) - Math.floor((h - 1) / 2) + dy
    if (closed) {
      const arc = mode === 1 ? -2 : 2
      stroke(
        [
          [x0 - 1, cy],
          [x0 + 1, cy + arc],
          [x0 + width - 3, cy + arc],
          [x0 + width - 1, cy],
        ],
        ink,
      )
    } else {
      box(x, y, width, h, small ? 1 : 2, ink)
      const glint = Math.max(2, rnd(width * 0.375))
      rect(x + 1, y + 1, glint, Math.max(2, rnd(h * 0.31)), paper)
    }
    // Only show brows when they tell a story. The neutral face is the same
    // as the original two PNGs, including the tiny glints and peach cheeks.
    if (Math.abs(brow) > 0.21) {
      const slope = mode === 5 ? -1.1 : mode === 4 ? 1 : mode === 2 && brow < 0 ? 0.65 : 0
      const browY = rnd(cy) - Math.floor((h - 1) / 2) - 4 - rnd(Math.max(-0.32, brow) * 2)
      curve(x0, browY, width, mode === 4 ? 0 : -1, side * slope, '#8a402d', small ? 1 : 2)
    }
    if (art.blush)
      rect(
        x0 - (width < 8 ? 1 : 3),
        cy + Math.max(5, rnd(base * 0.875)),
        width < 8 ? 5 : width + 2,
        3,
        mode === 1 ? '#f56950' : '#fa7750',
      )
  })
  const [mx, my, base] = m.mouth
  let w = rnd(base),
    x = rnd(mx - w / 2)
  // Preserve mouth closure between words. A surprised resting O is a tiny pursed lip.
  if (open) {
    w = Math.max(5, rnd(base * (rounded ? 0.61 : p.stretch > 0.32 ? 1.1 : 1)))
    x = rnd(mx - w / 2)
    let h = rounded ? 10 : big ? 9 : p.stretch > 0.32 ? 5 : 7
    h = Math.min(h, w + 2)
    const y = rnd(my - 2)
    box(x, y, w, h, Math.min(rounded ? 3 : 2, Math.floor((w - 1) / 2)), lip)
    if (!rounded && w >= 8) rect(x + 2, y + 1, w - 4, 1, paper)
    if (h >= 6) box(x + 1, y + h - 4, w - 2, 3, 1, tongue)
  } else if (rounded) {
    box(mx - 2, my - 1, 5, 5, 1, lip)
    rect(mx - 1, my + 1, 3, 1, tongue)
  } else if (mode === 1) {
    box(x, my - 1, w, 7, Math.min(3, Math.floor((w - 1) / 2)), lip)
    rect(x + 1, my, w - 2, 2, lip)
    rect(x + 2, my + 3, w - 4, 2, tongue)
  } else if (mode === 0 && w >= 7) {
    stroke(
      [
        [x + 1, my - 2],
        [x + 3, my + 1],
        [x + w - 3, my + 1],
        [x + w - 1, my - 2],
      ],
      lip,
    )
  } else {
    curve(
      x,
      my,
      w,
      mode === 5 ? -2 : mode === 4 ? 0 : mode === 2 ? 1 : 2,
      mode === 2 ? -1 : 0,
      lip,
    )
  }
}

// A scripted performance for demos and regression tests. It exercises every
// painting, then holds a few expressions long enough to see the eye motion.
export function demoPose(t) {
  const tour = [
    9, 9, 9, 9, 8, 7, 6, 5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 13, 12, 11, 10, 9, 9, 2, 1, 0, 0, 1,
    2, 3, 4, 4, 3, 2, 9, 16, 17, 18, 18, 17, 16, 15, 14, 14, 15, 16, 9, 9,
  ]
  const sec = t % 12,
    i = Math.floor(sec * 8),
    p = rest()
  const index = tour[i] ?? center
  p.lookX = Math.sin(sec * 2.1)
  p.lookY = Math.sin(sec * 3.2) * 0.68
  p.browL = Math.sin(sec * 4) * 0.6
  p.browR = Math.cos(sec * 4) * 0.8
  p.expression = sec < 6 ? 0 : [1, 2, 3, 4, 5, 0][Math.floor(sec) - 6]
  p.roll = 10 * Math.sin((sec * Math.PI) / 3)
  p.lean = 0.72 * Math.sin((sec * Math.PI) / 2)
  p.round = Math.max(0, Math.cos(sec * 3.14))
  p.speech = Math.max(0, Math.sin(sec * 15.708))
  let mask = p.speech > 0.32 ? 1 : 0
  if ([3, 21, 34, 46, 74].includes(i)) mask |= 6
  if ([54, 55, 56].includes(i)) mask |= 2
  return { index, p, mask }
}
