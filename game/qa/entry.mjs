import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
const tablet = process.argv.includes("webkit")
const b = await (tablet ? webkit.launch() : chromium.launch({ channel: "chrome" }))
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true })
  await p.goto("http://127.0.0.1:" + (Number(process.argv[2]) || 5177))
  await p.waitForFunction(() => window.lb && !lb.view.init)
  const results = await p.evaluate(async () => {
    const { fresh } = await import("/src/sim.ts")
    const { stops } = await import("/src/district.ts")
    const { day } = await import("/src/content.ts")
    const { g, view: v } = lb
    const initialYaw = v.yaw
    const results = []
    for (const center of [{ x: 17.1, z: 0 }, ...stops])
      for (const zoom of [13.056, 24, 36])
        for (const yaw of [initialYaw, 1.82]) {
          Object.assign(g.s, fresh("normal"))
          const s = g.s
          Object.assign(s.p, { x: center.x, z: center.z, f: 0 })
          s.explored = true
          s.work.groups = []
          v.zoom = zoom
          v.yaw = yaw
          v.init = true
          for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
          delete s.work.groups
          s.explored = false
          g.tick()
          if (!s.explored) g.explore()
          const count = s.units.length
          s.day = 3
          s.time = day
          g.startWave()
          if (!s.units.some((u) => u.wave)) throw Error("Missing wave")
          const target = v.camera.position.clone()
          for (const u of s.units) {
            for (const height of [0, 1, 2]) {
              target.set(u.x, height, u.z).project(v.camera)
              if (Math.abs(target.x) <= 1 && Math.abs(target.y) <= 1)
                throw Error(JSON.stringify({ center, zoom, yaw, x: u.x, z: u.z, id: u.id }))
            }
          }
          results.push([zoom, count, s.units.length - count])
        }
    return results
  })
  assert.ok(
    results.every(([, count, wave]) => count > 0 && wave === 6),
    JSON.stringify(results),
  )
  console.log(results.length, "camera, location and wave combinations passed")
} finally {
  await b.close()
}
