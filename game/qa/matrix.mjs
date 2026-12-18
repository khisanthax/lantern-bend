// Run against a development build on loopback, never against a family profile.
import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"

for (const target of ["chrome", "msedge", "webkit1", "webkit2"]) {
  const mobile = target.startsWith("webkit")
  const browser = mobile ? await webkit.launch() : await chromium.launch({ channel: target })
  try {
    for (let run = 1; run <= 3; run++) {
      const page = await browser.newPage({
        viewport: mobile ? { width: 1024, height: 768 } : { width: 1366, height: 768 },
        isMobile: mobile,
        hasTouch: mobile,
        deviceScaleFactor: target === "webkit2" ? 2 : 1,
      })
      const errors = []
      page.on("pageerror", (e) => errors.push(e.message))
      const cdp = mobile ? null : await page.context().newCDPSession(page)
      await cdp?.send("Performance.enable")
      await page.addInitScript(() => {
        localStorage.lbSlot = "practice"
      })
      const start = performance.now()
      await page.goto("http://127.0.0.1:5177/")
      await page.waitForFunction(() => window.lb?.view.items.size > 0)
      const load = Math.round(performance.now() - start)
      const metrics = async () => {
        if (!cdp) return {}
        const { metrics } = await cdp.send("Performance.getMetrics")
        return Object.fromEntries(
          metrics
            .filter((m) =>
              [
                "JSHeapUsedSize",
                "JSHeapTotalSize",
                "Nodes",
                "JSEventListeners",
                "TaskDuration",
                "ScriptDuration",
                "LayoutDuration",
                "Timestamp",
              ].includes(m.name),
            )
            .map((m) => [m.name, m.value]),
        )
      }
      const begin = await metrics()
      const report = await page.evaluate(async () => {
        const { g, view: v, save } = window.lb,
          r = v.renderer,
          gl = r.getContext()
        const { fresh } = await import("/src/sim.ts")
        const next = () => new Promise((resolve) => requestAnimationFrame(resolve))
        const tick = g.tick.bind(g),
          draw = v.draw.bind(v)
        // The moving-wave test covers the normal clock. Hold each sample at identical
        // coordinates, buffer size, simulation tick and actor count for comparison.
        g.tick = () => {}
        v.adapt = () => {}
        const scale = devicePixelRatio === 2 ? 1.072 : 1
        r.setDrawingBufferSize(innerWidth, innerHeight, scale)
        const elapsed = [],
          samples = [],
          swaps = [],
          moves = [],
          saves = []
        const pct = (a, q) => a.slice().sort((x, y) => x - y)[Math.ceil(a.length * q) - 1]
        const timer = gl.getExtension("EXT_disjoint_timer_query_webgl2")
        let pending = null,
          gpu = [],
          counter = 0
        v.draw = (...args) => {
          if (pending && gl.getQueryParameter(pending, gl.QUERY_RESULT_AVAILABLE)) {
            if (!gl.getParameter(timer.GPU_DISJOINT_EXT))
              gpu.push(gl.getQueryParameter(pending, gl.QUERY_RESULT) / 1e6)
            gl.deleteQuery(pending)
            pending = null
          }
          const measure = timer && !pending && counter++ % 10 === 0
          if (measure) {
            pending = gl.createQuery()
            gl.beginQuery(timer.TIME_ELAPSED_EXT, pending)
          }
          const t = performance.now()
          draw(...args)
          elapsed.push(performance.now() - t)
          if (measure) gl.endQuery(timer.TIME_ELAPSED_EXT)
        }
        const swap = async () => {
          const original = JSON.stringify(g.s),
            style = v.style
          const t = performance.now()
          document.querySelector("#hud [data-do=swap]").click()
          const direct = performance.now() - t
          await next()
          await next()
          const ms = performance.now() - t
          if (style === v.style || original !== JSON.stringify(g.s)) throw Error("Swap changed state")
          swaps.push({
            style: v.style,
            direct,
            ms,
            geometry: r.info.memory.geometries,
            textures: r.info.memory.textures,
            children: v.scene.children.length,
          })
        }
        for (const scene of ["bedroom", "landing", "outdoor", "block", "night", "peak"]) {
          Object.assign(g.s, fresh("practice"))
          v.focus = null
          v.init = true
          v.zoom = scene === "block" ? 123 : 10.2
          if (scene !== "bedroom") {
            g.command({ type: "use", id: "stairs-up" })
            for (let t = 0; t < 250 && g.s.p.f; t++) tick()
            if (g.s.p.f) throw Error("Stairs")
          }
          if (scene === "outdoor" || scene === "block") Object.assign(g.s.p, { x: 0, z: 13 })
          if (scene === "landing") {
            for (let i = 0; i < 3; i++)
              for (const [x, z] of [
                [0, 5],
                [44, 26],
                [10, 0],
              ]) {
                const t = performance.now()
                g.go({ x, z })
                moves.push({ x, ms: performance.now() - t, steps: g.s.p.path.length })
              }
          }
          if (scene === "night" || scene === "peak") {
            if (scene === "peak") {
              g.s.bosses = 5
              g.explore()
            }
            g.command({ type: "dusk" })
            for (let i = 0; i < 210; i++) tick()
            if (g.s.units.filter((u) => u.wave).length !== (scene === "peak" ? 8 : 6))
              throw Error("Wave fixture")
          }
          for (const style of ["Blocky", "Storybook"]) {
            if (v.style !== style) await swap()
            let last = await next(),
              t = last
            while (last - t < 550) last = await next()
            t = last
            elapsed.length = gpu.length = 0
            const dt = []
            while (last - t < 1500) {
              const now = await next()
              dt.push(now - last)
              last = now
            }
            const stats = r.info.render
            samples.push({
              scene,
              style,
              tick: g.s.tick,
              units: g.s.units.length,
              buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
              n: dt.length,
              fps: (dt.length * 1000) / (last - t),
              p50: pct(dt, 0.5),
              p95: pct(dt, 0.95),
              p99: pct(dt, 0.99),
              over: [33, 50, 100].map((k) => dt.filter((x) => x > k).length),
              calls: stats.calls,
              tri: stats.triangles,
              lines: stats.lines,
              geo: r.info.memory.geometries,
              draw: pct(elapsed, 0.5),
              gpu: pct(gpu, 0.5) ?? null,
            })
          }
          if (scene === "night") {
            for (let i = 0; i < 5; i++) {
              const t = performance.now()
              await save()
              saves.push(performance.now() - t)
            }
            for (let i = 0; i < 6; i++) await swap()
          }
        }
        return { samples, swaps, saves, moves, software: /SwiftShader|Software|llvmpipe/i.test(v.driver) }
      })
      const end = await metrics()
      assert.deepEqual(errors, [])
      console.log(JSON.stringify({ target, run, load, begin, end, ...report }))
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
