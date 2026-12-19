import { bounds, defenseBox, dist, near, pos, landing, type Item, type Point } from "./content"
import type { State } from "./sim"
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
export const maximum = (kind: string) => defenseHealth[kind] || (heavyKinds.has(kind) ? 1500 : 0)
export function strengthen(s: State) {
  const work = kit(s),
    known = new Set(work.defenseItems || [])
  for (const i of [...s.items, ...(s.undo?.items || [])]) {
    const max = maximum(i.kind)
    if (!max || work.defenseItems?.includes(i.id)) continue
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
  const rot = opening.kind === "window" ? 1 : 0
  const box = bounds({ ...furniture, rot })
  return opening.kind === "window"
    ? { x: opening.x + box.w / 2 + 0.21, z: opening.z, rot }
    : { x: opening.x, z: opening.z - Math.sign(opening.z) * (box.d / 2 + 0.22), rot }
}
export function behind(s: State, opening: Item) {
  return s.items.find(
    (i) =>
      i.id !== s.carry &&
      i.hp > 0 &&
      i.on &&
      i.f === opening.f &&
      heavyKinds.has(i.kind) &&
      dist(i, alignment(i, opening)) < 0.35,
  )
}
export function layers(s: State, opening: Item) {
  const exterior = s.items.filter(
    (i) =>
      i.id !== s.carry &&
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
export function repairInfo(s: State, i: Item) {
  const max = maximum(i.kind),
    material = /bars|grille|shutter|iron_|steel_/.test(i.kind) ? "scrap" : "wood"
  return { max, material, cost: Math.ceil(Math.max(0, max - i.hp) / 100), owned: s.p.bag[material] || 0 }
}
export function repairable(s: State) {
  return s.items
    .filter((i) => i.f === s.p.f && i.id !== s.carry && maximum(i.kind) > i.hp && dist(i, s.p) < 3)
    .sort((a, b) => dist(a, s.p) - dist(b, s.p))
}
export function repairDefense(s: State, i: Item) {
  const { max, material, cost, owned } = repairInfo(s, i)
  if (!max || !cost || !repairable(s).includes(i)) return "Move closer to a damaged defense"
  const box = defenseBox(i)
  if (!i.hp && [s.p, ...s.units.filter(() => i.f === 0)].some((p) => near(p, box)))
    return "Wait until the opening is clear"
  if (!owned) return "Need " + cost + " " + material
  if(!i.hp&&exteriorKinds.has(i.kind)&&s.items.some(other=>other.id!==i.id&&other.f===i.f&&other.hp>0&&exteriorKinds.has(other.kind)&&dist(other,i)<.85))return "Move the replacement defense first"
  if (!i.hp && i.f === 0 && (heavyKinds.has(i.kind) || exteriorKinds.has(i.kind))) {
    const boxes = escapeBoxes(s,[...obstacles(s, 0), box],{...i,hp:max})
    if (!route(0, landing[0], pos(0, 8), boxes) && !route(0, landing[0], pos(0, -8), boxes))
      return "Keep one house exit clear"
  }
  const spent = Math.min(owned, cost)
  s.p.bag[material] -= spent
  i.hp = Math.min(max, i.hp + spent * 100)
  i.on = true
  i.gone = -1
  return "Repaired"
}
export function attackBoxes(s: State,vision=false,boxes=obstacles(s,0,true)) {
  // Transparent glass and open metal bars permit sight/projectiles. Closed
  // opaque door panels, shutters and physical furnishings remain obstructions.
  const passable=new Set(s.items.filter(i=>i.f===0&&i.on&&i.id!==s.carry&&i.hp>0&&(/^(bars|steel_bars|iron_grille)$/.test(i.kind)||vision&&i.kind==="window")).map(i=>`${i.x},${i.z}`))
  return boxes.filter(b=>!passable.has(`${b.x},${b.z}`))
}
