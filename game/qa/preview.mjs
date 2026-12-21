import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
import fs from "node:fs"
fs.mkdirSync("evidence", { recursive: true })
fs.mkdirSync(".work", { recursive: true })
const engine = process.argv[2] || "chromium",
  phone = process.argv.includes("phone")
const browser = await (engine === "webkit" ? webkit : chromium).launch({
  channel: engine === "chromium" && process.argv.includes("chrome") ? "chrome" : undefined,
  args: engine === "webkit" ? [] : ["--enable-unsafe-swiftshader"],
})
try {
  const width = phone ? 390 : engine === "webkit" ? 1024 : 1280,
    height = phone ? 844 : 768
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: true,
    ...(process.argv.includes("video")
      ? { recordVideo: { dir: ".work", size: { width: 960, height: 576 } } }
      : {}),
  })
  const p = await context.newPage(),
    errors = []
  p.setDefaultTimeout(16000)
  p.on("pageerror", (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  const localOrigin=process.env.LB_QA_ORIGIN||"http://127.0.0.1:5177"
  assert.match(localOrigin,/^http:\/\/127\.0\.0\.1:\d{4,5}$/)
  await p.goto(localOrigin)
  await p.getByRole("button",{name:"Skip",exact:true}).click()
  await p.waitForFunction(() => window.lb?.view.items.size > 0)
  console.log(engine, width, height, await p.evaluate(() => lb.view.driver))
  const tap = async (id) => {
    const button = p.locator(id === "stairs" ? '[data-do="stairs"]:visible, [data-do="stairs-main"]:visible' : '[data-do="' + id + '"]:visible').first()
    try {
      if(!await button.isVisible()&&await p.locator("#touch-layer").isVisible()&&["look","room","craftMenu","bag","journal"].includes(id)){
        await p.getByRole("button",{name:"Actions",exact:true}).tap()
        await p.locator('.wheel-options [data-radial-action="'+id+'"]').tap()
      }else await button.tap()
      if(id==="map")await p.locator('aside:is([data-panel="town"],[data-panel="map"]):not([hidden])').waitFor()
      if(id==="nearby")await p.locator('aside[data-panel="nearby"]:not([hidden])').waitFor()
    } catch(e) { console.log('UI state',id,await p.locator('aside').innerText(),await p.evaluate(()=>({p:lb.g.s.p,carry:lb.g.s.carry})));throw e }
    console.log(id)
  }
  const state = () => p.evaluate(() => lb.g.s)
  const check = async (fn) => {
    // WebKit and busy Chromium profiles can fire load before the async IndexedDB open settles.
    await p.waitForFunction(() => window.lb?.view.items.size > 0, null, { timeout: 20000 })
    await p.waitForFunction(fn, null, { timeout: 20000 })
  }
  const snap = async (id) => {
    await p.waitForTimeout(550)
    await p.screenshot({ path: "evidence/" + id + ".jpg", quality: 90 })
  }
  const flush = async (n = 0) => {
    await p.evaluate((n) => {
      const { g } = lb
      for (let j = 0; j < n || (g.s.p.path.length && j < 900); j++) g.tick()
    }, n)
    await p.waitForTimeout(420)
  }
  assert.equal(await p.locator("#frame-rate").isVisible(), false)
  await tap("menu")
  await tap("drawer5");await tap("drawer6")
  await tap("fps")
  await tap("close")
  await p
    .locator("#frame-rate")
    .filter({ hasText: /FPS · p95/ })
    .waitFor()
  await tap("menu")
  await tap("drawer5");await tap("drawer6")
  await tap("fps")
  await tap("close")
  assert.equal(await p.locator("#frame-rate").isVisible(), false)
  await tap("look")
  await tap("cycle-top")
  await p.getByRole("button",{name:"Top tint",exact:true}).tap()
  await tap("set-shirt-4")
  if (phone || engine === "webkit") await snap(engine + "-wardrobe")
  await tap("wear")
  await tap("room")
  await tap("toggle-moon")
  await tap("close")
  await tap("menu")
  await tap("drawer2");await tap("drawer9")
  await tap("save")
  await p.waitForTimeout(500)
  await p.reload()
  await check(() => lb.g.s.p.look.top === 1 && lb.g.s.items.find((i) => i.id === "moon").on)
  if((await state()).p.f===0){
    await tap("stairs")
    await check(()=>lb.g.s.p.f===1&&!lb.g.s.p.stair)
  }
  await snap(phone ? "phone" : engine === "webkit" ? "tablet" : "bedroom")
  if (!phone && engine === "chromium") {
    const pick = () =>
      p.evaluate(() => {
        const { view, g } = lb
        const obj = g.s.items.find((i) => i.id === "shelf")
        const xy = view.screen(obj, 1.55)
        return view.pick(xy.x, xy.y).id
      })
    assert.equal(await pick(), "shelf")
    await tap("swap")
    await check(() => lb.view.style === "Blocky")
    await snap("blocky")
    assert.equal(await pick(), "shelf")
    await tap("swap")
    for (const [key, id] of [
      ["floor", "upstairs"],
      ["block", "block"],
    ]) {
      await tap("map")
      await tap("nearby")
      await tap(key)
      await p.waitForTimeout(1100)
      await snap(id)
      await tap("map")
      await tap("nearby")
      await tap("center")
    }
    await tap("practice")
    await check(() => lb.g.s.slot === "practice")
    await tap("shelf")
    await flush()
    assert.equal((await state()).carry, "shelf")
    for (const style of ["Blocky", "Storybook"]) {
      await tap("swap")
      await p.waitForFunction((style) => lb.view.style === style && lb.view.carry?.visible, style)
      assert.equal((await state()).carry, "shelf")
    }
    await tap("stairs")
    await flush()
    await check(() => lb.g.s.p.f === 0)
    await tap("barricade")
    await flush()
    await tap("confirm")
    assert.equal((await state()).items.find((i) => i.id === "shelf").f, 0)
    assert.equal((await state()).carry, "", "barricade placement must finish")
    await tap("map")
    await tap("nearby")
    await tap("floor")
    await p.waitForTimeout(1000)
    await snap("downstairs")
    await tap("map")
    await tap("nearby")
    await tap("center")
    for (let i = 0; i < 3; i++) {
      await tap("tree")
      await flush(15)
    }
    assert.equal((await state()).p.bag.wood, 4)
    await tap("map")
    await tap("nearby")
    await tap("fiber")
    await flush()
    await snap("yard")
    await tap("craftMenu")
    await tap("craft")
    await flush(60)
    await tap("window")
    await flush()
    await tap("mat")
    await check(() => lb.g.s.items.some((i) => i.kind === "slow_mat"))
    await tap("dusk")
    await flush(260)
    await snap("defense")
    for (const [w, h] of [
      [1280, 768],
      [1024, 768],
      [390, 844],
      [844, 390],
    ]) {
      await p.setViewportSize({ width: w, height: h })
      await p.waitForTimeout(550)
      const overlap = await p.evaluate(() => {
        const toast = document.querySelector("#toast")
        const label = [...document.querySelectorAll("#labels span")].find((el) =>
          el.textContent.includes("Glass"),
        )
        if (toast.hidden || !label) return "missing status"
        const t = toast.getBoundingClientRect(),
          b = label.getBoundingClientRect()
        return t.left < b.right && t.right > b.left && t.top < b.bottom && t.bottom > b.top
      })
      assert.equal(overlap, false, "Read the window status during attack feedback at " + w)
    }
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(600)
    console.log("Window status and wave notifications stay separate")
    // Compare within a single event-loop task so a real game tick cannot intervene.
    const unchanged = await p.evaluate(() => {
      const previous = JSON.stringify(lb.g.s)
      const style = lb.view.style
      document.querySelector("#hud [data-do=swap]").click()
      return style !== lb.view.style && previous === JSON.stringify(lb.g.s)
    })
    assert.equal(unchanged, true, "the live style switch must leave every field intact")
    console.log("Live mid-wave style swap left the entire game state unchanged")
    await snap("defense-blocky")
    const before = await state()
    assert(before.wave > 0)
    await p.evaluate(() => lb.save())
    await p.reload()
    await check(() => window.lb?.g.s.wave > 0)
    const after = await state()
    assert(after.wave <= before.wave && after.wave > before.wave - 250)
    assert.equal(after.units.length, before.units.length)
    console.log("reload remaining ticks", before.wave, after.wave)
    await flush(3600)
    if (!(await state()).p.f) {
      await tap("stairs")
      await flush()
    }
    await tap("bed")
    await flush()
    const done = await state()
    assert.equal(done.day, 4)
    assert.equal(done.house, 18)
    await snap("dawn")
    await tap("menu")
    await tap("drawer2");await tap("drawer15")
    await tap("return")
    await check(() => lb.g.s.slot === "normal" && lb.g.s.p.look.top === 1)
    await p.evaluate(() => {
      const { g } = lb
      g.s.items.push({ ...g.s.items[0], id: "lost", kind: "unknown", x: -4, z: -2 })
    })
    await check(() => document.body.innerText.includes("Missing model"))
    console.log("practice and normal independent, fallback pass")
  }
  assert.deepEqual(errors, [])
  await context.close()
  if (p.video()) fs.writeFileSync(".work/video.txt", await p.video().path())
  console.log("PASS")
} finally {
  await browser.close()
}
