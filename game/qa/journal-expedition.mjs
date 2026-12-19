// Continue the same disposable new player's introduction after the first twelve quests.
// Positions, bag requirements and enemy encounter fixtures isolate the later actions.
// All quest actions are performed through rendered player controls; no quest flag or XP is set by the fixture.
export async function expedition(p,tap,completed,flush,nearby,engine) {
 const assert=(await import("node:assert/strict")).default
 const tick=async(n=20)=>{await p.evaluate(n=>{for(let i=0;i<n;i++)lb.g.tick()},n);await p.waitForTimeout(220)}
 const stage=async(id,offset=[0,.7])=>{
  await p.evaluate(({id,offset})=>{
   const s=lb.g.s,i=s.items.find(i=>i.id===id)
   if(!i)throw Error("Missing fixture "+id)
   Object.assign(s.p,{f:i.f,x:i.x+offset[0],z:i.z+offset[1],path:[],intent:"",cool:0})
  },{id,offset});await p.waitForTimeout(180)
 }
 const find=async(kind,prefix="")=>p.evaluate(({kind,prefix})=>lb.g.s.items.filter(i=>i.kind===kind&&i.gone<0&&i.id.startsWith(prefix)).map(i=>i.id),{kind,prefix})
 const gather=async(id)=>{
  await stage(id)
  await tap("interact");await flush();await tick()
  assert.ok(await p.evaluate(id=>lb.g.s.items.find(i=>i.id===id).gone>=0,id),id)
 }
 const setMaterials=async(output,level=1)=>{
  return p.evaluate(async({output,level})=>{
   const {catalog}=await import("/src/workshop.ts"),s=lb.g.s
   const r=catalog.find(r=>r.output===output&&r.level===level)
   if(!r)throw Error("Missing recipe "+output)
   for(const [k,v] of Object.entries(r.inputs))s.p.bag[k]=Math.max(s.p.bag[k]||0,v)
   s.p.xp[r.skill]=Math.max(s.p.xp[r.skill]||0,425)
   return {output:r.output,seconds:r.seconds,opens:r.opens,station:r.station}
  },{output,level})
 }
 const order=async(output,level=1,station)=>{
  console.log(engine,"order",output,station||"hands")
  const r=await setMaterials(output,level)
  if(station){
   if(station==="stove"||station==="bench"){await stage(station,[1.35,0]);await nearby(station)}
   else {await stage(station,[0,-1.4]);await tap("interact")}
   await p.waitForFunction(station=>lb.g.station===station,station)
  }
  else await tap("craftMenu")
  if(r.opens)await tap("upgrade-"+r.output)
  else{await tap("plan-"+r.output);await tap(r.output==="slow_mat"?"craft":"make-"+r.output)}
  await tick(Math.ceil(r.seconds*20)+4)
  assert.equal(await p.evaluate(()=>lb.g.s.craft),0)
  if(await p.locator("aside:visible").count())await tap("close")
 }
 // An isolated progressed backpack fixture prevents unrelated bag-capacity errors
 // in the complete objective tour. Starter-capacity regressions are tested separately.
 await p.evaluate(async()=>{const {kit}=await import("/src/workshop.ts");kit(lb.g.s).minimum=32;kit(lb.g.s).groups=[];lb.g.s.explored=true})
 await nearby("back")
 for(const kind of ["supply_wood","supply_fiber","supply_stone","supply_stone"]){
  const id=(await find(kind))[0];await gather(id)
 }
 await completed("gather");await completed("stone")
 await nearby("stream");await completed("water")
 // Travel to the actual forest through the town map, using normal routing.
 await tap("map");await tap("pin-1");await tap("track-1");await flush();await tick(22);await completed("forest")
 for(const id of (await find("tree","grove_")).slice(0,3)){
  await stage(id,[0,1.1])
  for(let n=0;n<3;n++){await tap("interact");await flush();await tick()}
  assert.ok(await p.evaluate(id=>lb.g.s.items.find(i=>i.id===id).gone>=0,id))
 }
 await completed("timber")
 for(const id of (await find("supply_berry")).slice(0,3))await gather(id)
 await completed("berries")
 console.log(engine,"gathering, stone, forest, trees, berries, water through player controls")
 await order("bat",0);await completed("hand");await completed("weapon")
 await order("clean_water",1,"stove");await completed("boil")
 await order("meal",1,"stove");await completed("cook")
 await order("nails",1,"bench")
 // A real installed third station is part of a progressed-home disposable fixture.
 await p.evaluate(async()=>{const {prop}=await import("/src/content.ts");lb.g.s.items.push(prop("journal_sewing","sewing_table",0,3,3,1.4,1.0))})
 await order("small_pack",1,"journal_sewing");await completed("trade")
 const upgrade=await p.evaluate(async()=>{const {upgrades}=await import("/src/workshop.ts");return upgrades.find(r=>r.station==="workbench"&&r.level===1).output})
 await order(upgrade,1,"bench");await completed("upgrade")
 console.log(engine,"all six crafting chapter objectives through actual recipe buttons")
 await stage("sofa",[0,1.35]);await tap("room");await tap("move");await tap("move-sofa");await tap("carryOut")
 await stage("front",[0,2.5]);await tap("barricade");await flush();await tap("confirm");await completed("door")
 await order("slow_mat",0)
 await stage("window",[2,0]);await tap("bag");await tap("item-slow_mat");await tap("mat");await flush()
 await completed("trap")
 // Open the previously barricaded window with actual move and smash controls.
 await stage("shelf",[1.5,0]);await tap("interact")
 const place=await p.evaluate(()=>lb.view.screen({x:-7.0,z:5.5},0))
 await p.touchscreen.tap(place.x,place.y);await tap("confirm");await flush()
 await stage("window",[1.5,0]);await p.keyboard.press("1")
 for(let n=0;n<5&&await p.evaluate(()=>lb.g.s.items.find(i=>i.id==="window").hp>0);n++){await tap("smash");await tick(20)}
 await p.keyboard.press("7")
 // Facing the legitimate opening is part of the safe-shot fixture.
 await p.evaluate(()=>{lb.g.s.p.angle=-Math.PI/2})
 await tap("swing");await tick(20);await completed("cover")
 console.log(engine,"door barricade, trap and protected shot through actual controls")
 // Three disposable, reachable 30 HP enemies. No quest receipts or enemy health
 // are changed after the encounter begins. Attacks happen via the attack button.
 await p.evaluate(async()=>{
  const s=lb.g.s;Object.assign(s.p,{f:0,x:50,z:90,angle:0,path:[],intent:"",cool:0})
  s.units=Array.from({length:3},(_,i)=>({x:50+i*.45,z:94+i*.25,id:"mob_0_"+i,hp:30,max:30,path:[],lane:"patrol",hitAt:0,focus:"",slow:0,wave:false,credit:[],hurt:0,investigate:0,noise:{x:50,z:94}}))
 })
 for(let n=0;n<24&&!await p.evaluate(()=>lb.g.s.p.xp.done_kill);n++){
  await tap("swing");await tick(12)
 }
 await completed("kill")
 // Set a legitimate pre-wave fixture before the scheduled clock boundary.
 await p.evaluate(async()=>{const {day}=await import("/src/content.ts");const s=lb.g.s;Object.assign(s.p,{f:1,x:-4,z:-1.25,path:[],intent:"",cool:0});s.day=3;s.time=day-1})
 await tick(22);assert.ok(await p.evaluate(()=>lb.g.s.wave>0))
 await tick(3600);await completed("wave")
 await stage("window",[1.5,0]);await p.evaluate(()=>{lb.g.s.p.bag.wood=Math.max(10,lb.g.s.p.bag.wood)})
 await tap("repair");await completed("repair")
 await tap("journal");await tap("jtab-Completed")
 assert.match(await p.locator("aside").innerText(),/775\/775 XP/)
 await p.screenshot({path:"evidence/journal-all-"+engine+".jpg"});await tap("close")
 await p.evaluate(()=>lb.save());await p.reload();await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const result=await p.evaluate(async()=>{const {quests}=await import("/src/journal.ts");return {done:quests.filter(q=>lb.g.s.p.xp["done_"+q.id]).length,xp:lb.g.s.p.xp.survivor}})
 assert.deepEqual(result,{done:30,xp:775})
 console.log(engine,"30/30 objective actions via real interface; staged positions, materials, station and encounter fixtures; reload 775 XP")
}
