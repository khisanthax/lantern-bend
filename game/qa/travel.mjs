import { readFileSync } from "node:fs"
const { places } = JSON.parse(readFileSync(new URL("../src/town.json", import.meta.url), "utf8"))
import { chromium } from "playwright"
import assert from "node:assert/strict"
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || undefined,
  args: ["--enable-unsafe-swiftshader"],
})
try {
  const p = await browser.newPage({ viewport: { width: 820, height: 620 } })
  const errors = []
  p.on("pageerror", (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 180))
  })
  const base = "http://127.0.0.1:5177/"
  async function ready() {
    await p.waitForFunction(() => window.lb, undefined, { timeout: 60000 })
  }
  await p.goto(base)
  await ready()
  console.log("normal ready")
  assert(await p.evaluate(() => !!lb.view.streets))
  await p.evaluate(() => lb.save())
  await p.goto(base + "?stream=1")
  await ready()
  const loaded = () =>
    p.waitForFunction(
      () =>
        lb.view.streets.active.size > 0 &&
        [...lb.view.streets.active.values()].every((t) => t.mesh) &&
        lb.view.streets.pending === 0,
      undefined,
      { timeout: 60000 },
    )
  await loaded()
  console.log("startup", await p.evaluate(() => [...lb.view.streets.active.keys()]))
  const first = await p.evaluate(async () => {
    const { g, view } = lb,
      s = g.s
    const { local } = await import("/src/district.ts")
    const start = local(120, 340)
    Object.assign(s.p, start, { f: 0 })
    s.explored = true
    view.reduced = true
    view.zoom = 32
    for (let i = 0; i < 200; i++) g.tick({ x: 1, z: 0, sprint: false })
    return [s.p.x - start.x, s.p.x, s.p.z]
  })
  console.log("walk", first)
  assert(Math.abs(first[0] - 24) < 0.01)
  await p.waitForFunction(() => Math.abs(lb.view.at.x - lb.g.s.p.x) < 1)
  await loaded()
  for (const [x, z] of [
    [-1100, 460],
    [700, 400],
    places.School, places.Library, places.Field,
  ]) {
    await p.evaluate(
      async ([x, z]) => {
        const { local } = await import("/src/district.ts")
        Object.assign(lb.g.s.p, local(x, z))
      },
      [x, z],
    )
    await p.waitForFunction(() => Math.abs(lb.view.at.x - lb.g.s.p.x) < 1)
    await loaded()
    const n = await p.evaluate(() => lb.view.streets.active.size)
    assert(n <= 9)
    console.log("tiles", x, z, n)
  }
  const crossing = await p.evaluate(async () => {
    const { Game, fresh, validate } = await import("/src/sim.ts")
    const { local, north } = await import("/src/district.ts")
    const g = new Game(fresh("test")),
      s = g.s
    s.explored = true
    const a = local(-1600, 350),
      b = local(1100, 350)
    Object.assign(s.p, a, { f: 0 })
    const dir = { x: (b.x - a.x) / 2700, z: (b.z - a.z) / 2700, sprint: false }
    const seen = new Set()
    for (let i = 0; i < 22500; i++) {
      g.tick(dir)
      if (i % 200 === 0) {
        const [x, z] = north(s.p.x, s.p.z)
        seen.add(Math.floor(x / 128))
        validate(structuredClone(s), "test")
      }
    }
    return [Math.hypot(s.p.x - b.x, s.p.z - b.z), seen.size]
  })
  console.log("2700m simulation, error and columns", crossing)
  assert(crossing[0] < 0.01 && crossing[1] >= 21)
  const pos = await p.evaluate(async () => {
    await lb.save()
    return lb.g.s.p.x
  })
  await p.reload()
  await ready()
  await loaded()
  assert.equal(await p.evaluate(() => lb.g.s.p.x), pos)
  await p.goto(base)
  await ready()
  console.log("normal ready")
  assert.equal(await p.evaluate(() => lb.g.s.p.f), 1)
  assert.equal(errors.length, 0)
  console.log("Reload and normal slot isolation passed")
} finally {
  await browser.close()
}
