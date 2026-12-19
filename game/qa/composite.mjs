// Compare complete scenes on fresh, high density contexts without changing the game.
import { webkit } from "playwright"
const b = await webkit.launch()
try {
  for (const variant of ["auto", "opaque", "aaOff", "both", "smooth", "auto"]) {
    const p = await b.newPage({
      viewport: { width: 1024, height: 768 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    })
    await p.addInitScript((variant) => {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        if (type === "webgl2" && options) {
          if (["opaque", "both"].includes(variant)) options.alpha = false
          if (["aaOff", "both"].includes(variant)) options.antialias = false
        }
        return get.call(this, type, options)
      }
    }, variant)
    await p.goto("http://127.0.0.1:5177")
    await p.waitForFunction(() => window.lb?.view.items.size)
    if (variant === "smooth") await p.addStyleTag({ content: "canvas{image-rendering:auto!important}" })
    console.log(
      variant,
      await p.evaluate(async () => {
        const v = lb.view
        v.mode = 1
        v.resize()
        const frame = () => new Promise(requestAnimationFrame)
        const data = []
        for (const [x, z, f] of [
          [-4, -1.25, 1],
          [-1, 11, 0],
        ]) {
          Object.assign(lb.g.s.p, { x, z, f })
          v.init = true
          let t = await frame()
          while ((await frame()) - t < 1300) {}
          let n = 0
          const a = await frame()
          while (t - a < 2600) {
            t = await frame()
            n++
          }
          data.push(Math.round((1000 * n) / (t - a)))
        }
        return data
      }),
    )
    await p.close()
  }
} finally {
  await b.close()
}
