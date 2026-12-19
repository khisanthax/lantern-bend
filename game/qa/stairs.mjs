// Development loopback only. Create a disposable save through normal movement.
// After loading it the route uses game controls and the unmodified world clock.
import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
import fs from "node:fs"
const tablet = process.argv.includes("webkit"),
  record = process.argv.includes("record"),
  firstBlocky = process.argv.includes("blocky"),
  switched = firstBlocky ? "Storybook" : "Blocky"
const engine = tablet ? "webkit" : "chrome",
  origin = "http://127.0.0.1:5177/"
const viewport = tablet ? { width: 1024, height: 768 } : { width: 1280, height: 800 }
const browser = tablet ? await webkit.launch() : await chromium.launch({ channel: "chrome" })
fs.mkdirSync("evidence", { recursive: true })
try {
  const setup = await browser.newPage()
  await setup.goto(origin)
  await setup.waitForFunction(() => window.lb?.view.items.size > 0)
  const seed = await setup.evaluate(async () => {
    const { fresh, Game } = await import("/src/sim.ts")
    const g = new Game(fresh("practice"))
    g.command({ type: "use", id: "stairs-up" })
    while (g.s.p.path.length) g.tick()
    g.command({ type: "walk", to: { x: 1.5, z: 2.5 } })
    while (g.s.p.path.length) g.tick()
    return g.s
  })
  assert.equal(seed.p.f, 0)
  await setup.close()
  const context = await browser.newContext({
    viewport,
    hasTouch: true,
    isMobile: tablet,
    deviceScaleFactor: tablet ? 2 : 1,
    ...(record ? { recordVideo: { dir: ".work", size: viewport } } : {}),
  })
  await context.addInitScript(
    ({ seed, hideHUD, firstBlocky }) => {
      if (location.protocol !== "http:") return
      if (!localStorage.lbSlot) {
        localStorage.lbSlot = "practice"
        localStorage.lbQuiet = "1"
        if (firstBlocky) localStorage.lbStyle = "Blocky"
        const req = indexedDB.open("lantern-bend-v1", 1)
        req.onupgradeneeded = () => req.result.createObjectStore("worlds").put(seed, "practice")
      }
      if (hideHUD) {
        const sheet = new CSSStyleSheet()
        sheet.replaceSync("#hud,#toast,#labels,#deck,aside{opacity:0!important}")
        document.adoptedStyleSheets = [sheet]
      }
      window.deltas = []
      const frames = (t) => {
        if (window.lb?.g.s.p.stair && window.prior) window.deltas.push(t - window.prior)
        window.prior = t
        requestAnimationFrame(frames)
      }
      requestAnimationFrame(frames)
    },
    { seed, firstBlocky, hideHUD: record || firstBlocky },
  )
  const p = await context.newPage(),
    errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 120))
  })
  p.setDefaultTimeout(28000)
  const wait = (fn) => p.waitForFunction(fn)
  const act = async (id) => {
    const el = p.locator('[data-do="' + id + '"]:visible').first()
    await el.tap()
  }
  const snap = async (name) =>
    p.screenshot({
      path: "evidence/" + engine + (firstBlocky ? "-alternate-" : "-") + name + ".jpg",
      quality: 95,
    })
  const keys = async (a, b, fn) => {
    await p.keyboard.down(a)
    await p.keyboard.down(b)
    await wait(fn)
    await p.keyboard.up(a)
    await p.keyboard.up(b)
  }
  const report = async () => {
    console.log(
      engine,
      await p.evaluate(() => {
        const values = window.deltas.sort((a, b) => a - b)
        return {
          frames: values.length,
          fps: (1000 * values.length) / values.reduce((a, b) => a + b, 0),
          p95: values[Math.floor(values.length * 0.95)],
        }
      }),
    )
  }
  await p.goto(origin)
  await wait(() => window.lb?.view.items.size > 0 && lb.g.s.p.f === 0)
  assert.equal(await p.evaluate(() => lb.view.style), firstBlocky ? "Blocky" : "Storybook")
  assert.equal(await p.evaluate(() => lb.view.zoom), 13.056)
  await act("plus")
  await act("plus")
  const zoom = await p.evaluate(() => lb.view.zoom)
  if (!record) {
    for (const key of ["floor", "block"]) {
      await act("map")
      await act("nearby")
      await act(key)
      await act("map")
      await act("nearby")
      await act("center")
      assert.equal(await p.evaluate(() => lb.view.zoom), zoom)
    }
    await act("look")
    await act("close")
    assert.equal(await p.evaluate(() => lb.view.zoom), zoom)
    await act("menu")
    await act("reduced")
    await act("close")
  }
  await p.waitForTimeout(500)
  if (tablet) {
    const pt = await p.evaluate(() => lb.view.screen({ x: 1.5, z: -1.5 }, 1.62))
    await p.touchscreen.tap(pt.x, pt.y)
    await wait(() => lb.g.s.p.stair?.progress > 0.35)
    await act("halt")
  } else await keys("w", "d", () => lb.g.s.p.stair?.progress > 0.53)
  await p.waitForTimeout(330)
  const paused = await p.evaluate(() => lb.g.s.p.stair.progress)
  await p.waitForTimeout(270)
  assert.equal(await p.evaluate(() => lb.g.s.p.stair.progress), paused)
  await snap("reverse")
  if (firstBlocky && !tablet) await keys("s", "a", () => lb.g.s.p.stair?.progress < 0.22)
  else {
    await act("descend")
    await wait(() => lb.g.s.p.stair?.progress < 0.22)
  }
  await act("ascend")
  await wait(() => lb.g.s.p.f === 1 && !lb.g.s.p.stair)
  assert.equal(await p.evaluate(() => lb.view.zoom), zoom)
  console.log("up, stop, reverse and continue passed")
  await act("minus")
  await act("shelf")
  await wait(() => lb.g.s.carry === "shelf")
  await p.waitForTimeout(450)
  await act("stairs")
  await wait(() => lb.g.s.p.stair?.progress < 0.8)
  if (!record) {
    await act("halt")
    await act("swap")
    await p.waitForFunction((style) => lb.view.style === style && lb.view.carry?.visible, switched)
    const progress = await p.evaluate(async () => {
      await lb.save()
      return lb.g.s.p.stair.progress
    })
    await report()
    await p.reload()
    await wait(() => window.lb?.view.carry?.visible)
    assert.deepEqual(await p.evaluate(() => [lb.view.style, lb.g.s.p.stair.progress, lb.g.s.carry]), [
      switched,
      progress,
      "shelf",
    ])
    await snap(switched.toLowerCase() + "-shelf")
    await act("ascend")
    await wait(() => lb.g.s.p.f === 1 && !lb.g.s.p.stair)
    await act("map")
    await act("nearby")
    await act("stairs")
    await wait(() => lb.g.s.p.stair?.progress < 0.59)
    await act("swap")
  }
  await wait(() => lb.g.s.p.f === 0 && !lb.g.s.p.stair)
  await act("barricade")
  await wait(() => !lb.g.s.p.path.length)
  await act("confirm")
  await wait(() => !lb.g.s.carry)
  assert.deepEqual(
    await p.evaluate(() => lb.g.s.items.filter((i) => i.id === "shelf").map((i) => [i.f, i.x, i.z, i.hp])),
    [[0, -9.5, 3.5, 1000]],
  )
  console.log("carried and barricaded")
  await report()
  if (record) {
    await p.waitForTimeout(800)
    await act("minus")
    await act("map")
    await act("nearby")
    await act("front")
    await wait(() => lb.g.s.p.z < -8.1)
    await keys("w", "d", () => lb.g.s.p.z < -19)
    await act("minus")
    await p.waitForTimeout(1300)
    await snap("lane")
    await act("map")
    await act("nearby")
    await act("front")
    await wait(() => lb.g.s.p.z > -6)
    await act("map")
    await act("nearby")
    await act("window")
    await wait(() => lb.g.s.p.x < -8)
    await act("dusk")
    await wait(() => lb.g.s.wave > 0)
    await act("plus")
    await act("plus")
    await p.waitForTimeout(8700)
    await snap("approach")
    await act("swing")
    await p.waitForTimeout(1500)
    await act("swing")
    await p.waitForTimeout(1100)
  }
  assert.deepEqual(errors, [])
  const video = p.video()
  await context.close()
  if (video) await video.saveAs("evidence/continuous-stairs.webm")
  console.log("PASS")
} finally {
  await browser.close()
}
