/**
 * Editable artwork contract. Each 96 x 96 tile contains only the head.
 * The rig stores two [centerX, centerY, size] eye tuples and one mouth tuple
 * per view. A null eye is hidden. Set all positions using the controller.
 */
import { defaultMounts } from './face.mjs'

// The offline builder embeds the PNGs and coordinates so no fetch is needed on disk.
export async function bundledArt() {
  const embedded = document.querySelector('#artdata')
  const data = embedded ? JSON.parse(embedded.textContent) : null
  const image = new Image()
  image.src = data ? data.png : '/art/bodies.png'
  await image.decode()
  const anchors = data ? data.anchors : await (await fetch('/art/anchors.json')).json()
  return { sheet: image, anchors, blush: true, name: 'Potato', single: false }
}

function validateAnchors(a) {
  const valid = (v) =>
    Array.isArray(v) &&
    v.length === 3 &&
    v.every(Number.isFinite) &&
    v[0] >= 0 &&
    v[0] <= 95 &&
    v[1] >= 0 &&
    v[1] <= 95 &&
    v[2] >= 4 &&
    v[2] <= 24
  if (
    !Array.isArray(a) ||
    a.length !== 19 ||
    !a.every(
      (m) =>
        Array.isArray(m?.eyes) &&
        m.eyes.length === 2 &&
        m.eyes.every((x) => x === null || valid(x)) &&
        valid(m.mouth),
    )
  ) {
    throw Error('Invalid anchor map. Keep 19 rows, each with eyes and mouth coordinates.')
  }
}

// Validate the header before decoding a large PNG. The output is always normalized
// to the same tiny canvas so a replacement never changes the performance geometry.
async function readPng(file) {
  if (file.size > 12 * 1024 * 1024) throw Error('Use a PNG under 12 MB.')
  const header = new DataView(await file.slice(0, 24).arrayBuffer())
  if (
    header.byteLength < 24 ||
    header.getUint32(0) !== 0x89504e47 ||
    header.getUint32(4) !== 0x0d0a1a0a ||
    header.getUint32(12) !== 0x49484452
  )
    throw Error('Please choose a PNG or a saved rig file.')
  const w = header.getUint32(16),
    h = header.getUint32(20)
  if (!w || !h || w * h > 16777216 || h > 16384 || w > 4096)
    throw Error('Use an image under 16 megapixels.')
  if (h !== w && h !== w * 19)
    throw Error('Use a square, or a vertical strip of 19 squares such as 96 × 1824.')
  const image = new Image(),
    url = URL.createObjectURL(new Blob([file], { type: 'image/png' }))
  try {
    image.src = url
    await image.decode()
  } finally {
    URL.revokeObjectURL(url)
  }
  if (image.naturalWidth !== w || image.naturalHeight !== h)
    throw Error('Image dimensions changed on decode. Re-export a plain PNG.')
  const sheet = document.createElement('canvas')
  sheet.width = 96
  sheet.height = 96 * 19
  const ctx = sheet.getContext('2d', { willReadFrequently: true })
  ctx.imageSmoothingEnabled = w > 96
  for (let i = 0; i < 19; i++) {
    ctx.drawImage(image, 0, h === w ? 0 : i * w, w, w, 0, i * 96, 96, 96)
    const pixels = ctx.getImageData(0, i * 96, 96, 96).data
    if (!pixels.some((v, j) => j % 4 === 3 && v))
      throw Error('Empty drawing in row ' + (i + 1) + '.')
  }
  return { sheet, single: h === w }
}

// No script or image URLs from a project file are executed or fetched. Projects
// contain one base64 PNG, the coordinates and a small set of display preferences.
export async function importArt(file, original) {
  if (file.name.toLowerCase().endsWith('.json')) {
    if (file.size > 1800000) throw Error('Project file too large. Choose a Potato Studio rig.')
    const obj = JSON.parse(await file.text())
    if (
      obj.format !== 'potato-rig-v2' ||
      typeof obj.png !== 'string' ||
      !obj.png.startsWith('data:image/png;base64,')
    )
      throw Error('Choose a Potato Studio rig saved by this version.')
    validateAnchors(obj.anchors)
    const binary = Uint8Array.from(atob(obj.png.split(',')[1]), (c) => c.charCodeAt(0))
    const { sheet } = await readPng(new Blob([binary]))
    return {
      sheet,
      anchors: obj.anchors,
      blush: !!obj.blush,
      single: !!obj.single,
      name: String(obj.name || 'Custom').slice(0, 32),
    }
  }
  const { sheet, single } = await readPng(file)
  const anchors = single ? defaultMounts() : structuredClone(original.anchors)
  return {
    sheet,
    anchors,
    single,
    blush: false,
    name: file.name.replace(/\.png$/i, '').slice(0, 32),
  }
}

export function saveArt(art) {
  // Use a fresh canvas so the downloaded file can only contain the blank drawings.
  const sheet = document.createElement('canvas')
  sheet.width = 96
  sheet.height = 96 * 19
  sheet.getContext('2d').drawImage(art.sheet, 0, 0)
  const payload = {
    format: 'potato-rig-v2',
    name: art.name,
    anchors: art.anchors,
    blush: art.blush,
    single: art.single,
    png: sheet.toDataURL('image/png'),
  }
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(payload)], { type: 'application/json' }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'My Potato.rig.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}

// In linked mode all views shift by the same delta, preserving the perspective
// between the far and near eyes. The per-view toggle is for final corrections.
export function place(art, index, part, axis, next, linked) {
  const at = (m) => (part === 2 ? m.mouth : m.eyes[part])
  const current = at(art.anchors[index])
  if (!current) return
  const delta = next - current[axis]
  for (const mount of linked ? art.anchors : [art.anchors[index]]) {
    const v = at(mount)
    if (!v) continue
    v[axis] = Math.max(axis === 2 ? 4 : 0, Math.min(axis === 2 ? 24 : 95, v[axis] + delta))
  }
}
