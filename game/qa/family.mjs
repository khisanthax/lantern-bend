// Fresh test profiles, loopback only. Real concurrent touch streams via Chromium input.
import { chromium, webkit } from "playwright"
import assert from "node:assert/strict"
import fs from "node:fs"
const tablet = process.argv.includes("webkit")
const name = tablet ? "webkit" : "chrome"
const b = tablet ? await webkit.launch() : await chromium.launch(process.argv.includes("software") ? { args: ["--enable-unsafe-swiftshader"] } : { channel: "chrome" })
fs.mkdirSync("evidence", { recursive: true })
const video = process.argv.includes("video")
const viewport = { width: 1024, height: 768 }
const context = await b.newContext({
  hasTouch: true,
  isMobile: true,
  viewport,
  deviceScaleFactor: 2,
  ...(video ? { recordVideo: { dir: ".work", size: viewport } } : {}),
})
try {
  const p = await context.newPage()
  const errors = []
  p.on("pageerror", (e) => errors.push(e.message))
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 100))
  })
  p.setDefaultTimeout(12000)
  const wait = (fn) => p.waitForFunction(fn)
  const settle = (t = 270) => p.waitForTimeout(t)
  const snap = async (key) => {
    await settle()
    await p.screenshot({ path: "evidence/family-" + name + "-" + key + ".jpg", quality: 93 })
  }
  const tap = async (id) =>
    p
      .locator("[data-do='" + id + "']:visible")
      .first()
      .tap()
  const warp = async (f, x, z) => {
    await p.evaluate(
      ({ f, x, z }) => {
        const { g, view } = lb
        Object.assign(g.s.p, { f, x, z, path: [], intent: "" })
        view.init = true
      },
      { f, x, z },
    )
    await settle()
  }
  const origin=process.env.LB_QA_ORIGIN||'http://127.0.0.1:5177/'
  assert.match(origin,/^http:\/\/127\.0\.0\.1:\d{4,5}\/?$/)
  await p.goto(origin)
  await wait(() => window.lb?.view.items.size)
  // The family course uses the original home and opening geometry. Exercise
  // that supported legacy save explicitly alongside the separate Moonlight UI suites.
  await p.evaluate(async()=>{const {freshLegacy}=await import('/src/sim.ts');const {store}=await import('/src/store.ts');Object.assign(lb.g.s,freshLegacy('normal'));delete lb.g.s.layout;lb.view.init=true;await lb.save();if(await store.load('practice'))throw Error('Expected empty practice fixture');await store.save(freshLegacy('practice'))})
  await snap("home")
  await tap("look")
  for (const [j,category,field] of [[0,2,"Tops"],[1,2,"Bottoms"],[2,2,"Shoes"],[3,1,"Hair"],[4,3,"Glasses"],[5,3,"Scarf"]]){
    await p.locator(".portrait-studio nav button").nth(category).tap()
    await p.locator(".portrait-studio section button").filter({hasText:new RegExp("^"+field+"$")}).tap()
    await tap("detail-"+j)
  }
  await snap("outfit")
  await tap("wear")
  await wait(() => lb.g.s.p.look.details === 63)
  await tap("axe")
  await wait(() => lb.view.actionTool?.name === "axe")
  await tap("bat")
  await wait(() => lb.view.actionTool?.name === "bat")
  if (!tablet) {
    const c = await context.newCDPSession(p)
    const at = async (sel, id) => {
      const r = await p.locator(sel).boundingBox()
      return { id, x: r.x + r.width / 2, y: r.y + r.height / 2 }
    }
    const stick = await at("#stick", 1),
      finger = { id: 2, x: 657, y: 385 },
      attack = await at(".attack", 3)
    const send = (type, ...touchPoints) =>
      c.send("Input.dispatchTouchEvent", { type: "touch" + type, touchPoints })
    const push = { ...stick, x: stick.x + 42 }
    await p.evaluate(() => {
      window.inputTimes = []
      document.addEventListener("pointermove", () => {
        const t = performance.now()
        requestAnimationFrame(() => inputTimes.push(performance.now() - t))
      })
    })
    const first = await p.evaluate(() => [lb.g.s.p.x, lb.view.yaw])
    await send("Start", stick)
    await send("Move", push)
    await send("Start", push, finger)
    for (let j = 0; j < 8; j++) {
      finger.x -= 19
      await send("Move", push, finger)
      await settle(36)
    }
    // Read during the real input event, after the game's pointer handler.
    // A slow presentation can consume the entire cooldown before the next CDP call.
    await p.evaluate(() => {
      window.attackSample = null
      document.querySelector(".attack").addEventListener("pointerdown", () => {
        window.attackSample = [lb.g.s.p.x, lb.view.yaw, lb.g.s.p.cool, lb.g.s.p.path.length]
      }, { once: true })
    })
    await send("Start", push, finger, attack)
    await send("End", push, finger)
    await settle(120)
    const active = await p.evaluate(() => window.attackSample)
    assert(active, "attack must receive the third pointer")
    await send("Cancel")
    console.log("multi", first, active)
    assert(active[0] !== first[0] && active[1] !== first[1] && active[2] > 0 && active[3] === 0)
    await settle()
    const stopped = () => p.evaluate(() => [lb.g.s.p.x, lb.g.s.p.z])
    const before = await stopped()
    await settle()
    assert.deepEqual(await stopped(), before)
    console.log("event to animation frame ms", await p.evaluate(() => inputTimes))
    await tap("homeView")
  }
  const sweep = async (key) => {
    const seq = await p.evaluate(() => lb.g.s.seq)
    for (let j = 0; j < 4; j++) {
      await p.mouse.move(688, 380)
      await p.mouse.down()
      await p.mouse.move(463, 380 + (j % 2 ? -32 : 32), { steps: 9 })
      await p.mouse.up()
      await settle(140)
      if (j === 1) await snap(key)
    }
    assert.equal(await p.evaluate(() => lb.g.s.seq), seq)
    await tap("homeView")
  }
  await sweep("bedroom-orbit")
  await tap("stairs")
  await wait(() => lb.g.s.p.stair?.progress < 0.68)
  await tap("halt")
  await sweep("stairs")
  await tap("descend")
  await wait(() => lb.g.s.p.f === 0 && !lb.g.s.p.stair)
  await warp(0, 0, 4.6)
  await tap("map")
  await tap("nearby")
  await tap("back")
  await wait(() => Math.abs(lb.view.items.get("back").getObjectByName("leaf").rotation.y) > 1)
  await snap("door")
  await wait(() => lb.g.s.p.z > 8)
  await tap("look")
  await wait(() => document.querySelector("#toast").getAttribute("aria-label") === "GO INSIDE TO CHANGE CLOTHES.")
  await sweep("yard")
  await warp(0, -8.5, 3.5)
  await wait(() => Math.abs(lb.view.items.get("back").getObjectByName("leaf").rotation.y) < 0.2)
  await p.evaluate(() => {
    lb.g.s.p.bag.wood = 5
  })
  for (let j = 0; j < 5; j++) {
    await tap("smash")
    await wait(() => lb.g.s.p.cool === 0)
    if (j === 2) await snap("cracks")
  }
  await wait(() => lb.g.s.items.find((i) => i.id === "window").hp === 0)
  await p.evaluate(() => lb.save())
  await p.reload()
  await wait(() => window.lb?.g.s.items.find((i) => i.id === "window").hp === 0)
  await tap("repair")
  await wait(() => lb.g.s.items.find((i) => i.id === "window").hp === 60)
  await context.setOffline(true)
  await tap("bat")
  await wait(() => lb.view.actionTool?.name === "bat")
  await p.evaluate(() => lb.save())
  await context.setOffline(false)
  await tap("menu")
  await tap("quality")
  await tap("light")
  await tap("close")
  await p.reload()
  await wait(() => window.lb?.view.mode === 1 && lb.view.daylight)
  await tap("practice")
  await wait(() => lb.g.s.slot === "practice")
  assert.equal(await p.evaluate(()=>lb.g.s.layout),undefined,'Loaded the separate legacy practice fixture')
  await tap("dusk")
  await tap("look")
  await wait(() => document.querySelector("#toast").getAttribute("aria-label")?.startsWith("ZOMBIE WAVE"))
  await snap("alert")
  await warp(0, 0, 5)
  await sweep("defense")
  await wait(() => lb.g.s.items.find((i) => i.id === "back").hp < 250)
  await snap("pounding")
  await p.evaluate(() => {
    const { g } = lb
    // Preserve the real observed damage above. Set a heavily worn panel for
    // this destruction-animation fixture so the stronger door need not fail
    // during every ordinary wave or competing encounter.
    const door=g.s.items.find(i=>i.id==="back")
    door.hp=Math.min(door.hp,8)
    const attacker=g.s.units.find(u=>u.wave&&u.lane==="back"&&Number(u.id.split("-")[1])%3!==0)
    if(!attacker)throw Error("Expected a rear-door attacker")
    Object.assign(attacker,{x:0,z:8.3,path:[],hitAt:0,focus:""})
    for (let i = 0; i < 200 && g.s.wave && door.hp; i++) g.tick()
  })
  await wait(() => !lb.view.items.get("back")?.getObjectByName("leaf"))
  assert.equal(await p.evaluate(() => lb.g.s.items.find((i) => i.id === "back").hp), 0)
  await snap("breach")
  await p.evaluate(() => {
    const { g } = lb
    const u = g.s.units.find((u) => u.wave)
    if (!u) throw Error("expected active wave")
    Object.assign(u, { x: g.s.p.x, z: g.s.p.z + 1, path: [] })
    window.targetId = u.id
    window.priorHp = u.hp
  })
  await tap("swing")
  await wait(() => lb.g.s.units.find((u) => u.id === targetId)?.hp === priorHp - 12)
  await snap("hit")
  await tap("menu")
  p.once("dialog", (d) => d.dismiss())
  await tap("retry")
  assert(await p.evaluate(() => lb.g.s.wave > 0))
  p.once("dialog", (d) => d.accept())
  await tap("retry")
  await wait(() => !lb.g.s.wave)
  await tap("menu")
  await tap("return")
  await wait(() => lb.g.s.slot === "normal")
  assert.deepEqual(
    await p.evaluate(() => [
      lb.g.s.p.look.details,
      lb.g.s.items.find((i) => i.id === "window").hp,
      lb.g.s.p.bag.wood,
    ]),
    [63, 60, 4],
  )
  await wait(() => document.querySelector(".slot button")?.getAttribute("aria-label")==="Resume Night 3")
  assert.deepEqual(errors, [])
  console.log(name, "family walkthrough PASS")
  const recording = p.video()
  await context.close()
  if (recording) await recording.saveAs("evidence/family-" + name + ".webm")
} finally {
  await b.close()
}
