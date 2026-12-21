import test from "node:test"
import assert from "node:assert/strict"
import { Game, fresh, freshLegacy, get, validate,type Enemy } from "../src/sim"
import { applyHouse, previewHouse } from "../src/housing"
import { moduleIds, hasModule, flights, endpoint, floorAreas, layoutWalls, propertyContains, type ModuleId } from "../src/house"
import { obstacles, route, valid } from "../src/nav"
import { packWorld, readWorld } from "../src/townSave"
import { SharedGame, createArchive, readArchive } from "../src/room"
import { pos, spawn, dist, bounds } from "../src/content"

const permutations=(ids:ModuleId[]):ModuleId[][]=>ids.length?ids.flatMap((id,i)=>permutations(ids.filter((_,j)=>i!==j)).map(t=>[id,...t])):[[]]
const orders=permutations([...moduleIds])
const actor="A".repeat(26),guest="B".repeat(26),world="W".repeat(26)
const reload=(s:ReturnType<typeof fresh>)=>readWorld(JSON.parse(JSON.stringify(packWorld(s))),s.slot)
const snapshot=(s:ReturnType<typeof fresh>)=>JSON.stringify(s)
test("new worlds have furnished Moonlight base and legacy remains readable",()=>{
 for(const slot of ["normal","practice"] as const){
  const freshState=fresh(slot),legacy=freshLegacy(slot)
  assert.equal(freshState.layout?.version,2);assert.deepEqual(freshState.layout?.modules,[])
  assert.equal(validate(legacy,slot).layout,undefined)
  assert.equal(freshState.items.filter(i=>i.f===1&&i.kind==="sink"&&i.on).length,1)
  assert.equal(freshState.items.filter(i=>/^bag[0-3]$/.test(i.id)&&i.on).length,4)
  assert.equal(get(freshState,"front").x,-.8)
  assert.ok(valid(1,freshState.p,obstacles(freshState,1)))
  assert.ok(route(1,spawn,endpoint(flights(freshState)[0],1),obstacles(freshState,1),.26))
  assert.equal(reload(freshState).layout?.version,2)
 }
})
for(const slot of ["normal","practice"] as const)for(const order of orders)test(slot+" builds "+order.join(" → ")+" with reload at every step",()=>{
 let s=fresh(slot)
 for(const id of order){
  const before=new Map(s.items.map(i=>[i.id,JSON.stringify(i)])),currency=s.p.gold,bag=JSON.stringify(s.p.bag)
  const g=new Game(s);g.command({type:"house-build",choice:id,revision:s.layout!.revision})
  assert.equal(hasModule(s,id),true,g.events.map(e=>e.text).join("; "))
  assert.equal(s.p.gold,currency);assert.equal(JSON.stringify(s.p.bag),bag)
  for(const i of s.items)if(before.has(i.id))assert.equal(JSON.stringify(i),before.get(i.id),i.id)
  const stable=snapshot(s);assert.equal(applyHouse(s,id,s.layout!.revision).ok,false);assert.equal(snapshot(s),stable)
  assert.equal(applyHouse(s,id,s.layout!.revision-1).ok,false)
  s=reload(s)
  for(const a of flights(s)){
   assert.ok(valid(a.low,a.from,obstacles(s,a.low)),a.id+" low")
   assert.ok(valid(a.high,a.to,obstacles(s,a.high)),a.id+" high")
  }
  assert.equal(new Set(s.items.map(i=>i.id)).size,s.items.length)
 }
 assert.equal(s.layout?.modules.length,4)
})
test("legacy conversion requires explicit consent and does not relocate custom furniture",()=>{
 const s=freshLegacy("normal"),shelf=get(s,"shelf")
 shelf.f=0;shelf.x=-8;shelf.z=5;shelf.rot=1
 const preserved=JSON.stringify(shelf),before=snapshot(s),result=previewHouse(s,"base")
 assert.equal(snapshot(s),before)
 if(result.ok)assert.equal(JSON.stringify(get(result.state,"shelf")),preserved)
 else assert.match(result.reason,/Move shelf/)
 const original=freshLegacy("normal"),g=new Game(original)
 g.command({type:"house-build",choice:"base",revision:0})
 assert.equal(original.layout?.version,2,g.events.map(e=>e.text).join("; "))
 assert.equal(get(original,"sink").on,false)
 assert.equal(get(original,"bathroom").on,true)
 assert.equal(reload(original).layout?.version,2)
})
test("blocked build preserves world, inventory and damage",()=>{
 const s=fresh("normal")
 const fixture=get(s,"shelf");fixture.x=-8.9;fixture.z=-10.4;fixture.f=0;fixture.hp=321
 const exact=snapshot(s);assert.equal(previewHouse(s,"wing").ok,false);assert.equal(snapshot(s),exact)
 s.wave=100;assert.equal(previewHouse(s,"studio").ok,false)
})
test("all three flights walk continuously each way and survive mid-flight save",()=>{
 let s=fresh("normal")
 for(const id of ["lookout","basement"] as const){const g=new Game(s);g.command({type:"house-build",choice:id,revision:s.layout!.revision});assert.ok(hasModule(s,id))}
 for(const a of flights(s)){
  for(const f of [a.low,a.high]){
   const goal=f===a.low?a.high:a.low
   Object.assign(s.p,endpoint(a,f),{f,path:[],intent:"",seat:"",stair:undefined});s.paused=false
   let g=new Game(s);g.command({type:"use",id:f===a.low?a.lowId:a.highId})
   for(let n=0;n<12;n++)g.tick()
   assert.ok(s.p.stair,a.id+" never started")
   assert.equal(s.p.f,f);assert.ok(s.p.stair!.progress>0&&s.p.stair!.progress<1);assert.equal(s.p.stair!.flight,a.id)
   s=reload(s);g=new Game(s)
   for(let n=0;n<320&&s.p.stair;n++)g.tick()
   assert.equal(s.p.f,goal,a.id+" direction "+f)
   assert.ok(dist(s.p,endpoint(a,goal))<.01)
   if(goal===2||goal===-1)assert.ok(g.events.some(e=>e.text.startsWith(goal===2?"Lookout ·":"Basement ·")),a.id+" contextual arrival guidance")
  }
 }
})
test("existing admitted helper builds all house additions; stale concurrent revision and reconnect",()=>{
 const r=new SharedGame(createArchive(world,actor));r.connect(actor,"Test owner","owner");r.connect(guest,"Test guest","helper")
 const send=(id:string,choice:ModuleId)=>r.receive(id,{type:"action",seq:r.archive.people[id].ack+1,action:{type:"house-build",choice,revision:r.game.s.layout!.revision}})
 const earlier=r.game.s.layout!.revision
 send(guest,"studio");assert.equal(hasModule(r.game.s,"studio"),true)
 r.receive(actor,{type:"action",seq:r.archive.people[actor].ack+1,action:{type:"house-build",choice:"studio",revision:earlier}})
 assert.equal(r.game.s.items.filter(i=>i.id==="mh_studio_bench").length,1)
 for(const id of moduleIds.filter(id=>id!=="studio")){send(guest,id);assert.equal(hasModule(r.game.s,id),true,id)}
 const archive=readArchive(r.snapshot());assert.equal(archive.version,2)
 const restore=new SharedGame(archive);restore.connect(actor,"Owner","owner");restore.connect(guest,"Guest","helper")
 assert.deepEqual(restore.game.s.layout?.modules,[...moduleIds].sort())
})


import {furnishings,inProperty} from "../src/furniture"
import {alignment,behind,layers,maximum} from "../src/defense"
import {prop,T,label, type Floor} from "../src/content"
function fullHouse(){
 let s=fresh("normal")
 for(const id of moduleIds){const result=previewHouse(s,id);if(!result.ok)throw Error(result.reason);s=result.state}
 return s
}
const fullyBuilt=fullHouse()
test("all furnished Moonlight fixtures have player-facing model labels",()=>{
 for(const i of fullyBuilt.items.filter(i=>i.id.startsWith("mh_")))assert.ok(label[i.kind],i.id+" "+i.kind)
})
for(const option of furnishings)for(const floor of (option.outdoor?[0]:[0,1,2,-1]) as Floor[])test("Moonlight free "+option.id+" floor "+floor,()=>{
 const s=structuredClone(fullyBuilt),g=new Game(s),p=s.p,bag=JSON.stringify(p.bag),gold=p.gold
 const candidates:ReturnType<typeof pos>[]=[]
 for(let x=-17;x<=17;x+=.5)for(let z=-14;z<=12.5;z+=.5)candidates.push(pos(x,z))
 const desired=option.outdoor?pos(4,10):floor===0?pos(0,1):floor===2?pos(0,-3):floor===-1?pos(0,0):spawn
 const boxes=obstacles(s,floor),actor=candidates.filter(q=>valid(floor,q,boxes)).sort((a,b)=>dist(a,desired)-dist(b,desired))[0]
 assert.ok(actor);Object.assign(p,actor,{f:floor,path:[],intent:""});g.command({type:"pause-room"});g.command({type:"free-furnish",id:option.id});assert.ok(s.carry)
 const id=s.carry
 const points=candidates.filter(q=>option.outdoor?Math.abs(q.x)>10||Math.abs(q.z)>7:floorAreas(s,floor).some(a=>Math.abs(q.x-a.x)<=a.w/2&&Math.abs(q.z-a.z)<=a.d/2)).sort((a,b)=>dist(a,actor)-dist(b,actor))
 const choice=points.find(q=>g.previewPlacement(q,0))||points.find(q=>g.previewPlacement(q,1))
 assert.ok(choice,option.id+" floor "+floor)
 const rot=g.previewPlacement(choice,0)?0:1;g.command({type:"place",to:choice,rot})
 assert.equal(s.carry,"");assert.ok(get(s,id).on);assert.equal(get(s,id).f,floor)
 assert.equal(JSON.stringify(p.bag),bag);assert.equal(p.gold,gold);assert.equal(get(reload(s),id).kind,option.kind)
})
for(const openingId of ["front","back","window","mh_basement_door"])for(const itemId of ["shelf","sofa","cabinet","table","robe","box"])test("Moonlight "+itemId+" barricades "+openingId,()=>{
 const s=structuredClone(fullyBuilt),g=new Game(s),i=get(s,itemId),o=get(s,openingId)
 s.carry=i.id
 const start=o.f===-1?pos(0,3):pos(0,1.5)
 Object.assign(s.p,start,{f:o.f})
 g.command({type:"use",id:o.id})
 for(let n=0;n<1200&&s.carry;n++)g.tick()
 assert.equal(s.carry,"",g.events.slice(-4).map(e=>e.text).join("; "))
 assert.equal(behind(s,o)?.id,i.id);o.hp=0
 assert.equal(layers(s,o).at(-1)?.id,i.id)
 assert.equal(valid(o.f,i,obstacles(s,o.f,true)),false)
 if(o.f===0){
   Object.assign(s.p,spawn,{f:1});s.wave=1000
   const aim=o.kind==="window"?pos(o.x-1,o.z-.5):pos(o.x-.5,o.z+Math.sign(o.z))
   s.units=[{...aim,id:openingId==="front"?"wave-3-fixture":"wave-1-fixture",hp:100,max:100,path:[],lane:o.kind==="window"?"window":"door",hitAt:0,focus:"",slow:0,wave:true,credit:[],hurt:0,investigate:0,noise:aim}]
   const hp=i.hp;for(let n=0;n<100;n++){s.tick++;g.ai()}
   assert.ok(i.hp<hp,"remaining barricade must take structural damage")
 }
})

test("missing essential housing records, unknown room floor and duplicate fixtures rejected",()=>{
 const s=fresh("normal");s.items=s.items.filter(i=>i.id!=="front")
 assert.throws(()=>validate(s,"normal"),/Missing or changed house item/)
 assert.throws(()=>createArchive(world,actor,s),/Missing or changed house item/)
 const g=new SharedGame(createArchive(world,actor)),a=g.snapshot();a.state.items=a.state.items.filter(i=>i.id!=="stairs-up")
 assert.throws(()=>readArchive(a),/Missing or changed house item/)
 const duplicate=g.snapshot();duplicate.state.items.push(duplicate.state.items[0]);assert.throws(()=>readArchive(duplicate),/Duplicate/)
 const bad=g.snapshot();bad.people[actor].p.f=2;assert.throws(()=>readArchive(bad),/Unavailable player floor/)
})
test("construction rejects occupied footprint without altering state",()=>{
 const s=fresh("normal");s.units=[{x:-8.9,z:-10.4,id:"wave-1-fixture",hp:100,max:100,path:[],lane:"door",hitAt:0,focus:"",slow:0,wave:false,credit:[],hurt:0,investigate:0,noise:pos(-8.9,-10.4)}]
 const before=snapshot(s);assert.equal(previewHouse(s,"wing").ok,false);assert.equal(snapshot(s),before)
})
test("cellar wave zombie walks down, attacks lower door and remaining furniture, then can be fought inside",()=>{
 let s=fresh("normal");const g=new Game(s);g.command({type:"house-build",choice:"basement",revision:0})
 assert.ok(hasModule(s,"basement"))
 const o=get(s,"mh_basement_door"),shelf=get(s,"shelf"),a=flights(s).find(a=>a.id==="basement")!
 Object.assign(s.p,{f:-1,x:0,z:3});s.carry=shelf.id
 g.command({type:"use",id:o.id});for(let i=0;i<700&&s.carry;i++)g.tick()
 assert.equal(s.carry,"");assert.equal(behind(s,o)?.id,shelf.id)
 Object.assign(s.p,{f:-1,x:0,z:3});s.wave=1000
 const u:Enemy={...a.to,id:"wave-3-cellar",hp:100,max:100,path:[],lane:"cellar",hitAt:0,focus:"",slow:0,wave:true,credit:[],hurt:0,investigate:0,noise:pos(a.to.x,a.to.z)}
 s.units=[u]
 for(let n=0;n<300;n++){s.tick++;g.ai()}
 assert.equal(u.f,-1);assert.ok(o.hp<maximum("door"));assert.ok(u.z>=o.z)
 o.hp=0;const initial=shelf.hp
 for(let n=0;n<100;n++){s.tick++;g.ai()}
 assert.ok(shelf.hp<initial);assert.ok(u.z>=o.z)
 shelf.hp=0;shelf.on=false
 for(let n=0;n<250;n++){s.tick++;g.ai()}
 assert.ok(u.z<o.z,"cellar entry remains traversable")
 Object.assign(s.p,{x:u.x,z:u.z+.5,f:-1,held:"bat",cool:0});const health=u.hp;g.command({type:"swing"});assert.ok(u.hp<health)
})

test("slow mats trigger once on the zombie's own cellar or ground floor",()=>{
 const s=structuredClone(fullyBuilt),g=new Game(s),cellar=prop("cellarmat","slow_mat",-1,0,2),ground=prop("groundmat","slow_mat",0,0,2)
 cellar.charges=3;ground.charges=3;s.items.push(cellar,ground)
 const u:Enemy={x:0,z:2,f:-1,id:"wave-3-cellar",hp:100,max:100,path:[],lane:"cellar",hitAt:0,focus:"",slow:0,wave:true,credit:[],hurt:0,investigate:0,noise:pos(0,2)}
 s.units=[u];s.wave=1000;s.tick++;g.ai();assert.equal(cellar.charges,2);assert.equal(ground.charges,3);assert.equal(u.slow,100)
 s.tick++;g.ai();assert.equal(cellar.charges,2)
 Object.assign(u,{x:0,z:2,f:0,lane:"door",slow:0,path:[],stair:undefined});s.tick++;g.ai();assert.equal(ground.charges,2);assert.equal(cellar.charges,2)
})
test("construction detects live cellar danger on the correct floor",()=>{
 const draft=previewHouse(fresh("normal"),"basement");assert.ok(draft.ok);const s=draft.state
 Object.assign(s.p,{x:0,z:2,f:-1});s.units=[{x:0,z:2,f:-1,id:"fixture-cellar",hp:100,max:100,path:[],lane:"cellar",hitAt:0,focus:"",slow:0,wave:false,credit:[],hurt:0,investigate:0,noise:pos(0,2)}]
 const before=snapshot(s);const denied=previewHouse(s,"studio");assert.equal(denied.ok,false);if(!denied.ok)assert.match(denied.reason,/nearby zombies/);assert.equal(snapshot(s),before)
 s.units[0].f=0;assert.ok(previewHouse(s,"studio").ok)
})
