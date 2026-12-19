// Synthetic stress layout, isolated in a new localhost browser profile.
// Stage the Night 18 reserve, six upgraded stations, six furnishings and 18 devices.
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

    const { prop, day } = await import("/src/content.ts")
    const { fresh } = await import("/src/sim.ts")
    Object.assign(s, fresh("practice"))
    s.day = 18
    s.time = day
    const kinds = [
      "workbench",
      "forge",
      "apothecary_table",
      "engineering_table",
      "sewing_table",
      "stove",
      "crate",
      "armchair",
      "reading_lamp",
      "bookcase",
      "storage_wall",
      "long_table",
    ]
    for (const [j, k] of kinds.entries()) {
      const i = prop("made_" + j, k, 0, ((j % 6) - 2.5) * 2.4, j < 6 ? -4 : 3.2, 1.35, 1.2)
      i.charges = 2
      s.items.push(i)
    }
    for (let j = 0; j < 18; j++) {
      const item = prop(
        "made_defense" + j,
        ["spike_strip", "frost_pad", "snare_mat", "pressure_switch", "bolt_turret", "noise_maker"][j % 6],
        0,
        (j % 9) - 4,
        j < 9 ? 5 : 6,
      )
      item.charges = 10
      s.items.push(item)
    }
    Object.assign(s.p, { f: 0, x: -4, z: 2, shield: 4000 })
    g.startWave()
    if (s.reserve !== 44) throw Error("wrong wave")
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
  for (let segment = 0; segment < 3; segment++) {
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
        if (!Number.isFinite(stats.touch) || active > 6 || active < 1 || !Number.isFinite(stats.fps))
          throw Error(JSON.stringify(stats))
        return stats
      }),
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
