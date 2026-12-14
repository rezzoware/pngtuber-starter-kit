/**
 * Camera measurements and the small, testable rig driver.
 * Coordinates refer to the performer's mirror. The avatar follows your left hand
 * toward screen left. Looking up selects the top row of the 19 paintings.
 * No permissions are requested from this module. panel.mjs handles the camera.
 */
export const views = ['up', 'level', 'down'].flatMap((row) =>
  (row === 'level' ? [-4, -3, -2, -1, 0, 1, 2, 3, 4] : [-4, -2, 0, 2, 4]).map((turn) => ({
    row,
    turn,
    label:
      row[0].toUpperCase() +
      row.slice(1) +
      ' · ' +
      (turn === 0 ? 'center' : (turn < 0 ? 'left ' : 'right ') + Math.abs(turn)),
    id: row + '-' + (turn < 0 ? 'left' + -turn : turn > 0 ? 'right' + turn : 'center'),
  })),
)
export const center = 9
export function nearest(turn, tilt) {
  const row = tilt < 0 ? 'up' : tilt > 0 ? 'down' : 'level'
  return views.findIndex((p) => p.row === row && p.turn === turn)
}

// The standalone page embeds the exact same vendor files used by the local server.
// Keep the imports lazy so the manual pose board does not start MediaPipe.
export async function createDetector() {
  const pack = document.querySelector('#packed')
  const filesByPath = pack ? JSON.parse(pack.textContent) : null
  function bytes(path) {
    const s = atob(filesByPath[path]),
      arr = new Uint8Array(s.length)
    for (let i = 0; i < s.length; i++) arr[i] = s.charCodeAt(i)
    return arr
  }
  function asset(path, type) {
    return pack
      ? URL.createObjectURL(new Blob([bytes(path)], { type }))
      : new URL(path, location.href).href
  }
  const { FaceLandmarker, FilesetResolver } = await import(
    asset('vendor/vision_bundle.mjs', 'text/javascript')
  )
  const files = await FilesetResolver.forVisionTasks('vendor/wasm')
  files.wasmLoaderPath = asset(files.wasmLoaderPath, 'text/javascript')
  files.wasmBinaryPath = asset(files.wasmBinaryPath, 'application/wasm')
  const model = 'models/face_landmarker.task'
  const source = pack ? { modelAssetBuffer: bytes(model) } : { modelAssetPath: asset(model) }
  return FaceLandmarker.createFromOptions(files, {
    baseOptions: { ...source, delegate: 'CPU' },
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFaceBlendshapes: true,
    outputFacialTransformationMatrixes: true,
    minFaceDetectionConfidence: 0.48,
    minFacePresenceConfidence: 0.48,
    minTrackingConfidence: 0.5,
  })
}

const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const signed = (x) => clamp(x, -1, 1)
const dist = (p, q, ratio) => Math.hypot((p.x - q.x) * ratio, p.y - q.y)

// Iris offsets in each eye's own coordinate system. Dividing by the eye width
// makes a glance comparable at different webcam distances. Eyelids determine
// the vertical midpoint. Ignore an iris when its eyelids are closing.
function eyeSample(points, ratio, a, b, top, bottom, iris) {
  const A = points[a],
    B = points[b],
    C = points[iris]
  const w = Math.max(0.001, dist(A, B, ratio))
  const u = ((B.x - A.x) * ratio) / w,
    v = (B.y - A.y) / w
  const h = dist(points[top], points[bottom], ratio)
  const mx = (A.x + B.x) / 2,
    my = (A.y + B.y) / 2
  const tx = (points[top].x + points[bottom].x) / 2,
    ty = (points[top].y + points[bottom].y) / 2
  return {
    aperture: h / w,
    x: C ? -((C.x - mx) * ratio * u + (C.y - my) * v) / w : 0,
    y: C ? (-(C.x - tx) * ratio * v + (C.y - ty) * u) / w : 0,
  }
}

// Extract a small set of scalar controls. The controller discards the source frame.
export function measures(result, ratio = 4 / 3) {
  const p = result.faceLandmarks?.[0],
    m = result.facialTransformationMatrixes?.[0]?.data
  if (!p || p.length < 468 || !m || m.length !== 16) return null
  const b = Object.fromEntries(
    (result.faceBlendshapes?.[0]?.categories || []).map((x) => [x.categoryName, x.score]),
  )
  const val = (k) => b[k] || 0,
    avg = (k) => (val(k + 'Left') + val(k + 'Right')) / 2
  const brow = (side) =>
    val('browOuterUp' + side) * 0.88 + val('browInnerUp') * 0.32 - val('browDown' + side)
  const d = (a, z) => dist(p[a], p[z], ratio)
  const degrees = 180 / Math.PI
  const L = eyeSample(p, ratio, 362, 263, 386, 374, 473)
  const R = eyeSample(p, ratio, 33, 133, 159, 145, 468)
  return {
    yaw: -Math.atan2(m[8], m[10]) * degrees,
    pitch: Math.atan2(m[9], Math.hypot(m[8], m[10])) * degrees,
    roll: -Math.atan2(p[263].y - p[33].y, (p[263].x - p[33].x) * ratio) * degrees,
    centerX: (p[234].x + p[454].x) / 2,
    span: Math.max(0.05, d(234, 454) / ratio),
    left: val('eyeBlinkLeft'),
    right: val('eyeBlinkRight'),
    apertureL: L.aperture,
    apertureR: R.aperture,
    gxL: L.x,
    gxR: R.x,
    gyL: L.y,
    gyR: R.y,
    browL: brow('Left'),
    browR: brow('Right'),
    smile: avg('mouthSmile'),
    frown: avg('mouthFrown'),
    squint: avg('eyeSquint'),
    wide: avg('eyeWide'),
    round: Math.max(val('mouthPucker'), val('mouthFunnel')),
    stretch: avg('mouthStretch'),
    jaw: val('jawOpen'),
    gap: d(13, 14) / Math.max(0.001, d(61, 291)),
  }
}

// Hysteresis keeps a still head from flickering between adjacent drawings.
export function choose(x, y, prev = center) {
  const v = views[prev]
  const tilt =
    y >= 10 || (v.row === 'up' && y >= 6.5)
      ? -1
      : y <= -10 || (v.row === 'down' && y <= -6.5)
        ? 1
        : 0
  const step = tilt ? 2 : 1
  const target = clamp(x / 9.5, -4, 4)
  let turn = step * Math.round(target / step)
  if (v.turn % step === 0 && Math.abs(target - v.turn) < 0.5 * step + 0.18) turn = v.turn
  return nearest(turn, tilt)
}
export const expressions = ['Natural', 'Happy', 'Curious', 'Surprised', 'Focused', 'Sad']
export function rest() {
  return {
    lookX: 0,
    lookY: 0,
    browL: 0,
    browR: 0,
    roll: 0,
    lean: 0,
    smile: 0,
    speech: 0,
    round: 0,
    stretch: 0,
    expression: 0,
    high: 0,
  }
}

// Rule priority matters. A one-sided lift should win over the surprised look.
// The high side is recorded separately so the correct brow goes up.
export function classify(p) {
  const diff = p.browL - p.browR
  if (Math.abs(diff) > 0.55 && Math.max(p.browL, p.browR) > 0.48) return 2
  if (Math.min(p.browL, p.browR) > 0.45 && (p.wide > 0.14 || p.speech > 0.51)) return 3
  if (p.smile > 0.39) return 1
  if (p.frown > 0.23) return 5
  if (p.browL + p.browR < -0.7 || p.squint > 0.44) return 4
  return 0
}

export class Driver {
  constructor() {
    this.reset()
  }
  reset() {
    this.frames = []
    this.base = null
    this.last = 0
    this.release()
  }
  release() {
    this.view = center
    this.mask = 0
    this.x = this.y = this.lastOpen = 0
    this.seen = false
    this.face = rest()
    this.candidate = 0
    this.since = 0
  }
  // Times are in milliseconds. Calibration uses a median over 12 relaxed frames.
  sample(f, t, gain = 1) {
    if (!f) {
      if (!this.base) this.frames = []
      if (t - this.last > 290) this.release()
      return null
    }
    const dt = clamp(t - this.last, 10, 120)
    this.last = t
    this.seen = true
    if (!this.base) {
      const prev = this.frames.at(-1)
      if (
        f.jaw > 0.29 ||
        f.left > 0.53 ||
        f.right > 0.53 ||
        f.gap > 0.26 ||
        (prev && (Math.abs(prev.yaw - f.yaw) > 6 || Math.abs(prev.pitch - f.pitch) > 6))
      ) {
        this.frames = []
        return null
      }
      this.frames.push(f)
      if (this.frames.length < 12) return null
      this.base = Object.fromEntries(
        Object.keys(f).map((k) => [k, this.frames.map((a) => a[k]).sort((a, b) => a - b)[6]]),
      )
    }
    const n = this.base,
      p = this.face
    const delta = (k) => (f[k] ?? 0) - (n[k] ?? 0)
    // Time-based filtering yields similar response at 15, 30 and 60 camera fps.
    const follow = (from, to, tau) => from + (to - from) * (1 - Math.exp(-dt / tau))
    this.x = follow(this.x, delta('yaw') * gain, 57)
    this.y = follow(this.y, delta('pitch') * gain, 57)
    this.view = choose(this.x, this.y, this.view)
    const lid = (name, key) => {
      const score = clamp(delta(name) / Math.max(0.23, 1 - n[name]))
      const geometric = clamp(-delta(key) / Math.max(0.06, n[key]) / 0.8)
      return score * 0.55 + geometric * 0.45
    }
    let L = lid('left', 'apertureL'),
      R = lid('right', 'apertureR')
    if (Math.abs(this.x) > 31) L = R = this.x > 0 ? L : R
    const speech = clamp(Math.max(0, delta('jaw')) * 1.3 + Math.max(0, delta('gap')) * 2.15)
    if (speech > (this.mask & 1 ? 0.13 : 0.23)) this.lastOpen = t
    const talk = this.lastOpen > 0 && t - this.lastOpen < 69
    // Original three-bit mask stays compatible with the simple pose board.
    this.mask =
      (talk ? 1 : 0) |
      (L > (this.mask & 2 ? 0.31 : 0.55) ? 2 : 0) |
      (R > (this.mask & 4 ? 0.31 : 0.55) ? 4 : 0)
    // Suppress the hidden eye on deep turns. Hold the last gaze during a blink.
    const l = L < 0.38 && this.x > -29 ? 1 : 0,
      r = R < 0.38 && this.x < 29 ? 1 : 0
    const gaze = (axis) => (delta(axis + 'L') * l + delta(axis + 'R') * r) / (l + r)
    const dead = (v) => Math.sign(v) * Math.max(0, Math.abs(v) - 0.09)
    if (l + r) {
      p.lookX = follow(p.lookX, signed(dead(gaze('gx') * 8.8)), 46)
      p.lookY = follow(p.lookY, signed(dead(gaze('gy') * 14)), 56)
    }
    p.roll = follow(p.roll, clamp(delta('roll'), -22, 22), 76)
    p.lean = follow(
      p.lean,
      signed((-delta('centerX') / Math.max(0.08, n.span || 0.3)) * 1.85),
      145,
    )
    for (const key of ['browL', 'browR']) p[key] = follow(p[key], signed(delta(key) * 2.55), 50)
    for (const key of ['wide', 'frown', 'smile', 'squint', 'round', 'stretch'])
      p[key] = follow(p[key] || 0, clamp(delta(key) * 1.35), 58)
    p.speech = follow(p.speech, speech, 33)
    const candidate = classify(p)
    if (candidate !== this.candidate) {
      this.candidate = candidate
      this.since = t
    }
    // A brief eye twitch does not lock in an expression. Relax more slowly.
    if (t - this.since >= (candidate === 0 ? 200 : 115)) {
      p.expression = candidate
      if (candidate === 2) p.high = Number(p.browR > p.browL)
    }
    return { L, R, speech }
  }
}
