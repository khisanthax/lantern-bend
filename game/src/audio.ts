// Short plucked phrases. Audio follows player actions and never drives game time.
export class Soundtrack {
  private audio?: AudioContext
  private beat = 0
  private loop?: number
  private quiet = localStorage.lbQuiet === "1"
  private music = localStorage.lbMusic === "1"
  get silent() {
    return this.quiet
  }
  get playing() {
    return this.music
  }
  pause() {
    clearInterval(this.loop)
    this.loop = undefined
    if (this.audio?.state === "running") void this.audio.suspend().catch(() => {})
  }
  resume() {
    if (this.audio && !document.hidden) this.unlock()
  }
  unlock() {
    if (this.quiet && !this.music) return
    try {
      this.audio ??= new AudioContext()
      // iOS can also report "interrupted" after switching apps or an audio interruption.
      if (this.audio.state !== "running" && this.audio.state !== "closed")
        void this.audio.resume().catch(() => {})
      if (this.music && !this.loop) {
        const melody = [
          0, 4, 7, 12, 9, 7, 4, 2, 0, 4, 7, 14, 12, 7, 4, 2, 5, 9, 12, 16, 14, 12, 9, 7, 2, 7, 11, 14, 12, 7,
          4, 2,
        ]
        const play = () => {
          if (document.hidden) return
          const j = this.beat++ % melody.length
          if (j % 4 === 0) this.note(130.81 * 2 ** ([0, 0, 0, 0, 5, 5, -5, -5][j / 4] / 12), 0.031, 2)
          this.note(261.63 * 2 ** (melody[j] / 12), 0.021, 1.28)
        }
        play()
        this.loop = window.setInterval(play, 560)
      }
    } catch {
      /* Keep playing if the device blocks audio. */
    }
  }
  private note(hz: number, level: number, length: number) {
    const a = this.audio
    if (!a || a.state !== "running") return
    const o = a.createOscillator(),
      v = a.createGain(),
      t = a.currentTime
    o.frequency.value = hz
    o.type = "triangle"
    v.gain.setValueAtTime(0, t)
    v.gain.linearRampToValueAtTime(level, t + 0.009)
    v.gain.exponentialRampToValueAtTime(0.0001, t + length)
    o.connect(v).connect(a.destination)
    o.start()
    o.stop(t + length + 0.01)
  }
  effect(text: string) {
    if (this.quiet) return
    if (/Crack|Glass shattered|window gave way/i.test(text)) {
      this.note(1160, 0.06, 0.13)
      this.note(1730, 0.104, 0.08)
    } else if (/Knock|door gave way/i.test(text)) this.note(89, 0.135, 0.19)
    else if (/Bonk|Chop|Swing|Ouch/.test(text)) this.note(157, 0.069, 0.16)
    else if (/\+|ready|cozy|Placed|repaired|saved|barricad/i.test(text)) {
      this.note(523, 0.055, 0.22)
      this.note(784, 0.023, 0.41)
    }
  }
  toggleMusic() {
    this.music = !this.music
    localStorage.lbMusic = +this.music
    clearInterval(this.loop)
    this.loop = undefined
    this.unlock()
  }
  toggleSound() {
    this.quiet = !this.quiet
    localStorage.lbQuiet = +this.quiet
    this.unlock()
    this.effect("ready")
  }
}
