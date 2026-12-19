import { webkit } from "playwright"
import assert from "node:assert/strict"
const browser = await webkit.launch()
try {
  for (const dpr of [2, 1])
    for (const stream of [false, true]) {
      const p = await browser.newPage({
        viewport: { width: 1024, height: 768 },
        deviceScaleFactor: dpr,
        isMobile: true,
        hasTouch: true,
      })
      await p.addInitScript(() => {
        localStorage.lbSlot = localStorage["lb-stream:lbSlot"] = "practice"
      })
      await p.goto("http://127.0.0.1:" + (stream ? "5177" : "5176") + "/", { timeout: 90000 })
      await p.waitForFunction(() => window.lb && !lb.view.init)
      assert.equal(await p.evaluate(() => !!lb.view.streets), stream)
      for (const scene of ["lane", "wave"]) {
        const sample = await p.evaluate(async (scene) => {
          const { g, view: v } = lb
          Object.assign(g.s.p, scene === "lane" ? { x: 0, z: -21, f: 0 } : { x: -7, z: 3, f: 0 })
          Object.assign(v, {
            zoom: scene === "lane" ? 24 : 13.056,
            yaw: scene === "lane" ? 0 : Math.PI / 4,
            init: true,
          })
          if (scene === "wave") g.command({ type: "dusk" })
          const frame = () => new Promise(requestAnimationFrame)
          let t = await frame()
          while ((await frame()) - t < 4000) {}
          const samples = []
          for (let n = 0; n < 3; n++) {
            const a = [],
              start = await frame()
            t = start
            while (t - start < 1800) {
              const last = t
              t = await frame()
              a.push(t - last)
            }
            samples.push([
              +((a.length * 1000) / (t - start)).toFixed(1),
              Math.round(a.sort((a, b) => a - b)[Math.ceil(0.95 * a.length) - 1]),
              a.filter((x) => x > 33).length,
            ])
          }
          return {
            samples,
            buffer: [v.canvas.width, v.canvas.height],
            calls: v.renderer.info.render.calls,
            units: g.s.units.length,
            attackers: g.s.units.filter((u) => u.wave).length,
          }
        }, scene)
        if (scene === "wave") assert.equal(sample.attackers, 6)
        console.log(dpr, stream, scene, JSON.stringify(sample))
      }
      await p.close()
    }
} finally {
  await browser.close()
}
