import test from "node:test"
import assert from "node:assert/strict"
import {firstLook,look} from "../src/content"
import {restoreAppearance,setAppearance} from "../src/avatar-continuity"
import {fresh} from "../src/sim"
import {createArchive,readArchive} from "../src/room"
import {packWorld,readWorld} from "../src/townSave"

const id="A".repeat(26),world="W".repeat(26)
const styled={...firstLook,face:2,iris:4,eyes:2,brow:2,browTint:7,nose:2,mouth:1,lip:2,spots:0,locks:3,cut:5,details:16}
const legacy=look.pick({accessory:true,skin:true,hair:true,dye:true,top:true,shirt:true,bottom:true,pants:true,shoe:true,feet:true,details:true})
for(const slot of ["normal","practice","shared"] as const){
 test("cosmetic rollback and re-upgrade retain newer edits in "+slot,()=>{
  const state=fresh(slot==="practice"?"practice":"normal",world,id)
  setAppearance(state.p,styled)
  const roundTrip=()=>slot==="shared"?readArchive(JSON.parse(JSON.stringify(createArchive(world,id,state)))).people[id].p:readWorld(JSON.parse(JSON.stringify(packWorld(state))),state.slot).p
  const previous=roundTrip()
  state.p.look=legacy.parse(previous.look)
  const unchanged=roundTrip()
  restoreAppearance(unchanged)
  assert.deepEqual(unchanged.look,styled)
  state.p.look.top=1;state.p.look.shirt=6;state.p.look.hair=1
  const newer=roundTrip()
  restoreAppearance(newer,slot==="practice"?undefined:styled)
  assert.equal(newer.look.top,1);assert.equal(newer.look.shirt,6);assert.equal(newer.look.iris,4)
  assert.equal(newer.look.locks,undefined);assert.equal(newer.look.cut,undefined)
  restoreAppearance(newer)
  assert.equal(newer.look.top,1);assert.equal(newer.look.cut,undefined)
  restoreAppearance(newer,{...styled,iris:1})
  assert.equal(newer.look.iris,1)
 })
}

import {RoomClient} from "../src/room-client"
test("disconnected wardrobe actions never authorize account writes",async()=>{
 const client=new RoomClient(world,id,()=>{},()=>{})
 assert.equal(await client.equip(styled),false)
 const sent:string[]=[]
 Object.assign(client,{state:fresh("normal",world,id),connected:true,socket:{readyState:WebSocket.OPEN,bufferedAmount:0,send:(v:string)=>sent.push(v),close:()=>{}}})
 const result=client.equip(styled)
 assert.equal(JSON.parse(sent[0]).action.type,"equip")
 assert.equal(await client.equip(styled),false)
 client.suspend()
 assert.equal(await result,false)
})
