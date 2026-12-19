import { webkit, chromium } from "playwright"
import assert from "node:assert/strict"
const browser = process.argv.includes("webkit")
  ? await webkit.launch()
  : await chromium.launch({
      executablePath: process.env.CHROMIUM || undefined,
      args: ["--enable-unsafe-swiftshader"],
    })
try {
  const p = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true })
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
  const go = async (key) =>
    p
      .locator('button[data-do="' + key + '"]:visible')
      .first()
      .tap({ timeout: 30000 })
  await p.evaluate(() => {
    const { g } = lb
    Object.assign(g.s.p, { f: 0, x: 0, z: 9 })
    g.s.explored = true
    g.command({ type: "travel", name: "Forest" })
    if (g.s.p.z !== 9) throw Error("Undiscovered travel")
  })
  await go("map")
  await p.waitForSelector('button[data-do="track-1"]')
  await p.waitForTimeout(3400)
  await p.screenshot({
    path: "evidence/" + (process.argv.includes("webkit") ? "tablet-" : "chrome-") + "map-review.png",
  })
  await go("track-1")
  console.log("path", await p.evaluate(() => lb.g.s.p.path.length))
  const result = await p.evaluate(async () => {
    const { g } = lb,
      s = g.s
    for (let i = 0; i < 500 && s.p.path.length; i++) g.tick()
    if (!s.discovered?.includes("Forest")) throw Error("Grove unreachable " + JSON.stringify([s.p.x, s.p.z]))
    const { validate, fresh, Game } = await import("/src/sim.ts")
    const { dist } = await import("/src/content.ts")
    const copy = structuredClone(s)
    copy.items = copy.items.filter((i) => !i.id.startsWith("grove_"))
    delete copy.discovered
    if (validate(copy, s.slot).items.length !== s.items.length) throw Error("migration")
    // Exercise all four harvest types with room for the new starting sling.
    // The ten-slot full-bag behavior is covered by the inventory regression suite.
    const { kit } = await import("/src/workshop.ts")
    kit(s).minimum = 16
    const ids = []
    for (const kind of ["tree", "fiber", "stone", "berry"]) {
      const it = s.items
        .filter((i) => i.id.startsWith("grove_") && i.kind === kind)
        .sort((a, b) => dist(s.p, a) - dist(s.p, b))[0]
      ids.push(it.id)
      for (let j = 0; j < (kind === "tree" ? 3 : 1); j++) {
        g.command({ type: "use", id: it.id })
        for (let t = 0; t < 300 && (s.p.path.length || s.p.intent || s.p.cool); t++) g.tick()
      }
      if (it.gone < 0) throw Error("Harvest failed " + kind + JSON.stringify(g.events.slice(-2)))
    }
    const check = new Game(validate(structuredClone(s), s.slot))
    const before = check.s.p.z
    check.s.wave = 10
    check.command({ type: "travel", name: "Home" })
    if (check.s.p.z !== before) throw Error("wave")
    check.s.wave = 0
    check.s.units = [{ hp: 25, x: 0, z: 10 }]
    check.command({ type: "travel", name: "Home" })
    if (check.s.p.z !== before) throw Error("unsafe landing")
    const { stops } = await import("/src/district.ts")
    check.s.units = []
    for (const d of stops.slice(2)) {
      Object.assign(check.s.p, { x: d.x, z: d.z })
      check.tick()
      check.command({ type: "travel", name: "Home" })
      check.command({ type: "travel", name: d.name })
      if (dist(check.s.p, d) > 2) throw Error("return to " + d.name)
    }
    await lb.save()
    return { ids, bag: s.p.bag }
  })
  console.log(result)
  await p.waitForTimeout(3800)
  await p.screenshot({
    path: "evidence/" + (process.argv.includes("webkit") ? "tablet-" : "chrome-") + "grove-review.png",
  })
  await go("nearby")
  await p.waitForSelector('[data-do="berry"]')
  await go("berry")
  await p.evaluate(async () => {
    const { g } = lb
    for (let i = 0; i < 300 && (g.s.p.path.length || g.s.p.intent || g.s.p.cool); i++) g.tick()
    await lb.save()
  })
  assert((await p.evaluate(() => lb.g.s.p.bag.berry)) > result.bag.berry)
  await p.reload()
  await ready()
  assert(
    await p.evaluate(
      (ids) =>
        lb.g.s.discovered.includes("Forest") &&
        ids.every((id) => lb.g.s.items.find((i) => i.id === id).gone >= 0),
      result.ids,
    ),
  )
  await p.keyboard.press("m")
  await go("pin-0")
  await go("travel-0")
  assert.equal(await p.evaluate(() => lb.g.s.p.z), 10)
  await p.keyboard.press("m")
  await go("pin-1")
  await go("travel-1")
  assert.equal(await p.evaluate(() => lb.g.s.p.z), 50)
  assert.deepEqual(errors, [])
  console.log("Map, walking, discovery, harvesting, migration, persistence, restrictions and return passed")
} finally {
  await browser.close()
}
