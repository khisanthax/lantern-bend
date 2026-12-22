import { chromium,webkit } from "playwright"
import assert from "node:assert/strict"
import {mkdirSync} from "node:fs"
const wk=process.argv.includes("webkit"),browser=await (wk?webkit:chromium).launch(wk?{}:{channel:"chrome"})
const origin="http://127.0.0.1:5196"
mkdirSync("evidence",{recursive:true})
try{
 for(const fixture of ["fresh","missing","stored","custom"]){
  const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,deviceScaleFactor:wk?2:1})
  const errors=[];p.on("pageerror",e=>errors.push(e.message))
  await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
  const ready=()=>p.waitForFunction(()=>window.lb&&!lb.view.init)
  const tap=key=>p.locator('[data-do="'+key+'"]:visible').first().tap()
  await p.goto(origin);await ready()
  if(fixture!=="fresh"){
   // Prepare a disposable historical save with its original receipt and one
   // completed quest. Restore through the normal storage/initialization path.
   assert(await p.evaluate(fixture=>{
    const {s}=lb.g
    s.p.bag.sling=0;delete s.p.xp.starter_sling_checked;s.work.quick[6]=""
    s.storage.sling=fixture==="stored"?1:0;s.p.bag.wood=37
    if(fixture==="custom")s.work.quick=["bat","axe","cup","meal","clean_water","wood","fiber","stone","pick","berry"]
    s.p.xp.done_bag=1;s.p.xp.survivor=10
    return lb.save()
   },fixture))
   await p.reload();await ready()
   assert.equal(await p.evaluate(()=>lb.g.s.p.bag.wood),37)
   assert.equal(await p.evaluate(()=>lb.g.s.p.xp.done_bag),1)
   assert.equal(await p.evaluate(()=>lb.g.s.p.xp.survivor),10)
   assert.equal(await p.evaluate(()=>lb.g.s.storage.sling||0),0)
  }
  assert.equal(await p.evaluate(()=>lb.g.s.p.bag.sling),1)
  const hotbar=p.locator('#tools button[aria-label*="slingshot"]')
  if(fixture!=="custom"){
   await hotbar.waitFor()
   assert.match(await hotbar.getAttribute("aria-label"),/∞ shots/)
   assert.equal(await hotbar.locator('.pic-sling [data-item-art="sling"]').count(),1)
  }else assert.deepEqual(await p.evaluate(()=>lb.g.s.work.quick),["bat","axe","cup","meal","clean_water","wood","fiber","stone","pick","berry"])
  await tap("bag")
  const item=p.locator('aside button[data-do="item-sling"]')
  assert.match(await item.getAttribute("aria-label"),/slingshot × 1/)
  assert.equal(await item.locator('.pic-sling [data-item-art="sling"]').count(),1)
  await item.tap()
  assert.match(await p.locator("aside .focus-card").innerText(),/slingshot.*Unlimited shots/is)
  await p.screenshot({path:"evidence/starter-sling-"+(wk?"webkit":"chrome")+"-"+fixture+".png"})
  if(fixture==="custom"){
    await p.locator('aside details[open] summary').filter({hasText:'Add to hotbar'}).waitFor()
    await tap("link-9")
    assert.deepEqual(await p.evaluate(()=>lb.g.s.work.quick),["bat","axe","cup","meal","clean_water","wood","fiber","stone","pick","sling"])
  }
  await tap("usegear-sling");await p.waitForFunction(()=>lb.g.s.work.weapon==="sling")
  if(await p.locator('aside [data-do="close"]:visible').count())await tap("close")
  // A real shortcut activation and attack, with no stone/ammunition.
  await hotbar.waitFor()
  assert.match(await hotbar.getAttribute("aria-label"),/∞ shots/)
  await hotbar.tap()
  await p.waitForFunction(()=>lb.g.s.work.weapon==="sling")
  const stone=await p.evaluate(()=>lb.g.s.p.bag.stone)
  await tap("swing")
  await p.waitForFunction(()=>lb.g.s.p.cool>0)
  assert.equal(await p.evaluate(()=>lb.g.s.p.bag.stone),stone)
  assert.equal(await p.evaluate(()=>lb.g.s.p.bag.sling),1)
  assert(await p.evaluate(()=>lb.save()))
  await p.reload();await ready()
  assert.equal(await p.evaluate(()=>lb.g.s.p.bag.sling),1)
  assert.equal(await p.evaluate(()=>lb.g.s.p.xp.starter_sling_checked),1)
  assert.equal(await p.evaluate(()=>lb.g.s.work.weapon),"sling")
  assert.deepEqual(errors,[])
  console.log(wk?"webkit":"chromium",fixture,"real Bag, approved art, one slingshot shortcut, equipped weapon, unlimited shots and returning save passed")
  await p.close()
 }
}finally{await browser.close()}
