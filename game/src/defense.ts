import { bounds, defenseBox, dist, near, pos, landing, type Item, type Point } from "./content"
import type { State } from "./sim"
import { furnishings, freeHealth, ordinaryFurniture, storedFurniture } from "./furniture"
import { flightAt, endpoint, landingOn } from "./house"
import { obstacles, route } from "./nav"
import { kit, recipeFor } from "./workshop"

export const heavyKinds = new Set([
  "bookcase",
  "sofa",
  "dresser",
  "wardrobe",
  "cabinet",
  "cupboard",
  "table",
  "long_table",
  "chest",
  "crate",
  "large_crate",
  "storage_wall",
  "armchair",
  ...furnishings.filter(i=>i.heavy).map(i=>i.kind),
])
export const defenseHealth: Record<string, number> = {
  window: 60,
  door: 250,
  bookcase: 1000,
  bars: 2500,
  steel_bars: 5000,
  iron_grille: 3500,
  iron_door: 2500,
  shutter: 4000,
  armored_shutter: 7500,
  steel_gate: 10000,
}
export const openableDefense=(kind:string)=>/^(steel_gate|iron_door|iron_grille|shutter|armored_shutter)$/.test(kind)
export function escapeBoxes(s:State,boxes:ReturnType<typeof obstacles>,extra?:Item){
 const gates=[...s.items,...(extra?[extra]:[])].filter(i=>i.f===0&&openableDefense(i.kind)&&i.hp>0)
 return boxes.filter(b=>!gates.some(i=>b.x===i.x&&b.z===i.z))
}
export const maximum = (kind: string) => freeHealth(kind) || defenseHealth[kind] || (heavyKinds.has(kind) ? 1500 : ordinaryFurniture(kind)?1:0)
export function strengthen(s: State) {
  const work = kit(s),
    known = new Set(work.defenseItems || [])
  for (const i of [...s.items, ...(s.undo?.items || [])]) {
    const max = maximum(i.kind)
    if (max <= 1 || freeHealth(i.kind) || work.defenseItems?.includes(i.id)) continue
    const old =
      i.kind === "window"
        ? 60
        : i.kind === "door"
          ? 100
          : i.kind === "bookcase"
            ? 120
            : heavyKinds.has(i.kind)
              ? 1
              : 40 * (recipeFor(i.kind)?.level || 1)
    if (i.hp) i.hp = Math.min(max, Math.ceil((i.hp / old) * max))
    known.add(i.id)
  }
  work.defenseItems = [...known].filter((id) => s.items.some((i) => i.id === id))
  s.p.xp.defense_revision = 1
}
export const openings = (s: State) =>
  s.items.filter((i) => (i.kind === "window" || i.kind === "door") && i.f === s.p.f)
export const exteriorKinds = new Set([
  "bars",
  "steel_bars",
  "iron_grille",
  "iron_door",
  "shutter",
  "armored_shutter",
  "steel_gate",
])
export function exteriorAlignment(i: Item, opening: Item) {
  return opening.kind === "window"
    ? { x: opening.x - 0.32, z: opening.z, rot: 1 }
    : { x: opening.x, z: opening.z + Math.sign(opening.z) * 0.32, rot: 0 }
}
export function alignment(furniture: Item, opening: Item) {
  const longSide = furniture.w>=furniture.d?0:1
  const rot = (longSide+(opening.kind === "window" ? 1 : 0))%2
  return alignmentFor(furniture,opening,rot)
}
function alignmentFor(furniture:Item,opening:Item,rot:number,lateral=0){
  const box = bounds({ ...furniture, rot })
  return opening.kind === "window"
    ? { x: opening.x + box.w / 2 + 0.21, z: opening.z+lateral, rot }
    : { x: opening.x+lateral, z: opening.z - Math.sign(opening.z) * (box.d / 2 + 0.22), rot }
}
export function alignmentOptions(s:State,i:Item,o:Item){
 const first=alignment(i,o);if(!s.layout)return [first]
 const window=o.kind==="window",half=o.f===-1?.65:1,options=[]
 for(const rot of [first.rot,(first.rot+1)%2])for(const offset of [0,.25,-.25,.5,-.5,.75,-.75]){
  const b=bounds({...i,rot}),span=window?b.d:b.w
  if(span/2+.38>=half+Math.abs(offset))options.push(alignmentFor(i,o,rot,offset))
 }
 return options
}
export function behind(s: State, opening: Item) {
  return s.items.find(
    (i) =>
      i.id !== s.carry && !s.roomCarried?.includes(i.id) &&
      i.hp > 0 &&
      i.on &&
      i.f === opening.f &&
      heavyKinds.has(i.kind) &&
      // Also recognize existing barricades saved using the previous orientation.
      (alignmentOptions(s,i,opening).some(q=>dist(i,q)<.2&&i.rot%2===q.rot%2) || dist(i, alignment(i, opening)) < .35 || (()=>{
        const box=bounds(i),window=opening.kind==="window"
        const edge=window?box.x-box.w/2-opening.x:(opening.z-box.z)*Math.sign(opening.z)-box.d/2
        const lateral=window?Math.abs(i.z-opening.z):Math.abs(i.x-opening.x)
        return edge>=0&&edge<.65&&lateral<.35
      })()),
  )
}
export function layers(s: State, opening: Item) {
  const exterior = s.items.filter(
    (i) =>
      i.id !== s.carry && !s.roomCarried?.includes(i.id) &&
      i.on &&
      i.hp > 0 &&
      i.f === opening.f &&
      exteriorKinds.has(i.kind) &&
      dist(i, exteriorAlignment(i, opening)) < 0.85 &&
      i.rot % 2 === opening.rot % 2 &&
      /door|gate/.test(i.kind) === (opening.kind === "door") &&
      !s.work?.depleted[i.id],
  )
  return [...exterior, ...(opening.hp ? [opening] : []), ...([behind(s, opening)].filter(Boolean) as Item[])]
}
export function protectedCrossing(s: State, from: Point, to: Point) {
  return openings(s).some((open) => {
    if (open.kind !== "window" && !behind(s, open) && !layers(s, open).some((i) => i !== open)) return false
    const along = open.kind === "window" ? to.x - from.x : to.z - from.z
    if (!along) return false
    const t = (open.kind === "window" ? open.x - from.x : open.z - from.z) / along
    if (t <= 0 || t >= 1) return false
    const cross = open.kind === "window" ? from.z + (to.z - from.z) * t : from.x + (to.x - from.x) * t
    return Math.abs(cross - (open.kind === "window" ? open.z : open.x)) < 0.9
  })
}
// A decorative or ordinary outdoor object may not make an attack stance unreachable.
// The entrance layer itself is allowed to block the opening, never the exterior approach.
export function clearAttackApproaches(s:State,boxes:ReturnType<typeof obstacles>,added:ReturnType<typeof bounds>){
  for(const opening of s.items.filter(i=>i.f===0&&(i.kind==="window"||i.kind==="door"))){
    const window=opening.kind==="window",side=Math.sign(opening.z)
    const start=window?pos(opening.x-3,opening.z):pos(opening.x,opening.z+side*3)
    // Reserve both the bare opening and the strike positions of installed,
    // repaired or future exterior layers (including legacy offset layers).
    const centers=[opening,exteriorAlignment(opening,opening),...s.items.filter(i=>i.f===0&&exteriorKinds.has(i.kind)&&dist(i,exteriorAlignment(i,opening))<.85)]
    const aims=new Map<string,Point>()
    for(const center of centers)for(const offset of [-.5,0,.5]){
      const aim=window?pos(center.x-1,center.z+offset):pos(center.x+offset,center.z+side)
      aims.set(aim.x+","+aim.z,aim)
    }
    const after=[...boxes,added]
    for(const aim of aims.values()){
      if(near(aim,added,.4))return false
      if(route(0,start,aim,boxes,.18,1200)&&!route(0,start,aim,after,.18,1200))return false
    }
  }
  return true
}
export function repairInfo(s: State, i: Item) {
  const max = maximum(i.kind),
    material = /bars|grille|shutter|iron_|steel_/.test(i.kind) ? "scrap" : "wood"
  return { max, material, cost: Math.ceil(Math.max(0, max - i.hp) / 100), owned: s.p.bag[material] || 0 }
}
export function repairable(s: State) {
  return s.items
    .filter((i) => i.f === s.p.f && i.gone!==storedFurniture && i.id !== s.carry && !s.roomCarried?.includes(i.id) && maximum(i.kind) > i.hp && dist(i, s.p) < 3)
    .sort((a, b) => dist(a, s.p) - dist(b, s.p))
}
export function repairDefense(s: State, i: Item, prepaid = false) {
  const { max, material, cost, owned } = repairInfo(s, i)
  if (!max || !cost || !repairable(s).includes(i)) return "Move closer to a damaged defense"
  if (!i.hp && (i.w || exteriorKinds.has(i.kind) || i.kind==="door" || i.kind==="window")) {
    const box = defenseBox(i)
    if ([s.p, ...(s.roomPlayers||[]).filter(p=>p.f===i.f&&!p.dead), ...s.units.filter(u=>(u.f??0)===i.f&&!u.stair)].some((p) => near(p, box)))
      return "Wait until the opening is clear"
    const boxes = obstacles({ ...s, items: s.items.filter(other => other.id !== i.id) }, i.f, true)
    if (boxes.some(other => !other.terrain&&Math.abs(box.x - other.x) < (box.w + other.w) / 2 - .001 && Math.abs(box.z - other.z) < (box.d + other.d) / 2 - .001))
      return "Move the replacement furniture or defense first"
    if(ordinaryFurniture(i.kind)&&i.w){
      const routeBoxes=[...obstacles({...s,items:s.items.filter(other=>other.id!==i.id)},i.f),box]
      const cellarLayer=s.layout&&i.f===-1&&openings(s).some(o=>alignmentOptions(s,i,o).some(q=>dist(i,q)<.3))
      if((!cellarLayer&&flightAt(s,i.f).some(a=>!route(i.f,s.p,endpoint(a,i.f),routeBoxes,s.layout?.45:.32)))||i.f===1&&!route(1,pos(-4,-1.25),landingOn(s,1),routeBoxes))return "Keep the stairs clear"
      const outside=Math.abs(i.x)+box.w/2>9.9||Math.abs(i.z)+box.d/2>6.9
      if(i.f===0&&outside&&!clearAttackApproaches(s,boxes,box))return "Keep the outside approach clear"
    }
    if (i.f === 0 && (ordinaryFurniture(i.kind)||heavyKinds.has(i.kind) || exteriorKinds.has(i.kind))) {
      const exits = escapeBoxes(s, [...obstacles({ ...s, items: s.items.filter(other => other.id !== i.id) }, i.f), box], {...i, hp: max})
      if (!route(0,landingOn(s,0),pos(0,8),exits)&&!route(0,landingOn(s,0),pos(s.layout?-.8:0,-8),exits))
        return "Keep one house exit clear"
    }
  }
  if (!prepaid && !owned) return "Need " + cost + " " + material
  const spent = prepaid ? cost : Math.min(owned, cost)
  if (!prepaid) s.p.bag[material] -= spent
  i.hp = Math.min(max, i.hp + spent * 100)
  i.on = true
  i.gone = -1
  return "Repaired"
}
export function attackBoxes(s: State,vision=false,boxes=obstacles(s,0,true)) {
  // Transparent glass and open metal bars permit sight/projectiles. Closed
  // opaque door panels, shutters and physical furnishings remain obstructions.
  const passable=new Set(s.items.filter(i=>i.f===0&&i.on&&i.id!==s.carry&&!s.roomCarried?.includes(i.id)&&i.hp>0&&(/^(bars|steel_bars|iron_grille)$/.test(i.kind)||vision&&i.kind==="window")).map(i=>`${i.x},${i.z}`))
  return boxes.filter(b=>!passable.has(`${b.x},${b.z}`))
}
