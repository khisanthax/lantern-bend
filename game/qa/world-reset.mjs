import assert from "node:assert/strict"
import { chromium, webkit } from "playwright"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const engine=process.argv[2]==="webkit"?webkit:chromium
const browser=await engine.launch()
const origin="http://127.0.0.1:52781/"
const first="A".repeat(26),second="B".repeat(26)
try {
 const context=await browser.newContext()
 const fixture=await context.newPage()
 await fixture.route(origin+"reset-fixture",r=>r.fulfill({contentType:"text/html",body:"Disposable fixture"}))
 await fixture.goto(origin+"reset-fixture")
 const seedFixture=async({first,second})=>{
  const {freshLegacy}=await import("/src/sim.ts"),{packWorld,snapshot}=await import("/src/townSave.ts")
  const db=await new Promise((resolve,reject)=>{
   const request=indexedDB.open("lantern-bend-v1",2)
   request.onupgradeneeded=()=>request.result.createObjectStore("worlds")
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)
  })
  const tx=db.transaction("worlds","readwrite"),table=tx.objectStore("worlds")
  for(const prefix of ["",first+":",second+":"]){
   for(const slot of ["normal","practice"]){
    const state=freshLegacy(slot);state.p.gold=500
    const packed=packWorld(state),key=prefix+slot
    for(const suffix of ["",":backup",":pre-town-v1",":housing-recovery:1"])table.put(packed,key+suffix)
    for(const suffix of [":town",":backup:town"])table.put(packed.townV1,key+suffix)
    for(const suffix of [":workshop",":backup:workshop"])table.put(snapshot(packed.townV1,0,packed.crowd),key+suffix)
   }
  }
  table.put(first,"preview-claimed")
  await new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=reject})
  db.close()
  localStorage[first+":quality"]="High Quality"
  localStorage[first+":daylight"]="1"
  localStorage[first+":lbSlot"]="practice"
  document.cookie="fixture_session=valid; SameSite=Lax"
 }
 await fixture.evaluate(seedFixture,{first,second})
 const page=await context.newPage()
 await page.route(origin,async route=>{
  const response=await route.fetch(),html=await response.text()
  await route.fulfill({response,body:html.replace("<head>",'<head><meta name="lb-player" content="'+first+'"><meta name="lb-world-reset" content="2026-12-20-fresh-worlds">')})
 })
 await page.route(origin+"access/**",route=>route.fulfill({json:{id:first,name:"Fixture",signed:true}}))
 await page.goto(origin)
 await page.waitForFunction(()=>window.lb&&!lb.view.init)
 assert.equal(await page.evaluate(()=>lb.g.s.slot),"normal")
 assert.notEqual(await page.evaluate(()=>lb.g.s.p.gold),500)
 const keys=await page.evaluate(async()=>{
  const db=await new Promise((resolve,reject)=>{const r=indexedDB.open("lantern-bend-v1",3);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
  const tx=db.transaction("worlds"),keys=await new Promise((resolve,reject)=>{const r=tx.objectStore("worlds").getAllKeys();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})
  db.close();return keys
 })
 assert(keys.includes("preview-claimed"))
 assert(keys.every(key=>key==="preview-claimed"||key.startsWith(first+":normal")))
 assert.equal(await page.evaluate(first=>localStorage[first+":daylight"],first),"1")
 assert.match(await page.evaluate(()=>document.cookie),/fixture_session=valid/)
 assert.equal(await page.evaluate(()=>new Promise(resolve=>{
  const r=indexedDB.open("lantern-bend-v1",2)
  r.onerror=()=>resolve(r.error.name);r.onsuccess=()=>{r.result.close();resolve("unexpected")}
 })),"VersionError")
 await page.evaluate(async()=>{lb.g.s.p.gold=64;await lb.save()})
 await page.reload()
 await page.waitForFunction(()=>window.lb&&!lb.view.init)
 assert.equal(await page.evaluate(()=>lb.g.s.p.gold),64)
 if(process.argv.includes("bridge")){
  const bridge=".work/reset-bridge-dist"
  await page.unroute(origin)
  await page.route(origin,route=>route.fulfill({contentType:"text/html",body:readFileSync(join(bridge,"index.html"),"utf8").replace("<head>",'<head><meta name="lb-player" content="'+first+'"><meta name="lb-world-reset" content="2026-12-20-fresh-worlds">')}))
  const assets=route=>{
   const path=new URL(route.request().url()).pathname
   assert.match(path,/^\/assets\/[A-Za-z0-9_.-]+$/)
   return route.fulfill({path:join(bridge,path.slice(1))})
  }
  await page.route(origin+"assets/**",assets)
  await page.reload()
  await page.getByText("My Gold 64",{exact:false}).first().waitFor()
  await page.locator('[data-do="menu"]:visible').first().click()
  await page.locator('[data-do="save"]:visible').first().click()
  await page.getByText("Saved",{exact:true}).first().waitFor()
  await page.unroute(origin+"assets/**",assets)
  await page.unroute(origin)
  await page.route(origin,async route=>{
   const response=await route.fetch(),html=await response.text()
   await route.fulfill({response,body:html.replace("<head>",'<head><meta name="lb-player" content="'+first+'"><meta name="lb-world-reset" content="2026-12-20-fresh-worlds">')})
  })
  await page.reload()
  await page.waitForFunction(()=>window.lb&&!lb.view.init)
  assert.equal(await page.evaluate(()=>lb.g.s.p.gold),64)
  console.log("Actual compiled compatibility bridge loaded and saved the reset world; re-upgrade retained new progress")
  const lateContext=await browser.newContext()
  const lateFixture=await lateContext.newPage()
  await lateFixture.route(origin+"reset-fixture",r=>r.fulfill({contentType:"text/html",body:"Disposable late device"}))
  await lateFixture.goto(origin+"reset-fixture")
  await lateFixture.evaluate(seedFixture,{first,second})
  const late=await lateContext.newPage()
  await late.route(origin+"access/**",route=>route.fulfill({json:{id:first,name:"Fixture",signed:true}}))
  let resetReady=false
  await late.route(origin,route=>route.fulfill({contentType:"text/html",body:readFileSync(join(bridge,"index.html"),"utf8").replace("<head>",'<head><meta name="lb-player" content="'+first+'">'+(resetReady?'<meta name="lb-world-reset" content="2026-12-20-fresh-worlds">':""))}))
  await late.route(origin+"assets/**",assets)
  await late.goto(origin)
  await late.getByText("My Gold 500",{exact:false}).first().waitFor()
  resetReady=true
  await late.reload()
  await late.getByText("My Gold 0",{exact:false}).first().waitFor()
  assert.equal(await late.evaluate(()=>new Promise(resolve=>{const r=indexedDB.open("lantern-bend-v1",2);r.onerror=()=>resolve(r.error.name);r.onsuccess=()=>{r.result.close();resolve("unexpected")}})),"VersionError")
  await late.locator('[data-do="menu"]:visible').first().click()
  await late.locator('[data-do="save"]:visible').first().click()
  await late.getByText("Saved",{exact:true}).first().waitFor()
  await late.unroute(origin+"assets/**",assets)
  await late.unroute(origin)
  await late.route(origin,async route=>{
   const response=await route.fetch(),html=await response.text()
   await route.fulfill({response,body:html.replace("<head>",'<head><meta name="lb-player" content="'+first+'"><meta name="lb-world-reset" content="2026-12-20-fresh-worlds">')})
  })
  await late.reload()
  await late.waitForFunction(()=>window.lb&&!lb.view.init)
  assert.equal(await late.evaluate(()=>lb.g.s.slot),"normal")
  assert.equal(await late.evaluate(()=>lb.g.s.p.gold),0)
  await lateContext.close()
  console.log("Late v2 device preserved pre-reset bridge save, reset once on post-reset bridge, and retained its new world on re-upgrade")
 }
 console.log("v2→v3 resets all player and legacy slots/backups once, preserves claim and preferences/login cookie, fences v2, reload preserves new progress")
} finally {await browser.close()}
