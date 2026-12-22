import test from "node:test"
import assert from "node:assert/strict"
import {Game,fresh,validate} from "../src/sim"
import {packWorld,readWorld} from "../src/townSave"
import {SharedGame,createArchive,readArchive} from "../src/room"
import {transfer} from "../src/kitchen"
import {kit,recipeFor} from "../src/workshop"
import {T,approach,dist} from "../src/content"

const ids=["A","B","C","D"].map(c=>c.repeat(26)),world="W".repeat(26)
for(const slot of ["normal","practice"] as const)test("fresh and returning "+slot+" slingshot, inventory and receipts",()=>{
 const s=fresh(slot)
 assert.equal(s.p.bag.sling,1)
 assert.equal(kit(s).quick[6],"sling")
 // Existing recorded entitlement with missing item and link.
 delete s.p.bag.sling;delete s.p.xp.starter_sling_checked;kit(s).quick[6]=""
 s.p.bag.wood=123;s.p.bag.bat=2
 s.p.xp.done_bag=1;s.p.xp.survivor=10
 const next=readWorld(packWorld(s),slot)
 assert.equal(next.p.bag.sling,1);assert(kit(next).quick.includes("sling"))
 assert.equal(next.p.bag.wood,123);assert.equal(next.p.bag.bat,2)
 assert.equal(next.p.xp.done_bag,1);assert.equal(next.p.xp.survivor,10)
 const again=readWorld(packWorld(next),slot)
 assert.deepEqual(again.p.bag,next.p.bag)
 assert.deepEqual(again.p.xp,next.p.xp)
})
test("recover stored slingshot conserves stock and duplicate existing items",()=>{
 const s=fresh("normal")
 s.p.bag.sling=0;s.storage.sling=2;delete s.p.xp.starter_sling_checked
 const next=validate(s,"normal")
 assert.equal(next.p.bag.sling,1);assert.equal(next.storage.sling,1)
 const cupboard=next.items.find(i=>i.kind==="cupboard")!
 Object.assign(next.p,{x:cupboard.x+1,z:cupboard.z,f:cupboard.f})
 assert.match(transfer(next,"sling",false),/Keep your last tool/)
 assert.equal(next.p.bag.sling,1);assert.equal(next.storage.sling,1)
 assert.match(transfer(next,"sling",true),/Took/)
 assert.equal(next.p.bag.sling,2);assert.equal(next.storage.sling,0)
 assert.match(transfer(next,"sling",false),/Stored/)
 assert.equal(next.p.bag.sling,1);assert.equal(next.storage.sling,1)
 assert.equal(readWorld(packWorld(next),"normal").p.bag.sling,1)
})
test("full custom hotbar kept; existing crafted sling counts and deliberate unlink preserved",()=>{
 const s=fresh("normal")
 const quick=["bat","axe","cup","meal","clean_water","wood","fiber","stone","pick","berry"]
 kit(s).quick=[...quick];s.p.bag.sling=3;delete s.p.xp.starter_sling_checked
 const next=validate(s,"normal")
 assert.deepEqual(kit(next).quick,quick)
 assert.equal(next.p.bag.sling,3)
 kit(next).quick[9]=""
 const reopened=validate(next,"normal")
 assert.deepEqual(kit(reopened).quick,[...quick.slice(0,9),""])
})
test("repeat recovery cannot mint slingshots, existing recipe is obtainable fallback",()=>{
 const s=fresh("normal")
 // Repeatedly removing the last tool in a historical writer cannot mint
 // another free copy. A genuine loss can be replaced through the original recipe.
 const recipe=recipeFor("sling")!,bench=s.items.find(i=>i.kind==="workbench")!
 assert.deepEqual(recipe.inputs,{wood:2,fiber:2});assert.equal(recipe.level,1)
 s.p.bag.sling=0
 const next=validate(s,"normal")
 assert.equal(next.p.bag.sling,0)
 const g=new Game(next)
 Object.assign(next.p,{x:bench.x+1,z:bench.z,f:bench.f})
 Object.assign(next.p.bag,recipe.inputs)
 g.command({type:"make",id:"sling",station:bench.id})
 for(let i=0;i<=recipe.seconds*T;i++)g.tick()
 assert.equal(next.p.bag.sling,1)
 for(const k in recipe.inputs)assert.equal(next.p.bag[k],0)
})
test("shared returning members repaired individually once, store first, private bags isolated",()=>{
 const old=new SharedGame(createArchive(world,ids[0]))
 ids.forEach((id,i)=>old.connect(id,"Player "+i,i?"helper":"owner"))
 for(const id of ids.slice(1)){
  const p=old.archive.people[id]
  delete p.p.bag.sling;delete p.p.xp.starter_sling_checked;p.work.quick[6]=""
  p.p.bag.wood=10;p.p.xp.done_bag=1;p.p.xp.survivor=10
 }
 old.game.s.storage.sling=1
 const prior=old.snapshot()
 const room=new SharedGame(readArchive(prior))
 ids.forEach((id,i)=>room.connect(id,"Player "+i,i?"helper":"owner"))
 assert.equal(room.game.s.storage.sling,0)
 for(const id of ids){
  const member=room.archive.people[id]
  assert.equal(member.p.bag.sling,1);assert(member.work.quick.includes("sling"))
  if(id!==ids[0]){assert.equal(member.p.bag.wood,10);assert.equal(member.p.xp.done_bag,1);assert.equal(member.p.xp.survivor,10)}
 }
 const restarted=new SharedGame(readArchive(room.snapshot()))
 ids.forEach((id,i)=>restarted.connect(id,"Player "+i,i?"helper":"owner"))
 assert.equal(restarted.game.s.storage.sling,0)
 for(const id of ids)assert.equal(restarted.archive.people[id].p.bag.sling,1)
})
for(const expanded of [false,true])test("four admitted players can actually place crafted mats without overlapping or duplication, expanded="+expanded,()=>{
 const s=fresh("normal",world,ids[0])
 if(expanded){const g=new Game(s);for(const choice of ["studio","wing","lookout","basement"] as const)g.command({type:"house-build",choice,revision:s.layout!.revision});assert.equal(s.layout?.modules.length,4)}
 const room=new SharedGame(createArchive(world,ids[0],s))
 ids.forEach((id,i)=>room.connect(id,"Player "+i,i?"helper":"owner"))
 for(const id of ids){
  const member=room.archive.people[id]
  Object.assign(member.p,{...approach,f:0})
  member.p.bag.wood=2;member.p.bag.fiber=1
  room.receive(id,{type:"action",seq:1,action:{type:"make",id:"slow_mat"}})
 }
 const recipe=recipeFor("slow_mat")!
 for(let i=0;i<=recipe.seconds*T;i++)room.step(i*50)
 for(const [index,id] of ids.entries()){
  const member=room.archive.people[id]
  assert.equal(member.p.bag.slow_mat,1)
  if(index===3){const front=room.game.s.items.find(i=>i.id==="front")!;Object.assign(member.p,{x:front.x,z:front.z+Math.sign(front.z)*2,f:0})}
  const command={type:"action" as const,seq:2,action:{type:"mat" as const}}
  room.receive(id,command);room.receive(id,command)
  assert.equal(member.p.bag.slow_mat,0)
  assert.equal(member.p.xp.done_trap,1)
 }
 const mats=room.game.s.items.filter(i=>i.kind==="slow_mat")
 assert.equal(mats.length,4)
 assert.equal(new Set(mats.map(i=>room.archive.itemOwners[i.id])).size,4)
 assert(mats.every((a,i)=>mats.slice(i+1).every(b=>dist(a,b)>=2.2)))
 const reopened=new SharedGame(readArchive(room.snapshot()))
 assert.equal(reopened.game.s.items.filter(i=>i.kind==="slow_mat").length,4)
})

test("fixed practice mat behavior remains one original mat",()=>{
 const s=fresh("practice"),g=new Game(s)
 Object.assign(s.p,approach,{f:0})
 s.p.bag.slow_mat=2
 g.command({type:"mat"});g.command({type:"mat"})
 const mats=s.items.filter(i=>i.kind==="slow_mat")
 assert.equal(mats.length,1)
 assert.equal(dist(mats[0],approach),0)
 assert.equal(s.p.bag.slow_mat,1)
})
