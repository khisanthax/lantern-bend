import assert from "node:assert/strict"
import {chromium,webkit} from "playwright"
const mode=process.argv[2]||"chrome",browser=await (mode==="webkit"?webkit.launch():chromium.launch({channel:mode}))
try{
 const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true,deviceScaleFactor:mode==="webkit"?2:1})
 p.setDefaultTimeout(15000);p.on("dialog",d=>d.accept())
 const errors=[];p.on("pageerror",e=>errors.push(e.message))
 const tap=k=>p.locator('[data-do="'+k+'"]:visible').first().tap()
 await p.goto("http://127.0.0.1:52780/");await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const place=async(rot=0)=>{
   if(rot)await tap("rotate")
   const spot=await p.evaluate(rot=>{
    const {g,view}=lb,p=g.s.p
    const candidates=[];for(let x=-13;x<=13;x+=.5)for(let z=-11;z<=12.5;z+=.5)candidates.push({x,z})
    for(const q of candidates.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))){
     const screen=view.screen(q,0),element=document.elementFromPoint(screen.x,screen.y)
     if(element?.tagName!=="CANVAS"||screen.x<32||screen.x>innerWidth-32||screen.y<75||screen.y>innerHeight-110)continue
     const hit=view.pick(screen.x,screen.y);if(hit.id==="window"||hit.id?.startsWith("stairs"))continue
     if(g.previewPlacement(hit.to,rot)&&Math.hypot(hit.to.x-p.x,hit.to.z-p.z)<2.8)return screen
    }
   },rot)
   assert(spot,"no visible nearby placement spot")
   await p.touchscreen.tap(spot.x,spot.y);await tap("confirm");await p.waitForFunction(()=>!lb.g.s.carry)
 }
 const choices=await p.evaluate(async()=>{const {furnishings,furnitureCategories}=await import("/src/furniture.ts");return furnishings.filter((_,i)=>i%4===0).map(i=>({id:i.id,kind:i.kind,shape:i.shape,category:furnitureCategories.indexOf(i.category),outdoor:i.outdoor}))})
 let count=0
 for(const option of choices){
   const floor=option.outdoor?0:1
   await p.evaluate(async({floor,outdoor,wall})=>{
      const {fresh}=await import("/src/sim.ts");Object.assign(lb.g.s,fresh("normal"))
      Object.assign(lb.g.s.p,{f:floor,x:outdoor?5:wall?-7:-4,z:outdoor?10:wall?-4:-1.25})
      lb.g.s.p.bag.wood=50;lb.view.init=true
   },{floor,outdoor:option.outdoor,wall:["curtain","painting","mirror","clock"].includes(option.shape)})
   await p.waitForFunction(()=>!lb.view.init)
   await tap("room");await tap("catalog");await tap("fcat-"+option.category);await tap("freepick-"+option.id)
   const id=await p.evaluate(()=>lb.g.s.carry);await place()
   await tap("move");await tap("manage-"+id);await tap("fstore-"+id)
   assert.equal(await p.evaluate(id=>lb.g.s.items.find(i=>i.id===id).gone,id),2147483647)
   await tap("move-"+id);await place(1)
   await tap("move");await tap("manage-"+id);await tap("fbreak-"+id)
   assert.equal(await p.evaluate(id=>lb.g.s.items.find(i=>i.id===id).hp,id),0)
   if(count===0)await p.screenshot({path:"evidence/furniture-broken-"+mode+".png"})
   await tap("frepair-"+id)
   assert.ok(await p.evaluate(id=>lb.g.s.items.find(i=>i.id===id).hp,id),"repair "+option.id)
   await tap("fstore-"+id);await tap("fdiscard-"+id)
   assert.equal(await p.evaluate(id=>lb.g.s.items.some(i=>i.id===id),id),false)
   await tap("close");count++
 }
 console.log(mode,count,"individual furniture archetype lifecycle UI routes")
 // Original station: move it between floors using actual Room and staircase buttons.
 await p.evaluate(async()=>{const {fresh}=await import("/src/sim.ts");Object.assign(lb.g.s,fresh("normal"));const s=lb.g.s;s.items.find(i=>i.id==="bench").charges=2;Object.assign(s.p,{f:0,x:4.7,z:4.3});lb.view.init=true})
 await p.waitForFunction(()=>!lb.view.init)
 await tap("room");await tap("move");await tap("move-bench");await tap("carryOut");await tap("stairs")
 await p.evaluate(()=>{for(let n=0;n<1500&&(lb.g.s.p.path.length||lb.g.s.p.intent||lb.g.s.p.stair);n++)lb.g.tick()})
 assert.equal(await p.evaluate(()=>lb.g.s.p.f),1);assert.equal(await p.evaluate(()=>lb.g.s.carry),"bench")
 await p.evaluate(()=>{lb.view.init=true});await p.waitForFunction(()=>!lb.view.init)
 const originalRotation=await p.evaluate(()=>lb.g.s.items.find(i=>i.id==="bench").rot)
 await place(1)
 await p.evaluate(()=>lb.save());await p.reload();await p.waitForFunction(()=>window.lb&&!lb.view.init)
 assert.deepEqual(await p.evaluate(()=>{const i=lb.g.s.items.find(i=>i.id==="bench");return [i.f,i.rot,i.charges]}),[1,(originalRotation+1)%4,2])
 console.log(mode,"actual upgraded station stairs, rotation and reload passed")
 assert.deepEqual(errors,[])
}finally{await browser.close()}
