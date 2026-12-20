import type { State, Player } from "./sim"
import { bounds, dist, near, pos, spawn, type Item, type Box, type Floor,type Point } from "./content"
import { maximum } from "./defense"
import { furnishing } from "./furniture"
import { obstacles, route, valid } from "./nav"
import { contains, floorAreas, floorVoids, flights, endpoint, insideHouse, propertyContains, layoutWalls, newLayout, moonlightItems, legacyDefaults, moduleItems, moduleNames, roomZones,moduleArea,basementWell,validateLayoutItems,validateLayoutPlayer,type ModuleId } from "./house"

export type HouseChoice = "base"|ModuleId
export type HousePreview = {ok:true;state:State;changed:string[]}|{ok:false;reason:string}
const fail=(reason:string):HousePreview=>({ok:false,reason})
const active=(i:Item)=>i.on&&i.gone<0
const overlaps=(a:Box,b:Box)=>!b.terrain&&Math.abs(a.x-b.x)<(a.w+b.w)/2-.001&&Math.abs(a.z-b.z)<(a.d+b.d)/2-.001
function untouched(i:Item,d:Item){
 const hp=maximum(d.kind)>1?maximum(d.kind):d.hp
 return i.kind===d.kind&&i.f===d.f&&i.x===d.x&&i.z===d.z&&i.w===d.w&&i.d===d.d&&i.rot===d.rot&&i.on===d.on&&i.gone===d.gone&&!i.owner&&!i.charges&&(i.hp===d.hp||i.hp===hp)
}
// The caller supplies every player in a shared archive, including offline actors.
// Never substitute a snapshot for a live world before this preview succeeds.
export function previewHouse(source:State,choice:HouseChoice,players:Player[]=[source.p],otherCarried:string[]=[]):HousePreview{
 if(source.wave||source.craft||source.carry||otherCarried.length||players.some(p=>p.dead||p.stair||p.jump||p.seat||p.path.length||p.intent))return fail("Finish tasks and wait until everyone is safe and off the stairs")
 if(source.units.some(u=>players.some(p=>(p.f===(u.f??0)||!!u.stair)&&!p.dead&&dist(p,u)<12)))return fail("Clear nearby zombies first")
 if(!propertyContains(source,source.p))return fail("Return home to build")
 if(choice==="base"&&source.layout)return fail("Moonlight House is already built")
 if(choice!=="base"&&!source.layout)return fail("Apply Moonlight House first")
 if(choice!=="base"&&source.layout?.modules.includes(choice))return fail(moduleNames[choice]+" is already built")
 const draft=structuredClone(source)
 draft.layout=source.layout?structuredClone(source.layout):newLayout()
 const changed:string[]=[]
 if(choice==="base"){
  const previous=new Map(legacyDefaults().map(i=>[i.id,i]))
  for(const next of moonlightItems()){
   const prior=previous.get(next.id),current=draft.items.find(i=>i.id===next.id)
   if(prior){
    if(!current)continue
    const shell=["door","window","stairs","gate"].includes(current.kind)&&current.x===prior.x&&current.z===prior.z&&current.f===prior.f&&current.rot===prior.rot
    if(untouched(current,prior)||shell){
     const differs=["x","z","f","w","d","rot","on","gone"].some(k=>current[k as keyof Item]!==next[k as keyof Item])
     if(differs){const hp=current.hp,on=current.on,gone=current.gone;Object.assign(current,next,{hp,...(shell?{on,gone}:{})});changed.push(next.id)}
    }
   }else{
    if(current)return fail("Reserved furniture identity already exists")
    draft.items.push(next);changed.push(next.id)
   }
  }
 }else{
  draft.layout.modules.push(choice)
  for(const next of moduleItems(choice)){
   if(draft.items.some(i=>i.id===next.id))return fail("Reserved furnishing identity already exists")
   draft.items.push(next);changed.push(next.id)
  }
 }
 draft.layout.modules.sort()
 draft.layout.revision++
 draft.undo=null
 try{validateLayoutItems(draft,draft.items);for(const p of players)validateLayoutPlayer(draft,p)}catch(error){return fail(String(error instanceof Error?error.message:error))}
 if(draft.items.length>1000)return fail("Store or discard some furniture before building")
 // No old player object may be moved or enclosed by a new wall, fixture or stair void.
 const changedIds=new Set(changed)
 for(const i of draft.items){
  if(!active(i)||i.kind==="stairs"||changedIds.has(i.id)||i.kind==="locked")continue
  if(floorVoids(draft,i.f).some(o=>contains(i,o,.02)))return fail("Move "+i.id+" away from the stair opening")
  if(!i.w){const shape=furnishing(i.kind)?.shape||i.kind;if(["moon","stars","curtain","curtains","painting","mirror","clock"].includes(shape)&&layoutWalls(source,i.f).some(w=>near(i,w,.3))&&!layoutWalls(draft,i.f).some(w=>near(i,w,.3)))return fail("Move "+i.id+" away from the new doorway");continue}
  const b=bounds(i)
  if(i.f!==0&&!floorAreas(draft,i.f).some(a=>contains(i,a)))return fail("Move "+i.id+" inside the house")
  if(layoutWalls(draft,i.f).some(o=>overlaps(b,o))||floorVoids(draft,i.f).some(o=>overlaps(b,o)))return fail("Move "+i.id+" away from the new wall or stairs")
  const blocking=draft.items.find(j=>changedIds.has(j.id)&&j.id!==i.id&&active(j)&&j.w&&j.kind!=="stairs"&&j.f===i.f&&overlaps(b,bounds(j)))
  if(blocking)return fail("Move "+i.id+" away from the new "+blocking.kind)
 }
 for(const i of draft.items.filter(i=>changedIds.has(i.id)&&active(i)&&i.w&&i.kind!=="stairs")){
  const b=bounds(i);if(layoutWalls(draft,i.f).some(w=>overlaps(b,w)))return fail("Clear space for the new "+i.kind)
  if(draft.items.some(j=>j.id!==i.id&&changedIds.has(j.id)&&active(j)&&j.w&&j.kind!=="stairs"&&j.f===i.f&&overlaps(b,bounds(j))))return fail("New furniture does not fit beside "+i.kind)
 }
 // Do not put a player inside a new fixture or inaccessible space.
 for(const p of players){
  const boxes=obstacles(draft,p.f)
  if(!valid(p.f,p,boxes))return fail("Move everyone away from the building area")
 }
 for(const u of source.units){const f=u.f??0;const area=choice==="base"?{x:0,z:0,w:36,d:30}:choice==="basement"?basementWell:choice==="lookout"?undefined:moduleArea[choice]
  if((f===0&&area&&contains(u,area))||!u.stair&&!valid(f,u,obstacles(draft,f,true)))return fail("Clear zombies from the new building area")
  if(u.stair)return fail("Wait until the stairs are clear")
 }
 // Check both ends of every physical flight, including the new basement and roof.
 for(const a of flights(draft)){
  if(!valid(a.low,a.from,obstacles(draft,a.low))||!valid(a.high,a.to,obstacles(draft,a.high)))return fail("Clear the "+a.id+" stair landings")
 }
 if(!route(1,spawn,endpoint(flights(draft)[0],1),obstacles(draft,1),.3))return fail("Keep the bedroom and stair exit connected")
 for(const f of [0,1,2,-1] as Floor[]){const boxes=obstacles(draft,f),a=flights(draft).find(a=>a.low===f||a.high===f);if(!a)continue
  const start=endpoint(a,f)
  for(const zone of roomZones(draft,f)){
   const candidates:Point[]=[];for(let x=Math.ceil((zone.area.x-zone.area.w/2+.55)*2)/2;x<=zone.area.x+zone.area.w/2-.55;x+=.5)for(let z=Math.ceil((zone.area.z-zone.area.d/2+.55)*2)/2;z<=zone.area.z+zone.area.d/2-.55;z+=.5){const q=pos(x,z);if(valid(f,q,boxes))candidates.push(q)}
   candidates.sort((x,y)=>dist(x,zone.area)-dist(y,zone.area))
   if(!candidates.some(q=>!!route(f,start,q,boxes,.42,4000)))return fail("Clear furniture from the entrance to "+zone.name)
  }
 }
 const ground=obstacles(draft,0)
 if(!route(0,endpoint(flights(draft)[0],0),pos(0,10),ground,.4)&&!route(0,endpoint(flights(draft)[0],0),pos(-.8,-14),ground,.4))return fail("Keep an outside exit clear")
 return {ok:true,state:draft,changed}
}

export function applyHouse(state:State,choice:HouseChoice,revision:number,players:Player[]=[state.p],otherCarried:string[]=[]):HousePreview{
 if((state.layout?.revision??0)!==revision)return fail("The house changed. Preview it again")
 return previewHouse(state,choice,players,otherCarried)
}
