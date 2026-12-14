/**
 * Potato Studio controller. Follow the data in this order:
 * camera -> tracking.Driver -> expressionFace -> paintFace -> motion -> optional OBS.
 * Manual and demo controls join at expressionFace. Never draw camera frames to actor.
 */
import {
  views,
  center,
  createDetector,
  Driver,
  measures,
  expressions,
  rest,
} from './tracking.mjs'
import { paintFace, expressionFace, demoPose } from './face.mjs'
import { targetMotion, FloatRig, position } from './motion.mjs'
import { bundledArt, importArt, saveArt, place } from './artwork.mjs'
const $ = (id) => document.getElementById(id),
  video = $('input'),
  driver = new Driver()
const originalArt = await bundledArt()
let art = { ...originalArt, anchors: structuredClone(originalArt.anchors) }
const buttons = [],
  ctx = $('actor').getContext('2d')
let view = center,
  mask = 0,
  held = false,
  testing = false,
  playing = false,
  stream = null,
  session = 0,
  pending = false,
  detectorPromise = null
let rid = 0,
  demoStart = 0,
  lastTime = -1,
  previousTimestamp = 0,
  previousFrame = -1
const set = (id, val) => {
  if ($(id).textContent !== val) $(id).textContent = val
}
const pressed = (el, on) => el.setAttribute('aria-pressed', String(Boolean(on)))

const value = (id) => Number($(id).value)
let override = -1
const floatRig = new FloatRig(),
  sliders = {}
let revision = 0,
  shown = '',
  lastUI = '',
  lastPaintTime = 0
let manualGaze = [0, 0]

// Build matching range controls for performance and art placement.
function slider(parent, id, title, min, max, initial, onChange) {
  const wrapper = document.createElement('div')
  wrapper.className = 'param'
  const label = document.createElement('label'),
    range = document.createElement('input'),
    number = document.createElement('output')
  label.textContent = title
  label.htmlFor = id
  Object.assign(range, { id, type: 'range', min, max, step: 1, value: initial })
  number.htmlFor = id
  number.textContent = initial
  range.oninput = () => {
    number.textContent = range.value
    onChange(+range.value)
  }
  wrapper.append(label, range, number)
  $(parent).append(wrapper)
  return (v) => {
    range.value = v
    number.textContent = range.value
  }
}
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
for (const [id, name, min, max, initial] of [
  ['sway', 'Sway', 0, 150, reduce ? 0 : 65],
  ['tilt', 'Tilt', -22, 22, 0],
  ['lean', 'Lean', -100, 100, 0],
  ['bL', 'Left brow', -100, 100, 0],
  ['bR', 'Right brow', -100, 100, 0],
]) {
  sliders[id] = slider('manualSliders', id, name, min, max, initial, () => {
    if (id === 'bL' || id === 'bR') selectExpression(0)
    refresh()
  })
}
$('zero').onclick = () => {
  for (const id of Object.keys(sliders)) sliders[id](id === 'sway' && !reduce ? 65 : 0)
  manualGaze = [0, 0]
  mask = 0
  selectExpression(-1)
}

// Presets override the expression rule, leaving head angle, gaze and lips live.
const moods = []
function selectExpression(id) {
  override = id
  moods.forEach((b, j) => pressed(b, j === id + 1))
}
;['Auto', ...expressions].forEach((name, i) => {
  const b = document.createElement('button')
  b.title = 'Key ' + i
  b.setAttribute('aria-label', name)
  b.onclick = () => selectExpression(i - 1)
  if (!i) b.textContent = 'Auto'
  else {
    const icon = document.createElement('canvas')
    icon.width = icon.height = 96
    b.append(icon, document.createTextNode(name))
  }
  moods.push(b)
  $('feelings').append(b)
})
selectExpression(-1)

function levels(L = 0, R = 0, speech = 0) {
  $('left').value = L
  $('right').value = R
  $('mouth').value = speech
}
const sessionKey = document.querySelector('meta[name="session"]').content

// Only send a new sprite when it changes. Motion costs three numbers. The
// one-slot queue drops obsolete intermediate frames instead of adding latency.
let busy = false,
  lastPacket = '',
  spriteURL = '',
  sentImage = '',
  lastSent = 0
async function publish(motion, now) {
  if (!sessionKey || busy || now - lastSent < 32) return
  const packet = JSON.stringify(motion)
  if (packet === lastPacket && spriteURL === sentImage && now - lastSent < 900) return
  const snapshot = spriteURL,
    include = snapshot !== sentImage
  busy = true
  lastSent = now
  try {
    const r = await fetch('/pose', {
      method: 'POST',
      headers: { 'X-Controller': sessionKey },
      body: JSON.stringify([motion, include ? snapshot : '']),
    })
    if (!r.ok) throw Error()
    lastPacket = packet
    sentImage = snapshot
    set('linkstate', 'Ready')
  } catch {
    set('linkstate', 'Reload controller')
    sentImage = ''
    lastSent = now + 800
  } finally {
    busy = false
  }
}

// Paint the character only when a visible feature changes. Rotation and sway
// are independent of the integer pixel grid and can run every animation frame.
function refresh(now = performance.now()) {
  let p = stream ? driver.face : rest()
  if (playing) {
    const demo = demoPose(Math.max(0, now - demoStart) / 1000)
    view = demo.index
    mask = demo.mask
    p = demo.p
  }
  let bits = mask | (held ? 1 : 0)
  if (!stream && !playing && !pending) {
    p.lookX = manualGaze[0]
    p.lookY = manualGaze[1]
    if ($('blinkIdle').checked && !(bits & 6) && now % 4750 > 4620) bits |= 6
  }
  const face = expressionFace(p, override)
  if (!$('follow').checked) {
    face.lookX = face.lookY = 0
  }
  for (const [key, id] of [
    ['browL', 'bL'],
    ['browR', 'bR'],
  ]) {
    face[key] = $('brows').checked ? Math.max(-1, Math.min(1, face[key] + value(id) / 100)) : 0
  }
  face.roll = Math.max(-25, Math.min(25, face.roll + value('tilt')))
  face.lean = Math.max(-1, Math.min(1, face.lean + value('lean') / 100))
  const motion = floatRig.advance(
    targetMotion(face, views[view].turn, now / 1000, value('sway') / 100),
    now,
  )
  position($('actor'), motion)
  const key = [
    revision,
    view,
    bits,
    face.expression,
    Math.round(face.lookX),
    Math.round(face.lookX * 2),
    Math.round(face.lookY),
    ...['browL', 'browR'].flatMap((k) => [
      Math.abs(face[k]) > 0.21,
      Math.round(face[k] * 2),
      face[k] < 0,
    ]),
    face.round > 0.35,
    face.speech > 0.55,
    face.stretch > 0.32,
  ].join()
  if (key !== shown) {
    paintFace(ctx, art, view, bits, face)
    shown = key
    if (sessionKey) spriteURL = $('actor').toDataURL('image/png').split(',')[1]
  }
  publish(motion, now)
  if (now - lastPaintTime >= 45) {
    lastPaintTime = now
    $('meterL').value = face.browL
    $('meterR').value = face.browR
    set('degrees', Math.round(motion[2]) + '°')
  }
  const state = stream ? 'Camera' : pending ? 'Starting' : playing ? 'Demo' : 'Manual'
  const ui = [revision, state, view, bits, face.expression].join()
  if (ui === lastUI) return
  lastUI = ui
  if (!stream || !driver.base)
    levels(Number(!!(bits & 2)), Number(!!(bits & 4)), Number(!!(bits & 1)))
  set('source', state)
  set('feeling', expressions[face.expression])
  $('actor').setAttribute(
    'aria-label',
    art.name +
      ', ' +
      views[view].label +
      ', ' +
      (bits & 1 ? 'talking' : 'idle') +
      ', ' +
      expressions[face.expression],
  )
  set('pos', views[view].label)
  set('speech', bits & 1 ? 'Talking' : 'Idle')
  buttons.forEach((el, i) => pressed(el, i === view))
  pressed($('talk'), bits & 1)
  pressed($('winkL'), (bits & 6) === 2)
  pressed($('winkR'), (bits & 6) === 4)
  pressed($('blink'), (bits & 6) === 6)
}
function tick(now) {
  refresh(now)
  requestAnimationFrame(tick)
}
function stopDemo() {
  playing = false
  $('demo').innerHTML = '<span aria-hidden="true">▶</span> Play demo'
}
// Each camera start has a generation number. A late permission response from
// a cancelled start is closed immediately and cannot reopen the preview.
function stop(message = 'Camera off. Pick a pose, press Space to talk or play the demo.') {
  const before = !!stream || pending
  session++
  pending = false
  if (rid) cancelAnimationFrame(rid)
  rid = 0
  if (stream) {
    const s = stream
    stream = null
    s.getTracks().forEach((x) => x.stop())
  }
  video.srcObject = null
  driver.reset()
  lastTime = -1
  previousFrame = -1
  $('ready').disabled = testing
  $('reset').disabled = true
  set('cam', 'Start camera')
  $('cam').classList.remove('live')
  if (before || playing) {
    view = center
    mask = 0
  }
  stopDemo()
  set('status', message)
  refresh()
}
function manual() {
  if (playing || stream || pending) {
    const old = view
    stop()
    view = old
    mask = 0
  }
}
views.forEach((v, i) => {
  const b = document.createElement('button'),
    c = document.createElement('canvas')
  c.width = c.height = 96
  paintFace(c.getContext('2d'), art, i, 0, rest())
  b.setAttribute('aria-label', v.label)
  b.title = v.label
  b.style.gridColumn = String(v.turn + 5)
  b.style.gridRow = String(['up', 'level', 'down'].indexOf(v.row) + 1)
  b.append(c)
  b.onclick = () => {
    manual()
    view = i
    refresh()
  }
  buttons.push(b)
  $('poses').append(b)
})
for (const [id, bit] of [
  ['talk', 1],
  ['winkL', 2],
  ['winkR', 4],
  ['blink', 6],
]) {
  $(id).onclick = () => {
    manual()
    mask = bit === 1 ? mask ^ 1 : (mask & 1) | ((mask & 6) === bit ? 0 : bit)
    refresh()
  }
}
addEventListener('keydown', (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,a,select,summary')) return
  if (/^[0-6]$/.test(e.key)) {
    selectExpression(+e.key - 1)
    return
  }
  if (e.code !== 'Space' || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,a'))
    return
  if (
    e.target.matches('button') &&
    e.target.matches(':focus-visible') &&
    !e.target.closest('#poses') &&
    e.target.id !== 'talk'
  )
    return
  e.preventDefault()
  if (!e.repeat) {
    held = true
    refresh()
  }
})
addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    held = false
    refresh()
  }
})
addEventListener('blur', () => {
  held = false
  refresh()
})
addEventListener('pagehide', () => stop())
$('gain').oninput = () => set('gainValue', Number($('gain').value).toFixed(1) + '×')
for (let id of ['sun', 'clear'])
  $(id).onclick = () => {
    $('display').classList.toggle('clear', id === 'clear')
    pressed($('sun'), id === 'sun')
    pressed($('clear'), id === 'clear')
  }
if ($('url')) {
  $('url').value = location.origin + '/avatar'
  $('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('url').value)
      set('copy', 'Copied!')
    } catch {
      $('url').select()
      set('copy', 'Copy selection')
    }
    setTimeout(() => set('copy', 'Copy address'), 1800)
  }
}

// Drag on the monitor to test independent gaze without enabling your webcam.
function aim(e) {
  if (stream || playing || pending) return
  const b = $('display').getBoundingClientRect()
  manualGaze = [
    (2 * (e.clientX - b.left)) / b.width - 1,
    (2 * (e.clientY - b.top)) / b.height - 1,
  ].map((z) => Math.max(-1, Math.min(1, z * 1.35)))
}
$('display').onpointerdown = (e) => {
  $('display').setPointerCapture(e.pointerId)
  aim(e)
}
$('display').onpointermove = (e) => {
  if (e.buttons) aim(e)
}
$('display').ondblclick = () => (manualGaze = [0, 0])
$('demo').onclick = () => {
  if (playing) {
    stop()
    return
  }
  stop('Playing all 19 views and six expressions. Tap a pose to take over.')
  selectExpression(-1)
  playing = true
  demoStart = performance.now()
  set('demo', 'Stop demo')
}
// Only the active camera acquires video. Model validation runs on blank pixels.
async function model() {
  if (!detectorPromise) {
    set('model', 'Loading…')
    detectorPromise = createDetector()
      .then((d) => {
        set('model', 'Model ready')
        return d
      })
      .catch((e) => {
        detectorPromise = null
        set('model', 'Load failed')
        throw e
      })
  }
  return detectorPromise
}
function detect(d, src) {
  const stamp = Math.max(performance.now(), previousTimestamp + 1)
  previousTimestamp = stamp
  return d.detectForVideo(src, stamp)
}
$('ready').onclick = async () => {
  if (testing || stream || pending) return
  testing = true
  $('ready').disabled = $('cam').disabled = true
  try {
    const d = await model()
    // This blank frame exercises the real detector without accessing the webcam.
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const p = c.getContext('2d')
    p.fillStyle = '#201930'
    p.fillRect(0, 0, 256, 256)
    detect(d, c)
    set('status', 'MediaPipe processed a test frame. Your camera is still off.')
    set('model', 'Test passed')
  } catch (e) {
    set(
      'status',
      'Could not run the local model. Check the vendor and models folders, then try a browser with WebGL and WebAssembly enabled.',
    )
    set('model', 'Test failed')
  } finally {
    testing = false
    $('ready').disabled = $('cam').disabled = false
  }
}
$('reset').onclick = () => {
  driver.reset()
  view = center
  mask = 0
  refresh()
  set('status', 'Look straight ahead, eyes open and lips relaxed.')
}
// If the camera stalls, the absence of new frames also counts as face loss.
function renderFace(f, now) {
  const v = driver.sample(f, now, Number($('gain').value))
  view = driver.view
  mask = driver.mask
  if (v) levels(v.L, v.R, v.speech)
  else if (!driver.seen) levels()
  if (!driver.seen) set('status', 'Waiting for a face. Look straight ahead in even light.')
  else if (!driver.base)
    set(
      'status',
      'Look straight ahead with relaxed lips. Calibrating ' + driver.frames.length + '/12.',
    )
  else set('status', 'Tracking locally. Pick a pose to stop the camera and switch to manual.')
  refresh()
}
function loop(d, id) {
  if (id !== session || !stream) return
  const now = performance.now()
  if (video.readyState >= 2 && now - previousFrame > 33 && video.currentTime !== lastTime) {
    previousFrame = now
    lastTime = video.currentTime
    try {
      renderFace(measures(detect(d, video), video.videoWidth / video.videoHeight), now)
    } catch (e) {
      stop('Face tracking stopped. Check your camera and retry.')
      return
    }
  } else if (now - previousFrame > 460) renderFace(null, now)
  rid = requestAnimationFrame(() => loop(d, id))
}
$('cam').onclick = async () => {
  if (stream || pending) {
    stop()
    return
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    stop('Camera unavailable here. Run Potato Studio.py and open the local address it prints.')
    return
  }
  selectExpression(-1)
  stop('Loading MediaPipe. Look ahead with your eyes open.')
  const id = ++session
  pending = true
  $('ready').disabled = true
  view = center
  mask = 0
  set('cam', 'Cancel')
  $('cam').classList.add('live')
  refresh()
  try {
    const detector = await model()
    if (id !== session) return
    set('status', 'Waiting for permission to use the camera. No microphone is requested.')
    const media = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
      audio: false,
    })
    if (id !== session) {
      media.getTracks().forEach((k) => k.stop())
      return
    }
    stream = media
    stream.getVideoTracks()[0].onended = () => {
      if (id === session) stop('Camera disconnected. You can still use the pose board.')
    }
    video.srcObject = media
    await video.play()
    if (id !== session) return
    pending = false
    set('cam', 'Stop camera')
    $('reset').disabled = false
    set('status', 'Looking for a face…')
    refresh()
    loop(detector, id)
  } catch (e) {
    if (id === session)
      stop(
        e.name === 'NotAllowedError'
          ? 'Camera permission was declined. Manual controls still work.'
          : !detectorPromise
            ? 'The local model could not load. Check the unzipped files and try Test model.'
            : 'Camera unavailable. Close any app using it or try manual mode.',
      )
  }
}

// Artwork workspace. Edit a stationary reference so the anchor never slides
// away from the cursor. The main performance and OBS keep the current framing.
let part = 0,
  editorView = center,
  loadId = 0
const map = $('map'),
  brush = map.getContext('2d')
const anchor = () =>
  part === 2 ? art.anchors[editorView].mouth : art.anchors[editorView].eyes[part]
const adjust = ['X', 'Y', 'Size'].map((name, i) =>
  slider('axes', 'axis' + i, name, i === 2 ? 4 : 0, i === 2 ? 24 : 95, 0, (next) => {
    place(art, editorView, part, i, next, $('linked').checked)
    syncArt()
  }),
)
function syncArt() {
  revision++
  set('artName', art.name)
  buttons.forEach((b, i) => paintFace(b.firstChild.getContext('2d'), art, i, 0, rest()))
  moods
    .slice(1)
    .forEach((b, i) =>
      paintFace(b.firstChild.getContext('2d'), art, center, 0, expressionFace(rest(), i)),
    )
  $('editView').value = editorView
  $('cheeks').checked = art.blush
  $('visible').checked = !!anchor()
  $('visible').disabled = part === 2
  for (let i = 0; i < 3; i++) {
    pressed($('p' + i), part === i)
    $('axis' + i).disabled = !anchor()
    adjust[i](Math.round(anchor()?.[i] || 0))
  }
  paintFace(brush, art, editorView, 0, rest())
  if (anchor()) {
    const [x, y, w] = anchor()
    brush.strokeStyle = '#0f1028'
    brush.lineWidth = 2
    const side = Math.round(w * 0.75) + 2
    brush.strokeRect(x - side, y - side, side * 2, side * 2)
    brush.strokeStyle = '#68ffe7'
    brush.lineWidth = 1
    brush.strokeRect(
      Math.round(x - side) + 0.5,
      Math.round(y - side) + 0.5,
      side * 2 - 1,
      side * 2 - 1,
    )
  }
  refresh()
}
for (let i = 0; i < 3; i++)
  $('p' + i).onclick = () => {
    part = i
    syncArt()
  }
views.forEach((v, i) => $('editView').add(new Option(v.label, i)))
$('editView').onchange = () => {
  editorView = value('editView')
  if (!stream && !pending && !playing) view = editorView
  syncArt()
}
$('visible').onchange = () => {
  if (part === 2) return
  art.anchors[editorView].eyes[part] = $('visible').checked ? [part ? 61 : 35, 47, 8] : null
  syncArt()
}
$('cheeks').onchange = () => {
  art.blush = $('cheeks').checked
  syncArt()
}
function moveAnchor(e) {
  if (!anchor()) return
  const b = map.getBoundingClientRect()
  place(
    art,
    editorView,
    part,
    0,
    Math.round(((e.clientX - b.left) * 96) / b.width),
    $('linked').checked,
  )
  place(
    art,
    editorView,
    part,
    1,
    Math.round(((e.clientY - b.top) * 96) / b.height),
    $('linked').checked,
  )
  syncArt()
}
map.onpointerdown = (e) => {
  map.setPointerCapture(e.pointerId)
  moveAnchor(e)
}
map.onpointermove = (e) => {
  if (e.buttons) moveAnchor(e)
}

// Loading is transactional. Keep the last good rig on screen when validation fails.
async function loadCharacter(read) {
  const mine = ++loadId
  try {
    const next = await read()
    if (mine !== loadId) return
    art = next
    editorView = center
    part = 0
    set(
      'fileStatus',
      art.single
        ? 'One drawing loaded. The face moves across the same silhouette. Open the editor to align it.'
        : '19 drawings loaded. Use the editor to fine-tune each angle.',
    )
    syncArt()
  } catch (err) {
    if (mine === loadId) set('fileStatus', 'Kept the current rig. ' + err.message)
  }
}
$('loadRig').onclick = () => $('file').click()
$('file').onchange = () => {
  const file = $('file').files[0]
  if (file) loadCharacter(() => importArt(file, originalArt))
  $('file').value = ''
}
$('example').onclick = () =>
  loadCharacter(async () => {
    const embedded = document.querySelector('#artdata')
    const data = embedded
      ? Uint8Array.from(atob(JSON.parse(embedded.textContent).crt), (c) => c.charCodeAt(0))
      : await (await fetch('/art/pocket-crt.png')).arrayBuffer()
    const crt = await importArt(new File([data], 'Pocket CRT.png'), originalArt)
    // Compress the face vertically to clear the CRT's bezel and power lights.
    for (const anchor of crt.anchors) {
      for (const eye of anchor.eyes) if (eye) eye[1] = 47 + (eye[1] - 47) * 0.6
      anchor.mouth[1] = 55 + (anchor.mouth[1] - 56) * 0.55
    }
    return crt
  })
$('original').onclick = () =>
  loadCharacter(() => ({ ...originalArt, anchors: structuredClone(originalArt.anchors) }))
$('saveRig').onclick = () => {
  saveArt(art)
  set(
    'fileStatus',
    'Rig file prepared. To restore it, choose Load PNG or rig and select the JSON file.',
  )
}
syncArt()
requestAnimationFrame(tick)
