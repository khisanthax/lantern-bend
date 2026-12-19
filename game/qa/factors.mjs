// Diagnostic only. Use the unmodified loopback fixture and vary one renderer input.
import { webkit } from "playwright"
const b = await webkit.launch()
try {
  const p = await b.newPage({
    viewport: { width: 1024, height: 768 },
    deviceScaleFactor: 2,
    hasTouch: true,
    isMobile: true,
  })
  await p.goto("http://127.0.0.1:5176")
  await p.waitForFunction(() => window.lb?.view.items.size)
  console.log(
    await p.evaluate(async () => {
      const { view: v, g } = lb,
        r = v.renderer
      const material = v.floors[0].material
      const next = () => new Promise(requestAnimationFrame)
      v.adapt = () => {}
      const render = r.render.bind(r)
      const flat = new material.constructor({ vertexColors: true })
      let mode = ""
      r.render = (scene, camera) => {
        const hidden =
          mode === "trees"
            ? [...v.items.values()].filter((m) => m.userData.kind === "tree")
            : mode === "floor"
              ? [v.floors[0]]
              : mode === "world"
                ? [v.world, v.lot]
                : []
        const restore = hidden.filter((o) => o.visible)
        restore.forEach((o) => (o.visible = false))
        if (mode === "flat") scene.overrideMaterial = flat
        if (mode === "no shadows") v.sun.castShadow = false
        if (mode !== "skip draw") render(scene, camera)
        scene.overrideMaterial = null
        restore.forEach((o) => (o.visible = true))
      }
      const out = []
      for (const [f, x, z] of [
        [1, -4, -1.25],
        [0, -1, 11],
      ]) {
        Object.assign(g.s.p, { f, x, z })
        v.init = true
        for (mode of [
          "base",
          "no shadows",
          "trees",
          "world",
          "floor",
          "flat",
          "small",
          "skip draw",
          "base",
        ]) {
          r.setDrawingBufferSize(1024, 768, mode === "small" ? 0.52 : 0.77)
          let a = await next()
          while ((await next()) - a < 680) {}
          a = await next()
          let t = a,
            n = 0
          while (t - a < 1500) {
            t = await next()
            n++
          }
          out.push([f, mode, Math.round((n * 1000) / (t - a)), r.info.render.calls, r.info.render.triangles])
        }
      }
      return out
    }),
  )
} finally {
  await b.close()
}
