/**
 * Rigid motion for the entire finished sprite. Angles are degrees. Translation
 * is a percentage of sprite width so the preview and OBS stay in proportion.
 * Idle motion is optional and different from actual webcam roll and lean.
 */
export function targetMotion(face, viewTurn, seconds, amount = 1) {
  // These unequal periods prevent the potato tracing a repetitive perfect ellipse.
  const slow = Math.sin(seconds * 1.93),
    breath = Math.sin(seconds * 2.81)
  const roll = face.roll + amount * (1.65 * slow + viewTurn * 0.56)
  const x = face.lean * 7.3 + amount * (slow * 1.5 + viewTurn * 0.6)
  const y = amount * (breath * 0.94 + Math.cos(seconds * 0.87) * 0.28)
  return [x, y, roll]
}
export class FloatRig {
  constructor() {
    this.value = [0, 0, 0]
    this.time = 0
  }
  advance(target, time) {
    // Let the body follow a little later than the head. Cap the time step when
    // resuming a hidden tab so it doesn't jump or fly through the display.
    const dt = Math.max(0, Math.min(100, time - this.time))
    this.time = time
    this.value = this.value.map(
      (v, i) => v + (target[i] - v) * (1 - Math.exp(-dt / [118, 94, 74][i])),
    )
    return this.value.map((v) => Math.round(v * 100) / 100)
  }
}
export function position(canvas, [x, y, angle]) {
  canvas.style.transform = 'translate(' + x + '%,' + y + '%) rotate(' + angle + 'deg)'
}
