// Both revisions use the same disposable browser origin. Intercept only loopback requests.
import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
for (const tablet of [false, true]) {
  const b = tablet ? await webkit.launch() : await chromium.launch({ channel: "msedge" })
  try {
    const priorUI=process.argv.includes("ui")
    const origin = "http://127.0.0.1:5176"
    const p = await b.newPage({
      viewport: { width: 1024, height: 768 },
      hasTouch: true,
      isMobile: tablet,
      deviceScaleFactor: tablet ? 2 : 1,
    })
    p.setDefaultTimeout(25000)
    let candidate = false
    await p.route(origin + "/**", async (route) => {
      const u = new URL(route.request().url())
      if (!candidate) return route.continue()
      u.port = "5177"
      return route.fulfill({ response: await route.fetch({ url: u.href }) })
    })
    const load = async (next) => {
      candidate = next
      await p.goto(origin + "/")
      if(priorUI)await p.waitForFunction(next=>window.lb && !lb.view.init && !!lb.view.streets && !!document.querySelector("#player-tag") && (document.querySelector(".bar [data-do=look]")?.innerText.trim()==="Dress")===next,next)
      else await p.waitForFunction((next) => window.lb && !lb.view.init && !!lb.view.streets === next, next)
    }
    const tap = (id) =>
      p
        .locator('[data-do="' + id + '"]:visible')
        .first()
        .tap()
    const wait = (f) => p.waitForFunction(f)
    await load(false)
    await tap("look")
    await tap("cycle-top")
    await tap("wear")
    await tap("practice")
    await wait(() => lb.g.s.slot === "practice")
    await tap("shelf")
    await wait(() => lb.g.s.carry === "shelf")
    await tap("stairs")
    await wait(() => lb.g.s.p.stair?.progress < 0.76)
    await tap("halt")
    const progress = await p.evaluate(async () => {
      await lb.save()
      return lb.g.s.p.stair.progress
    })
    assert(progress > 0 && progress < 1)
    await load(true)
    assert.deepEqual(await p.evaluate(() => [lb.g.s.p.stair.progress, lb.g.s.carry]), [progress, "shelf"])
    await tap("descend")
    await wait(() => lb.g.s.p.f === 0 && !lb.g.s.p.stair)
    if(await p.locator('[data-do="barricade"]:visible').count()){
      await tap("barricade");await wait(()=>!lb.g.s.p.path.length);await tap("confirm")
    }else await tap("window")
    await wait(() => lb.g.s.carry === "")
    await tap("axe")
    await tap("menu")
    for (const mode of [1, 2, 3, 0]) {
      await tap("quality")
      assert.equal(await p.evaluate(() => lb.view.mode), mode)
    }
    await tap("light")
    await tap("return")
    await wait(() => lb.g.s.slot === "normal")
    assert.equal(await p.evaluate(() => lb.g.s.p.look.top), 1)
    await tap("look")
    await tap("detail-7")
    await p.getByRole("button",{name:"Bottoms",exact:true}).tap()
    await tap("detail-8")
    await p.getByRole("button",{name:"Shoes",exact:true}).tap()
    await tap("detail-9")
    await tap("wear")
    await wait(() => lb.g.s.p.look.details === 896)
    await p.evaluate(() => lb.save())
    await load(true)
    assert.deepEqual(await p.evaluate(() => [lb.g.s.p.look.details, lb.view.daylight, lb.view.mode]), [
      896,
      true,
      0,
    ])
    await p.evaluate(async () => {
      const { g } = lb
      Object.assign(g.s.p, { x: 600, z: 210, f: 0, path: [], intent: "", gold: 145 })
      g.s.discovered = ["Library", "Forest"]
      g.s.items.find((i) => i.id === "grove_te0_0").gone = g.s.day
      await lb.save()
      await lb.save()
    })
    await load(true)
    assert.deepEqual(await p.evaluate(() => [lb.g.s.p.x, lb.g.s.p.z, lb.g.s.discovered, lb.g.s.p.gold]), [
      600,
      210,
      ["Library", "Forest"],
      145,
    ])
    await load(false)
    assert.deepEqual(await p.evaluate(() => [lb.g.s.p.x, lb.g.s.p.z, lb.g.s.p.gold]), priorUI ? [600,210,145] : [0, 10, 145])
    await p.evaluate(async () => {
      lb.g.s.p.gold++
      await lb.save()
    })
    await load(true)
    assert.deepEqual(
      await p.evaluate(() => [
        lb.g.s.p.gold,
        lb.g.s.discovered,
        lb.g.s.items.find((i) => i.id === "grove_te0_0").gone,
      ]),
      [146, ["Library", "Forest"], 1],
    )
    await load(false)
    assert.equal(await p.evaluate(() => lb.g.s.p.look.top), 1)
    await tap("practice")
    await wait(() => lb.g.s.slot === "practice")
    assert.equal(await p.evaluate(() => lb.g.s.items.find((i) => i.id === "shelf").x), -9.5)
    console.log(
      tablet ? "WebKit" : "Edge",
      "previous IndexedDB > candidate > previous loaded both worlds, retained shelf and outfit base",
    )
  } finally {
    await b.close()
  }
}
