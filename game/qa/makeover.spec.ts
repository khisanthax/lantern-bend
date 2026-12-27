import test from "node:test"
import assert from "node:assert/strict"
import {SharedGame,createArchive,readArchive,type RoomAction} from "../src/room"
import {Game,freshLegacy as fresh,get,validate,type Action} from "../src/sim"
import {furnishings} from "../src/furniture"
import {kit,catalog} from "../src/workshop"
import {B,T} from "../src/content"
const ids=["A","B","C","D"].map(c=>c.repeat(26)),world="W".repeat(26)
const now=100000
function room(n=2){
 const g=new SharedGame(createArchive(world,ids[0],fresh("normal",world,ids[0])))
 for(let i=0;i<n;i++){g.connect(ids[i],"Player "+i,i?"builder":"owner");Object.assign(g.archive.people[ids[i]].p,{x:-3+i*2,z:1,f:1,path:[],intent:""})}
 return g
}
function send(g:SharedGame,i:number,a:RoomAction,at=now){return g.receive(ids[i],{type:"action",seq:g.archive.people[ids[i]].ack+1,action:a},at)}
function active(g:SharedGame){
 assert.equal(send(g,0,{type:"makeover-request"}).accepted,true)
 const ballot=g.view(ids[0]).makeover!.ballot
 for(let i=1;i<g.online.size;i++)assert.equal(send(g,i,{type:"makeover-vote",ballot,approve:true}).accepted,true)
 assert.equal(g.view(ids[0]).makeover!.phase,"active")
 return ballot
}
function economy(g:SharedGame){const s=g.game.s;return structuredClone({tick:s.tick,time:s.time,day:s.day,seed:s.seed,units:s.units,items:s.items,house:s.house,paid:s.paid,storage:s.storage,work:kit(s),people:Object.fromEntries(Object.entries(g.archive.people).map(([id,m])=>[id,{craft:m.craft,order:m.order,bag:m.p.bag,hp:m.p.hp,energy:m.p.energy,food:m.p.food,water:m.p.water,cool:m.p.cool,shield:m.p.shield,gold:m.p.gold}]))})}
test("makeover requires every connected approval, rejects stale ballots and expires at 30 seconds",()=>{
 const g=room(3)
 assert.equal(send(g,1,{type:"makeover-request"}).accepted,true)
 const vote=g.view(ids[0]).makeover!;assert.equal(vote.remaining,30);assert.deepEqual(vote.approved,[ids[1]])
 assert.equal(send(g,0,{type:"makeover-vote",ballot:"stale",approve:true}).accepted,false)
 assert.equal(send(g,0,{type:"makeover-vote",ballot:vote.ballot,approve:true}).accepted,true)
 assert.equal(g.view(ids[0]).makeover!.phase,"voting")
 assert.equal(send(g,2,{type:"makeover-vote",ballot:vote.ballot,approve:true},now+30000).accepted,false)
 assert.equal(g.view(ids[0]).makeover!.phase,"idle")
})
test("negative vote cancels, request rate limit prevents nuisance renewal, requester counts once",()=>{
 const g=room();send(g,0,{type:"makeover-request"});const ballot=g.view(ids[0]).makeover!.ballot
 send(g,0,{type:"makeover-vote",ballot,approve:true});assert.equal(g.view(ids[0]).makeover!.phase,"voting")
 send(g,1,{type:"makeover-vote",ballot,approve:false});assert.equal(g.view(ids[0]).makeover!.phase,"idle")
 assert.equal(send(g,1,{type:"makeover-request"},now+1).accepted,false)
 assert.equal(send(g,1,{type:"makeover-request"},now+30001).accepted,true)
})
test("entry rejects outside, death, jumping, stairs, carrying and active threats; safety is rechecked at vote",()=>{
 for(const mutation of [(g:SharedGame)=>g.archive.people[ids[1]].p.x=30,(g:SharedGame)=>g.archive.people[ids[1]].p.dead=10,(g:SharedGame)=>g.archive.people[ids[1]].p.jump={age:1,from:0,launches:1},(g:SharedGame)=>g.archive.people[ids[1]].p.stair={progress:.5,direction:0},(g:SharedGame)=>g.archive.people[ids[1]].carry="shelf",(g:SharedGame)=>g.game.s.wave=1]){
  const g=room();mutation(g);assert.equal(send(g,0,{type:"makeover-request"}).accepted,false)
 }
 const g=room();send(g,0,{type:"makeover-request"});const ballot=g.view(ids[0]).makeover!.ballot
 g.archive.people[ids[1]].p.x=30;assert.equal(send(g,1,{type:"makeover-vote",ballot,approve:true}).accepted,false);assert.equal(g.view(ids[0]).makeover!.phase,"idle")
})
test("active mode freezes all simulation and existing crafting while multiple players move without sprint gain",()=>{
 const g=room();g.game.s.craft=50;g.archive.people[ids[0]].craft=50
 g.game.s.units.push({id:"distant",x:60,z:60,hp:100,max:100,path:[{x:61,z:60}],lane:"patrol",hitAt:0,focus:"patrol",slow:3,wave:false,credit:[],hurt:4,investigate:50,noise:{x:65,z:60}})
 active(g)
 const before=economy(g),positions=ids.slice(0,2).map(id=>g.archive.people[id].p.x)
 for(let n=0;n<10;n++){
  for(let i=0;i<2;i++)g.receive(ids[i],{type:"input",number:n,input:{x:1,z:0,sprint:true}},now+n*50)
  g.step(now+n*50)
 }
 assert.deepEqual(economy(g),before)
 for(let i=0;i<2;i++)assert.ok(g.archive.people[ids[i]].p.x>positions[i])
 for(const a of [{type:"eat"},{type:"drink"},{type:"sleep"},{type:"make",id:"tea"},{type:"transfer",key:"berry",take:true},{type:"swing"},{type:"jump"},{type:"pause"},{type:"resume"},{type:"furniture-damage",id:"shelf"},{type:"furniture-repair",id:"shelf"}] as Action[])assert.equal(send(g,1,a).accepted,false,a.type)
 assert.deepEqual(economy(g),before)
})
test("any member resumes through a frozen three-second countdown, without retained input",()=>{
 const g=room(),ballot=active(g),before=g.game.s.tick
 assert.equal(send(g,1,{type:"makeover-resume",ballot},now+100).accepted,true)
 assert.equal(g.view(ids[0]).makeover!.remaining,3)
 assert.equal(send(g,0,{type:"free-furnish",id:furnishings[0].id},now+200).accepted,false)
 const x=g.archive.people[ids[0]].p.x
 g.receive(ids[0],{type:"input",number:1,input:{x:1,z:0}},now+2500)
 g.step(now+3099);assert.equal(g.game.s.tick,before);assert.equal(g.archive.people[ids[0]].p.x,x)
 g.step(now+3100);assert.equal(g.game.s.tick,before+1);assert.equal(g.archive.people[ids[0]].p.x,x)
 assert.equal(g.view(ids[0]).makeover!.phase,"idle")
})
test("commands are exactly-once and free furnishing persists without saving a frozen authority",()=>{
 const g=room();active(g)
 const seq=g.archive.people[ids[0]].ack+1,command={type:"action",seq,action:{type:"free-furnish",id:furnishings.find(f=>f.kind.includes("rug"))!.id}}
 assert.equal(g.receive(ids[0],command,now).accepted,true)
 const item=g.archive.people[ids[0]].carry;assert.ok(item)
 assert.equal(g.receive(ids[0],command,now).accepted,true);assert.equal(g.game.s.items.filter(i=>i.id===item).length,1)
 assert.equal(send(g,1,{type:"carry",id:item}).accepted,false)
 const p=g.archive.people[ids[0]].p
 send(g,0,{type:"place",to:{x:p.x,z:p.z+1},rot:0})
 assert.equal(g.archive.people[ids[0]].carry,"");assert.equal(get(g.game.s,item).on,true)
 const ballot=g.view(ids[0]).makeover!.ballot,saved=g.snapshot()
 assert.equal("makeover" in saved,false);assert.equal(saved.state.paused,false)
 const restarted=new SharedGame(readArchive(saved));restarted.connect(ids[0],"Player 0","owner")
 assert.equal(restarted.view(ids[0]).makeover!.phase,"idle");assert.equal(get(restarted.game.s,item).on,true)
 assert.equal(send(restarted,0,{type:"makeover-resume",ballot}).accepted,false)
})
test("connection replacement, joining and disconnect cancel consent or trigger frozen resume",()=>{
 const voting=room();send(voting,0,{type:"makeover-request"});voting.connect(ids[0],"Replacement","owner");assert.equal(voting.view(ids[0]).makeover!.phase,"idle")
 const g=room();active(g);const tick=g.game.s.tick;g.disconnect(ids[1]);assert.equal(g.view(ids[0]).makeover!.phase,"resuming");assert.equal(g.game.s.tick,tick)
 const h=room();active(h);h.connect(ids[2],"New member","builder");assert.equal(h.view(ids[0]).makeover!.phase,"resuming")
})
test("personal mode shares frozen movement and command guards, with compatible saved state",()=>{
 const s=fresh("normal"),g=new Game(s);Object.assign(s.p,{x:-3,z:1,f:1});s.craft=40
 assert.equal(g.beginMakeover(),true)
 const before={tick:s.tick,craft:s.craft,food:s.p.food,water:s.p.water,energy:s.p.energy,gold:s.p.gold,seed:s.seed},x=s.p.x
 for(let n=0;n<5;n++)g.tick({x:1,z:0,sprint:true})
 g.command({type:"cancel"});g.command({type:"sleep"});g.command({type:"resume"})
 assert.deepEqual({tick:s.tick,craft:s.craft,food:s.p.food,water:s.p.water,energy:s.p.energy,gold:s.p.gold,seed:s.seed},before);assert.ok(s.p.x>x)
 assert.equal(new Game(validate(structuredClone(s),"normal")).makeover,false)
 g.endMakeover();g.tick();assert.equal(s.tick,before.tick+1);assert.equal(s.craft,39)
})

test("frozen navigation reaches both floors and preserves food, stamina and world clock",()=>{
 const g=room(1),ballot=active(g);const p=g.archive.people[ids[0]].p,xp=structuredClone(p.xp),before={tick:g.game.s.tick,food:p.food,water:p.water,energy:p.energy,gold:p.gold}
 assert.equal(send(g,0,{type:"use",id:"stairs-up"}).accepted,true)
 for(let n=0;n<500&&p.f!==0;n++)g.step(now+n*50)
 assert.equal(p.f,0)
 assert.deepEqual({tick:g.game.s.tick,food:p.food,water:p.water,energy:p.energy,gold:p.gold},before)
 assert.equal(send(g,0,{type:"use",id:"stairs-down"}).accepted,true)
 for(let n=0;n<500&&Number(p.f)!==1;n++)g.step(now+25000+n*50)
 assert.equal(p.f,1);assert.equal(g.game.s.tick,before.tick)
 assert.deepEqual(p.xp,xp)
 send(g,0,{type:"makeover-resume",ballot},now+50000)
 g.step(now+53001);assert.equal(g.game.s.tick,before.tick+1)
 assert.equal(p.xp.quest_stairs,xp.quest_stairs)
 assert.equal(p.xp.quest_upstairs,xp.quest_upstairs)
})
test("frozen walking rejects outdoor targets and cannot cross the property boundary",()=>{
 const g=room(1);active(g);const p=g.archive.people[ids[0]].p
 assert.equal(send(g,0,{type:"walk",to:{x:100,z:100}}).accepted,false)
 Object.assign(p,{f:0,x:0,z:6.8})
 for(let n=0;n<50;n++){g.receive(ids[0],{type:"input",number:n,input:{x:0,z:1}},now+n*50);g.step(now+n*50)}
 assert.ok(p.z<7);assert.equal(g.game.s.tick,0)
})
test("four actors decorate concurrently; a contested furniture item has exactly one carrier",()=>{
 const g=room(4);active(g)
 const furniture=furnishings.find(f=>f.kind.includes("rug"))!,owned:string[]=[]
 for(let i=0;i<4;i++){
  send(g,i,{type:"free-furnish",id:furniture.id});owned.push(g.archive.people[ids[i]].carry)
  const p=g.archive.people[ids[i]].p;send(g,i,{type:"place",to:{x:p.x,z:p.z+1},rot:0})
  assert.equal(g.archive.people[ids[i]].carry,"")
 }
 assert.equal(new Set(owned).size,4)
 for(let i=0;i<4;i++){assert.equal(g.archive.itemOwners[owned[i]],ids[i]);assert.equal(get(g.game.s,owned[i]).on,true)}
 const target=owned[0];Object.assign(g.archive.people[ids[1]].p,{x:-2.8,z:1})
 send(g,0,{type:"carry",id:target});assert.equal(g.archive.people[ids[0]].carry,target)
 assert.equal(send(g,1,{type:"carry",id:target}).accepted,false)
 assert.equal(Object.values(g.archive.people).filter(m=>m.carry===target).length,1)
 assert.doesNotThrow(()=>readArchive(g.snapshot()))
})
test("canceling consent leaves normal movement and existing personal pause untouched",()=>{
 const g=room();send(g,0,{type:"makeover-request"});const ballot=g.view(ids[0]).makeover!.ballot
 const p=g.archive.people[ids[1]].p;p.path=[{x:1,z:2}];p.intent="stairs-up";g.archive.people[ids[1]].paused=true
 send(g,0,{type:"makeover-vote",ballot,approve:false})
 assert.deepEqual(p.path,[{x:1,z:2}]);assert.equal(p.intent,"stairs-up");assert.equal(g.archive.people[ids[1]].paused,true)
})
test("revoked actor cannot resume or decorate, and view approval arrays do not mutate authority",()=>{
 const g=room();const ballot=active(g),v=g.view(ids[0]);v.makeover!.approved.length=0
 assert.equal(g.view(ids[0]).makeover!.approved.length,2)
 g.disconnect(ids[1]);assert.equal(send(g,1,{type:"makeover-resume",ballot}).accepted,false)
 assert.equal(send(g,1,{type:"free-furnish",id:furnishings[0].id}).accepted,false)
})


test("a prepaid real recipe remains frozen and settles exactly once after resume",()=>{
 const g=room(1),p=g.archive.people[ids[0]].p,recipe=catalog.find(r=>r.level===0&&!r.opens)!
 Object.assign(p.bag,recipe.inputs);p.xp[recipe.skill]=B.skills.cumulativeXp[recipe.minRank]
 const previous=p.bag[recipe.output]||0
 send(g,0,{type:"make",id:recipe.output})
 assert.equal(g.archive.people[ids[0]].craft,recipe.seconds*T)
 const ballot=active(g),before=structuredClone({bag:p.bag,work:kit(g.game.s),storage:g.game.s.storage,craft:g.archive.people[ids[0]].craft})
 for(let n=0;n<recipe.seconds*T+10;n++)g.step(now+n*50)
 assert.deepEqual({bag:p.bag,work:kit(g.game.s),storage:g.game.s.storage,craft:g.archive.people[ids[0]].craft},before)
 send(g,0,{type:"makeover-resume",ballot},now+100000)
 for(let n=0;n<recipe.seconds*T;n++)g.step(now+103000+n*50)
 assert.equal(g.archive.people[ids[0]].craft,0);assert.equal(p.bag[recipe.output],previous+recipe.quantity)
 g.step(now+200000);assert.equal(p.bag[recipe.output],previous+recipe.quantity)
})
test("distant engaged enemies and nearby wanderers both prevent freezing",()=>{
 for(const [x,focus] of [[60,"player:"+ids[0]],[0,"patrol"]] as const){
  const g=room();g.game.s.units.push({id:"threat",x,z:1,hp:100,max:100,path:[],lane:"patrol",hitAt:0,focus,slow:0,wave:false,credit:[],hurt:0,investigate:0,noise:{x,z:1}})
  assert.equal(send(g,0,{type:"makeover-request"}).accepted,false)
 }
})

test("moving a bookcase during Makeover Time cannot bank journal progress for resume",()=>{
 const g=room(1),actor=g.archive.people[ids[0]]
 const shelf=get(g.game.s,"shelf")
 assert(shelf?.on)
 Object.assign(actor.p,{x:shelf.x,z:shelf.z+1.25,f:shelf.f})
 const ballot=active(g),before=structuredClone(actor.p.xp),coins=actor.p.gold
 send(g,0,{type:"carry",id:shelf.id})
 assert.equal(g.archive.people[ids[0]].carry,shelf.id)
 send(g,0,{type:"place",to:{x:shelf.x,z:shelf.z},rot:shelf.rot})
 assert.equal(g.archive.people[ids[0]].carry,"")
 assert.deepEqual(actor.p.xp,before)
 send(g,0,{type:"makeover-resume",ballot})
 g.step(now+3001)
 assert.equal(g.archive.people[ids[0]].p.xp.quest_carry,before.quest_carry)
 assert.equal(g.archive.people[ids[0]].p.xp.quest_place,before.quest_place)
 assert.equal(g.archive.people[ids[0]].p.gold,coins)
 send(g,0,{type:"carry",id:shelf.id},now+3060)
 assert.equal(g.archive.people[ids[0]].p.xp.quest_carry,1)
})
