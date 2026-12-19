// Local development server only. One browser at a time and fresh, disposable storage per run.
import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"

const engine = process.argv[2] || "chrome"
assert(["chrome", "webkit", "software"].includes(engine))
const tablet = engine === "webkit",
  software = engine === "software"
const viewport = tablet || software ? { width: 1024, height: 768 } : { width: 1366, height: 768 }
const browser = tablet
  ? await webkit.launch()
  : await chromium.launch(
      software ? { args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] } : { channel: "chrome" },
    )
try {
  for (let run = 1; run <= 3; run++) {
    const p = await browser.newPage({
      viewport,
      isMobile: tablet,
      hasTouch: tablet || software,
      deviceScaleFactor: tablet ? 2 : 1,
    })
    const errors = []
    p.on("pageerror", (e) => errors.push(e.message))
    await p.addInitScript(() => {
      localStorage.lbSlot = "practice"
    })
    const start = performance.now()
    await p.goto("http://127.0.0.1:5177/")
    await p.waitForFunction(() => window.lb?.view.items.size > 0, undefined, { timeout: 45000 })
    const load = Math.round(performance.now() - start)
    const result = await p.evaluate(
      async ({ tablet, software }) => {
        const { g, view, save } = window.lb
        const { fresh } = await import("/src/sim.ts")
        const r = view.renderer,
          gl = r.getContext()
        const next = () => new Promise((done) => requestAnimationFrame(done))
        const tick = g.tick.bind(g)
        g.tick = () => {}
        Object.assign(g.s, fresh("practice"))
        // Hold the same scene and pixel count, including after each style change.
        view.adapt = () => {}
        r.setDrawingBufferSize(
          innerWidth,
          innerHeight,
          tablet ? 1.072 : software ? Math.sqrt(460000 / (innerWidth * innerHeight)) : 1,
        )
        view.init = true
        const sample = async (scene) => {
          const warm = await next()
          let last = warm
          while (last - warm < 1000) last = await next()
          const start = last,
            times = []
          while (last - start < 4000) {
            const now = await next()
            times.push(now - last)
            last = now
          }
          times.sort((a, b) => a - b)
          const n = times.length
          return {
            scene,
            style: view.style,
            tick: g.s.tick,
            buffer: [gl.drawingBufferWidth, gl.drawingBufferHeight],
            fps: +((n * 1000) / (last - start)).toFixed(1),
            p50: times[Math.ceil(0.5 * n) - 1],
            p95: times[Math.ceil(0.95 * n) - 1],
            stalls: times.filter((d) => d > 100).length,
            n,
            calls: r.info.render.calls,
            triangles: r.info.render.triangles,
            lines: r.info.render.lines,
          }
        }
        const frames = [await sample("bedroom")]
        g.command({ type: "use", id: "stairs-up" })
        for (let i = 0; i < 250 && g.s.p.f; i++) tick()
        if (g.s.p.f) throw Error("Expected downstairs")
        view.init = true
        await next()
        const wall = [],
          walk = [],
          saves = [],
          swaps = []
        const attempt = (to, results, blocked) => {
          const start = performance.now()
          g.go(to)
          results.push(performance.now() - start)
          if (blocked !== !g.s.p.path.length) throw Error("Unexpected movement result")
        }
        for (let i = 0; i < 5; i++) {
          attempt({ x: 0, z: 5 }, walk, false)
          attempt({ x: 10, z: 0 }, wall, true)
        }
        g.command({ type: "dusk" })
        for (let i = 0; i < 210; i++) tick()
        if (!g.s.wave || g.s.units.length !== 6) throw Error("Expected six walkers")
        // Physical approach and descent take 99 ticks from the bedroom. Combat is still sampled after 210.
        if (g.s.tick !== 309) throw Error("Wrong comparison tick")
        frames.push(await sample("wave"))
        for (let i = 0; i < 8; i++) {
          const start = performance.now()
          await save()
          saves.push(performance.now() - start)
        }
        for (let i = 0; i < 8; i++) {
          await next()
          const before = JSON.stringify(g.s),
            prior = view.style
          const button = document.querySelector("#hud [data-do=swap]")
          const start = performance.now()
          button.click()
          const direct = performance.now() - start
          await next()
          await next()
          const elapsed = performance.now() - start
          if (JSON.stringify(g.s) !== before || prior === view.style)
            throw Error("Style swap changed gameplay or failed")
          swaps.push({
            style: view.style,
            direct,
            elapsed,
            geometries: r.info.memory.geometries,
            textures: r.info.memory.textures,
          })
          if (i === 0) frames.push(await sample("wave"))
        }
        return {
          driver: view.driver,
          aa: gl.getContextAttributes().antialias,
          frames,
          wall,
          walk,
          saves,
          swaps,
        }
      },
      { tablet, software },
    )
    if (software) assert.match(result.driver, /SwiftShader/)
    assert.deepEqual(errors, [])
    console.log(
      JSON.stringify({
        run,
        engine,
        version: browser.version(),
        viewport,
        load,
        ...result,
      }),
    )
    await p.close()
  }
} finally {
  await browser.close()
}
