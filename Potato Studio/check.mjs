/**
 * Run node check.mjs from this folder with Node 18 or newer.
 * These small examples exercise the rig without installing packages, fetching
 * a model or granting access to a camera. Each assertion documents a behavior.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { views, Driver, center, choose, measures, rest } from './tracking.mjs'
import { demoPose, defaultMounts, expressionFace, paintFace } from './face.mjs'
import { place } from './artwork.mjs'
import { targetMotion, FloatRig } from './motion.mjs'

// A tiny set of landmarks gives us predictable examples of a gaze and a smile.
// The coordinate grid is square here, so pass an aspect ratio of 1.
function fixture(dx = 0, dy = 0) {
  const p = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }))
  for (const [a, b, top, bottom, iris, x] of [
    [33, 133, 159, 145, 468, 0.35],
    [362, 263, 386, 374, 473, 0.65],
  ]) {
    p[a] = { x: x - 0.05, y: 0.4 }
    p[b] = { x: x + 0.05, y: 0.4 }
    p[top] = { x, y: 0.38 }
    p[bottom] = { x, y: 0.42 }
    p[iris] = { x: x + dx, y: 0.4 + dy }
  }
  p[234].x = 0.2
  p[454].x = 0.8
  p[61].x = 0.4
  p[291].x = 0.6
  const data = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  const categories = [{ categoryName: 'browOuterUpLeft', score: 0.1 }]
  return measures(
    {
      faceLandmarks: [p],
      faceBlendshapes: [{ categories }],
      facialTransformationMatrixes: [{ data }],
    },
    1,
  )
}
assert.equal(measures({}), null)
const base = fixture()
assert.ok(base.browL > 0.08 && base.browR === 0)
const driver = new Driver()
let now = 0
function feed(fields = {}, count = 12) {
  for (let i = 0; i < count; i++)
    driver.sample(fields ? { ...base, ...fields } : null, (now += 40))
}
feed({}, 11)
assert.equal(driver.base, null)
feed({}, 1)
assert.ok(driver.base)
feed(fixture(-0.014, 0.011))
assert.ok(driver.face.lookX > 0.9 && driver.face.lookY > 0.9, 'Look down and right')
feed(fixture(0.014, -0.011))
assert.ok(driver.face.lookX < -0.9 && driver.face.lookY < -0.9, 'Look up and left')
feed({ left: 1, right: 1, apertureL: 0.01, apertureR: 0.01 }, 3)
assert.ok(driver.face.lookX < -0.9, 'Do not chase the irises during a blink')

// Keep the far eye out of profiles. Moving the mouth must not reopen an eyelid.
assert.equal(views.length, 19)
for (const [i, v] of views.entries()) {
  feed({ yaw: v.turn * 9.5, pitch: { up: 16, level: 0, down: -16 }[v.row] })
  assert.equal(driver.view, i, v.label)
}
feed()
for (const mask of [2, 4, 6, 7, 5, 3, 1, 0]) {
  feed(
    {
      left: mask & 2 ? 0.95 : 0,
      right: mask & 4 ? 0.95 : 0,
      apertureL: mask & 2 ? 0.04 : 0.4,
      apertureR: mask & 4 ? 0.04 : 0.4,
      gap: mask & 1 ? 0.36 : 0,
    },
    5,
  )
  assert.equal(driver.mask, mask)
}
assert.equal(choose(5, 0), center)
assert.equal(choose(5, 0, center + 1), center + 1)

// Try a quick twitch, then hold one eyebrow up, then relax it.
feed({ browL: 0.78 }, 2)
assert.equal(driver.face.expression, 0)
feed({ browL: 0.78 }, 6)
assert.equal(driver.face.expression, 2)
assert.equal(driver.face.high, 0)
feed({}, 2)
assert.equal(driver.face.expression, 2)
feed()
assert.equal(driver.face.expression, 0)
for (const [id, f] of [
  [1, { smile: 0.6 }],
  [2, { browR: 0.8 }],
  [3, { wide: 0.45, browL: 0.7, browR: 0.7 }],
  [4, { squint: 0.6 }],
  [5, { frown: 0.6 }],
]) {
  feed(f)
  assert.equal(driver.face.expression, id)
  if (id === 2) assert.equal(driver.face.high, 1)
  feed()
}
feed({ roll: 16, centerX: 0.31 })
assert.ok(driver.face.roll > 14 && driver.face.lean > 0.4)
const fixed = targetMotion(rest(), 4, 1, 0)
assert.deepEqual(fixed, [0, 0, 0])
assert.notDeepEqual(targetMotion(rest(), 0, 1, 1), fixed)
const lean = new FloatRig().advance([6, 0, 12], 40)
assert.ok(lean[0] > 0 && lean[0] < 6 && lean[2] > 0 && lean[2] < 12)
feed(null)
assert.equal(driver.seen, false)
assert.equal(driver.mask, 0)
assert.equal(driver.view, center)
assert.deepEqual(driver.face, rest())
driver.reset()
assert.equal(driver.base, null)

// Check artwork edits, including an eye that is hidden in a profile.
const art = { anchors: defaultMounts() }
const prev = structuredClone(art.anchors)
place(art, center, 0, 0, prev[center].eyes[0][0] + 1, true)
for (const [i, m] of art.anchors.entries()) {
  if (prev[i].eyes[0] === null) assert.equal(m.eyes[0], null)
  else assert.ok(Math.abs(m.eyes[0][0] - prev[i].eyes[0][0] - 1) < 0.0001)
}
place(art, center, 2, 1, 62, false)
assert.equal(art.anchors[center].mouth[1], 62)
assert.deepEqual(art.anchors[0].mouth, prev[0].mouth)

// Record the actual ink and glint pixels that the renderer would put on a
// canvas. At rest each eye must stay a single 8 x 10 dot with one 3 x 3 glint.
const anchors = JSON.parse(readFileSync(new URL('art/anchors.json', import.meta.url)))
assert.equal(anchors.length, 19)
const potato = { anchors, blush: true, sheet: { height: 96 * 19 } }
function marks(index, face, bits = 0) {
  const pixels = new Map()
  const pen = {
    clearRect() {},
    drawImage() {},
    fillRect(x, y, w, h) {
      for (let j = y; j < y + h; j++)
        for (let i = x; i < x + w; i++) pixels.set(j * 96 + i, this.fillStyle)
    },
  }
  paintFace(pen, potato, index, bits, face)
  return pixels
}
for (const sign of [-1, 0, 1]) {
  const dots = marks(center, { ...rest(), lookX: sign, lookY: sign })
  for (const x of [30, 59]) {
    for (let j = 0; j < 10; j++)
      for (let i = 0; i < 8; i++) {
        const offset = (44 + j + sign) * 96 + x + i + 2 * sign
        const cut = Math.min(j, 9 - j) + Math.min(i, 7 - i) < 2
        const sparkle = i >= 1 && i <= 3 && j >= 1 && j <= 3
        assert.equal(
          dots.get(offset),
          cut ? undefined : sparkle ? '#fff0d2' : '#171128',
          'Original dot eyes',
        )
      }
  }
}
assert.equal([...marks(center, rest(), 6).values()].includes('#fff0d2'), false)
const shots = new Set(),
  moods = new Set()
for (let i = 0; i < 288; i++) {
  const { index, p, mask } = demoPose(i / 24)
  shots.add(index)
  moods.add(p.expression)
  assert.ok(marks(index, expressionFace(p), mask).size > 0)
}
assert.equal(shots.size, 19)
assert.equal(moods.size, 6)
console.log(
  'Passed: 19 views, classic dot eyes, gaze, blinks, brows, speech, six expressions, motion, face loss, art placement and demo.',
)
