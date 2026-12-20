import assert from "node:assert/strict"
import {chromium,webkit} from "playwright"
import {mkdirSync} from "node:fs"
const mode=process.argv[2]||"chrome",engine=mode==="webkit"?webkit:chromium
const browser=await engine.launch(mode==="webkit"?{}:{channel:mode})
mkdirSync("evidence",{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1280,height:768},hasTouch:true,deviceScaleFactor:mode==="webkit"?2:1})
 page.setDefaultTimeout(20000)
 const errors=[];page.on("pageerror",e=>errors.push(e.message))
 const tap=key=>page.locator('[data-do="'+key+'"]:visible').first().tap()
 await page.goto("http://127.0.0.1:52781/")
 await page.waitForFunction(()=>window.lb&&!lb.view.init)
 assert.equal(await page.evaluate(()=>lb.g.s.layout.version),2)
 await page.screenshot({path:"evidence/moon-base-"+mode+".png"})
 await tap("room");await tap("house")
 for(const id of ["studio","wing","lookout","basement"]){
  await tap("hpreview-"+id)
  await page.waitForFunction(()=>!lb.view.init)
  await page.screenshot({path:"evidence/moon-preview-"+id+"-"+mode+".png"})
  await tap("hcompare");await tap("hcompare")
  if(id==="basement"||id==="lookout"){
   await tap("hfloor-"+(id==="basement"?-1:2));await page.waitForFunction(()=>!lb.view.init)
   await page.screenshot({path:"evidence/moon-preview-"+id+"-floor-"+mode+".png"})
  }
  await tap("hexterior");await page.waitForFunction(()=>!lb.view.init)
  await page.screenshot({path:"evidence/moon-preview-"+id+"-outside-"+mode+".png"})
  await tap("hfloor-0")
  await tap("hbuild")
  await page.waitForFunction(id=>lb.g.s.layout.modules.includes(id),id)
  await tap("house")
  console.log(mode,"actual build",id)
 }
 await tap("room");await tap("close")
 await page.waitForFunction(()=>document.body.textContent.includes("Saved"))
 await page.reload();await page.waitForFunction(()=>window.lb&&!lb.view.init)
 assert.equal(await page.evaluate(()=>lb.g.s.layout.modules.length),4)
 assert.deepEqual(errors,[])
 console.log(mode,"four actual UI builds and reload passed")
}finally{await browser.close()}
