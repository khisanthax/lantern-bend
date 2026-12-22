import {test} from "node:test"
import assert from "node:assert/strict"
import {catalog} from "../src/workshop"
import {furnishings} from "../src/furniture"
import {itemArtSlot,itemArtwork,furnitureArtKey} from "../src/item-art"
import materials from "../src/workshop.private.json"
import indexes from "../src/item-art-map.json"
import {SharedGame,createArchive} from "../src/room"
import {fresh} from "../src/sim"

const base=["bathtub","bed","bag2","board","coffee","sofa","dresser","bag1","moon","nightstand","plant","planter","bag0","bag3","cabinet","chest","toilet","stars","wardrobe","sink","rug","desk"]
const withheld=["bolt_launcher","field_rations","push_plate","repulsor","runner_boots","steel_bars","windup_lure","free_bookcase_berry","free_bookcase_fern","free_mirror_moon"]
const all=[...catalog.map(r=>r.output),...Object.keys(materials.Sources),...furnishings.map(i=>i.kind),...base]

test("all 313 source item identities have one unique reviewed slot or an explicit withheld source",()=>{
 assert.equal(all.length,313)
 assert.equal(new Set(all).size,313)
 assert.equal(Object.keys(indexes).length,303)
 assert.equal(new Set(Object.values(indexes)).size,303)
 assert.deepEqual(all.filter(k=>itemArtSlot(k)===undefined).sort(),withheld.sort())
 for(const k of all){
  const slot=itemArtSlot(k)
  if(slot===undefined){assert.equal(itemArtwork(k),"");continue}
  assert(Number.isInteger(slot)&&slot>=0&&slot<313)
  const cell=slot%64
  assert.equal(itemArtwork(k),`<span aria-hidden="true" class="item-art" data-item-art="${k}" style="background-image:url(/opening/item-art-${Math.floor(slot/64)}.webp);background-position:${cell%8*100/7}% ${Math.floor(cell/8)*100/7}%"></span>`)
 }
})

test("existing beanbag identities keep their colors without reclassifying ordinary seats or sinks",()=>{
 for(let i=0;i<4;i++)assert.equal(furnitureArtKey({id:"bag"+i,kind:"seat"}),"bag"+i)
 assert.equal(furnitureArtKey({id:"kitchen-chair",kind:"seat"}),"chair")
 assert.equal(furnitureArtKey({id:"made_18",kind:"seat"}),"chair")
 assert.equal(furnitureArtKey({id:"mh_upper_19",kind:"seat"}),"seat")
 assert.equal(furnitureArtKey({id:"bag0",kind:"sink"}),"sink")
 assert.equal(furnitureArtKey({id:"bath",kind:"sink"}),"sink")
 assert.equal(furnitureArtKey({id:"mh_upper_27",kind:"bathtub"}),"bathtub")
 for(const key of ["constructor","__proto__","radio","seat","door","window"])assert.equal(itemArtwork(key),"")
})

test("room item notices carry only the selected identity to the acting player without persisting it",()=>{
 const owner="A".repeat(26),guest="B".repeat(26),world="W".repeat(26)
 const room=new SharedGame(createArchive(world,owner,fresh("normal",world,owner)))
 room.connect(owner,"Owner","owner");room.connect(guest,"Guest","builder")
 room.receive(owner,{type:"action",seq:1,action:{type:"free-furnish",id:"bed_amber"}})
 const view=room.view(owner)
 const notice=view.events.find(e=>e.text.startsWith("Free ·"))
 assert.deepEqual(notice?.item,{id:view.state.carry,kind:"free_bed_amber"})
 assert.equal(room.view(guest).events.some(e=>e.item?.id===view.state.carry),false)
 assert(!JSON.stringify(room.snapshot()).includes('"item":{"id"'))
})
