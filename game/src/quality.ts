// Only the 3D drawing buffer changes. Keep short stalls (such as a save or
// switching styles) out of the sustained-load decision, but show them in FPS.
export class FrameQuality {
  private level = 0
  private frames = 0
  private seconds = 0
  private slow = 0
  private trend = 0

  get scale() {
    return [1, 0.87, 0.74][this.level]
  }

  constructor(initialLevel: 0 | 1 = 0) {
    this.level = initialLevel
  }
  reset() {
    this.frames = this.seconds = this.slow = this.trend = 0
  }

  sample(dt: number) {
    if (!(dt > 0)) return false
    this.seconds += Math.min(dt, 0.1)
    this.frames++
    if (dt > 1 / 27) this.slow++
    if (this.seconds < 1.5) return false
    const rate = this.frames / this.seconds
    const fraction = this.slow / this.frames
    this.frames = this.seconds = this.slow = 0
    if (rate < 29 && fraction > 0.25) this.trend = Math.max(0, this.trend) + 1
    else if (rate > 46 && fraction < 0.05) this.trend = Math.min(0, this.trend) - 1
    else this.trend = 0
    // Two slow windows to step down, four fast windows to restore detail.
    if (this.trend < 2 && this.trend > -4) return false
    const next = Math.min(2, Math.max(0, this.level + Math.sign(this.trend)))
    this.trend = 0
    if (next === this.level) return false
    this.level = next
    return true
  }
}

// In-memory, opt-in frame intervals. Never persist or transmit the samples.
export class FrameReadout {
  private start = 0
  private previous = 0
  private intervals: number[] = []
  reset() {
    this.start = this.previous = 0
    this.intervals.length = 0
  }
  sample(now: number) {
    if (!this.previous) {
      this.start = this.previous = now
      return
    }
    this.intervals.push(now - this.previous)
    this.previous = now
    const ms = now - this.start
    if (ms < 3000) return
    const n = this.intervals.length
    this.intervals.sort((a, b) => a - b)
    const p95 = Math.round(this.intervals[Math.ceil(0.95 * n) - 1])
    const fps = Math.round((1000 * n) / ms)
    this.start = now
    this.intervals.length = 0
    return `${fps} FPS · p95 ${p95} ms`
  }
}
