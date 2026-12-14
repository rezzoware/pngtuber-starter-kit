/** Read-only OBS display. It receives a tiny painted PNG and a transform.
 *  No access to the MediaPipe runtime, user drawings or camera is needed here.
 */
import { position } from './motion.mjs'
const canvas = document.querySelector('canvas'),
  ctx = canvas.getContext('2d')
let generation = 0
function clearOutput() {
  generation++
  ctx.clearRect(0, 0, 96, 96)
  canvas.setAttribute('aria-label', 'Waiting for a controller')
}
const stream = new EventSource('/events')
stream.onmessage = async (e) => {
  const [motion, frame] = JSON.parse(e.data)
  if (!motion) {
    clearOutput()
    return
  }
  position(canvas, motion)
  if (!frame) return
  const request = ++generation,
    img = new Image()
  img.src = 'data:image/png;base64,' + frame
  try {
    await img.decode()
  } catch {
    return
  }
  if (request !== generation) return
  ctx.clearRect(0, 0, 96, 96)
  ctx.drawImage(img, 0, 0)
  canvas.setAttribute('aria-label', 'Live avatar output')
}
stream.onerror = clearOutput
