import assert from "node:assert/strict"
import {chromium,webkit} from "playwright"
const mode=process.argv[2]||"chrome",full=process.argv.includes("full")
const browser=await (mode==="webkit"?webkit.launch():chromium.launch({channel:mode}))
try{
 const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,deviceScaleFactor:mode==="webkit"?2:1})
 p.setDefaultTimeout(15000);const errors=[];p.on("pageerror",e=>errors.push(e.message))
 const tap=key=>p.locator('[data-do="'+key+'"]:visible').first().tap()
 await p.goto("http://127.0.0.1:52780/")
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const choices=await p.evaluate(async()=>{const {furnishings,furnitureCategories}=await import("/src/furniture.ts");return furnishings.map(i=>({id:i.id,kind:i.kind,shape:i.shape,category:furnitureCategories.indexOf(i.category),outdoor:i.outdoor}))})
 const reset=async (f,outdoor=false,wall=false)=>{await p.evaluate(async({f,outdoor,wall})=>{
  const {fresh}=await import("/src/sim.ts"),s=lb.g.s
  Object.assign(s,fresh("normal"));Object.assign(s.p,{f,x:outdoor?5:wall?-7:-4,z:outdoor?10:wall?-4:-1.25})
  lb.view.init=true
 },{f,outdoor,wall});await p.waitForFunction(()=>!lb.view.init)}
 let count=0
 for(const option of (full?choices:choices.filter((_,i)=>i%4===0))){
  for(const floor of (full&&!option.outdoor?[0,1]:[option.outdoor?0:1])){
   await reset(floor,option.outdoor,["curtain","painting","mirror","clock"].includes(option.shape))
   await tap("room");await tap("catalog");await tap("fcat-"+option.category)
   if(count===0)await p.screenshot({path:"evidence/furniture-catalog-"+mode+".png"})
   await tap("freepick-"+option.id)
   await p.waitForFunction(()=>!!lb.g.s.carry&&document.querySelector("aside").hidden)
   const spot=await p.evaluate(()=>{
    const {g,view}=lb,p=g.s.p
    const candidates=[]
    for(let x=-13;x<=13;x+=.5)for(let z=-11;z<=12.5;z+=.5)candidates.push({x,z})
    for(const q of candidates.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))){
     const screen=view.screen(q,0),element=document.elementFromPoint(screen.x,screen.y)
     if(element?.tagName!=="CANVAS"||screen.x<32||screen.x>innerWidth-32||screen.y<75||screen.y>innerHeight-110)continue
     const hit=view.pick(screen.x,screen.y);if(hit.id==="window"||hit.id?.startsWith("stairs"))continue
     if(g.previewPlacement(hit.to,0))return screen
    }
   })
   assert(spot,option.id+" floor "+floor+" no visible valid spot")
   await p.touchscreen.tap(spot.x,spot.y)
   await tap("confirm")
   await p.waitForFunction(kind=>!lb.g.s.carry&&lb.g.s.items.some(i=>i.kind===kind&&i.on),option.kind)
   if(count===0||option.shape==="plant"&&option.id.endsWith("fern"))await p.screenshot({path:"evidence/furniture-placement-"+mode+"-"+count+".png"})
   assert.equal(await p.evaluate(kind=>lb.g.s.items.find(i=>i.kind===kind).f,option.kind),floor)
   if(await p.locator("aside:visible").count())await tap("close")
   count++
  }
 }
 console.log(mode,"actual free furnishing selections and confirmations",count)
 for(const target of ["front","back","window"]){
  await reset(0)
  await p.evaluate(id=>{const s=lb.g.s,o=s.items.find(i=>i.id===id);Object.assign(s.p,{x:id==="window"?-8:0,z:id==="window"?3.5:o.z-Math.sign(o.z)*2.5});lb.view.init=true},target)
  await p.waitForFunction(()=>!lb.view.init)
  await tap("room");await tap("move");await tap("move-cabinet")
  await p.waitForFunction(()=>lb.g.s.carry==="cabinet")
  await tap("carryOut");await tap("barricade")
  await p.evaluate(()=>{for(let j=0;j<600&&(lb.g.s.p.path.length||lb.g.s.p.intent);j++)lb.g.tick()})
  await tap("confirm")
  await p.waitForFunction(()=>!lb.g.s.carry)
  await p.locator('[data-do="confirm"]:visible').waitFor({state:"hidden"})
  assert(await p.evaluate(async id=>{const {behind}=await import("/src/defense.ts");return behind(lb.g.s,lb.g.s.items.find(i=>i.id===id))?.id==="cabinet"},target))
  await p.screenshot({path:"evidence/furniture-"+target+"-"+mode+".png"})
 }
 console.log(mode,"real cabinet placement at all three openings passed")
 assert.deepEqual(errors,[])
}finally{await browser.close()}
