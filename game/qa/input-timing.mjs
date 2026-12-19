// Local samples from pointer delivery to the first frame showing a state change.
// This excludes physical touch sampling and panel scanout.
import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
for (const tablet of [false, true]) {
  const b = tablet ? await webkit.launch() : await chromium.launch({ channel: "chrome" })
  try {
    const page = await b.newPage({
      viewport: { width: 1024, height: 768 },
      deviceScaleFactor: tablet ? 2 : 1,
      isMobile: tablet,
      hasTouch: true,
    })
    await page.goto("http://127.0.0.1:5177")
    await page.waitForFunction(() => window.lb?.view.items.size)
    await page.waitForTimeout(6300)
    const pos = await page.locator("#stick").boundingBox()
    const result = await page.evaluate(async () => {
      const { view, g } = lb
      const enter = performance.now()
      const samples = []
      let hudChanges = 0
      const observer = new MutationObserver(() => hudChanges++)
      observer.observe(document.querySelector("#hud"), { subtree: true, childList: true })
      for (const kind of ["stick", "camera"]) {
        const el = document.querySelector(kind === "stick" ? "#stick" : "canvas")
        const r = el.getBoundingClientRect(),
          x = r.left + r.width / 2,
          y = r.top + r.height / 2
        const send = (type, dx = 0) =>
          el.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              pointerId: 91,
              pointerType: "touch",
              clientX: x + dx,
              clientY: y,
              buttons: 1,
            }),
          )
        // A constructed event cannot request native capture. Real capture is tested
        // separately in family.mjs with concurrent touch streams.
        el.setPointerCapture = () => {}
        const times = []
        for (let i = 0; i < 12; i++) {
          await new Promise((resolve) => setTimeout(resolve, 40 + 7 * i))
          const prior = kind === "stick" ? g.s.p.x : view.camera.position.x
          const t = performance.now()
          send("pointerdown")
          send("pointermove", i % 2 ? -39 : 39)
          let changed = false
          do {
            await new Promise(requestAnimationFrame)
            changed = (kind === "stick" ? g.s.p.x : view.camera.position.x) !== prior
          } while (!changed && performance.now() - t < 500)
          if (!changed) throw Error("no response " + kind)
          times.push(performance.now() - t)
          send("pointerup", i % 2 ? -39 : 39)
        }
        delete el.setPointerCapture
        times.sort((a, b) => a - b)
        samples.push({ kind, median: times[5], max: times.at(-1) })
      }
      observer.disconnect()
      return { samples, hudChangesPerSecond: (1000 * hudChanges) / (performance.now() - enter) }
    })
    assert(pos.width > 90)
    console.log(JSON.stringify({ tablet, ...result }))
  } finally {
    await b.close()
  }
}
