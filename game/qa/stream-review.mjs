import { readFileSync } from "node:fs"
const { places } = JSON.parse(readFileSync(new URL("../src/town.json", import.meta.url), "utf8"))
import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
import fs from "node:fs"
const pad = process.argv.includes("webkit"),
  label = pad ? "tablet" : "desktop"
const browser = pad ? await webkit.launch() : await chromium.launch({ channel: "chrome" })
const base = "http://127.0.0.1:5177/"
const out = "evidence/town/"
fs.mkdirSync(out, { recursive: true })
try {
  const p = await browser.newPage({
    viewport: pad ? { width: 1024, height: 768 } : { width: 1366, height: 768 },
    deviceScaleFactor: pad ? 2 : 1,
    hasTouch: pad,
    isMobile: pad,
  })
  let requests = 0,
    errors = []
  p.on("pageerror", (e) => {
    console.log("page error", e.message)
    errors.push(e.message)
  })
  p.on("request", (req) => {
    if (req.url().includes("/qa/town/")) requests++
  })
  const open = async (stream) => {
    console.log("opening", stream)
    await p.goto(stream ? base : base.replace("5177", "5176"), { timeout: 90000 })
    await p.waitForFunction(() => window.lb && !lb.view.init, undefined, { timeout: 60000 })
    assert.equal(await p.evaluate(() => !!lb.view.streets), stream)
  }
  const settle = () =>
    p.waitForFunction(() => {
      const v = lb.view,
        t = v.streets
      return (
        Math.abs(v.at.x - lb.g.s.p.x) < 0.1 &&
        Math.abs(v.at.z - lb.g.s.p.z) < 0.1 &&
        Math.abs(v.span - v.zoom * (v.zoom > 50 ? Math.max(1, (1.39 * innerHeight) / innerWidth) : 1)) <
          0.2 &&
        (!t ||
          (!t.pending &&
            !t.failed.size &&
            t.active.size === t.wanted.length &&
            [...t.active.values()].every((x) => x.mesh)))
      )
    })
  const snap = (name) => p.screenshot({ path: out + label + "-" + name + ".jpg", quality: 90, scale: "css" })
  const place = async (x, z, zoom = 24, yaw = 0) => {
    await p.evaluate(
      ([x, z, zoom, yaw]) => {
        const { g, view } = lb
        Object.assign(g.s.p, { x, z, f: 0, path: [] })
        g.s.explored = true
        Object.assign(view, { init: true, zoom, yaw })
      },
      [x, z, zoom, yaw],
    )
    await p.waitForTimeout(150)
    await settle()
  }
  const stats = async (name, ms = 3000) => {
    const before = requests
    const row = await p.evaluate(async (ms) => {
      const { view: v, g } = lb,
        next = () => new Promise(requestAnimationFrame)
      const a = [],
        tick = g.s.tick,
        start = await next(),
        x = g.s.p.x
      let t = start
      while (t - start < ms) {
        const n = await next()
        a.push(n - t)
        t = n
      }
      a.sort((a, b) => a - b)
      return {
        fps: +((1000 * a.length) / (t - start)).toFixed(1),
        p95: Math.round(a[Math.ceil(0.95 * a.length) - 1]),
        late: [33, 50, 100].map((t) => a.filter((x) => x > t).length),
        ticks: g.s.tick - tick,
        dx: +(g.s.p.x - x).toFixed(2),
        calls: v.renderer.info.render.calls,
        geo: v.renderer.info.memory.geometries,
        tiles: v.streets?.active.size || 0,
        wave: g.s.wave,
      }
    }, ms)
    console.log(name, JSON.stringify({ ...row, fetches: requests - before }))
    return { ...row, fetches: requests - before }
  }
  const cdp = pad ? null : await p.context().newCDPSession(p)
  const memory = async () => {
    if (cdp) await cdp.send("HeapProfiler.collectGarbage")
    return await p.evaluate(() => {
      const v = lb.view
      return [
        v.renderer.info.memory.geometries,
        v.renderer.info.memory.textures,
        v.streets?.root.children.length,
      ]
    })
  }
  await p.addInitScript(() => {
    localStorage.lbSlot ||= "practice"
    localStorage.lbQuiet = "1"
    localStorage["lb-stream:lbQuiet"] = "1"
  })
  for (const trial of [false, true]) {
    const mode = trial ? "stream" : "normal"
    await open(trial)

    await place(-3, -21)
    await p.waitForTimeout(3700)
    await snap(mode + "-lane")
    await p.keyboard.down("d")
    const row = await stats(mode + " walk")
    await p.keyboard.up("d")
    assert(row.dx > 5)
    await place(-7, 3, 13.056, 0.7854)
    await p.evaluate(() => lb.g.command({ type: "dusk" }))
    await p.waitForTimeout(2000)
    assert((await stats(mode + " wave")).wave)
    await snap(mode + "-night")
    await p.evaluate(() => lb.save())
    await open(trial)
    assert(await p.evaluate(() => lb.g.s.wave > 0 && lb.g.s.slot === "practice"))
    if (!trial) assert.equal(requests, 0)
  }
  await p.evaluate(() => (localStorage.lbSlot = "normal"))
  await open(true)
  const local = (u, v) =>
    p.evaluate(
      async ([u, v]) => {
        const { local } = await import("/src/district.ts")
        let a = local(u, v)
        return [a.x, a.z]
      },
      [u, v],
    )
  await place(...(await local(509, 268)), 25, 0)
  await p.waitForTimeout(3500)
  await p.keyboard.down("d")
  const crossed = await stats("tile boundary")
  await p.keyboard.up("d")
  assert(crossed.dx > 5 && crossed.fetches > 0)
  await settle()
  await snap("crossing")
  for (const [name, u, v] of [
    ...["School", "Library", "Field"].map(name => [name, ...places[name]]),
  ]) {
    await place(...(await local(u, v)), 32, 0.6)
    await p.waitForTimeout(350)
    await snap(name)
  }
  await place(...(await local(509, 268)), 123)
  await p.waitForTimeout(400)
  await snap("overview")
  console.log("wide", await p.evaluate(() => lb.view.streets.active.size))
  await place(...(await local(509, 268)), 32)
  await p.evaluate(async () => {
    for (let i = 0; i <= 120; i++) {
      lb.view.yaw = (i * Math.PI) / 60
      lb.view.zoom = 25 + 7 * Math.cos((i * Math.PI) / 30)
      await new Promise(requestAnimationFrame)
    }
  })
  await settle()
  await snap("turned")
  await place(0, 65, 16, 0.785)
  await p.waitForTimeout(3000)
  await stats("grove")
  await snap("grove")
  await p.evaluate(() => lb.view.swap(lb.g.s))
  await settle()
  await snap("alt")
  await p.evaluate(() => lb.view.swap(lb.g.s))
  const before = requests
  for (let lap = 0; lap < (pad ? 2 : 4); lap++) {
    const started = requests
    await p.evaluate(() => {
      window.deltas = []
      let last = performance.now()
      const f = (t) => {
        if (window.deltas) {
          if (t > last) window.deltas.push(t - last)
          last = t
          requestAnimationFrame(f)
        }
      }
      requestAnimationFrame(f)
    })
    for (let col = -13; col <= 8; col++) {
      await place(...(await local(128 * col + 64, 350)), 26, 0.126)
      assert(await p.evaluate(() => lb.view.streets.active.size <= 9))
    }
    const timing = await p.evaluate(() => {
      const a = window.deltas.sort((a, b) => a - b)
      window.deltas = null
      return [
        Math.round((a.length * 1000) / a.reduce((s, n) => s + n, 0)),
        Math.round(a[Math.floor(a.length * 0.95)]),
        ...[33, 50, 100].map((t) => a.filter((x) => x > t).length),
      ]
    })
    const resources = await memory()
    console.log(
      "lap",
      lap + 1,
      requests - started,
      timing,
      resources,
      cdp ? Math.round((await cdp.send("Runtime.getHeapUsage")).usedSize / 1000) : null,
    )
  }
  console.log("crossing requests", requests - before)
  await p.evaluate(() => {
    const original = window.fetch
    let bad
    window.attempts = 0
    window.fetch = (url, opts) => {
      if (typeof url === "string" && url.startsWith("/qa/town/")) {
        bad ??= url
        if (url === bad && ++window.attempts === 1) return Promise.resolve(new Response("", { status: 503 }))
      }
      return original(url, opts)
    }
  })
  await place(...(await local(-1100, 460)), 24)
  const attempts = await p.evaluate(() => window.attempts)
  assert(attempts >= 2)
  console.log("retry", attempts)
  const saved = await p.evaluate(async () => {
    await lb.save()
    return [lb.g.s.p.x, lb.g.s.p.z]
  })
  await open(true)
  await settle()
  console.log("reload meshes", await p.evaluate(() => lb.view.items.size))
  assert.deepEqual(await p.evaluate(() => [lb.g.s.p.x, lb.g.s.p.z]), saved)
  await open(false)
  assert(await p.evaluate(() => lb.g.s.slot === "practice" && lb.g.s.wave > 0))
  assert.deepEqual(errors, [])
  console.log("PASS")
} finally {
  await browser.close()
}
