import test from "node:test"
import assert from "node:assert/strict"
import { SharedGame, createArchive, readArchive } from "../src/room"
import { freshLegacy as fresh,get,type Action } from "../src/sim"
import { prop,T,B } from "../src/content"
import { catalog,level } from "../src/workshop"
const owner="A".repeat(26),friend="B".repeat(26),world="W".repeat(26)
for(const actor of [owner,friend])for(const recipe of catalog)test("shared "+(actor===owner?"owner":"invited")+" order "+recipe.id,()=>{
 const local=fresh("normal")
 const site=prop("fixture_station",recipe.station,1,local.p.x+1,local.p.z)
 site.charges=Math.max(0,recipe.level-1)
 if(recipe.level)local.items.push(site)
 const room=new SharedGame(createArchive(world,owner,local))
 room.connect(owner,"Owner","owner");room.connect(friend,"Friend","helper")
 const p=room.archive.people[actor].p
 Object.assign(p,{x:local.p.x,z:local.p.z,f:1})
 const observer=actor===owner?friend:owner
 for(const key in p.bag)p.bag[key]=0
 room.game.s.storage={}
 for(const [k,n] of Object.entries(recipe.inputs)){
  p.bag[k]=actor===owner?n:Math.floor(n/2)
  room.game.s.storage[k]=n-p.bag[k]
 }
 p.xp[recipe.skill]=B.skills.cumulativeXp[recipe.minRank]
 const other=structuredClone(room.archive.people[observer].p.bag)
 const action:Action=recipe.opens?{type:"upgrade",id:recipe.output,station:site.id}:{type:"make",id:recipe.output,station:recipe.level?site.id:undefined}
 room.receive(actor,{type:"action",seq:1,action})
 room.receive(actor,{type:"action",seq:1,action})
 assert.equal(room.archive.people[actor].craft,recipe.seconds*T)
 for(let tick=0;tick<recipe.seconds*T;tick++)room.step(tick*50)
 for(const key in recipe.inputs){assert.equal(room.archive.people[actor].p.bag[key],0);assert.equal(room.game.s.storage[key],0)}
 assert.deepEqual(room.archive.people[observer].p.bag,other)
 if(recipe.opens)assert.equal(level(get(room.game.s,site.id)),recipe.opens[1])
 else assert.equal(room.archive.people[actor].p.bag[recipe.output],recipe.quantity)
 const restarted=new SharedGame(readArchive(room.snapshot()))
 restarted.connect(actor,"Returning",actor===owner?"owner":"helper")
 assert.deepEqual(restarted.receive(actor,{type:"action",seq:1,action}),{seq:1,accepted:true})
 assert.deepEqual(restarted.archive.people[actor].p.bag,room.archive.people[actor].p.bag)
})

test("simultaneous station upgrade settles once and conserves the other player's ingredients",()=>{
 const local=fresh("normal"),recipe=catalog.find(r=>r.station==="workbench"&&r.opens&&r.level===1)!
 const site=prop("fixture_station",recipe.station,1,local.p.x+1,local.p.z)
 local.items.push(site)
 const room=new SharedGame(createArchive(world,owner,local));room.connect(owner,"Owner","owner");room.connect(friend,"Friend","builder")
 for(const id of [owner,friend]){
  const p=room.archive.people[id].p;Object.assign(p,{x:site.x,z:site.z+1,f:1})
  for(const key in p.bag)p.bag[key]=0
  Object.assign(p.bag,recipe.inputs);p.xp[recipe.skill]=B.skills.cumulativeXp[recipe.minRank]
  room.receive(id,{type:"action",seq:1,action:{type:"upgrade",station:site.id,id:recipe.output}})
  assert.equal(room.archive.people[id].craft,recipe.seconds*T)
 }
 for(let tick=0;tick<recipe.seconds*T;tick++)room.step(tick*50)
 assert.equal(level(get(room.game.s,site.id)),recipe.opens![1])
 for(const key in recipe.inputs){assert.equal(room.archive.people[owner].p.bag[key],0);assert.equal(room.archive.people[friend].p.bag[key],recipe.inputs[key])}
})
