import test from "node:test"
import assert from "node:assert/strict"
import {freshLegacy as fresh,Game,get,validate,type Action} from "../src/sim"
import {furnishings,storedFurniture,pendingFree,inProperty} from "../src/furniture"
import {alignment,behind,layers,maximum,openings,exteriorAlignment} from "../src/defense"
import {dist,pos,prop,type Floor,T} from "../src/content"
import {obstacles,valid} from "../src/nav"
import {SharedGame,createArchive,readArchive} from "../src/room"

function placeChoice(g:Game,id:string,f:Floor){
 const s=g.s,p=s.p,option=furnishings.find(i=>i.id===id)!
 Object.assign(p,{f,x:-4,z:f?-1.25:1.5})
 g.command({type:"pause-room"})
 g.command({type:"free-furnish",id})
 const i=get(s,s.carry);assert.equal(i.kind,option.kind)
 const candidate=Array.from({length:800},(_,n)=>pos((n%40-20)*.5,Math.floor(n/40)*.5-6.5))
 if(option.outdoor)for(let x=-12;x<=12;x++)for(let z=8;z<=12;z++)candidate.unshift(pos(x,z))
 const q=candidate.find(q=>g.previewPlacement(q,0))
 assert.ok(q,option.name+" floor "+f)
 g.command({type:"place",to:q,rot:0})
 assert.equal(s.carry,"");assert.ok(i.on);assert.equal(i.f,f)
 return i
}
for(const option of furnishings)for(const f of (option.outdoor?[0]:[0,1]) as Floor[]){
 test("free catalog "+option.id+" floor "+f,()=>{
  const s=fresh("normal"),g=new Game(s),bag=structuredClone(s.p.bag),gold=s.p.gold,house=s.house
  const i=placeChoice(g,option.id,f)
  assert.deepEqual(s.p.bag,bag);assert.equal(s.p.gold,gold);assert.equal(s.house,house)
  const reloaded=validate(JSON.parse(JSON.stringify(s)),"normal")
  assert.deepEqual(get(reloaded,i.id),i)
  if(option.outdoor)assert.ok(inProperty(i))
 })
}
for(const item of ["shelf","sofa","cabinet","table","robe","box"])for(const openingId of ["front","back","window"]){
 test("real default footprint barricades "+item+" at "+openingId,()=>{
  const s=fresh("normal"),g=new Game(s),i=get(s,item),o=get(s,openingId)
  s.carry=i.id;Object.assign(s.p,{f:0,x:2,z:2})
  g.command({type:"use",id:o.id})
  for(let j=0;j<800&&s.carry;j++)g.tick()
  assert.equal(s.carry,"");assert.equal(behind(s,o)?.id,i.id);assert.equal(valid(0,i,obstacles(s,0,true)),false)
  o.hp=0;assert.equal(layers(s,o).at(-1)?.id,i.id)
  // One more solid furniture object may not occupy the same opening layer.
  const second=prop("fixture_other","bookcase",0,2,2,1.6,.58,0,1000);s.items.push(second);s.carry=second.id
  const q=alignment(second,o);assert.equal(g.previewPlacement(q,q.rot),false)
  s.items=s.items.filter(other=>other.id!==second.id);s.carry="";s.wave=1000
  Object.assign(s.p,{f:1,x:-4,z:-1.25})
  const aim=o.kind==="window"?pos(-11,3):pos(-.5,o.z+Math.sign(o.z))
  const u={...aim,id:openingId==="front"?"wave-3-fixture":"wave-1-fixture",hp:100,max:100,path:[],lane:o.kind==="window"?"window":"door",hitAt:0,focus:"",slow:0,wave:true,credit:[],hurt:0,investigate:0,noise:aim}
  s.units=[u];const health=i.hp
  for(let n=0;n<100;n++){s.tick++;g.ai()}
  assert.ok(i.hp<health,"Zombie must damage the remaining furniture layer")
  assert.ok(dist(u,aim)<.3,"Zombie must remain outside the opening")
 })
}
test("free store, restore on another floor, break, repair, discard and no resources granted",()=>{
 const s=fresh("normal"),g=new Game(s),i=placeChoice(g,"bookcase_amber",1),id=i.id,initialGold=s.p.gold,bag=structuredClone(s.p.bag)
 g.command({type:"furniture-remove",id});assert.equal(i.gone,storedFurniture);assert.equal(i.on,false)
 Object.assign(s.p,{f:0,x:-4,z:1.5})
 g.command({type:"carry",id});assert.equal(s.carry,id)
 const target=[pos(-4,-4),pos(-3,-4),pos(-2,-4),pos(4,3),pos(5,3)].find(q=>g.previewPlacement(q,1));assert.ok(target)
 g.command({type:"place",to:target,rot:1});assert.equal(s.carry,"");assert.equal(i.f,0);assert.equal(i.rot,1)
 g.command({type:"furniture-damage",id,destroy:true});assert.equal(i.hp,0);assert.equal(i.on,false)
 Object.assign(s.p,{x:i.x+2,z:i.z});s.p.bag.wood=5
 g.command({type:"furniture-repair",id});assert.equal(i.hp,maximum(i.kind));assert.equal(s.p.bag.wood,0)
 s.p.bag.wood=bag.wood
 g.command({type:"furniture-remove",id});g.command({type:"furniture-discard",id});assert.equal(get(s,id),undefined)
 assert.deepEqual(s.p.bag,bag);assert.equal(s.p.gold,initialGold)
})
test("pending free rollback abandonment restores as stored; cancel never grants inventory",()=>{
 const s=fresh("normal"),g=new Game(s),bag=structuredClone(s.p.bag)
 g.command({type:"pause-room"});g.command({type:"free-furnish",id:"painting_moon"});const id=s.carry
 assert.equal(get(s,id).gone,pendingFree)
 const abandoned=structuredClone(s);abandoned.carry=""
 const recovered=validate(abandoned,"normal")
 assert.equal(get(recovered,id).gone,storedFurniture)
 g.command({type:"cancel"});assert.equal(get(s,id),undefined);assert.deepEqual(s.p.bag,bag)
})
test("stored identity and inventory preserved through upgraded station move",()=>{
 const s=fresh("normal"),g=new Game(s),i=get(s,"bench")
 i.charges=2;Object.assign(s.p,{f:0,x:4.7,z:4.3});s.paused=true
 g.command({type:"carry",id:i.id});assert.equal(s.carry,i.id)
 const q=[pos(5,3),pos(4,3),pos(-4,-4)].find(q=>g.previewPlacement(q,1));assert.ok(q)
 g.command({type:"place",to:q,rot:1});assert.equal(i.charges,2);assert.equal(get(validate(s,"normal"),"bench").charges,2)
})
test("admitted members can place and alter shared furniture while attribution and private inventories persist",()=>{
 const a="A".repeat(26),b="B".repeat(26),c="C".repeat(26)
 const room=new SharedGame(createArchive("W".repeat(26),a,fresh("normal","W".repeat(26),a)));room.connect(a,"Owner","owner");room.connect(b,"Builder","builder");room.connect(c,"Helper","helper")
 const send=(actor:string,action:Action)=>room.receive(actor,{type:"action",seq:room.archive.people[actor].ack+1,action})
 Object.assign(room.archive.people[a].p,{f:1,x:-4,z:-1.25});send(a,{type:"pause-room"})
 Object.assign(room.archive.people[c].p,{f:1,x:-6,z:-2});send(c,{type:"free-furnish",id:"plant_fern"});assert.ok(room.archive.people[c].carry)
 send(c,{type:"cancel"});assert.equal(room.archive.people[c].carry,"")
 send(a,{type:"free-furnish",id:"rug_amber"});const id=room.archive.people[a].carry;assert.ok(id)
 assert.equal(room.archive.itemOwners[id],a);const i=get(room.game.s,id)
 const candidates=[pos(-5,-1.2),pos(-4,.2),pos(-3,-1.25),pos(-3,-2.5)]
 for(const q of candidates){if(!room.archive.people[a].carry)break;send(a,{type:"place",to:q,rot:0})}
 assert.equal(room.archive.people[a].carry,"");assert.ok(i.on)
 Object.assign(room.archive.people[b].p,{x:i.x+1,z:i.z,f:i.f})
 const otherBag=structuredClone(room.archive.people[a].p.bag)
 send(b,{type:"carry",id});assert.equal(room.archive.people[b].carry,id)
 send(b,{type:"cancel"});assert.equal(room.archive.people[b].carry,"")
 send(b,{type:"furniture-damage",id,destroy:true});assert.equal(i.hp,0)
 room.archive.people[b].p.bag.wood=5
 send(b,{type:"furniture-repair",id});assert.ok(i.hp>0)
 send(b,{type:"furniture-remove",id});assert.equal(i.gone,storedFurniture)
 assert.deepEqual(room.archive.people[a].p.bag,otherBag)
 const restored=new SharedGame(readArchive(room.snapshot()))
 assert.equal(get(restored.game.s,id).kind,i.kind);assert.equal(restored.archive.itemOwners[id],a)
})


test("garden placement keeps attack stances open, stored retrieval cannot bypass danger",()=>{
 const s=fresh("normal"),g=new Game(s);Object.assign(s.p,{f:0,x:4,z:10})
 g.command({type:"pause-room"});g.command({type:"free-furnish",id:"fence_fern"});assert.ok(s.carry)
 assert.equal(g.previewPlacement(pos(0,8),0),false)
 const q=pos(6,11);assert.ok(g.previewPlacement(q,0));g.command({type:"place",to:q,rot:0})
 const i=s.items.find(i=>i.kind==="free_fence_fern")!;g.command({type:"furniture-remove",id:i.id});assert.equal(i.gone,storedFurniture)
 g.command({type:"resume"});s.wave=10;g.command({type:"carry",id:i.id});assert.equal(s.carry,"")
 s.wave=0;Object.assign(s.p,{x:50,z:50});g.command({type:"carry",id:i.id});assert.equal(s.carry,"")
})
test("free furniture cannot shield exterior defense strike positions before or after installation",()=>{
 for(const openingId of ["front","back","window"]){
  for(const installed of [false,true]){
   const s=fresh("normal"),g=new Game(s),o=get(s,openingId),a=exteriorAlignment(o,o),side=Math.sign(o.z)
   if(installed)s.items.push(prop("fixture_metal",o.kind==="window"?"bars":"iron_door",0,a.x,a.z,1.8,.18,a.rot,2500))
   Object.assign(s.p,{f:0,x:o.kind==="window"?-12.75:2.5,z:o.kind==="window"?5.5:o.z+side*2})
   g.command({type:"pause-room"});g.command({type:"free-furnish",id:"fence_fern"});assert.ok(s.carry)
   const blocked=o.kind==="window"?pos(-11.75,3.5):pos(o.x,o.z+side*1.75)
   assert.equal(g.previewPlacement(blocked,o.kind==="window"?1:0),false,openingId+" "+installed)
   g.command({type:"place",to:blocked,rot:o.kind==="window"?1:0});assert.ok(s.carry)
  }
 }
})
