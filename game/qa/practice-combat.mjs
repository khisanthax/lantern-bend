import {build} from "esbuild"
import assert from "node:assert/strict"

// Navigation reads a replicated view. All changes are player input.
export async function practiceCombat(p,read,observers,button){
 const bundle=await build({stdin:{contents:'export * from "./game/src/nav"; export * from "./game/src/upstairs"',resolveDir:process.cwd()},bundle:true,format:"esm",platform:"node",write:false})
 const {route,obstacles,upstairsResidents,clear}=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].contents).toString("base64"))
 const start=await read(),hp=start.p.hp
 const targets=upstairsResidents(start)
 assert.equal(targets.length,3)
 const wait=async(test,label)=>{
   for(let n=0;n<80;n++){if(await test())return;await p.waitForTimeout(100)}
   throw Error("Practice UI timeout "+label)
 }
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 for(const target of targets){
   const ranged=target.index===1
   await p.keyboard.press(ranged?"7":"1")
   await wait(async()=>{const s=await read();return (s.work.weapon||s.p.held)===(ranged?"sling":"bat")},"equip")
   let ready=false
   if(!target.index){
     // Walk clear of the stair trigger before pressing lateral keys.
     await p.keyboard.down("w"); await p.keyboard.down("d")
     await p.waitForTimeout(385)
     await p.keyboard.up("d"); await p.keyboard.up("w");await p.waitForTimeout(200)
   }
   for(let n=0;n<85;n++){
     const s=await read(),a=s.p,boxes=obstacles(s,1),d=dist(a,target)
     if(d<=(ranged?4.5:1.75)&&clear(a,target,boxes,.05)&&(!ranged||d<=2||Math.cos(Math.atan2(target.x-a.x,target.z-a.z)-a.angle)>.3)){
       console.log("In range",target.id,d.toFixed(2))
       if(ranged)assert(d>2,"sling beyond melee range")
       ready=true;break
     }
     if(a.stair)throw Error("Navigation re-entered the stairs")
     const path=route(1,a,target,boxes,.4)??route(1,a,target,boxes,1.35)
     if(!path)console.log("route failure",n,a.x,a.z,a.f,target,!!s.layout,boxes.length,boxes.filter(b=>Math.hypot(a.x-b.x,a.z-b.z)<1.5))
     assert(path,"reachable")
     const q=path.filter(v=>dist(a,v)<1.75&&clear(a,v,boxes,.39)).at(-1)||path.find(v=>dist(a,v)>.23)||target
     const dx=q.x-a.x,dz=q.z-a.z,x=dx-dz,y=dx+dz
     const keys=[]
     if(Math.abs(x)>.41*Math.abs(y))keys.push(x>0?"d":"a")
     if(Math.abs(y)>.41*Math.abs(x))keys.push(y>0?"s":"w")
     for(const key of keys)await p.keyboard.down(key)
     await p.waitForTimeout(Math.min(470,Math.max(70,dist(a,q)*275)))
     for(const key of keys)await p.keyboard.up(key)
     await p.waitForTimeout(155)
     if(n%8===7)console.log("Navigating",a.x,a.z,q)
   }
   assert(ready,"reach "+target.id)
   for(const expected of ranged?[14,0]:[18,6,0]){
     await wait(async()=>!(await read()).p.cool,"cooldown")
     await button(p,"swing").click()
     await wait(async()=>{for(const check of observers)if((await check()).work.practiceHp?.[target.index]!==expected)return false;return true},"damage "+expected)
   }
   assert.equal((await read()).p.hp,hp)
   console.log("Defeated",target.id,ranged?"sling":"bat","listeners",observers.length)
 }
 assert.equal(upstairsResidents(await read()).length,0)
 assert.equal((await read()).p.gold,start.p.gold)
}


if(process.argv.includes("solo-targets")){
 const {createServer}=await import("vite")
 const server=await createServer({root:"game",server:{host:"127.0.0.1",port:18358,strictPort:true}})
 await server.listen()
 const {chromium}=await import("playwright")
 const browser=await chromium.launch({channel:"chrome"})
 try{
   const page=await browser.newPage({viewport:{width:1280,height:768}})
   const errors=[]
   page.on("pageerror",e=>errors.push(e.message))
   const button=(p,key)=>p.locator(key==="stairs"?'[data-do="stairs-main"]:visible,[data-do="stairs"]:visible':'[data-do="'+key+'"]:visible').first()
   await page.goto("http://127.0.0.1:18358")
   const read=()=>page.evaluate(()=>window.lb.g.s)
   await page.waitForFunction(()=>window.lb?.view.items.size>0)
   assert.equal((await read()).p.f,0)
   await button(page,"stairs").click()
   await page.waitForFunction(()=>lb.g.s.p.f===1&&!lb.g.s.p.stair)
   await page.evaluate(()=>{
     window.motion={recoil:new Set(),fall:new Set()}
     function probe(){
       for(const [id,m] of lb.view.actors){
         if(m.rotation.z===.31)motion.recoil.add(id)
         if(m.rotation.z>1)motion.fall.add(id)
       }
       requestAnimationFrame(probe)
     }
     probe()
   })
   await practiceCombat(page,read,[read],button)
   await page.waitForTimeout(750)
   assert.equal(await page.evaluate(()=>lb.view.actors.size),0)
   assert.deepEqual(await page.evaluate(()=>[motion.recoil.size,motion.fall.size]),[3,3])
   await button(page,"menu").click()
   await button(page,"quiet").click()
   await button(page,"music").click()
   await button(page,"save").click()
   await page.locator(".menu small").filter({hasText:"Saved"}).waitFor()
   await page.reload()
   await page.waitForFunction(()=>window.lb?.view.items.size>0)
   assert.deepEqual((await read()).work.practiceHp,[0,0,0])
   await button(page,"menu").click()
   for(const key of ["quiet","music"])assert.match(await button(page,key).getAttribute("aria-label"),/off/i)
   assert.deepEqual(errors,[])
   console.log("Solo persistence passed")
 }finally{await browser.close();await server.close()}
}
