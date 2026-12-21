import test from "node:test"
import assert from "node:assert/strict"
import {Game,fresh,validate} from "../src/sim"
import {upstairsResidents} from "../src/upstairs"
import {kit} from "../src/workshop"
function climb(g:Game,id:string){
 g.command({type:"use",id})
 for(let n=0;n<1200&&(g.s.p.path.length||g.s.p.intent||g.s.p.stair);n++)g.tick()
}
for(const pickup of [true,false])for(const cleared of [true,false])test("stairs and radio pickup="+pickup+" targets cleared="+cleared,()=>{
 const g=new Game(fresh("normal")),s=g.s
 if(cleared)kit(s).practiceHp=[0,0,0]
 const take=()=>g.command({type:"lesson",key:"radio"})
 if(pickup)take()
 assert.equal(!!s.p.xp.quest_radio,pickup)
 assert.equal(s.p.xp.radio_warned,undefined)
 climb(g,"stairs-down")
 assert.equal(s.p.f,1)
 assert.equal(!!s.p.xp.radio_warned,!pickup)
 take()
 assert.equal(!!s.p.xp.quest_radio,pickup)
 assert.equal(upstairsResidents(s).length,cleared?0:3)
 const next=new Game(validate(JSON.parse(JSON.stringify(s)),"normal"))
 climb(next,"stairs-up")
 assert.equal(next.s.p.f,0)
 assert.equal(!!next.s.p.xp.radio_warned,!pickup)
 assert.equal(!!next.s.p.xp.quest_radio,pickup)
})

import {RoomClient} from "../src/room-client"
import {defer,recommended,record,award} from "../src/journal"
test("camera actions stay bounded during delayed acknowledgements",()=>{
 const room=new RoomClient("world","actor",()=>{},()=>{})
 const queue:{action:{key:string}}[]=[]
 Object.assign(room,{pending:queue,connected:true,state:fresh("normal"),socket:{readyState:WebSocket.OPEN},flushActions:()=>{}})
 for(let i=0;i<1000;i++)for(const key of ["rotate","zoom"] as const)assert(room.action({type:"lesson",key}))
 assert.deepEqual(queue.map(c=>c.action.key),["rotate","zoom"])
})
test("defer one objective without claiming it, then resume",()=>{
 const s=fresh("normal")
 for(const key of ["walk","rotate","zoom","radio","bag","inspect","journal"])record(s,key)
 award(s)
 assert.equal(recommended(s)[0].id,"cupboard")
 defer(s,"cupboard")
 assert.equal(recommended(s)[0].id,"store")
 assert(!s.p.xp.done_cupboard)
 defer(s,"cupboard")
 assert.equal(recommended(s)[0].id,"cupboard")
})
test("practice keeps prior objectives and never starts radio",()=>{
 const s=fresh("practice"),g=new Game(s)
 for(const key of ["rotate","zoom","radio"] as const)g.command({type:"lesson",key})
 g.tick()
 assert(!s.p.xp.radio_contact&&!s.p.xp.quest_rotate&&!s.p.xp.quest_radio)
 assert(!recommended(s).some(q=>q.id==="camera"||q.id==="radio"))
})

import {Radio} from "../src/radio"
for(const [key,message,goal] of [["berry","Three berries","cook"],["scrap","abandoned cars","scrap"],["nails","Make nails","upgrade"]]){
 test("missing "+key+" explains a disabled control only with a personal radio",()=>{
  const s=fresh("normal"),radio=Object.create(Radio.prototype) as Radio
  const read=()=>radio.requirements(s,{[key]:3})
  s.p.bag[key]=0
  s.storage[key]=0
  assert.equal(read(),"")
  s.p.xp.quest_radio=1
  assert.ok(read().includes(message))
  s.p.bag[key]=3
  assert.equal(read(),"")
  s.p.bag[key]=0;s.p.xp["done_"+goal]=1
  assert.equal(read(),"")
 })
}

test("missed radio is heard while still downstairs even when turning back without climbing",()=>{
 const s=fresh("normal"),g=new Game(s),p=s.p
 g.command({type:"use",id:"stairs-down"})
 for(let j=0;j<150&&!p.xp.radio_warned;j++)g.tick()
 assert.equal(p.xp.radio_warned,1)
 assert.equal(p.f,0)
 assert.ok(!p.stair&&!p.xp.done_stairs)
 const distance=Math.hypot(p.x-1,p.z+.55)
 assert.ok(distance>1.3&&distance<=1.6)
 g.command({type:"walk",to:{x:p.x,z:p.z}})
 for(let j=0;j<30;j++)g.tick()
 assert.ok(!p.stair)
 g.command({type:"walk",to:{x:-3,z:1}})
 for(let j=0;j<80;j++)g.tick()
 assert.ok(p.x<0&&!p.stair&&p.xp.radio_warned===1)
})
