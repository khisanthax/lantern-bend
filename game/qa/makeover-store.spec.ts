import test from "node:test"
import assert from "node:assert/strict"
import {DatabaseSync} from "node:sqlite"
import {SharedGame,createArchive} from "../src/room"
import {freshLegacy as fresh,get} from "../src/sim"
import {furnishings} from "../src/furniture"
import {RoomStore,seedDigest} from "../../infrastructure/login/room-store.mjs"
const owner="A".repeat(26),world="W".repeat(26)
test("frozen furnishing head and receipt commit atomically, fail closed and replay once after restart",async()=>{
 const db=new DatabaseSync(":memory:");let failReceipt=false
 const storage={sql:{exec(query:string,...params:any[]){
  if(failReceipt&&query.startsWith("INSERT INTO room_receipts"))throw Error("Injected receipt failure")
  const stmt=db.prepare(query),result=stmt.columns().length?stmt.all(...params):(stmt.run(...params),[])
  return {toArray:()=>result}
 }},transactionSync<T>(work:()=>T){db.exec("BEGIN");try{const result=work();db.exec("COMMIT");return result}catch(error){db.exec("ROLLBACK");throw error}}}
 const store=new RoomStore(storage),g=new SharedGame(createArchive(world,owner,fresh("normal",world,owner)))
 g.connect(owner,"Owner","owner");Object.assign(g.archive.people[owner].p,{x:-3,z:1,f:1})
 let snapshot=g.snapshot();snapshot.revision=1;await store.commit(snapshot,0,undefined,await seedDigest());g.markSaved(1)
 assert.equal(g.receive(owner,{type:"action",seq:1,action:{type:"makeover-request"}},1000).accepted,true)
 snapshot=g.snapshot();snapshot.revision=2;await store.commit(snapshot,1,{person:owner,seq:1,accepted:true});g.markSaved(2)
 const command={type:"action",seq:2,action:{type:"free-furnish",id:furnishings.find(f=>f.kind.includes("rug"))!.id}}
 assert.equal(g.receive(owner,command,1001).accepted,true);const item=g.archive.people[owner].carry
 snapshot=g.snapshot();snapshot.revision=3;failReceipt=true
 await assert.rejects(()=>store.commit(snapshot,2,{person:owner,seq:2,accepted:true}),/Injected/)
 let saved=(await store.load())!;assert.equal(saved.revision,2);assert.equal(saved.people[owner].ack,1);assert.equal(saved.state.items.some(i=>i.id===item),false)
 failReceipt=false;await store.commit(snapshot,2,{person:owner,seq:2,accepted:true});g.markSaved(3)
 const receipt=g.receive(owner,{type:"action",seq:3,action:{type:"place",to:{x:-3,z:2},rot:0}},1002)
 assert.equal(receipt.accepted,true);assert.equal(g.archive.people[owner].carry,"")
 snapshot=g.snapshot();snapshot.revision=4;await store.commit(snapshot,3,{person:owner,seq:3,accepted:receipt.accepted});saved=(await store.load())!
 const recovered=new SharedGame(saved);recovered.connect(owner,"Owner","owner")
 assert.equal(recovered.game.makeover,false);assert.equal(get(recovered.game.s,item).on,true)
 assert.equal(recovered.receive(owner,command,2000).accepted,true)
 assert.equal(recovered.game.s.items.filter(i=>i.id===item).length,1);assert.equal(recovered.archive.people[owner].carry,"")
 db.close()
})
