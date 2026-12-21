import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
import {mkdirSync} from "node:fs"
const origin=process.env.LB_QA_ORIGIN||"http://127.0.0.1:5196"
assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
mkdirSync(".work/opening",{recursive:true})
const engine=process.argv[2]||"chrome"
const b=await (engine==="webkit"?webkit:chromium).launch(engine==="webkit"?{}:{channel:engine})
try{
 for(const [width,height] of engine==="webkit"?[[1024,768],[390,844]]:[[1280,720],[320,568],[844,390]]){
 if(process.argv.includes("phones")&&width>900)continue
 const p=await b.newPage({viewport:{width,height},hasTouch:true})
 const errors=[]
 p.on("pageerror",e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 await p.goto(origin)
 const skip=p.getByRole("button",{name:"Skip",exact:true})
 if(await skip.count())await skip.tap()
 await p.waitForFunction(()=>window.lb?.view.items.size>0)
 const tap=id=>p.locator('[data-do="'+id+'"]:visible').first().tap()
 const snap=async page=>{
  const a=p.locator("aside")
  await a.evaluate(async el=>Promise.all([...el.querySelectorAll("img")].map(im=>im.decode())))
  assert(await a.evaluate(el=>el.scrollWidth<=el.clientWidth+1),"overflow "+page+" at "+width)
  await p.screenshot({path:".work/opening/"+engine+"-"+width+"-"+page+".png"})
 }
 await tap("menu")
 await snap(1)
 for(const path of [[5,6],[5,7],[5,8],[5,16],[2,4],[2,9,10]]){
   for(const n of path){await tap("drawer"+n);await snap(n)}
   for(const n of path)await tap("drawerback")
 }
 await tap("close")
 await p.locator(".table-radio").tap()
 await p.waitForFunction(()=>lb.g.s.p.xp.quest_radio===1)
 if(await p.locator('[data-do="stairs-main"]:visible').count())await tap("stairs-main")
 else{
   const up=p.getByRole("button",{name:"Upstairs",exact:true})
   if(!await up.count())await p.getByRole("button",{name:"More actions"}).tap()
   await up.first().tap()
 }
 await p.waitForFunction(()=>lb.g.s.p.f===1&&!lb.g.s.p.stair)
 assert(!await p.evaluate(()=>lb.g.s.p.xp.radio_warned))
 await tap("menu");await tap("drawer2");await tap("drawer9");await tap("save")
 await p.waitForTimeout(550)
 await p.keyboard.down("a");await p.waitForTimeout(350);await p.keyboard.up("a")
 await tap("menu");await tap("drawer2");await tap("drawer9");await tap("save")
 await p.waitForTimeout(550)
 await tap("menu");await tap("drawer2");await tap("drawer9");await tap("drawer11")
 await snap(11)
 assert.match(await p.locator("aside").innerText(),/revision/i)
 await tap("drawer9");await tap("close")
 assert(await p.evaluate(()=>lb.g.s.p.xp.quest_radio===1))
 await p.reload()
 await p.waitForFunction(()=>window.lb?.g.s.p.xp.quest_radio===1)
 assert.equal(await skip.count(),0)
 assert.deepEqual(errors,[])
 console.log(engine,width,"menu navigation and pickup-first ascent and reload passed")
 await p.close()
 }
}finally{await b.close()}