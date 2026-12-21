import test from "node:test"
import assert from "node:assert/strict"
import {freshLegacy as fresh,Game} from "../src/sim"
import {catalog,kit,reason,settle,startOrder,ingredientCount} from "../src/workshop"
import {B,prop,T} from "../src/content"
import {SharedGame,createArchive,readArchive} from "../src/room"
import {packWorld,readWorld} from "../src/townSave"
import {transfer} from "../src/kitchen"

for(const recipe of catalog)test("house supplies "+recipe.id,()=>{
 const s=fresh("normal"),p=s.p
 s.storage={}
 p.xp[recipe.skill]=B.skills.cumulativeXp[recipe.minRank]
 const station=prop("fixture",recipe.station,p.f,p.x+1,p.z)
 station.charges=Math.max(0,recipe.level-1)
 s.items.push(station)
 // All containers access one durable, house-wide stock. Put half of each
 // ingredient in the bag, the remainder into the shared stock.
 for(const [key,n] of Object.entries(recipe.inputs)){
   p.bag[key]=Math.floor(n/2)
   s.storage[key]=n-p.bag[key]
   assert.equal(ingredientCount(s,key,station),n)
 }
 p.bag.wood=recipe.inputs.wood?Math.floor(recipe.inputs.wood/2):1000000
 const inputs=structuredClone(s.storage),before=structuredClone(p.bag)
 assert.equal(reason(s,recipe,station.id),"")
 startOrder(s,recipe.output,station.id,!!recipe.opens)
 assert.equal(s.craft,recipe.seconds*T)
 settle(s,true)
 assert.deepEqual(s.storage,inputs)
 assert.deepEqual(p.bag,before)
 startOrder(s,recipe.output,station.id,!!recipe.opens)
 settle(s)
 for(const key in recipe.inputs){
  assert.equal(s.storage[key],0)
  assert.equal(p.bag[key],0)
 }
 if(recipe.opens)assert.equal(station.charges,recipe.level)
 else assert.equal(p.bag[recipe.output],(before[recipe.output]||0)+recipe.quantity)
})
test("large inventory, shared stock, remove pack, transfer, save and world separation",()=>{
 const s=fresh("normal")
 const chest=s.items.find(i=>i.kind==="chest")!
 Object.assign(s.p,{f:chest.f,x:chest.x+1,z:chest.z})
 s.p.bag.wood=50000;s.storage.wood=2
 assert.match(transfer(s,"wood",true),/Took/)
 assert.equal(s.p.bag.wood,50001)
 const copy=readWorld(packWorld(s),"normal")
 assert.equal(copy.p.bag.wood,50001);assert.equal(copy.storage.wood,1)
 assert.equal(kit(copy).quick.length,10)
 Object.assign(s.p,{x:100,z:100,f:0})
 assert.equal(ingredientCount(s,"wood"),50001)
 const separate=fresh("normal");assert.notEqual(separate.storage.wood,s.storage.wood)
})
test("two concurrent players cannot spend the same shared ingredients or another personal bag",()=>{
 const ids=["A".repeat(26),"B".repeat(26)],world="W".repeat(26)
 const s=fresh("normal",world,ids[0]),room=new SharedGame(createArchive(world,ids[0],s))
 ids.forEach((id,i)=>room.connect(id,"Player "+i,i?"builder":"owner"))
 const recipe=catalog.find(r=>r.station==="hands"&&r.output==="bat")!
 room.game.s.storage={...recipe.inputs}
 ids.forEach((id,i)=>{
  const p=room.archive.people[id].p
  Object.assign(p,{x:0,z:0,f:0,path:[],intent:""})
  for(const k in recipe.inputs)p.bag[k]=0
  p.xp[recipe.skill]=B.skills.cumulativeXp[recipe.minRank]
  room.receive(id,{type:"action",seq:1,action:{type:"make",id:recipe.output}})
 })
 for(let n=0;n<=recipe.seconds*T;n++)room.step(1000+50*n)
 assert.equal(ids.reduce((n,id)=>n+(room.archive.people[id].p.bag.bat||0),0),3)
 for(const k in recipe.inputs)assert.equal(room.game.s.storage[k],0)
 const reopened=new SharedGame(readArchive(room.snapshot()))
 assert.deepEqual(reopened.game.s.storage,room.game.s.storage)
})

test("house stock spans basement, second floor and expansions but excludes carried, destroyed and outdoors stock",()=>{
 const s=fresh("normal")
 s.layout={version:2,modules:["studio","wing","lookout","basement"],revision:4}
 s.storage.wood=90;s.p.bag.wood=2
 const containers=["cabinet","chest","cupboard","crate","large_crate","storage_wall","repair_post"]
 s.items=s.items.filter(i=>!containers.includes(i.kind))
 const chest=prop("fixture_stock","chest",-1,0,0,1,1,0,20)
 s.items.push(chest)
 for(const [f,x,z] of [[0,5,-10],[1,-5,-3],[2,0,-1],[-1,0,2]] as const){
  Object.assign(s.p,{f,x,z})
  const station=prop("fixture_station","workbench",f,x+.5,z)
  assert.equal(ingredientCount(s,"wood",station),92)
 }
 s.carry=chest.id;assert.equal(ingredientCount(s,"wood"),2)
 s.carry="";chest.hp=0;assert.equal(ingredientCount(s,"wood"),2)
 chest.hp=20;Object.assign(chest,{f:0,x:35,z:35});assert.equal(ingredientCount(s,"wood"),2)
})
test("legacy role changes cannot remove gameplay permissions mid-upgrade",()=>{
 const ids=["A".repeat(26),"B".repeat(26)],world="W".repeat(26)
 const s=fresh("normal",world,ids[0]),room=new SharedGame(createArchive(world,ids[0],s))
 room.connect(ids[0],"Owner","owner");room.connect(ids[1],"Builder","builder")
 const upgrade=catalog.find(r=>r.station==="workbench"&&r.opens&&r.level===1)!
 const station=room.game.s.items.find(i=>i.kind==="workbench")!
 room.game.s.storage={...upgrade.inputs}
 const p=room.archive.people[ids[1]].p
 Object.assign(p,{f:station.f,x:station.x+1,z:station.z})
 for(const key in upgrade.inputs)p.bag[key]=0
 p.xp[upgrade.skill]=B.skills.cumulativeXp[upgrade.minRank]
 room.receive(ids[1],{type:"action",seq:1,action:{type:"upgrade",station:station.id,id:upgrade.output}})
 assert(room.archive.people[ids[1]].craft>0)
 room.updateMember(ids[1],"Helper","helper")
 for(let n=0;n<=upgrade.seconds*T;n++)room.step(1000+50*n)
 assert.equal(station.charges,1)
 for(const key in upgrade.inputs)assert.equal(room.game.s.storage[key],0)
})
