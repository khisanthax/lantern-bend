import { SharedRoom } from "../../infrastructure/login/room.mjs"
import test from "node:test"
import assert from "node:assert/strict"
import { DatabaseSync } from "node:sqlite"
import { SharedGame, createArchive, readArchive } from "../src/room"
import { compactView, diffView, applyRoomDelta } from "../src/room-wire"
import { RoomStore, seedDigest } from "../../infrastructure/login/room-store.mjs"
import { worldResetEpoch, sharedWire } from "../src/world-reset"
function sqlite(){
 const db=new DatabaseSync(":memory:")
 return {sql:{exec(query:string,...args:any[]){
  const s=db.prepare(query),result=s.columns().length?s.all(...args):(s.run(...args),[])
  return {toArray:()=>result}
 }},transactionSync<T>(fn:()=>T){
  db.exec("BEGIN");try{const result=fn();db.exec("COMMIT");return result}catch(e){db.exec("ROLLBACK");throw e}
 },db}
}
const owner="A".repeat(26),friend="B".repeat(26),world="W".repeat(26)
test("durable room head, six rolling revisions, command receipts, restart and isolated restoration",async()=>{
 const local=sqlite(),store=new RoomStore(local)
 const g=new SharedGame(createArchive(world,owner))
 g.connect(owner,"Owner","owner");g.connect(friend,"Friend","helper")
 const seed=await seedDigest(undefined)
 let previous=0
 for(let n=1;n<=8;n++){
  g.step(1000+n*50)
  const snapshot=g.snapshot();snapshot.revision=n
  await store.commit(snapshot,previous,undefined,n===1?seed:undefined)
  previous=n;g.markSaved(n)
 }
 assert.equal((await store.load())!.revision,8)
 assert.equal(await store.backup(2),undefined)
 assert.equal((await store.backup(3))!.revision,3)
 const retry=new RoomStore(local),archive=await retry.load()
 const reloaded=new SharedGame(readArchive(archive))
 reloaded.connect(friend,"Returning","helper")
 reloaded.receive(friend,{type:"action",seq:1,action:{type:"hold",tool:"bat"}})
 const next=reloaded.snapshot();next.revision=9
 await retry.commit(next,8,{person:friend,seq:1,accepted:true})
 const journal=local.db.prepare("SELECT revision,body FROM room_receipts WHERE person=?").get(friend)!
 assert.equal(journal.revision,9);assert.deepEqual(JSON.parse(String(journal.body)),[{seq:1,accepted:true}])
 await assert.rejects(()=>retry.commit(next,8),/Concurrent/)
 const isolated=new RoomStore(sqlite())
 await isolated.restoreIsolated(await retry.load(),seed)
 assert.equal((await isolated.load())!.revision,9)
 const recovery=new SharedGame((await isolated.load())!)
 recovery.connect(friend,"Returning","helper")
 assert.deepEqual(recovery.receive(friend,{type:"action",seq:1,action:{type:"hold",tool:"bat"}}),{seq:1,accepted:true})
 await assert.rejects(async()=>retry.restoreIsolated(await retry.load(),seed),/empty/)
 const checkpoint=structuredClone(next);checkpoint.revision=10
 await retry.commit(checkpoint,9)
 local.db.prepare("UPDATE room_head SET checksum='corrupt'").run()
 await assert.rejects(()=>retry.load(),/checksum/)
 assert.equal((await retry.backup(10))!.revision,10)
})
test("wire deletion and incremental updates preserve exact player projection",()=>{
 const g=new SharedGame(createArchive(world,owner));g.connect(owner,"Owner","owner");g.connect(friend,"Friend","helper")
 const from=compactView(g.view(owner));from.state.p.stair={direction:1,progress:.5}
 const to=compactView(g.view(owner));to.state.p.stair=undefined
 to.state.p.gold=13;to.state.items=to.state.items.slice(1)
 to.state.items[0].rot=(to.state.items[0].rot+1)%4
 to.state.items.push({...to.state.items[0],id:"fixture_new"})
 const wire=JSON.parse(JSON.stringify(diffView(from,to)))
 const original=structuredClone(from.state)
 for(const [part,key] of [["fields","id"],["fields","p"],["player","id"]]){
   for(const remove of [false,true]){
     const wrong=structuredClone(wire)
     if(remove)wrong[part].remove.push(key)
     else wrong[part].set[key]="another"
     assert.equal(applyRoomDelta(from.state,wrong),false)
     assert.deepEqual(from.state,original)
   }
 }
 assert.equal(applyRoomDelta(from.state,wire),true)
 assert.equal(from.state.p.stair,undefined);assert.equal(from.state.p.gold,13)
 assert.deepEqual(from.state.items,to.state.items)
})
test("owner-authorized room reset wipes earlier head, revisions and receipts exactly once",async()=>{
 const local=sqlite(),store=new RoomStore(local),seed=await seedDigest(undefined)
 const a=createArchive(world,owner);a.revision=1;a.state.p.gold=900
 await store.commit(a,0,undefined,seed)
 const g=new SharedGame(a);g.connect(owner,"Owner","owner")
 g.receive(owner,{type:"action",seq:1,action:{type:"hold",tool:"bat"}})
 const next=g.snapshot();next.revision=2
 await store.commit(next,1,{person:owner,seq:1,accepted:true})
 const clean=createArchive(world,friend)
 assert.equal(await store.reset(clean,seed,worldResetEpoch),true)
 const current=await store.load()
 assert.equal(current!.owner,friend)
 assert.equal(current!.revision,3)
 assert.equal(current!.state.p.gold,createArchive(world,friend).state.p.gold)
 assert.equal(await store.backup(1),undefined)
 assert.equal(await store.backup(2),undefined)
 assert.equal(local.db.prepare("SELECT count(*) AS n FROM room_receipts").get()!.n,0)
 current!.revision++;current!.state.p.gold=47
 await store.commit(current!,3)
 assert.equal(await new RoomStore(local).reset(createArchive(world,friend),seed,worldResetEpoch),false)
 assert.equal((await store.load())!.state.p.gold,47)
})

test("stale messages and delayed closes cannot remove the replacement or another member",async()=>{
 const storage=sqlite()
 const room=new SharedRoom({storage},{LB_SHARED_MODE:"enabled"})
 const game=room.game=new SharedGame(createArchive(world,owner))
 const info={id:owner,world,wire:sharedWire}
 const codes:number[]=[]
 const stale={deserializeAttachment:()=>info,close:(code:number)=>codes.push(code)}
 for(const id of [owner,friend]){
  game.connect(id,id,id===owner?"owner":"helper")
  room.sockets.set(id,{info:{...info,id},ws:{close:()=>assert.fail("live socket closed")}})
 }
 await room.webSocketMessage(stale,"{}")
 assert.deepEqual(codes,[4009])
 await room.webSocketClose(stale,1000,"")
 assert.equal(room.sockets.size,2)
 assert.equal(game.online.size,2)
 storage.db.close()
})

test("transient directory failure requests reconnect while revoked membership is fatal",async()=>{
 for(const status of [503,403]){
  const storage=sqlite()
  const directory={fetch:async()=>new Response(null,{status})}
  const room=new SharedRoom({storage},{LB_SHARED_MODE:"enabled",PLAYERS:{get:()=>directory,idFromName:()=>1}})
  const game=room.game=new SharedGame(createArchive(world,owner))
  game.connect(owner,"Owner","owner")
  const codes:number[]=[]
  room.sockets.set(owner,{info:{id:owner,world},ws:{close:(code:number)=>codes.push(code)}})
  room.persist=async()=>{}
  assert.equal(await room.check(owner),false)
  assert.deepEqual(codes,[status===503?1012:4003])
  if(status===403)assert.equal(room.sockets.size,0)
  storage.db.close()
 }
})
