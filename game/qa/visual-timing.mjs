// Compare two disposable loopback fixtures, one at a time, on the same display.
// Serve the prior revision on 5176 to include it. Never open a hosted profile.
import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
for (const tablet of [false, true]) {
  const browser = tablet ? await webkit.launch() : await chromium.launch({ channel: "chrome" })
  try {
    for (const port of process.argv.includes("compare") ? [5176, 5177] : [5177]) {
      const viewport = tablet ? { width: 1024, height: 768 } : { width: 1440, height: 900 }
      const p = await browser.newPage({
        viewport,
        hasTouch: tablet,
        isMobile: tablet,
        deviceScaleFactor: tablet ? 2 : 1,
      })
      const errors = []
      p.on("pageerror", (e) => errors.push(e.message))
      p.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text().slice(0, 120))
      })
      await p.addInitScript(() => {
        localStorage.lbSlot = "practice"
        localStorage.lbStyle = "Storybook"
        localStorage.lbQuiet = "1"
      })
      await p.goto("http://127.0.0.1:" + port)
      await p.waitForFunction(() => window.lb?.view.items.size)
      for (const [name, f, x, z] of [
        ["bedroom", 1, -4, -1.25],
        ["foot", 0, 1.5, 0.75],
        ["trees", 0, -1, 11],
        ["combat", 0, -7, 3],
      ]) {
        const result = await p.evaluate(
          async ({ f, x, z, name }) => {
            const { view, g } = lb
            Object.assign(g.s.p, { x, z, f, angle: 0.6 })
            view.zoom = 13.056
            view.init = true
            if (name === "combat") g.command({ type: "dusk" })
            const next = () => new Promise(requestAnimationFrame)
            let t = await next()
            while ((await next()) - t < 2500) {}
            const samples = []
            for (let run = 0; run < 3; run++) {
              const start = await next(),
                intervals = []
              let last = start
              while (last - start < 2400) {
                t = await next()
                intervals.push(t - last)
                last = t
              }
              intervals.sort((a, b) => a - b)
              const pct = (p) => intervals[Math.ceil(intervals.length * p) - 1]
              const { width, height } = view.canvas
              if (name === "combat" && (!g.s.wave || g.s.units.length !== 6))
                throw Error("Wave ended during sample")
              samples.push({
                fps: (1000 * intervals.length) / (last - start),
                mean: (last - start) / intervals.length,
                p50: pct(0.5),
                p95: pct(0.95),
                width,
                height,
              })
            }
            return samples
          },
          { name, f, x, z },
        )
        console.log(JSON.stringify({ engine: tablet ? "WebKit simulation" : "Chrome", port, name, result }))
      }
      assert.deepEqual(errors, [])
      await p.close()
    }
  } finally {
    await browser.close()
  }
}
