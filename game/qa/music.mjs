import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
const channel = process.argv[2] || "chrome"
const browser = channel === "webkit" ? await webkit.launch() : await chromium.launch({ channel })
try {
  const p = await browser.newPage({ hasTouch: true })
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.lbSlot = "practice"
    window.loops = new Set()
    const start = window.setInterval,
      end = window.clearInterval
    window.setInterval = (fn, delay, ...args) => {
      const id = start(fn, delay, ...args)
      if (delay === 80) loops.add(id)
      return id
    }
    window.clearInterval = (id) => {
      loops.delete(id)
      end(id)
    }
    window.contexts = []
    window.phrases = []
    if (window.AudioContext)
      window.AudioContext = class extends AudioContext {
        constructor(...args) {
          super(...args)
          contexts.push(this)
          const osc = this.createOscillator.bind(this)
          this.createOscillator = () => {
            const o = osc()
            const set = o.frequency.setValueAtTime.bind(o.frequency)
            o.frequency.setValueAtTime = (hz, t) => {
              if (Math.abs(hz - 146.83 * 2 ** (-16 / 12) * 2.7) < 0.01) phrases.push(t)
              return set(hz, t)
            }
            return o
          }
        }
      }
  })
  const ready = () => p.waitForFunction(() => window.lb && !lb.view.init)
  const click = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .first()
      .tap()
  await p.goto("http://127.0.0.1:5177/")
  await ready()
  assert.equal(await p.evaluate(() => contexts.length), 0)
  const supported = await p.evaluate(() => !!window.AudioContext)
  await click("menu")
  const music = () => p.locator('[data-do="music"]').getAttribute("aria-label")
  assert.match(await music(), /On/)
  if (supported) {
    await p.waitForFunction(() => contexts.length === 1 && contexts[0].state === "running")
    for (let i = 0; i < 10; i++) await p.keyboard.press("x")
    assert.deepEqual(await p.evaluate(() => [contexts.length, loops.size]), [1, 1])
    const rendered = await p.evaluate(async () => {
      const { scoreStep, Soundtrack } = await import("/src/audio.ts")
      const results = []
      for (const wave of [false, true]) {
        const ctx = new OfflineAudioContext(1, 44100 * 9, 44100)
        const bus = ctx.createGain()
        bus.gain.value = 0.72
        bus.connect(ctx.destination)
        let t = 0.01,
          step = 0
        for (let i = 0; t < 7; i++) {
          step = scoreStep(bus, t, i, wave)
          t += step
        }
        const data = (await ctx.startRendering()).getChannelData(0)
        let peak = 0,
          jump = 0,
          sum = 0
        for (let i = 1; i < data.length; i++) {
          peak = Math.max(peak, Math.abs(data[i]))
          jump = Math.max(jump, Math.abs(data[i] - data[i - 1]))
          sum += data[i] ** 2
        }
        results.push({ bpm: 30 / step, peak, jump, rms: Math.sqrt(sum / data.length) })
      }
      const a = new Soundtrack(() => false, "AAAAAAAAAAAAAAAAAAAAAAAAAA:")
      a.toggleMusic()
      if (a.playing || !new Soundtrack(() => false, "BBBBBBBBBBBBBBBBBBBBBBBBBB:").playing)
        throw Error("player preference leak")
      return results
    })
    console.log(channel, rendered)
    assert.deepEqual(
      rendered.map((x) => Math.round(x.bpm)),
      [66, 120],
    )
    assert(rendered.every((x) => x.peak < 0.25 && x.rms > 0.003 && x.jump < 0.01))
  }
  await click("music")
  assert.match(await music(), /Off/)
  assert.equal(await p.evaluate(() => loops.size), 0)
  await p.reload()
  await ready()
  await click("menu")
  assert.match(await music(), /Off/)
  await click("music")
  await click("quiet")
  assert.match(await music(), /On/)
  await click("close")
  await p.evaluate(async () => {
    lb.g.command({ type: "dusk" })
    await lb.save()
  })
  if (supported) await p.waitForFunction(() => phrases.length > 0)
  await p.reload()
  await ready()
  assert(await p.evaluate(() => lb.g.s.wave > 0))
  await click("menu")
  if (supported) {
    await p.waitForFunction(() => loops.size === 1 && contexts[0]?.state === "running")
    await p.waitForFunction(() => phrases.length > 0)
    await p.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true })
      document.dispatchEvent(new Event("visibilitychange"))
    })
    await p.waitForFunction(() => loops.size === 0 && contexts[0].state === "suspended")
    await p.evaluate(() => {
      delete document.hidden
      document.dispatchEvent(new Event("visibilitychange"))
    })
    await p.waitForFunction(() => loops.size === 1 && contexts[0].state === "running")
    await p.evaluate(() => {
      lb.g.s.wave = 1
      lb.g.tick()
    })
    await p.waitForTimeout(1200)
    const hits = await p.evaluate(() => phrases.length)
    await p.waitForTimeout(900)
    assert.equal(await p.evaluate(() => phrases.length), hits)
    assert.deepEqual(await p.evaluate(() => [lb.g.s.wave, contexts.length, loops.size]), [0, 1, 1])
  }
  assert.deepEqual(errors, [])
  console.log(channel, "settings and reload PASS, Web Audio available:", supported)
} finally {
  await browser.close()
}
