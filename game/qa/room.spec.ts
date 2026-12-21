import test from "node:test"
import assert from "node:assert/strict"
import { SharedGame, createArchive, readArchive } from "../src/room"
import { freshLegacy as fresh, get, type Action } from "../src/sim"
import { B, T, day, cycle, pos, dist, approach } from "../src/content"
import { waveSize } from "../src/population"
const ids=["A","B","C","D","E"].map(c=>c.repeat(26))
const world="W".repeat(26)
function room(n=2){
 const g=new SharedGame(createArchive(world,ids[0],fresh("normal",world,ids[0])))
 for(let i=0;i<n;i++)g.connect(ids[i],"Player "+i,i===0?"owner":"builder")
 return g
}
test("four players share one ten-minute night clock and the stored midpoint survives reload",()=>{
 const g=room(4),s=g.game.s
 s.time=day+(cycle-day)/2
 const prior=s.time,tick=s.tick
 g.step(1000)
 assert.equal(s.time-prior,2)
 assert.equal(s.tick-tick,1)
 for(const id of ids.slice(0,4))assert.equal(g.view(id).state.time,s.time)
 const reopened=new SharedGame(readArchive(g.snapshot()))
 assert.equal(reopened.game.s.time,s.time)
})
function stage(g:SharedGame,i:number,x:number,z:number,f:import("../src/content").Floor=0){
 Object.assign(g.archive.people[ids[i]].p,{x,z,f,path:[],intent:"",cool:0})
}
function send(g:SharedGame,i:number,command:Action){
 return g.receive(ids[i],{type:"action",seq:g.archive.people[ids[i]].ack+1,action:command})
}
function steps(g:SharedGame,ticks:number){for(let n=0;n<ticks;n++)g.step(1000+n*50)}
test("four simultaneous authoritative players move, one clock, isolated snapshots",()=>{
 const g=room(4)
 for(let i=0;i<4;i++){
  stage(g,i,50,90+i*2)
  g.receive(ids[i],{type:"input",number:1,input:{x:1,z:0,sprint:true,pressure:.25}},1000)
 }
 const before=g.game.s.tick
 for(let n=0;n<20;n++){for(let i=0;i<4;i++)g.receive(ids[i],{type:"input",number:n+2,input:{x:1,z:0,sprint:true,pressure:.25}},1000+n*50);g.step(1000+n*50)}
 assert.equal(g.game.s.tick,before+20)
 for(let i=0;i<4;i++){
  const view=g.view(ids[i]);assert.equal(view.players.length,3)
  assert.ok(Math.abs(view.state.p.x-54.8)<.001)
  assert.equal(view.state.p.id,ids[i])
  assert.ok(view.players.every(p=>!("bag" in p)&&!("xp" in p)&&!("gold" in p)))
 }
 assert.throws(()=>g.connect(ids[4],"Fifth","helper"),/full/)
})
test("one member's equipment, storage, currency and progression stay isolated between two shared worlds",()=>{
 const first=room(2),other="X".repeat(26)
 const second=new SharedGame(createArchive(other,ids[0],fresh("normal",other,ids[0])))
 second.connect(ids[0],"Player 0","owner")
 second.connect(ids[1],"Player 1","builder")
 const untouched=structuredClone(second.archive.people[ids[1]])
 const shelf=get(first.game.s,"cupboard")
 first.game.s.storage.berry=2
 stage(first,1,shelf.x+1.4,shelf.z)
 send(first,1,{type:"transfer",key:"berry",take:true})
 send(first,1,{type:"hold",tool:"axe"})
 assert.equal(first.archive.people[ids[1]].p.bag.berry,1)
 assert.equal(first.archive.people[ids[1]].p.held,"axe")
 assert.deepEqual(second.archive.people[ids[1]],untouched)
 const reopened=new SharedGame(readArchive(first.snapshot()))
 reopened.connect(ids[1],"Player 1","builder")
 assert.equal(reopened.archive.people[ids[1]].p.bag.berry,1)
 assert.equal(reopened.archive.people[ids[1]].p.held,"axe")
 assert.deepEqual(second.archive.people[ids[1]],untouched)
})

test("atomic shared storage, depleted resources and player bag segregation",()=>{
 const g=room(3),s=g.game.s
 const cupboard=get(s,"cupboard")
 s.storage.berry=2
 for(let i=0;i<3;i++){stage(g,i,cupboard.x+1.4,cupboard.z);send(g,i,{type:"transfer",key:"berry",take:true})}
 assert.deepEqual(ids.slice(0,3).map(id=>g.archive.people[id].p.bag.berry),[1,1,0])
 assert.equal(s.storage.berry,0)
 const source=get(s,"fiber")
 for(let i=0;i<3;i++){
  stage(g,i,source.x,source.z+1);send(g,i,{type:"use",id:source.id})
  steps(g,20)
 }
 assert.equal(source.gone,s.day)
 assert.equal(ids.slice(0,3).filter(id=>g.archive.people[id].p.bag.fiber>0).length,1)
})
test("cooperative hits share one enemy, one reward and split credit",()=>{
 const g=room(2),s=g.game.s
 const u={...pos(60,90),id:"mob_0_0",hp:24,max:24,path:[],lane:"patrol",hitAt:0,focus:"",slow:0,wave:false,credit:[],hurt:0,investigate:0,noise:pos(60,90)}
 s.units=[u]
 for(let i=0;i<2;i++){
  stage(g,i,60+i*.25,91.25)
  send(g,i,{type:"hold",tool:"bat"})
  send(g,i,{type:"swing"})
 }
 assert.equal(s.units.length,0)
 assert.equal(s.house,3)
 assert.equal(ids.slice(0,2).reduce((n,id)=>n+g.archive.people[id].p.gold,0),7)
 const ack=g.archive.people[ids[1]].ack
 g.receive(ids[1],{type:"action",seq:ack,action:{type:"swing"}})
 assert.equal(s.house,3)
 assert.equal(ids.slice(0,2).reduce((n,id)=>n+g.archive.people[id].p.gold,0),7)
})
test("sleep requires connected votes, empty pause, owner offline, archive replay dedups",()=>{
 let g=room(4)
 const s=g.game.s,bed=get(s,"bed")
 s.time=day+1
 for(let i=0;i<4;i++)stage(g,i,bed.x+1.25,bed.z,1)
 send(g,0,{type:"sleep"});send(g,1,{type:"sleep"});send(g,2,{type:"sleep"})
 g.disconnect(ids[3])
 assert.equal(s.day,2)
 g.disconnect(ids[0])
 const time=s.tick
 steps(g,20);assert.equal(s.tick,time+20)
 g.disconnect(ids[1]);g.disconnect(ids[2])
 const final=s.tick
 steps(g,40);assert.equal(s.tick,final)
 const saved=g.snapshot(),ack=saved.people[ids[1]].ack
 g=new SharedGame(readArchive(saved))
 g.connect(ids[1],"Returning","builder")
 const receipt=g.receive(ids[1],{type:"action",seq:ack,action:{type:"sleep"}})
 assert.ok("seq" in receipt)
 assert.equal(receipt.seq,ack)
 assert.equal(g.game.s.day,2)
})
test("approved one wave scaling, invited members can act, explicit copy",()=>{
 const solo=fresh("normal");solo.p.gold=52;solo.house=17
 const g=new SharedGame(createArchive(world,ids[0],solo))
 assert.equal(solo.id,"normal");assert.equal(solo.p.gold,52)
 g.connect(ids[0],"Owner","owner");g.connect(ids[1],"Friend","helper")
 const s=g.game.s;stage(g,1,-8.5,3.5)
 const before=get(s,"window").hp
 send(g,1,{type:"smash"});assert(get(s,"window").hp<before)
 stage(g,1,-8.75,-5.5,1);send(g,1,{type:"carry",id:"shelf"});assert.equal(g.archive.people[ids[1]].carry,"shelf")
 send(g,1,{type:"cancel"});assert.equal(g.archive.people[ids[1]].carry,"")
 s.day=3;s.time=day-1;g.step(1000)
 assert.equal(s.wave,B.clock.waveLimit*T)
 assert.equal(s.reserve+s.units.filter(u=>u.wave).length,Math.round(waveSize(3)*(1+B.waves.additionalFractionPerExtraPlayer)))
 assert.equal(g.view(ids[0]).state.p.gold,52);assert.equal(g.view(ids[1]).state.p.gold,0)
})
test("sneaking state can round trip without radius integer truncation",()=>{
 const g=room(1);stage(g,0,50,90)
 g.game.s.tick=5
 g.receive(ids[0],{type:"input",number:1,input:{x:1,z:0,pressure:.25}},1000)
 g.step(1000)
 assert.equal(g.game.s.radius,.5)
 assert.equal(readArchive(g.snapshot()).state.radius,.5)
})
test("sleep vote is invalidated if the voter leaves bed or loses consciousness",()=>{
 const g=room(2),s=g.game.s,bed=get(s,"bed")
 s.time=day+1
 stage(g,0,bed.x+1.25,bed.z,1);stage(g,1,bed.x+1.25,bed.z,1)
 send(g,0,{type:"sleep"});stage(g,0,50,90);send(g,1,{type:"sleep"})
 assert.equal(s.day,1)
 stage(g,0,bed.x+1.25,bed.z,1);send(g,0,{type:"sleep"});assert.equal(s.day,2)
})
test("shared wardrobe cannot change during a wave even if previously paused",()=>{
 const g=room(2),s=g.game.s
 send(g,0,{type:"pause"});assert.equal(g.archive.people[ids[0]].paused,true)
 const look={...g.archive.people[ids[0]].p.look,top:1}
 s.wave=100
 const before={...g.archive.people[ids[0]].p.look}
 assert.equal(send(g,0,{type:"equip",look}).accepted,false)
 assert.deepEqual(g.archive.people[ids[0]].p.look,before)
 steps(g,1);assert.equal(g.archive.people[ids[0]].paused,false)
})

test("all four distinct safe spawns can navigate the established stair route",()=>{
 const g=new SharedGame(createArchive(world,ids[0]))
 for(let i=0;i<4;i++)g.connect(ids[i],"Player "+i,i===0?"owner":"builder")
 const positions=ids.slice(0,4).map(id=>g.archive.people[id].p)
 for(let i=0;i<positions.length;i++)for(let j=i+1;j<positions.length;j++)assert(dist(positions[i],positions[j])>=.85)
 for(const p of positions)assert.equal(p.f,0)
 for(let i=0;i<4;i++)send(g,i,{type:"use",id:"stairs-down"})
 steps(g,500)
 for(const p of positions)assert.equal(p.f,1)
 for(let i=0;i<4;i++)send(g,i,{type:"use",id:"stairs-up"})
 steps(g,500)
 for(const p of positions)assert.equal(p.f,0)
})
test("a newly placed obstacle stops an existing shared click-to-walk route",()=>{
 const g=room(2),s=g.game.s
 stage(g,0,60,90)
 send(g,0,{type:"walk",to:pos(65,90)})
 assert(g.archive.people[ids[0]].p.path.length>0)
 s.items.push({...get(s,"table"),id:"fixture_new",x:62,z:90,w:1.5,d:2,rot:0,f:0})
 steps(g,120)
 assert(g.archive.people[ids[0]].p.x<62)
 assert.equal(g.archive.people[ids[0]].p.path.length,0)
})

test("shared death pauses only the defeated player, retains possessions and resumes safely after five seconds",()=>{
 const g=room(2),p=g.archive.people[ids[0]].p,other=g.archive.people[ids[1]].p
 stage(g,0,60,90);p.hp=1;p.gold=18;p.bag.fiber=4;p.xp.crafting=15
 send(g,0,{type:"make",id:"thread"})
 const possessions=structuredClone(p.bag),otherHp=other.hp,baseTick=g.game.s.tick
 assert(g.archive.people[ids[0]].craft>0)
 g.game.hitPlayer()
 assert.equal(p.dead,100);assert.equal(other.hp,otherHp)
 steps(g,99);assert.equal(p.dead,1)
 steps(g,1);assert.equal(p.dead,0);assert.equal(p.hp,100);assert.equal(p.shield,200);assert.equal(p.f,1)
 assert.equal(g.game.s.tick,baseTick+100)
 assert.deepEqual(p.bag,possessions);assert.equal(p.gold,18);assert.equal(p.xp.crafting,15)
 assert.equal(g.archive.people[ids[0]].craft,0);assert.equal(other.hp,otherHp)
})

test("invalid furnish cannot claim common furniture and disconnected carry returns after obstruction clears",()=>{
 let g=room(2),s=g.game.s,shelf=get(s,"shelf")
 const builder=g.archive.people[ids[1]],p=builder.p
 builder.carry="shelf";p.bag.chair=1
 send(g,1,{type:"furnish",id:"chair"})
 assert.equal(g.archive.itemOwners.shelf,undefined)
 stage(g,0,shelf.x,shelf.z,shelf.f)
 g.disconnect(ids[1]);assert.equal(g.archive.people[ids[1]].carry,"shelf")
 const snapshot=g.snapshot();g=new SharedGame(readArchive(snapshot));g.connect(ids[0],"Returning","owner")
 assert.equal(g.archive.people[ids[1]].carry,"shelf")
 stage(g,0,-4,-1.25,1);steps(g,1)
 assert.equal(g.archive.people[ids[1]].carry,"")
 assert.equal(get(g.game.s,"shelf").on,true)
 assert.ok(!g.view(ids[0]).state.roomCarried?.includes("shelf"))
})
test("shared mat is attributed to its actual deployer",()=>{
 const g=room(2),p=g.archive.people[ids[1]].p
 stage(g,1,approach.x,approach.z);p.bag.slow_mat=1
 send(g,1,{type:"mat"})
 const mat=g.game.s.items.find(i=>i.kind==="slow_mat")!
 assert(mat);assert.equal(g.archive.itemOwners[mat.id],ids[1]);assert.equal(p.bag.slow_mat,0)
})
test("prototype object keys cannot poison shared hotbars, quest grants or persistent archives",()=>{
 const g=room(2),member=g.archive.people[ids[1]],before=structuredClone(member.p.xp)
 assert.equal(g.receive(ids[1],{type:"action",seq:1,actor:ids[0],action:{type:"hold",tool:"axe"}}).accepted,false)
 assert.equal(g.archive.people[ids[0]].p.held,undefined)
 assert.equal(member.ack,0)
 for(const key of ["toString","constructor","__proto__"]){
  send(g,1,{type:"bind",key,slot:0})
  send(g,1,{type:"journal-view",page:"inspect",key})
  assert.equal(g.archive.people[ids[1]].work.quick[0],"bat")
  assert.deepEqual(g.archive.people[ids[1]].p.xp,before)
  assert.doesNotThrow(()=>readArchive(g.snapshot()))
 }
 send(g,1,{type:"hold",tool:"axe"})
 assert.equal(g.archive.people[ids[1]].p.held,"axe")
})

test("independent quest caches award both teammates for their own room and hallway visits exactly once",()=>{
 const g=room(2)
 stage(g,0,-4,-1.25,1);stage(g,1,-3,-1.25,1);steps(g,20)
 stage(g,0,3,-2,1);stage(g,1,4,-2,1);steps(g,22)
 stage(g,0,-6,3,1);stage(g,1,-5,3,1);steps(g,22)
 for(const id of ids.slice(0,2)){
  assert.equal(g.archive.people[id].p.xp.done_welcome,1)
  assert.equal(g.archive.people[id].p.xp.survivor,10)
 }
 steps(g,100)
 for(const id of ids.slice(0,2))assert.equal(g.archive.people[id].p.xp.survivor,10)
})
test("durable key detects personal rewards, craft completion and clock phase without per-frame movement churn",()=>{
 const g=room(2),p=g.archive.people[ids[1]].p
 const key=g.durableKey();p.x+=.1;assert.equal(g.durableKey(),key)
 p.gold++;assert.notEqual(g.durableKey(),key)
 const next=g.durableKey();g.game.s.time=day;assert.notEqual(g.durableKey(),next)
})

test("shared discovery and fast travel are personal, danger-locked, and regrowth is shared",()=>{
 const g=room(2),s=g.game.s,resource=get(s,"fiber")
 stage(g,0,0,50);steps(g,1)
 assert(g.archive.people[ids[0]].discovered?.includes("Forest"))
 assert(!g.archive.people[ids[1]].discovered?.includes("Forest"))
 const other={...g.archive.people[ids[1]].p}
 send(g,0,{type:"travel",name:"Home"})
 const position={x:g.archive.people[ids[0]].p.x,z:g.archive.people[ids[0]].p.z}
 assert(dist(position,pos(0,10))<5)
 assert.equal(g.archive.people[ids[1]].p.x,other.x)
 s.wave=20;send(g,0,{type:"travel",name:"Forest"})
 assert.deepEqual({x:g.archive.people[ids[0]].p.x,z:g.archive.people[ids[0]].p.z},position)
 s.wave=0;s.day=4;s.time=cycle-1;resource.gone=1;resource.hp=0
 stage(g,0,60,90);stage(g,1,60,93);steps(g,1)
 assert.equal(s.day,5);assert.equal(resource.gone,-1);assert.equal(g.view(ids[1]).state.items.find(i=>i.id===resource.id)?.gone,-1)
})

test("private radio acquisition, four concurrent players, helper, retransmit and archive recovery",()=>{
 const g=room(4)
 g.connect(ids[3],"Player 3","helper")
 for(let i=0;i<4;i++)stage(g,i,-4,-1.25)
 const original=ids.slice(0,4).map(id=>structuredClone(g.view(id).state.p.bag))
 for(let i=0;i<4;i++){
   send(g,i,{type:"lesson",key:"radio"})
   for(let n=i+1;n<4;n++)assert.equal(g.view(ids[n]).state.p.xp.quest_radio,undefined)
 }
 steps(g,3)
 for(let i=0;i<4;i++)send(g,i,{type:"lesson",key:"radio"})
 const restored=new SharedGame(readArchive(g.snapshot()))
 for(let i=0;i<4;i++){
   const p=restored.archive.people[ids[i]].p
   assert.equal(p.xp.quest_radio,1)
   assert.equal(p.xp.done_radio,1)
   assert.deepEqual(p.bag,original[i])
 }
})
