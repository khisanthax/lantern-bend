import assert from "node:assert/strict"
import {chromium} from "playwright"
const browser=await chromium.launch({channel:"chrome"})
const origin="http://127.0.0.1:52781/"
try{
 const context=await browser.newContext({viewport:{width:1280,height:768},hasTouch:true})
 const legacy=await context.newPage()
 await legacy.route(origin+"legacy-db-fixture",r=>r.fulfill({contentType:"text/html",body:"<html><body>Disposable legacy storage fixture</body></html>"}))
 await legacy.goto(origin+"legacy-db-fixture")
 await legacy.evaluate(async()=>{
  const {freshLegacy}=await import("/src/sim.ts"),{packWorld}=await import("/src/townSave.ts")
  const s=freshLegacy("normal");s.p.gold=17;s.p.bag.wood=12
  await new Promise((resolve,reject)=>{
   const request=indexedDB.open("lantern-bend-v1",1)
   request.onupgradeneeded=()=>request.result.createObjectStore("worlds")
   request.onerror=()=>reject(request.error)
   request.onsuccess=()=>{
    const db=window.legacyDB=request.result,tx=db.transaction("worlds","readwrite")
    tx.objectStore("worlds").put(packWorld(s),"normal");tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error)
   }
  })
 })
 const a=await context.newPage(),tap=(page,key)=>page.locator('[data-do="'+key+'"]:visible').first().click()
 await a.goto(origin);await a.getByText("Save needs attention",{exact:true}).waitFor()
 await legacy.evaluate(()=>window.legacyDB.close());await legacy.close()
 await a.reload();await a.waitForFunction(()=>window.lb&&!lb.view.init)
 assert.equal(await a.evaluate(()=>lb.g.s.layout),undefined);assert.equal(await a.evaluate(()=>lb.g.s.p.gold),17)
 await tap(a,"room");await tap(a,"house");await tap(a,"hpreview-base");await tap(a,"hbuild")
 await a.waitForFunction(()=>lb.g.s.layout?.version===2)
 assert.equal(await a.evaluate(()=>lb.g.s.p.bag.wood),12)
 assert.equal(await a.evaluate(()=>new Promise(resolve=>{const old=indexedDB.open("lantern-bend-v1",1);old.onerror=()=>resolve(old.error.name);old.onsuccess=()=>{old.result.close();resolve("unexpected")}})),"VersionError")
 await tap(a,"close")
 const b=await context.newPage();await b.goto(origin);await b.waitForFunction(()=>window.lb&&!lb.view.init)
 await b.evaluate(async()=>{Object.defineProperty(document,"hidden",{get:()=>true,configurable:true}); const store=lb.store;await new Promise(r=>setTimeout(r,300));await store.save(lb.g.s).catch(()=>{})})
 await a.reload();await a.waitForFunction(()=>window.lb&&!lb.view.init)
 await tap(a,"room");await tap(a,"house");await tap(a,"hpreview-studio")
 // A deliberately delayed real storage transaction exposes accidental cancellation or slot switches.
 await a.evaluate(async()=>{const store=lb.store,save=store.save.bind(store);let release;const blocker=new Promise(r=>release=r);window.releaseBuild=release;store.save=async(s,o)=>{if(s.layout?.modules.includes("studio")){window.buildCommitWaiting=true;await blocker}return save(s,o)}})
 await tap(a,"hbuild");try{await a.waitForFunction(()=>window.buildCommitWaiting,{},{timeout:10000})}catch(e){console.log("build issue",await a.locator("aside").innerText(),await a.locator("#toast").textContent(),await a.evaluate(()=>({layout:lb.g.s.layout,seq:lb.g.s.seq})));throw e}
 await tap(a,"house");assert.equal(await a.evaluate(()=>lb.g.s.layout.modules.length),0)
 await a.evaluate(()=>window.releaseBuild());await a.waitForFunction(()=>lb.g.s.layout.modules.includes("studio"))
 const stale=await b.evaluate(async()=>{const store=lb.store;try{await store.save(lb.g.s);return false}catch{return true}})
 assert.equal(stale,true)
 await b.reload();await b.waitForFunction(()=>window.lb&&!lb.view.init);assert.equal(await b.evaluate(()=>lb.g.s.layout.modules.includes("studio")),true)
 assert.equal(await b.evaluate(()=>lb.g.s.p.gold),17)
 console.log("IDB legacy connection blocked upgrade; same slot preserved, stale old reader rejected; delayed build cancel blocked, stale v2 writer rejected, reloaded new room and progress")
}finally{await browser.close()}
