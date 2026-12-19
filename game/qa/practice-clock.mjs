// Disposable loopback session. Read simulation state but use only rendered controls to play.
import assert from "node:assert/strict"
import { chromium, webkit } from "playwright"
const tablet = process.argv.includes("webkit")
const b = await (tablet ? webkit.launch() : chromium.launch({ channel: "chrome" }))
try {
  const p = await b.newPage({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    deviceScaleFactor: tablet ? 2 : 1,
  })
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  const tap = (k) =>
    p
      .locator('[data-do="' + k + '"]:visible')
      .first()
      .tap({ timeout: 12000 })
  await p.goto("http://127.0.0.1:" + (Number(process.argv[2]) || 5177))
  await p.waitForFunction(() => window.lb && !lb.view.init)
  await tap("practice")
  await tap("dusk")
  await p.waitForFunction(() => lb.g.s.wave > 0)
  const initial = await p.evaluate(() => lb.g.s.wave)
  assert.ok(initial > 3500)
  for (let n = 0; n < 9; n++) {
    const sample = await p.evaluate(async () => {
      let first = performance.now(),
        count = 0,
        worst = 0,
        last = first
      while (performance.now() - first < 22000 && lb.g.s.wave) {
        const now = await new Promise(requestAnimationFrame)
        worst = Math.max(worst, now - last)
        last = now
        count++
      }
      return {
        fps: (count * 1000) / (last - first),
        worst,
        ticksLeft: lb.g.s.wave,
        heap: performance.memory?.usedJSHeapSize,
      }
    })
    console.log(sample)
    if (!sample.ticksLeft) break
  }
  await p.waitForFunction(() => !lb.g.s.wave, null, { timeout: 50000 })
  assert.deepEqual(
    await p.evaluate(() => [
      lb.g.s.house,
      lb.g.s.paid.length,
      lb.g.s.reserve,
      lb.g.s.units.filter((u) => u.wave).length,
    ]),
    [18, 1, 0, 0],
  )
  await tap("bed")
  await p.waitForFunction(() => lb.g.s.day === 4)
  await tap("menu")
  await tap("return")
  await p.waitForFunction(() => lb.g.s.slot === "normal")
  await tap("practice")
  await p.waitForFunction(() => lb.g.s.slot === "practice")
  assert.deepEqual(await p.evaluate(() => [lb.g.s.day, lb.g.s.house, lb.g.s.paid.length]), [4, 18, 1])
  assert.deepEqual(errors, [])
  console.log("Practice clock passed")
} finally {
  await b.close()
}
