import test from "node:test"
import assert from "node:assert/strict"
import { fresh, freshLegacy, Game, validate, restriction } from "../src/sim"
import { createArchive, readArchive, SharedGame } from "../src/room"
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
