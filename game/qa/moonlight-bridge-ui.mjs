import assert from "node:assert/strict"
import {chromium} from "playwright"
import {resolve,extname} from "node:path"
import {readFile} from "node:fs/promises"
const browser=await chromium.launch({channel:"chrome"})
const origin="http://127.0.0.1:52991/",mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".svg":"image/svg+xml",".woff2":"font/woff2",".woff":"font/woff",".mp3":"audio/mpeg"}
let root=resolve(".work/bridge-dist")
try{
 const context=await browser.newContext({viewport:{width:1280,height:768},hasTouch:true})
 await context.route(origin+"**",async r=>{
  const path=new URL(r.request().url()).pathname,filename=resolve(root,path==="/"?"index.html":"."+path)
  if(!filename.startsWith(root+"\\"))return r.abort()
  try{await r.fulfill({body:await readFile(filename),contentType:mime[extname(filename)]||"application/octet-stream",headers:{"Cache-Control":"no-store"}})}catch{await r.fulfill({status:404})}
 })
 const page=await context.newPage();page.setDefaultTimeout(25000)
 const tap=key=>page.locator('[data-do="'+key+'"]:visible').first().tap()
 const stored=slot=>page.evaluate(slot=>new Promise((resolve,reject)=>{
  const req=indexedDB.open("lantern-bend-v1");req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,r=db.transaction("worlds").objectStore("worlds").get(slot);r.onsuccess=()=>{const value=r.result;db.close();resolve({version:db.version,value:value?.townV1??value})};r.onerror=()=>reject(r.error)}
 }),slot)
 const waitSave=async()=>{await page.waitForFunction(()=>document.body.textContent.includes("Saved"));await page.waitForTimeout(1000)}
 const openHouse=async()=>{await tap("room");await tap("house")}
 const toggleMoon=async()=>{await tap("room");await tap("toggle-moon");await tap("close");await waitSave()}
 await page.goto(origin);await page.locator("canvas").waitFor();await waitSave()
 let b=await stored("normal");assert.equal(b.version,1);assert.equal(b.value.layout,undefined)
 await openHouse();await page.getByText("House construction is temporarily paused.",{exact:false}).waitFor();assert.equal(await page.locator('[data-do="hpreview-base"]').count(),0)
 await tap("room");await tap("close");await toggleMoon()
 b=await stored("normal");const previousMoon=b.value.items.find(i=>i.id==="moon").on
 root=resolve("game/dist");await page.reload();await waitSave();await openHouse();await tap("hpreview-base");await tap("hbuild")
 await page.waitForFunction(()=>document.querySelector('aside')?.textContent.includes('My room'));await tap("house");await tap("hpreview-studio");await tap("hbuild");await page.waitForFunction(()=>document.querySelector('aside')?.textContent.includes('My room'));await tap("house");await page.getByText("Built",{exact:true}).waitFor();await tap("room");await tap("close");await waitSave()
 let c=await stored("normal");assert.equal(c.version,2);assert.deepEqual(c.value.layout.modules,["studio"]);assert.equal(c.value.items.find(i=>i.id==="moon").on,previousMoon)
 root=resolve(".work/bridge-dist");await page.reload();await waitSave();await openHouse();await page.getByText("House construction is temporarily paused.",{exact:false}).waitFor();await tap("room");await tap("close");await toggleMoon()
 let r=await stored("normal");assert.deepEqual(r.value.layout.modules,["studio"]);assert.notEqual(r.value.items.find(i=>i.id==="moon").on,previousMoon)
 root=resolve("game/dist");await page.reload();await waitSave();await openHouse();await page.getByText("Built",{exact:true}).waitFor();let final=await stored("normal");assert.deepEqual(final.value.layout.modules,["studio"]);assert.equal(final.value.items.find(i=>i.id==="moon").on,r.value.items.find(i=>i.id==="moon").on)
 console.log("Production bundle bridge v1 → candidate v2 explicit base and studio → bridge continued decorating → candidate re-upgrade passed, same origin and key")
}finally{await browser.close()}
