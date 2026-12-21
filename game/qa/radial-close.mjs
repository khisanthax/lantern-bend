import {chromium} from "playwright"
import assert from "node:assert/strict"
const b=await chromium.launch({channel:"chrome"})
try{
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,userAgent:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1"})
 await c.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 const p=await c.newPage()
 await p.goto("http://127.0.0.1:5196")
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const gestures=await c.newCDPSession(p)
 const launcher=p.getByRole("button",{name:"Actions",exact:true})
 const center=async locator=>{
  const r=await locator.boundingBox();assert(r);return {x:r.x+r.width/2,y:r.y+r.height/2}
 }
 const slide=(type,touchPoints)=>gestures.send("Input.dispatchTouchEvent",{type,touchPoints})
 for(let trial=0;trial<5;trial++){
  const point=await center(launcher)
  await slide("touchStart",[{id:5,...point}])
  const wheel=p.locator(".touch-wheel:not([hidden])")
  await wheel.waitFor()
  const bag=await center(wheel.locator('[data-radial-action="bag"]'))
  await slide("touchMove",[{id:5,...bag}])
  await slide("touchEnd",[])
  await p.locator('aside[data-panel="bag"]:not([hidden])').waitFor()
  await p.locator('aside [data-do="close"]').tap()
  await p.locator("aside[hidden]").waitFor({state:"attached"})
  await launcher.tap()
  await wheel.locator('[data-radial-action="bag"]').tap()
  await p.locator('aside[data-panel="bag"]:not([hidden])').waitFor()
  await p.waitForTimeout(150)
  assert(await p.locator('aside[data-panel="bag"]:not([hidden])').isVisible())
  await p.locator('aside [data-do="close"]').tap()
  await p.locator("aside[hidden]").waitFor({state:"attached"})
 }
 console.log("Five CDP hold-slide, immediate Close, and quick reopen cycles passed")
}finally{await b.close()}
