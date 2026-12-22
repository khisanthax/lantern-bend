import {chromium,webkit} from "playwright"
import assert from "node:assert/strict"
import {mkdirSync} from "node:fs"
const wk=process.argv.includes("webkit"),phone=process.argv.includes("phone")
const browser=await (wk?webkit:chromium).launch(wk?{}:{channel:"chrome"})
const touch=wk||phone
mkdirSync(".work/marker-correct",{recursive:true})
try{
 const p=await browser.newPage({viewport:phone?{width:390,height:844}:wk?{width:1024,height:768}:{width:1366,height:768},hasTouch:touch,deviceScaleFactor:wk?2:1,
  userAgent:phone?"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1":wk?"Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1":undefined})
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 await p.addInitScript(()=>sessionStorage.setItem("lb-opening-v2","seen"))
 await p.goto("http://127.0.0.1:5196")
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const tap=locator=>touch?locator.tap():locator.click()
 const marker=id=>p.locator('.interaction-marker[data-object="'+id+'"]:visible')
 const close=()=>tap(p.locator('aside [data-do="close"]').first())
 const clickObject=async id=>{
  await p.waitForFunction(()=>!lb.view.init)
  const point=await p.waitForFunction(id=>{
   const i=lb.g.s.items.find(i=>i.id===id),v=lb.view
   for(const h of [.3,.65,1,1.4,1.8,2.15,.1]){
    const center=v.screen(i,h)
    for(const dy of [0,-8,8,-16,16])for(const dx of [0,-8,8,-16,16]){
     const x=Math.round(center.x+dx),y=Math.round(center.y+dy)
     if(document.elementFromPoint(x,y)?.tagName==="CANVAS"&&v.pick(x,y).id===id)return {x,y}
    }
   }
   return false
  },id,{timeout:10000})
  const {x,y}=await point.jsonValue();await point.dispose()
  if(touch)await p.touchscreen.tap(x,y);else await p.mouse.click(x,y)
 }
 const x=()=>p.evaluate(()=>lb.g.s.p.x)
 const selectFixture=async(kind,f=0,outside=false,legacy=false)=>{
  await p.evaluate(async({kind,f,outside,legacy})=>{
   const {prop,initial}=await import("/src/content.ts")
   const g=lb.g,s=g.s
   s.items=s.items.filter(i=>!i.id.startsWith("qa_markworld_"))
   if(legacy){delete s.layout;s.items=initial()}
   if(!legacy&&s.layout&&f!==0&&s.layout.modules.length<4){
    Object.assign(s.p,{x:-4,z:-1,f:0,path:[],intent:"",seat:""})
    for(const choice of ["studio","wing","lookout","basement"])g.command({type:"house-build",choice,revision:s.layout.revision})
   }
   const [ix,iz,px,pz]=outside?[-13,0,-15.65,0]:f===2?[0,-2,-2.65,-2]:[-5,-2,-7.65,-2]
   Object.assign(s.p,{x:px,z:pz,f,path:[],intent:"",seat:"",cool:0})
   delete s.p.stair;delete s.p.jump;s.carry="";s.paused=false
   if(kind==="bed")delete s.p.xp.quest_bed
   if(kind==="window")delete s.p.xp.quest_glass
   if(kind==="door")delete s.p.xp.quest_defense
   s.items.push(prop("qa_markworld_target",kind,f,ix,iz,1,.6,0,kind==="fiber"?1:100))
   // The same coordinate on a different floor is never offered.
   const other=f===0?1:0
   s.items.push(prop("qa_markworld_other","chest",other,ix,iz,1,.6,0,100))
   lb.view.init=true
  },{kind,f,outside,legacy})
  await p.waitForFunction(()=>!lb.view.init)
  const panelClose=p.locator('aside [data-do="close"]:visible').first()
  if(await panelClose.count())await tap(panelClose)
 }
 // Radio remains a separate tutorial indicator and is still actionable.
 await p.locator(".table-radio:visible").waitFor()
 await tap(p.locator(".table-radio:visible"))
 await p.waitForFunction(()=>lb.g.s.p.xp.quest_radio)
 await p.evaluate(async()=>{const {seedYard}=await import('/src/yard.ts');const s=lb.g.s;seedYard(s);const site=s.items.find(i=>i.kind==='supply_wood'&&i.on);if(!site)throw Error('starter supply absent');Object.assign(s.p,{x:site.x,z:site.z+.8,f:0,path:[],intent:''});s.p.xp.track_gather=1;lb.view.init=true})
 await p.waitForFunction(()=>lb.view.supplyRing.visible)
 assert.equal(await p.locator('.interaction-marker[data-object^="supply_"]:visible').count(),0)
 await p.evaluate(()=>delete lb.g.s.p.xp.track_gather)
 await p.waitForFunction(()=>!lb.view.supplyRing.visible)
 console.log("Radio and independent quest/resource ring verified")
 for(const [kind,f,outside,legacy] of phone?[["stove",0,false,false],["cupboard",0,true,false]]:[
   ["forge",0,false,false],["cupboard",1,false,false],["sewing_table",2,false,false],
   ["crate",-1,false,false],["chest",0,true,false],["workbench",0,false,true]
 ]){
  await selectFixture(kind,f,outside,legacy)
  const target=marker("qa_markworld_target")
  try{await target.waitFor({timeout:10000})}catch(e){console.log('Marker fixture failure',kind,f,await p.evaluate(()=>{const s=lb.g.s,v=lb.view,i=s.items.find(i=>i.id==='qa_markworld_target'),m=v.items.get(i.id);return {p:[s.p.x,s.p.z,s.p.f],target:[i.x,i.z,i.f],screen:v.screen(i,1.7),actor:v.screen(s.p,1.5),visible:m?.visible,interactive:m?.userData.interactive,zoom:v.zoom,span:v.span,hidden:document.querySelector('.interaction-markers')?.hidden,markers:[...document.querySelectorAll('.interaction-marker:not([hidden])')].map(b=>b.dataset.object)}}));await p.screenshot({path:'.work/marker-correct/failure-'+f+'.png'});throw e}
  assert.equal(await marker("qa_markworld_other").count(),0)
  await tap(target)
  const expected=["forge","stove","sewing_table","workbench"].includes(kind)?kind:"storage"
  await p.locator('aside[data-panel="'+expected+'"]:visible').waitFor({timeout:20000})
  await close()
  console.log("Eligible marker interaction",kind,f,outside?"outside":"inside",legacy?"legacy":"Moonlight")
 }
 await selectFixture("workbench")
 await marker("qa_markworld_target").waitFor()
 for(const state of ["off","broken","stored","carried"]){
  await p.evaluate(state=>{
   const s=lb.g.s,i=s.items.find(x=>x.id==="qa_markworld_target")
   Object.assign(i,{on:state!=="off",hp:state==="broken"?0:100,gone:state==="stored"?2147483647:-1})
   s.roomCarried=state==="carried"?[i.id]:[]
  },state)
  await marker("qa_markworld_target").waitFor({state:"hidden"})
  await p.evaluate(()=>{const s=lb.g.s,i=s.items.find(i=>i.id==="qa_markworld_target");Object.assign(i,{on:true,hp:100,gone:-1});s.roomCarried=[]})
  await marker("qa_markworld_target").waitFor()
 }
 console.log("Inactive, broken, stored and other-player-carried objects excluded, restored objects visible")
 const types=phone?["seat","sofa","well"]:["seat","sofa","table","desk","lamp","bed","wardrobe","well","sink","reading_lamp","window","door","fiber"]
 for(const kind of types){
  await selectFixture(kind)
  await marker("qa_markworld_target").waitFor({state:"hidden"})
  const before=await p.evaluate(()=>({water:lb.g.s.p.bag.raw_water,fiber:lb.g.s.p.bag.fiber}))
  await clickObject("qa_markworld_target")
  if(kind==="seat")await p.waitForFunction(()=>lb.g.s.p.seat==="qa_markworld_target")
  else if(["sofa","table","desk","lamp"].includes(kind)){
    await p.waitForFunction(()=>lb.g.s.carry==="qa_markworld_target")
    const button=p.locator('[data-do="cancel"]:visible').first();if(await button.count())await tap(button)
  }else if(kind==="bed")await p.waitForFunction(()=>lb.g.s.p.xp.quest_bed)
  else if(kind==="wardrobe"){
    const dialog=p.locator("dialog.portrait-studio:visible")
    await dialog.waitFor({timeout:15000})
    await tap(dialog.getByRole("button",{name:"Done",exact:true}))
    await dialog.waitFor({state:"hidden"})
  }else if(kind==="well"||kind==="sink")await p.waitForFunction(n=>lb.g.s.p.bag.raw_water>n,before.water)
  else if(kind==="reading_lamp")await p.waitForFunction(()=>lb.g.s.items.find(i=>i.id==="qa_markworld_target")?.charges===1)
  else if(kind==="window")await p.waitForFunction(()=>lb.g.s.p.xp.quest_glass)
  else if(kind==="door")await p.waitForFunction(()=>lb.g.s.p.xp.quest_defense)
  else if(kind==="fiber")await p.waitForFunction(n=>lb.g.s.p.bag.fiber>n,before.fiber)
  console.log("Non-marker object clicked normally",kind)
 }
 if(!phone){
  const stair=await p.evaluate(async()=>{
   const {downstairsStart}=await import("/src/sim.ts")
   const s=lb.g.s
   s.items=s.items.filter(i=>!i.id.startsWith("qa_markworld_"))
   s.carry="";s.paused=false
   const start=downstairsStart(s)
   Object.assign(s.p,start,{f:0,path:[],intent:"",seat:"",cool:0})
   delete s.p.stair;delete s.p.jump
   lb.view.init=true
   return s.items.find(i=>i.f===0&&i.kind==="stairs").id
  })
  assert.equal(await marker(stair).count(),0)
  await clickObject(stair)
  await p.waitForFunction(()=>lb.g.s.p.stair||lb.g.s.p.f===1,null,{timeout:45000})
  console.log("Stairs clicked normally with no floating marker")
 }
 assert.deepEqual(errors,[])
 await p.screenshot({path:".work/marker-correct/world-"+(wk?"webkit":"chrome")+(phone?"-phone":"")+".png"})
}finally{await browser.close()}
