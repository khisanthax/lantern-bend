import { z } from "zod"
import { bounds, initial, pos, prop, rise, walls, landing, type Box, type Floor, type Item, type Point } from "./content"
import { baseWalls, baseWindows, baseFixtures, type Rect, type Fixture } from "./house-layout"

export const moduleIds = ["studio","wing","lookout","basement"] as const
export const moduleId = z.enum(moduleIds)
export type ModuleId = z.infer<typeof moduleId>
export const houseLayout = z.object({version:z.literal(2), modules:z.array(moduleId).max(4).refine(a=>new Set(a).size===a.length), revision:z.int().nonnegative()})
export type HouseLayout = z.infer<typeof houseLayout>
export type Property = {layout?:HouseLayout}
export const newLayout=():HouseLayout=>({version:2,modules:[],revision:0})
export const hasModule=(s:Property,id:ModuleId)=>s.layout?.modules.includes(id)===true
export const moduleNames:Record<ModuleId,string>={studio:"Garden studio",wing:"Residential wing",lookout:"Third floor and lookout",basement:"Walkout basement"}
export const moduleDescriptions:Record<ModuleId,string>={studio:"Open the dining room into a glazed planting room.",wing:"Connect a furnished guest room to the lounge.",lookout:"Climb the independent porch stair to an observation room.",basement:"Descend from the rear garden to storage, bunks and a repair shop."}
const box=([x,z,w,d]:Rect):Box=>({x,z,w,d})
export const area=(x1:number,z1:number,x2:number,z2:number):Box=>box([(x1+x2)/2,(z1+z2)/2,x2-x1,z2-z1])
const wall=(x1:number,z1:number,x2:number,z2:number):Box=>box([(x1+x2)/2,(z1+z2)/2,Math.max(.18,x2-x1),Math.max(.18,z2-z1)])
export const contains=(q:Point,b:Box,margin=0)=>Math.abs(q.x-b.x)<=b.w/2-margin&&Math.abs(q.z-b.z)<=b.d/2-margin
const main=area(-10,-7,10,7)
const studio=area(2,-13,10,-7),wing=area(-10,-13,-3.4,-7),bay=area(-3.2,-13,1.6,-7),lookout=area(-6,-7,6,1)
const cellarLanding=area(-2.35,7,-1.05,8.5)
const yard=area(-18,-15,18,15)
const flightVoid=area(.15,-4.8,1.85,-.55)
const lookoutVoid=area(-2.9,-11.4,-1.2,-8.6)
const well=area(-2.35,8.5,-1.05,11.75)
export const moduleArea:Record<ModuleId,Box>={studio,wing,lookout,basement:main}
export const basementWell=well
export function roomZones(s:Property,f:Floor):{name:string;area:Box}[]{
 const zone=(name:string,x:number,z:number,u:number,v:number)=>({name,area:area(x,z,u,v)})
 if(!s.layout)return []
 if(f===0)return [zone("Fireside lounge",-10,-7,-2,0),zone("Dining room",2,-7,10,0),zone("Kitchen",-10,0,-3,7),zone("Workshop",3,0,10,7),zone("WC",3,3.25,6.42,7),zone("Back entry",-3,2.4,3,7),...(hasModule(s,"studio")?[{name:"Garden studio",area:studio}]:[]),...(hasModule(s,"wing")?[{name:"Residential wing",area:wing}]:[])]
 if(f===1)return [zone("Moonlight bedroom",-10,-7,-2,0),zone("Forest bedroom",2,-7,10,0),zone("Office",-10,0,-3,7),zone("Spare room",3,0,10,7),zone("Bathroom",-3,2.4,3,7)]
 if(f===2)return hasModule(s,"lookout")?[{name:"Observation room",area:lookout}]:[]
 return hasModule(s,"basement")?[zone("Supply room",-10,-7,-3,0),zone("Bunk room",3,-7,10,0),zone("Food cellar",-10,0,-3,7),zone("Repair shop",3,0,10,7),zone("Main hall",-3,-7,3,7)]:[]
}
export const propertyContains=(s:Property,q:Point)=>s.layout?contains(q,yard):Math.abs(q.x)<=13&&q.z>=-11&&q.z<=12.6
export const insideHouse=(s:Property,q:Point&{f?:number})=>s.layout?floorAreas(s,(q.f??0) as Floor).some(b=>contains(q,b)):Math.abs(q.x)<10&&Math.abs(q.z)<7
export function floorAreas(s:Property,f:Floor):Box[]{
 if(!s.layout)return f===0||f===1?[main]:[]
 if(f===0)return [main,...(hasModule(s,"studio")?[studio]:[]),...(hasModule(s,"wing")?[wing]:[])]
 if(f===1)return [main,...(hasModule(s,"lookout")?[bay]:[])]
 if(f===2)return hasModule(s,"lookout")?[lookout,bay]:[]
 return hasModule(s,"basement")?[main,cellarLanding]:[]
}
export const floorVoids=(s:Property,f:Floor):Box[]=>!s.layout?[]:f===1?[flightVoid]:f===2?[lookoutVoid]:f===0&&hasModule(s,"basement")?[well]:[]
export type Flight={id:string;low:Floor;high:Floor;from:Point;to:Point;lowId:string;highId:string}
const legacyFlight:Flight={id:"legacy",low:0,high:1,from:landing[0],to:landing[1],lowId:"stairs-down",highId:"stairs-up"}
const mainFlight:Flight={id:"main",low:0,high:1,from:pos(1,-.55),to:pos(1,-4.8),lowId:"stairs-down",highId:"stairs-up"}
const roofFlight:Flight={id:"lookout",low:1,high:2,from:pos(-2.05,-7.8),to:pos(-2.05,-12.2),lowId:"mh_lookout_up",highId:"mh_lookout_down"}
const basementFlight:Flight={id:"basement",low:-1,high:0,from:pos(-1.7,7.75),to:pos(-1.7,12.35),lowId:"mh_basement_up",highId:"mh_basement_down"}
export function flights(s:Property):Flight[]{return s.layout?[mainFlight,...(hasModule(s,"lookout")?[roofFlight]:[]),...(hasModule(s,"basement")?[basementFlight]:[])]:[legacyFlight]}
export const findFlight=(s:Property,id?:string)=>flights(s).find(f=>id===f.id||id===f.lowId||id===f.highId)
export const flightAt=(s:Property,f:Floor)=>flights(s).filter(a=>a.low===f||a.high===f)
export const endpoint=(a:Flight,f:Floor)=>f===a.low?a.from:a.to
export const landingOn=(s:Property,f:Floor)=>{const a=flightAt(s,f)[0];return a?endpoint(a,f):pos(0,0)}
export const progressPoint=(a:Flight,p:number)=>pos(a.from.x+(a.to.x-a.from.x)*p,a.from.z+(a.to.z-a.from.z)*p)
export function elevation(s:Property,p:{f:Floor;stair?:{progress:number;flight?:string}}){
 if(!p.stair)return p.f*rise
 const a=findFlight(s,p.stair.flight)||flights(s)[0]
 return (a.low+Math.min(1,Math.max(0,(p.stair.progress*4.25-.25)/4)))*rise
}
const cache=new Map<string,Box[]>()
export function layoutWalls(s:Property,f:Floor):Box[]{
 if(!s.layout)return walls[f]||[]
 const key=f+":"+s.layout.modules.slice().sort().join(",")
 const known=cache.get(key);if(known)return known
 const out=(baseWalls[f]||[]).map(box)
 function cut(x1:number,x2:number,z:number){
  for(let i=out.length-1;i>=0;i--){const b=out[i];if(b.d>.25||b.w<.25||Math.abs(b.z-z)>.001)continue
   const a=b.x-b.w/2,c=b.x+b.w/2;if(c<=x1||a>=x2)continue
   out.splice(i,1);if(a<x1)out.push(wall(a,z,x1,z));if(c>x2)out.push(wall(x2,z,c,z))
  }
 }
 function perimeter(b:Box,except?:readonly [number,number]){
  const x=b.x-b.w/2,u=b.x+b.w/2,z=b.z-b.d/2,v=b.z+b.d/2
  out.push(wall(x,z,x,v),wall(u,z,u,v),wall(x,z,u,z))
  if(except)out.push(wall(x,v,except[0],v),wall(except[1],v,u,v))
  else out.push(wall(x,v,u,v))
 }
 if(f===0){
  if(hasModule(s,"studio")){cut(2.3,4.1,-7);perimeter(studio,[2.3,4.1])}
  if(hasModule(s,"wing")){cut(-9.65,-7.85,-7);perimeter(wing,[-9.65,-7.85])}
  // Front, rear and side boundaries have real openings, not invisible full spans.
  out.push(wall(-18,-15,-1.8,-15),wall(.2,-15,18,-15),wall(-18,-15,-18,13),wall(18,-15,18,13),
   wall(-18,13,-1,13),wall(1,13,18,13),
   wall(-18,-4,-12.5,-4),wall(-11,-4,-10,-4),wall(10,-4,11,-4),wall(12.5,-4,18,-4))
  if(hasModule(s,"basement"))out.push(wall(-2.45,8.5,-2.45,11.75),wall(-.95,8.5,-.95,11.75))
 }else if(f===1){
  // Guard the complete stair void except its upper (front) landing.
  out.push(wall(.05,-4.35,.05,-.45),wall(1.95,-4.35,1.95,-.45),wall(.05,-.45,1.95,-.45))
  if(hasModule(s,"lookout")){cut(-1.8,0,-7);perimeter(bay,[-1.8,0])}
 }else if(f===2&&hasModule(s,"lookout")){
  out.length=0
  out.push(wall(-6,-7,-.6,-7),wall(1.2,-7,6,-7),wall(-6,-7,-6,1),wall(6,-7,6,1),wall(-6,1,6,1))
  perimeter(bay,[-.6,1.2])
  out.push(wall(-3,-11.4,-3,-8.6),wall(-1.1,-11.4,-1.1,-8.6),wall(-3,-8.6,-1.1,-8.6))
 }else if(f===-1&&hasModule(s,"basement")){
  out.length=0
  out.push(wall(-10,-7,10,-7),wall(-10,-7,-10,7),wall(10,-7,10,7),
   wall(-10,7,-2.35,7),wall(-1.05,7,10,7),wall(-10,0,-3,0),wall(3,0,10,0),
   wall(-3,-7,-3,-4),wall(-3,-2.1,-3,2.5),wall(-3,4.4,-3,7),
   wall(3,-7,3,-4),wall(3,-2.1,3,2.5),wall(3,4.4,3,7),
   wall(-2.45,7,-2.45,8.5),wall(-.95,7,-.95,8.5))
 }
 cache.set(key,out);return out
}
export const decorativeWindows=(s:Property,f:Floor)=>s.layout?(baseWindows[f]||[]).map(box):[]
const fixturesByModule:Record<ModuleId,Fixture[]>={
 studio:[
  ["mh_studio_bench",0,9.2,-10.2,1,3.2,"desk"],["mh_studio_seeds",0,5.7,-12.3,3.2,.7,"bookcase"],
  ["mh_studio_table",0,6,-10.2,2.1,1.1,"table"],["mh_studio_stool1",0,5.1,-9,.7,.7,"seat"],
  ["mh_studio_stool2",0,6.9,-9,.7,.7,"seat"]],
 wing:[
  ["mh_wing_bed1",0,-8.9,-10.4,1.55,2.35,"bed"],["mh_wing_bed2",0,-4.5,-10.4,1.55,2.35,"bed"],
  ["mh_wing_windowseat",0,-6.8,-12.35,2,.8,"seat"],["mh_wing_trunk",0,-6.3,-8.1,1.4,.7,"chest"],
  ["mh_wing_robe",0,-4.6,-12.35,1.4,.7,"wardrobe"],["mh_wing_light",0,-8.2,-12.3,.5,.5,"lamp"]],
 lookout:[
  ["mh_roof_chart",2,-4.5,-4.7,1.9,1.1,"desk"],["mh_roof_bench",2,4.8,-3.5,1,2.1,"seat"],
  ["mh_roof_seat",2,3.4,-5.9,2,.85,"seat"]],
 basement:[
  ["mh_cellar_rack1",-1,-6.7,-6.2,4,.72,"bookcase"],["mh_cellar_rack2",-1,-6.7,-.8,4,.72,"bookcase"],
  ["mh_cellar_bunk1",-1,4.5,-5.5,1.55,2.3,"bed"],["mh_cellar_bunk2",-1,8.5,-5.5,1.55,2.3,"bed"],
  ["mh_cellar_bunk3",-1,4.5,-1.5,1.55,2.3,"bed"],["mh_cellar_bunk4",-1,8.5,-1.5,1.55,2.3,"bed"],
  ["mh_cellar_pantry1",-1,-6.5,.75,4,.72,"cupboard"],["mh_cellar_pantry2",-1,-6.5,6.3,4,.72,"cupboard"],
  ["mh_cellar_tools",-1,7,1,3,.85,"cabinet"],["mh_cellar_bench",-1,7,6,2,.9,"workbench"],
  ["mh_cellar_map",-1,0,-5.4,2.2,1.2,"table"],["mh_cellar_boots",-1,1.6,6.2,1,.8,"seat"]]
}
const siteFixtures:Fixture[]=[
 ["mh_yard_picnic",0,-12.2,10.9,2.6,1.2,"table"],["mh_yard_seat1",0,-12.2,9.7,2,.5,"seat"],["mh_yard_seat2",0,-12.2,12.1,2,.5,"seat"],
 ["mh_yard_bed1",0,7.775,10.925,1.55,2.25,"planter"],["mh_yard_bed2",0,9.975,10.925,1.55,2.25,"planter"],["mh_yard_bed3",0,11.8,10.925,1.55,2.25,"planter"]
]
const fixtureKind=(i:Fixture,legacy?:Item)=>legacy?.kind||i[6]
export function fixture(i:Fixture,legacy?:Item){
 const [id,f,x,z,w,d]=i
 const kind=fixtureKind(i,legacy)
 // Preserve legacy identity/type; orientation is expressed by the local dimensions.
 const rot=kind==="bed"&&w>d?1:0
 return prop(id,kind,f as Floor,x,z,rot?d:w,rot?w:d,rot,legacy?.hp??1)
}
export function moduleItems(id:ModuleId):Item[]{
 const items=fixturesByModule[id].map(i=>fixture(i))
 if(id==="lookout")items.push(prop("mh_lookout_up","stairs",1,-2.05,-10,1.5,2.9),prop("mh_lookout_down","stairs",2,-2.05,-10,1.5,2.9))
 if(id==="basement")items.push(prop("mh_basement_down","stairs",0,-1.7,10.05,0,0),prop("mh_basement_up","stairs",-1,-1.7,10.05,0,0),prop("mh_basement_door","door",-1,-1.7,7,0,0,0,250))
 return items
}
export function moonlightItems(){
 const list=initial(),map=new Map(list.map(i=>[i.id,i]))
 for(const row of [...baseFixtures,...siteFixtures]){
  const old=map.get(row[0]),next=fixture(row,old)
  if(old){Object.assign(old,next,{on:old.on,owner:old.owner,charges:old.charges,gone:old.gone})}
  else list.push(next)
 }
 const move=(id:string,patch:Partial<Item>)=>Object.assign(map.get(id)!,patch)
 move("front",{x:-.8})
 list.push(prop("mh_front_gate","gate",0,-.8,-15,0,0,0,0),prop("mh_left_gate","gate",0,-11.75,-4,0,0,0,0),prop("mh_right_gate","gate",0,11.75,-4,0,0,0,0))
 move("stairs-up",{x:1,z:-2.67});move("stairs-down",{x:1,z:-2.67})
 // Old hallway sink remains an identifiable stored object, never duplicated.
 move("sink",{on:false,gone:2147483647})
 return list
}
export const legacyDefaults=()=>initial()
export const layoutKey=(s:Property)=>s.layout?["moonlight",...s.layout.modules.slice().sort()].join(":"):"legacy"
export const fittingRect=(i:Item)=>bounds(i)
let canonical:Map<string,Item>|undefined
export function validateLayoutItems(s:Property,items:Item[]){
 if(!s.layout)return
 canonical??=new Map(moonlightItems().map(i=>[i.id,i]))
 const required=new Map(canonical)
 for(const id of s.layout.modules)for(const i of moduleItems(id))required.set(i.id,i)
 const actual=new Map(items.map(i=>[i.id,i]))
 if(actual.size!==items.length)throw Error("Duplicate house item identities")
 for(const [id,expected] of required){const i=actual.get(id);if(!i||i.kind!==expected.kind)throw Error("Missing or changed house item "+id)
  if(["stairs","door","window","gate"].includes(i.kind)&&(i.x!==expected.x||i.z!==expected.z||i.f!==expected.f||i.rot!==expected.rot||i.w!==expected.w||i.d!==expected.d))throw Error("Invalid house opening or stair geometry")
 }
 for(const i of items){if((i.f===-1&&!hasModule(s,"basement"))||(i.f===2&&!hasModule(s,"lookout")))throw Error("Unavailable item floor")
  if(i.id.startsWith("mh_")&&!required.has(i.id))throw Error("Unexpected housing fixture")}
}
export function validateLayoutPlayer(s:Property,p:Point&{f:Floor;stair?:{progress:number;flight?:string}}){
 if(!s.layout)return
 if((p.f===-1&&!hasModule(s,"basement"))||(p.f===2&&!hasModule(s,"lookout")))throw Error("Unavailable player floor")
 if(p.stair){const a=findFlight(s,p.stair.flight);if(!a||p.f!==a.low&&p.f!==a.high||Math.hypot(p.x-progressPoint(a,p.stair.progress).x,p.z-progressPoint(a,p.stair.progress).z)>.001)throw Error("Invalid housing stair position")}
}
