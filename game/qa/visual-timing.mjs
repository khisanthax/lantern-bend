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
      console.log(JSON.stringify({ port, tablet, startup: await p.evaluate(() => performance.now()) }))
      let requests = 0
      p.on("request", () => requests++)
      for (const [name, f, x, z] of [
        ["bedroom", 1, -4, -1.25],
        ["foot", 0, 1.5, 0.75],
        ["trees", 0, -1, 11],
        ["flight", 0, 1.5, 0.75],
        ["orbit", 0, 0, 5],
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
            while ((await next()) - t < 3700) {}
            const samples = []
            for (let run = 0; run < 3; run++) {
              if (name === "flight") g.command({ type: "use", id: g.s.p.f ? "stairs-up" : "stairs-down" })
              const tick = g.s.tick
              const start = await next(),
                intervals = []
              let last = start
              while (last - start < 2400) {
                if (name === "orbit") {
                  if ("yaw" in view) view.yaw = Math.PI / 4 + (Math.PI * 2 * (last - start)) / 2400
                  view.zoom = 13.056 + 2 * Math.sin((last - start) / 382)
                }
                t = await next()
                intervals.push(t - last)
                last = t
              }
              if (name === "orbit") {
                view.zoom = 13.056
                if ("yaw" in view) view.yaw = Math.PI / 4
              }
              intervals.sort((a, b) => a - b)
              const pct = (p) => intervals[Math.ceil(intervals.length * p) - 1]
              const { width, height } = view.canvas
              if (name === "combat" && (!g.s.wave || g.s.units.length !== 6))
                throw Error("Wave ended during sample")
              const tail = intervals.slice(-Math.ceil(intervals.length * 0.01))
              let meshes = 0
              view.scene.traverseVisible((m) => {
                if (m.isMesh) meshes++
              })
              const info = view.renderer.info
              samples.push({
                p99: pct(0.99),
                median: 1000 / pct(0.5),
                low: (1000 * tail.length) / tail.reduce((x, y) => x + y),
                over: [33, 50, 100].map((ms) => intervals.filter((x) => x > ms).length),
                ticks: ((g.s.tick - tick) * 1000) / (last - start),
                dpr: devicePixelRatio,
                meshes,
                calls: info.render.calls,
                triangles: info.render.triangles,
                textures: info.memory.textures,
                heap: performance.memory?.usedJSHeapSize,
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
      console.log(
        JSON.stringify({
          requests,
          tablet,
          port,
          ...(await p.evaluate(async () => {
            const { view: v, g } = lb
            const { store } = await import("/src/store.ts")
            const times = {}
            async function bench(key, fn, n = 8) {
              const arr = []
              for (let i = 0; i < n; i++) {
                const start = performance.now()
                await fn()
                arr.push(performance.now() - start)
              }
              times[key] = arr.sort((a, b) => a - b)[Math.floor(n / 2)]
            }
            await bench("save", () => store.save(g.s))
            await bench("load", () => store.load(g.s.slot))
            await bench("serialize", () => JSON.stringify(g.s))
            await bench("pick", () => v.pick(490, 370))
            await bench("swap", () => v.swap(g.s), 4)
            const { Game } = await import("/src/sim.ts")
            const { route, obstacles, valid } = await import("/src/nav.ts")
            const clone = new Game(structuredClone(g.s))
            const boxes = obstacles(clone.s, 0)
            await bench("path", () => route(0, clone.s.p, { x: 0, z: 12 }, boxes, 0.6))
            await bench("collision1000", () => {
              for (let i = 0; i < 1000; i++) valid(0, clone.s.p, boxes)
            })
            await bench("wave100", () => {
              for (let i = 0; i < 100; i++) clone.tick()
            })
            return times
          })),
        }),
      )
      assert.deepEqual(errors, [])
      await p.close()
    }
  } finally {
    await browser.close()
  }
}
