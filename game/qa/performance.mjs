import { chromium, webkit } from "playwright"
const useWebKit = process.argv.includes("webkit")
const browser = useWebKit
  ? await webkit.launch()
  : await chromium.launch({ args: ["--enable-unsafe-swiftshader"] })
const p = await browser.newPage({ viewport: { width: 1024, height: 768 } })
try {
  await p.goto("http://127.0.0.1:5177/")
  await p.waitForFunction(() => window.lb?.view.items.size, {}, { timeout: 20000 })
  for (const test of ["room", "wave"]) {
    if (test === "wave") {
      await p.locator("[data-do=practice]").first().click()
      await p.locator("[data-do=dusk]").first().click()
      await p.locator("[data-do=stairs]").first().click()
      await p.waitForFunction(() => !lb.g.s.p.f)
    }
    console.log(
      test,
      await p.evaluate(async () => {
        const { view } = lb
        let start = performance.now(),
          n = 0,
          deltas = [],
          last = start
        while (last < start + 5000) {
          const time = await new Promise((r) => requestAnimationFrame(r))
          n++
          deltas.push(time - last)
          last = time
        }
        return {
          fps: ((n * 1000) / (last - start)).toFixed(1),
          n,
          p50: deltas.sort((a, b) => a - b)[Math.floor(n * 0.5)],
          calls: view.renderer.info.render.calls,
          tri: view.renderer.info.render.triangles,
          driver: view.driver,
        }
      }),
    )
  }
} finally {
  await browser.close()
}
