// Synthetic stress layout, isolated in a new localhost browser profile.
// Stage ONE migrating group, then approach it. Observe actual frames and pointer response.
import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
const tablet = process.argv.includes("webkit")
const browser = await (tablet ? webkit.launch() : chromium.launch({ channel: "chrome" }))
try {
  const p = await browser.newPage({
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    deviceScaleFactor: tablet ? 2 : 1,
  })
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  await p.goto("http://127.0.0.1:" + (Number(process.argv[2]) || 5177))
  await p.waitForFunction(() => window.lb && !lb.view.init)
  await p.evaluate(async () => {
    const { g, view } = lb,
      s = g.s
    const { seedGroups } = await import("/src/population.ts")
    const drove = seedGroups().find((x) => x.zone === "school" && x.size === 30)
    Object.assign(s.p, { x: 50, z: 95, f: 0, shield: 4000 })
    s.work.groups = [{ ...drove, x: 80, z: 95, course: 0 }]
    g.explore()
    if (s.units.length !== 30 || !s.units.every((u) => u.id.startsWith("mob_0_")))
      throw Error("Incorrect group")
    Object.assign(s.p, { x: 80, z: 98 })
    view.init = true
    document.addEventListener(
      "pointerdown",
      () => {
        const t = performance.now()
        requestAnimationFrame(() => (window.latency = performance.now() - t))
      },
      true,
    )
  })
  await p.waitForTimeout(1800)
  for (let segment = 0; segment < 4; segment++) {
    await p
      .locator("#tools button")
      .nth(segment % 2)
      .tap()
    console.log(
      await p.evaluate(async () => {
        const { g, view: v } = lb,
          r = v.renderer
        const times = []
        let first = performance.now(),
          prev = first
        let visible = 0,
          active = 0
        while (performance.now() - first < 10000) {
          const t = await new Promise(requestAnimationFrame)
          if (t > prev) times.push(t - prev)
          prev = t
          visible = Math.max(visible, [...v.actors.values()].filter((u) => u.visible).length)
          active = Math.max(active, g.s.units.length)
        }
        times.sort((a, b) => a - b)
        const stats = {
          active,
          visible,
          fps: (times.length * 1000) / (prev - first),
          p50: times[Math.floor(0.5 * times.length)],
          p95: times[Math.floor(0.95 * times.length)],
          p99: times[Math.floor(0.99 * times.length)],
          touch: window.latency,
          heap: performance.memory?.usedJSHeapSize,
          geometry: r.info.memory.geometries,
          calls: r.info.render.calls,
          triangles: r.info.render.triangles,
        }
        if (!Number.isFinite(stats.touch) || visible < 25 || active !== 30) throw Error(JSON.stringify(stats))
        return stats
      }),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
