import test from "node:test"
import assert from "node:assert/strict"
import { fresh, freshLegacy, Game, validate, restriction } from "../src/sim"
import { movement } from "../src/controls"
import { RoomClient } from "../src/room-client"
import { roomMessage, createArchive, readArchive, SharedGame } from "../src/room"
import { upstairsResidents } from "../src/upstairs"
import { obstacles, route, valid } from "../src/nav"
import { insideHouse, landingOn } from "../src/house"
import { dist } from "../src/content"

test("new worlds begin safely on the first floor and old saves retain their position",()=>{
 const s=fresh("normal")
 assert.equal(s.p.f,0)
 assert.ok(insideHouse(s,s.p)&&valid(0,s.p,obstacles(s,0)))
 assert.ok(route(0,s.p,landingOn(s,0),obstacles(s,0),.26))
 const old=freshLegacy("normal")
 assert.equal(validate(JSON.parse(JSON.stringify(old)),"normal").p.f,1)
 assert.equal(fresh("practice").p.f,1)
})

test("three passive upstairs residents do not enter hostile simulation or change saves",()=>{
 for(const s of [fresh("normal"),freshLegacy("normal")]){
  const residents=upstairsResidents(s)
  assert.equal(residents.length,3)
  assert.equal(new Set(residents.map(r=>r.id)).size,3)
  const boxes=obstacles(s,1)
  for(const r of residents){
   assert.equal(r.f,1)
   assert.ok(valid(1,r,boxes)&&route(1,r,landingOn(s,1),boxes,.26))
  }
  Object.assign(s.p,residents[0],{id:s.p.id})
  const g=new Game(s), hp=s.p.hp, reason=restriction(s)
  const prior=JSON.stringify(residents)
  for(let n=0;n<200;n++)g.tick()
  assert.equal(s.p.hp,hp)
  assert.equal(s.units.length,0)
  assert.equal(restriction(s),reason)
  assert.equal(JSON.stringify(upstairsResidents(validate(JSON.parse(JSON.stringify(s)),"normal"))),prior)
 }
 assert.equal(upstairsResidents(fresh("practice")).length,0)
})

test("four new shared members start downstairs and reconnect without changing position",()=>{
 const ids=["A","B","C","D"].map(c=>c.repeat(26))
 const world="W".repeat(26)
 const g=new SharedGame(createArchive(world,ids[0]))
 for(const [index,id] of ids.entries())g.connect(id,"Player "+index,index===0?"owner":"builder")
 const players=ids.map(id=>g.view(id).state.p)
 for(const [i,p] of players.entries()){
  assert.equal(p.f,0)
  assert.ok(valid(0,p,obstacles(g.game.s,0)))
  assert.ok(players.slice(0,i).every(q=>dist(p,q)>=.85))
 }
 const before=g.snapshot()
 const reopened=new SharedGame(readArchive(before))
 reopened.connect(ids[0],"Player 0","owner")
 assert.deepEqual(reopened.view(ids[0]).state.p,g.view(ids[0]).state.p)
 assert.equal(upstairsResidents(reopened.view(ids[0]).state).length,3)
})

for(const make of [fresh,freshLegacy])for(const weapon of ["bat","sling"]){
 test(make.name+" "+weapon+" defeats each upstairs target without retaliation, payouts or respawns",()=>{
  const s=make("normal"),g=new Game(s),p=s.p
  const {house,paid,wave}=s, {gold,hp}=p
  p.bag[weapon]=1
  g.command({type:"gear",key:weapon})
  for(const target of upstairsResidents(s)){
    Object.assign(p,{x:target.x,z:target.z,f:1})
    const count=weapon==="bat"?3:2
    for(let j=0;j<count;j++){
      g.command({type:"swing"})
      const remaining=Math.max(0,30-(j+1)*(weapon==="bat"?12:16))
      assert.equal(s.work!.practiceHp![target.index],remaining)
      g.command({type:"swing"})
      assert.equal(s.work!.practiceHp![target.index],remaining)
      for(let t=0;t<26;t++)g.tick()
      assert.equal(p.hp,hp)
    }
    assert.equal(g.events.filter(e=>e.hit?.id===target.id&&e.hit.dead).length,1)
    assert(!upstairsResidents(s).some(r=>r.id===target.id))
  }
  assert.equal(s.house,house);assert.equal(p.gold,gold);assert.equal(s.wave,wave)
  assert.equal(paid.length,0);assert.equal(s.units.length,0)
  assert.equal(upstairsResidents(validate(structuredClone(s),"normal")).length,0)
 })
}

test("four listeners share each practice hit once, including retries and archive restart",()=>{
 const ids=["A","B","C","D"].map(c=>c.repeat(26)),a=createArchive("W".repeat(26),ids[0])
 const room=new SharedGame(a)
 for(const [i,id] of ids.entries())room.connect(id,"Player "+i,i?"builder":"owner")
 const seq=[0,0,0,0]
 for(const target of upstairsResidents(room.game.s)){
   for(let j=0;j<3;j++){
     const who=(target.index+j)%4,id=ids[who]
     Object.assign(a.people[id].p,{x:target.x,z:target.z,f:1})
     const action={type:"action",seq:++seq[who],action:{type:"swing"}}
     assert(room.receive(id,action).accepted)
     assert(room.receive(id,action).accepted)
     for(const member of ids){
       const v=room.view(member)
       assert.equal(v.state.work?.practiceHp?.[target.index],[18,6,0][j])
       assert.equal(v.events.filter(e=>e.hit?.id===target.id&&e.hit.dead===(j===2)).length,1)
       assert(!room.view(member).events.some(e=>e.hit))
       assert.equal(v.state.p.hp,100)
     }
     for(let n=0;n<15;n++)room.step(n*50)
   }
 }
 const restored=new SharedGame(readArchive(room.snapshot()))
 for(const [i,id] of ids.entries()){
   restored.connect(id,"Player "+i,i?"builder":"owner")
   assert.equal(upstairsResidents(restored.view(id).state).length,0)
 }
})

test("diagonal keys travel through the room wire at full pressure at every camera octant",()=>{
 const state=fresh("normal")
 for(let j=0;j<8;j++)for(const x of [-1,1])for(const z of [-1,1]){
   const sent:string[]=[]
   const client=new RoomClient(state.id,state.p.id,()=>{},()=>{})
   Object.assign(client,{state,connected:true,socket:{readyState:WebSocket.OPEN,bufferedAmount:0,send:(value:string)=>sent.push(value)}})
   const input=movement(x,z,j*Math.PI/4)
   client.input(input)
   const message=roomMessage.parse(JSON.parse(sent[0]))
   assert(message.type==="input")
   assert.equal(message.input.pressure,1)
   assert(Math.abs(Math.hypot(message.input.x,message.input.z)-1)<.01)
   assert(Math.abs(message.input.x*input.z-message.input.z*input.x)<.01)
 }
})

test("a rollback snapshot selected on a new guest recovers the room's defeated targets",()=>{
 const owner="A".repeat(26),guest="C".repeat(26)
 const room=new SharedGame(createArchive("B".repeat(26),owner))
 room.connect(owner,"Owner","owner")
 room.game.s.work!.practiceHp=[0,6,18]
 const archive=room.snapshot()
 const member=createArchive(archive.id,guest).people[guest]
 archive.people[guest]=member
 delete archive.state.work!.practiceHp
 const recovered=new SharedGame(readArchive(archive))
 recovered.connect(guest,"New guest","builder")
 recovered.connect(owner,"Owner","owner")
 for(const id of [owner,guest])assert.deepEqual(recovered.view(id).state.work!.practiceHp,[0,6,18])
})
