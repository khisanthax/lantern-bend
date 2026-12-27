import {setAppearance} from "./avatar-continuity"
import {upstairsResidents,type Resident} from "./upstairs"
import {maximum,heavyKinds,strengthen,alignment,alignmentOptions,openings,layers,behind,repairable,repairDefense,attackBoxes,protectedCrossing,exteriorKinds,exteriorAlignment,escapeBoxes,clearAttackApproaches} from "./defense"
import {record,award,quests,legacy,defer,toggleTrack} from "./journal"
import { furnitureChoice, furnishing, ordinaryFurniture, inProperty, storedFurniture, pendingFree, furnitureName, validFreeFurniture } from "./furniture"
import { combatRules,rangedWeapon,rangedStats } from "./combat"
import {storageKinds,device,activate,runDevices,protectionFor,barriers} from "./mechanisms"
import {stream,roam,retire,forget,capped,waveSize} from "./population"
import {seedYard,supplyGoal,yardSite} from "./yard"
import {gather,seedSites} from "./forage"
import {useGear,active,takeHit,tier,deployable} from "./gear"
import { streaming, stops, forestContains } from "./district"
import { workshop,newKit,kit,stations,bind,changePack,recipeFor, startOrder, settle, transfer } from "./kitchen"
import { z } from "zod"
import { houseLayout, moduleId, moonlightItems, newLayout, layoutWalls, floorAreas, floorVoids, contains, propertyContains, insideHouse, findFlight, flights, flightAt, endpoint, progressPoint, landingOn, validateLayoutItems, validateLayoutPlayer, type Flight } from "./house"
import { applyHouse } from "./housing"
import { housesEnabled } from "./house-release"
import {
  B,
  T,
  day,
  cycle,
  nightClockRate,
  initial,
  spawn,
  landing,
  flight,
  rise,
  label,
  point,
  floor,
  look,
  firstLook,
  walls,
  item,
  prop,
  bounds,
  defenseBox,
  near,
  pos,
  dist,
  socket,
  target,
  door,
  approach,
  type Point,
  type Item,
  type Floor,
} from "./content"
import { obstacles, route, valid, follow, clear } from "./nav"
export type Slot = "normal" | "practice" | "test"
export type Membership = { player: string; world: string; role: "owner" | "builder" | "helper" }
export const bag = z.record(z.string().regex(/^[a-z_]{1,32}$/), z.int().nonnegative())
const count = z.int().nonnegative()
const cupboard = () => ({ sugar: 2, berry: 3, raw_water: 2 })
export const player = point.extend({
  id: z.string(),
  f: floor,
  stair: z.object({ progress: z.number().min(0).max(1), direction: z.int().min(-1).max(1), flight:z.string().optional() }).optional(),
  jump: z.strictObject({age:count.max(20),from:z.number().min(0).max(.46),launches:z.union([z.literal(1),z.literal(2)])}).optional(),
  look,
  held: z.enum(["bat", "axe", "cup"]).optional(),
  hp: count.max(100),
  energy: z.number(),
  food: z.number(),
  water: z.number(),
  bag,
  gold: count,
  xp: bag,
  seat: z.string(),
  shield: count,
  dead: count,
  tired: count,
  cool: count,
  path: point.array(),
  intent: z.string(),
  angle: z.number(),
  dressed: z.boolean(),
})
export const enemy = point.extend({
  id: z.string(),
  hp: count,
  max: count,
  path: point.array(),
  lane: z.string(),
  hitAt: count,
  focus: z.string(),
  slow: count,
  wave: z.boolean(),
  credit: z.string().array(),
  hurt: count,
  investigate: count,
  immobilized:count.optional(),pushed:count.optional(),
  f:z.union([z.literal(-1),z.literal(0)]).optional(),
  stair:z.object({progress:z.number().min(0).max(1),direction:z.int().min(-1).max(1),flight:z.literal("basement")}).optional(),
  noise: point,
})
export type Enemy = z.infer<typeof enemy>
const edit = z.object({ items:item.array(),look,pending:z.string().optional() })
export const schema = z.object({
  work: workshop.optional(),
  layout:houseLayout.optional(),
  version: z.literal(1),
  id: z.string(),
  slot: z.enum(["normal", "practice", "test"]),
  tick: count,
  seq: count,
  time: count.max(cycle - 1),
  day: count.min(1),
  seed: count,
  p: player,
  items: item.array().max(1000),
  carry: z.string(),
  paused: z.boolean(),
  undo: edit.nullable(),
  house: count,
  craft: count,
  order: z.string().default("slow_mat"),
  storage: bag.default(cupboard),
  discovered: z
    .array(z.enum(["Forest", "School", "Field", "Library"]))
    .max(4)
    .optional(),
  explored: z.boolean().default(false),
  paid: z.string().array(),
  cursor: count,
  bosses: count.max(5),
  wave: count,
  reserve: count,
  waveHP: count,
  units: enemy.array(),
  held: count,
  last: z.string(),
  noise: point,
  heard: count,
  radius: z.number().nonnegative(),
})
export type Player = z.infer<typeof player>
// The simulation owns a short, bounded arc. Horizontal navigation continues on the same floor.
export function jumpHeight(p:Pick<Player,"jump">){
 if(!p.jump)return 0
 const t=p.jump.age/T
 return Math.max(0,Math.min(.82,p.jump.from+3*t-5*t*t))
}
export type State = z.infer<typeof schema> & {
  roomCarried?: string[]
  roomPlayers?: Pick<Player,"id"|"x"|"z"|"f"|"dead">[]
}
export const zombieHit=z.object({id:z.string(),x:z.number(),z:z.number(),f:floor,dead:z.boolean()})
export type ZombieHit=z.infer<typeof zombieHit>
export type RoomHooks = {
  impact?(hit:ZombieHit):void
  players(): Player[]
  housingActors():Player[]
  housingCarries():string[]
  withPlayer<T>(id: string, visit: () => T): T | undefined
  playerKit(id: string): ReturnType<typeof kit> | undefined
  itemOwner(id: string): string | undefined
  canPlace(box: ReturnType<typeof bounds>, floor: Floor, actor: string): boolean
  sleep(): void
  authorize(action: Action): string | undefined
}
export const carriedByAnyone = (s: Pick<State, "carry" | "roomCarried">, id: string) => s.carry === id || !!s.roomCarried?.includes(id)
export function restriction(s: State, clothes = true) {
  const next = clothes ? "change clothes" : "decorate"
  if(s.p.jump)return "Land first, then try again."
  if (s.wave)
    return "ZOMBIE WAVE IN PROGRESS!\nYou can " + next + " when the attack ends and you're safe inside."
  if (clothes ? !insideHouse(s,s.p) : !propertyContains(s,s.p)) return clothes?"GO INSIDE TO CHANGE CLOTHES.":"Go home or into your garden to decorate."
  if (s.units.some(u=>(u.f??0)===s.p.f&&!u.stair&&dist(u,s.p)<10))
    return "A ZOMBIE IS TOO CLOSE!\nMove somewhere safe to " + next + "."
  return ""
}
/** Entry safety for temporary decorating; never a saved pause flag. */
export function makeoverReason(s:State){
  if(s.p.dead||s.p.hp<=0)return "Everyone must be safely home"
  if(s.p.jump||s.p.stair)return "Finish moving between floors first"
  if(s.carry)return "Put down carried furniture first"
  if(!insideHouse(s,s.p))return "Everyone must be inside home"
  if(s.wave||s.units.some(u=>u.hp>0&&(u.wave||u.focus.startsWith("player")||dist(u,s.p)<12)))return "Wait until the zombie threat has passed"
  return ""
}
export function canReachGlass(s: State) {
  const glass = get(s, "window"),
    p = s.p
  return (
    !p.f &&
    !p.stair &&
    !p.seat &&
    !s.carry &&
    !s.craft &&
    glass.hp > 0 &&
    dist(p, glass) <= 2 &&
    clear(
      p,
      glass,
      obstacles(s, 0).filter((b) => b.x !== glass.x || b.z !== glass.z),
      0.1,
    )
  )
}
export const action = z.discriminatedUnion("type", [
  z.strictObject({type:z.literal("jump")}),
  z.object({type:z.literal("broadcast"),cue:z.int().min(2).max(8)}),
  z.object({type:z.literal("lesson"),key:z.enum(["rotate","zoom","map","journal","skip","radio"])}),
  z.object({type:z.literal("journal-view"),page:z.enum(["bag","inspect"]),key:z.string().optional()}),
  z.object({type:z.literal("journal-later"),id:z.string().max(24)}),
  z.object({type:z.literal("journal-track"),id:z.string()}),
  z.object({type:z.literal("journal-settings"),tab:z.int().min(0).max(2).optional(),selected:z.int().min(0).max(50).optional(),collapsed:z.boolean().optional()}),
  z.object({ type: z.literal("travel"), name: z.enum(["Home", "Forest", "School", "Field", "Library"]) }),
  z.object({ type: z.literal("hold"), tool: z.enum(["bat", "axe", "cup"]) }),
  z.object({ type: z.literal("make"), id: z.string(), station:z.string().optional() }),
 z.object({type:z.literal("upgrade"),station:z.string(),id:z.string()}),
 z.object({type:z.literal("bind"),key:z.string().regex(/^[a-z_]{0,32}$/),slot:count.max(9)}),
 z.object({type:z.literal("gear"),key:z.string()}),z.object({type:z.literal("pack"),key:z.string()}),
  z.object({ type: z.literal("transfer"), key: z.string(), take: z.boolean() }),
  z.object({ type: z.literal("furnish"), id:z.string() }),
  z.object({ type: z.literal("free-furnish"), id:z.string() }),
  z.object({ type: z.literal("furniture-remove"), id:z.string() }),
  z.object({ type: z.literal("furniture-approach"), id:z.string() }),
  z.object({ type: z.literal("furniture-discard"), id:z.string() }),
  z.object({ type: z.literal("furniture-damage"), id:z.string(), destroy:z.boolean().optional() }),
  z.object({ type: z.literal("furniture-repair"), id:z.string() }),
  z.object({ type: z.literal("pause-room") }),
  z.object({type:z.literal("house-build"),choice:z.union([z.literal("base"),moduleId]),revision:count}),
  z.object({ type: z.literal("climb"), direction: z.int().min(-1).max(1) }),
  z.object({ type: z.literal("walk"), to: point }),
  z.object({ type: z.literal("use"), id: z.string() }),
  z.object({ type: z.literal("carry"), id: z.string() }),
  z.object({ type: z.literal("place"), to: point, rot: count.max(3) }),
  z.object({ type: z.literal("equip"), look }),
  z.object({ type: z.literal("toggle"), id: z.string() }),
  z.object({
    type: z.enum([
      "pause",
      "resume",
      "undo",
      "cancel",
      "smash",
      "swing",
      "sleep",
      "dusk",
      "craft",
      "mat",
      "eat",
      "drink",
      "repair",
      "stand",
    ]),
  }),
])
export type Action = z.infer<typeof action>
export function radioPosition(s:State){
 const t=s.items.find(i=>i.id==="coffee"&&i.on&&i.f===0&&i.gone<0&&!carriedByAnyone(s,i.id)&&Math.abs(i.x)<9&&Math.abs(i.z)<6)
 return t?{x:t.x+.36,z:t.z}:{x:-4,z:-2}
}
export const get = (s: State, id: string) => s.items.find((i) => i.id === id)!
export const home = (p: Point) => Math.abs(p.x) < 10 && Math.abs(p.z) < 7
export const freshLegacy = (slot: Slot, id: string = slot, playerId = "local"): State => {
  const state = schema.parse({
    work:newKit(),
    version: 1,
    id,
    slot,
    seq: 0,
    tick: 0,
    time: slot === "practice" ? B.clock.previewStartDayElapsed * T : 0,
    day: slot === "practice" ? 3 : 1,
    seed: 134218,
    p: {
      id: playerId,
      ...spawn,
      f: 1,
      look: firstLook,
      hp: 100,
      energy: 100,
      food: 100,
      water: 100,
      bag: {
        ...B.starterPlayer,
        sling: 1,
        wood: 0,
        fiber: slot === "practice" ? 1 : 0,
        slow_mat: 0,
        stone: 0,
        berry: 0,
        raw_water: 0,
      },
      xp: { starter_sling: 1,starter_sling_checked:1,journal_started:1 },
      gold: 0,
      seat: "",
      shield: 0,
      dead: 0,
      tired: 0,
      cool: 0,
      path: [],
      intent: "",
      angle: 0.8,
      dressed: false,
    },
    items: initial(),
    carry: "",
    paused: false,
    undo: null,
    house: 0,
    craft: 0,
    paid: [],
    cursor: 0,
    bosses: 0,
    wave: 0,
    reserve: 0,
    waveHP: 0,
    units: [],
    held: 0,
    last: "",
    noise: pos(0, 0),
    heard: 0,
    radius: 0,
  })
  strengthen(state)
  return state
}
export const fresh = (slot:Slot,id:string=slot,playerId="local"):State=>{
 const s=freshLegacy(slot,id,playerId)
 if(housesEnabled){
  s.layout=newLayout();s.items=moonlightItems();s.work!.defenseItems=[];strengthen(s)
 }
 if(slot==="normal"){
  const point=downstairsStart(s)
  if(!point)throw Error("No safe starting position")
  Object.assign(s.p,point,{f:0})
 }
 return s
}
// Use the same collision and stair access rules for local starts and room joins.
export function downstairsStart(s:State,occupied:readonly Pick<Player,"x"|"z"|"f">[]=[]){
 const boxes=obstacles(s,0)
 const candidates=[pos(-4,-1),pos(-2,-1),pos(4,-1),pos(6,-1),...Array.from({length:187},(_,n)=>pos(n%17-8,Math.floor(n/17)-5))]
 return candidates.find(q=>insideHouse(s,{...q,f:0})&&valid(0,q,boxes)&&
  !occupied.some(p=>p.f===0&&dist(p,q)<.85)&&!!route(0,q,landingOn(s,0),boxes,.26))
}
export function validate(data: unknown, slot: Slot) {
  const s = schema.parse(data)
  // Preserve explicit historical entitlements without inferring one from a full bag.
  if(!s.work){
   const raw=data as {p:Record<string,unknown>,capacity?:unknown,hotbar?:unknown}
   const sizes=[raw.p.packSlots,raw.p.inventoryCapacity,raw.p.capacity,raw.capacity]
     .filter((n):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=B.player.basePackSlots)
   const links=raw.p.hotbar??raw.hotbar
   if(sizes.length||Array.isArray(links)){
    const a=s.work=newKit(Math.max(B.player.basePackSlots,...sizes))
    if(Array.isArray(links))for(const [j,k] of links.slice(0,10).entries()){
     if(typeof k==="string"&&/^[a-z_]{0,32}$/.test(k)){
      const was=a.quick.indexOf(k)
      if(was>=0)a.quick[was]=""
      a.quick[j]=k
     }
    }
   }
  }
  if(s.p.jump&&(s.p.stair||s.p.dead||s.p.seat||s.paused||s.carry))delete s.p.jump
  if (
    s.slot !== slot ||
    new Set(s.items.map((i) => i.id)).size !== s.items.length ||
    (s.carry && !get(s, s.carry)) ||
    (s.p.seat && !get(s, s.p.seat)) ||
    (s.wave && s.time < day)
  )
    throw Error("Slot or item links invalid")
  const order = recipeFor(s.order)
  if (
    !order || (!!s.work?.job && (!s.craft || s.order!==s.work.job.output)) || (s.craft&&!s.work?.job&&!["slow_mat","meal","clean_water","jam","cloth","bat","axe","cup","chair","table"].includes(s.order)) ||
    s.craft > order.seconds * T ||
    s.wave > B.clock.waveLimit * T ||
    s.units.length > 38 || (s.units.length>30&&(!s.wave||s.units.filter(u=>!u.wave).length>30||s.units.filter(u=>u.wave).length>8)) ||
    s.p.energy < 0 ||
    s.p.energy > 100
  )
    throw Error("Invalid simulation state")
  for (const k of ["bat", "axe", "cup", "wood", "fiber", "stone", "meal", "clean_water", "slow_mat"])
    if (!Object.hasOwn(s.p.bag, k)) throw Error("Missing bag entry")
  const defaults = initial()
  const checkItems = (items: Item[]) => {
    const added = /^(berries\d*|stream|kitchen-chair|board|coffee|cabinet|study|bathroom|toybox|locker)$/
    validateLayoutItems(s,items)
    const byId = new Map(items.map((v) => [v.id, v]))
    for (const i of defaults) {
      const a = byId.get(i.id)
      if(s.layout){if(a&&a.kind!==i.kind)throw Error("Invalid existing furniture identity");continue}
      if (!a && (added.test(i.id) || (streaming && i.id.startsWith("grove_")))) {
        items.push({ ...i })
        continue
      }
      if (!a || a.kind !== i.kind || a.w !== i.w || a.d !== i.d) throw Error("Incomplete world")
    }
    if (items.some((v) => !/^[-a-zA-Z0-9_]+$/.test(v.id) || !/^\w+$/.test(v.kind)||!validFreeFurniture(v)||(v.f===2&&!s.layout?.modules.includes("lookout"))||(v.f===-1&&!s.layout?.modules.includes("basement"))))
      throw Error("Invalid item")
  }
  checkItems(s.items);validateLayoutPlayer(s,s.p)
  for(const u of s.units)if((u.f===-1||u.stair)&&!s.layout?.modules.includes("basement"))throw Error("Invalid cellar threat")
  for(const i of s.items)if(furnishing(i.kind)&&i.gone===pendingFree&&i.id!==s.carry)i.gone=storedFurniture
  if (s.undo) checkItems(s.undo.items)
  if (s.p.seat && !["seat","armchair"].includes(get(s,s.p.seat).kind)) throw Error("Invalid seat")
  s.p.bag.berry ??= 0
  s.p.bag.raw_water ??= 0
  if (s.p.stair) {
    const a=findFlight(s,s.p.stair.flight||"legacy")
    if (s.p.seat || s.paused || !a || (s.p.f!==a.low&&s.p.f!==a.high)||dist(s.p, progressPoint(a,s.p.stair.progress)) > 0.001)
      throw Error("Invalid stair position")
  } else if (!s.layout && !s.p.f && s.p.x === 1.5 && s.p.z === 0) Object.assign(s.p, landing[0])
  if((s.p.f===2&&!s.layout?.modules.includes("lookout"))||(s.p.f===-1&&!s.layout?.modules.includes("basement")))throw Error("Invalid player floor")
  strengthen(s)
  if(!s.p.xp.journal_started){
    if(s.p.dressed)record(s,"dress")
    if(s.discovered?.includes("Forest"))record(s,"forest")
    if(behind(s,get(s,"window")))record(s,"window")
    if([get(s,"front"),get(s,"back")].some(open=>behind(s,open)))record(s,"door")
    award(s)
    s.p.xp.journal_started=1
  }
  restoreStarterSlingshot(s)
  return s
}
// Repair pre-fix player records once, even if the old entitlement receipt
// was written without a usable slingshot. Recover existing shared stock
// first; the new receipt is retained by older save readers as an XP key.
export function restoreStarterSlingshot(s: State) {
  const {p,storage}=s
  const firstCheck=!p.xp.starter_sling_checked
  let recovered=false
  if(!p.bag.sling){
    if(storage.sling>0){
      storage.sling--
      p.bag.sling=1
      recovered=true
    }else if(firstCheck){
      p.bag.sling=1
      recovered=true
    }
  }
  p.xp.starter_sling=1
  p.xp.starter_sling_checked=1
  if((firstCheck||recovered)&&p.bag.sling){
    const quick=kit(s).quick
    if(!quick.includes("sling")){
      const slot=quick.indexOf("")
      if(slot>=0)quick[slot]="sling"
    }
  }
}
export const deployed = (s: State) =>
  s.items.filter(
    (i) =>
      i.on && i.gone < 0 && i.id !== s.carry && ["workbench", "stove", "slow_mat", "bumper"].includes(i.kind),
  ).length
export const boost = (n: number) => Math.min(B.waves.extraHpCap, n * B.waves.extraHpPerPlacedCraftOrDefense)
export const range = (i: Item) => Math.max(1.45, Math.max(i.w, i.d) / 2 + 0.91)
export const ids = ["lamp", "rug", "moon", "stars"]
export type Input = { pressure?: number; x: number; z: number; sprint?: boolean }
export function known(s: State, name: string) {
  return name === "Home" || !!s.discovered?.some((k) => k === name)
}
export function travelReason(s: State, name: string) {
  if (!streaming || !stops.some((d) => d.name === name) || !known(s, name)) return "Visit on foot first"
  if (s.wave) return "Fast travel is locked during a zombie wave."
  if (s.p.dead || s.paused || s.p.stair || s.p.seat || s.carry || s.craft)
    return "Stand up, finish your task and put down furniture first."
  if (s.units.some((u) => u.hp > 0 && dist(u, s.p) < 12)) return "Move away from zombies before traveling."
  return ""
}
export class Game {
  entryVisible:(point:Point)=>boolean=()=>false
  shot?:{world:State;from:Point;to:Point;f:Floor;tick:number}
  isSprinting=false
  sprintExhausted=false
 station=""
  room?: RoomHooks
  private plannedBoxes=new Map<string,Set<string>>()
  clearRoomRoute(id:string){this.plannedBoxes.delete(id)}
  private boxKey(b:ReturnType<typeof bounds>){return [b.x,b.z,b.w,b.d].join(":")}
  constructor(public s: State) {strengthen(s);if(s.items.some(i=>i.id.startsWith("supply_")))seedYard(s)}
  participants(): Player[] {return this.room?.players() ?? [this.s.p]}
  withPlayer<T>(id: string, visit: () => T): T | undefined {
    return this.room ? this.room.withPlayer(id, visit) : id === this.s.p.id ? visit() : undefined
  }
  playerKit(id: string) { return this.room?.playerKit(id) ?? kit(this.s) }
  deviceOwner(id: string) { return this.room ? this.room.itemOwner(id) : this.s.p.id }
  events: { text: string; panel?: string; hit?:ZombieHit; item?:Pick<Item,"id"|"kind"> }[] = []
  changed = false
  makeover = false
  beginMakeover(){
    if(makeoverReason(this.s))return false
    this.makeover=true;this.s.paused=false;this.s.undo=null
    this.s.p.path=[];this.s.p.intent="";this.clearRoomRoute(this.s.p.id)
    return true
  }
  endMakeover(){
    this.makeover=false;this.s.paused=false;this.s.undo=null
    this.s.p.path=[];this.s.p.intent="";this.clearRoomRoute(this.s.p.id)
    if(this.s.p.stair)this.s.p.stair.direction=0
  }
  /** Only navigation runs here: no clock, survival, rewards, AI, or production. */
  tickMakeover(input:Input={x:0,z:0}){
    const s=this.s,p=s.p
    this.isSprinting=false;this.sprintExhausted=false
    if(p.dead)return
    const speed=(s.carry?1.8:2.4)/T,n=Math.hypot(input.x,input.z)
    if(p.stair){this.stepStairs(input,speed);this.changed=true;return}
    const boxes=obstacles(s,p.f)
    if(n){
      this.stand();p.path=[];p.intent="";this.clearRoomRoute(p.id)
      p.angle=Math.atan2(input.x,input.z)
      const flight=flightAt(s,p.f).find(a=>{
        const gate=endpoint(a,p.f),other=endpoint(a,p.f===a.low?a.high:a.low)
        return insideHouse(s,{...other,f:p.f===a.low?a.high:a.low})&&input.x*(other.x-gate.x)+input.z*(other.z-gate.z)>0&&Math.abs(input.z)+1e-6>=Math.abs(input.x)&&Math.abs(p.x-gate.x)<.41&&Math.abs(p.z-gate.z)<.43&&this.openStairs(a)&&clear(p,gate,boxes,.4)
      })
      if(flight){
        const gate=endpoint(flight,p.f);follow(p,[gate],speed)
        if(dist(p,gate)<.001)p.stair={progress:p.f===flight.high?1:0,direction:0,...(s.layout?{flight:flight.id}:{})}
      }else for(const axis of ["x","z"] as const){
        const q={...p,[axis]:p[axis]+input[axis]*speed/n*Math.min(1,Math.max(0,input.pressure??1))}
        if(insideHouse(s,q)&&valid(p.f,q,boxes))p[axis]=q[axis]
      }
      this.changed=true
    }else if(p.path.length){
      const target=p.path[0],length=dist(p,target),fraction=Math.min(1,speed/Math.max(.0001,length))
      const q={...p,x:p.x+(target.x-p.x)*fraction,z:p.z+(target.z-p.z)*fraction}
      if(!insideHouse(s,q)||!valid(p.f,q,boxes)||!clear(p,q,boxes)){p.path=[];p.intent="";return}
      p.angle=Math.atan2(target.x-p.x,target.z-p.z);Object.assign(p,{x:q.x,z:q.z})
      if(length<=speed)p.path.shift()
      if(!p.path.length&&p.intent&&get(s,p.intent)?.kind==="stairs")this.arrive()
      this.changed=true
    }
  }
  private makeoverDenied(a:Action):string|undefined{
    if(!this.makeover)return
    const allowed=["walk","climb","stand","cancel","carry","place","free-furnish","furniture-approach","furniture-remove","furniture-discard","toggle","equip"]
    if(a.type==="use"){
      const i=get(this.s,a.id),flight=i?.kind==="stairs"?findFlight(this.s,i.id):undefined
      if(flight&&insideHouse(this.s,{...endpoint(flight,this.s.p.f===flight.low?flight.high:flight.low),f:this.s.p.f===flight.low?flight.high:flight.low}))return
    }
    if(!allowed.includes(a.type))return "Makeover Time · Resume to continue gameplay"
    if(a.type==="walk"&&!insideHouse(this.s,{...a.to,f:this.s.p.f}))return "Stay inside during Makeover Time"
    if(a.type==="place"&&!insideHouse(this.s,{...a.to,f:this.s.p.f}))return "Decorate indoors during Makeover Time"
    if(a.type==="carry"&&!ordinaryFurniture(get(this.s,a.id)?.kind))return "Choose household furniture during Makeover Time"
    if(a.type==="cancel"&&this.s.craft&&!this.s.carry)return "Crafting is frozen until everyone resumes"
  }
  note(text: string, panel?: string, item?:Pick<Item,"id"|"kind">) {
    this.events.push({ text, panel, ...(item?{item:{id:item.id,kind:item.kind}}:{}) })
  }
  learn(key:string,amount=1){
    // Recording alone would bank quest credit for the first ordinary tick.
    if(this.makeover)return
    record(this.s,key,amount)
    award(this.s,message=>this.note(message))
    this.changed=true
  }
  random() {
    return (this.s.seed = (Math.imul(this.s.seed, 1664525) + 1013904223) >>> 0) / 4294967296
  }
  remember() {
    if(this.room)return
    const s = this.s
    const held=get(s,s.carry)
    s.undo = { items: structuredClone(s.items), look: { ...s.p.look },...(held&&!held.on&&held.gone<0&&(held.id.startsWith("made_")||held.id.startsWith("free_"))?{pending:held.id}:{}) }
  }
  sound(r: number, point: Point & { f?: Floor }, deliberate = false) {
    const floor = point.f ?? 0
    if(floor>0)return
    if(this.makeover)return
    const indoor = insideHouse(this.s,point)
    const s = this.s
    // Process genuine local evidence immediately so simultaneous independent
    // sounds cannot overwrite each other before the next AI step.
    for (const unit of s.units) {
      if((unit.f??0)!==floor||unit.stair||dist(unit,point)>r)continue
      if (indoor !== insideHouse(s,unit) && (!deliberate || indoor)) continue
      unit.noise = pos(point.x, point.z)
      unit.investigate = s.tick + combatRules.pursuitSeconds * T
    }
    Object.assign(s, { heard: 0, radius: r, noise: pos(point.x, point.z) })
  }
  go(to: Point, id = "", radius = 0.36) {
    const s = this.s,
      p = s.p
    if (s.paused) return this.note("Finish your makeover to walk")
    if (p.seat) this.stand()
    const stairs = get(s, id)?.kind === "stairs"
    const boxes = obstacles(s, p.f,!!p.jump)
    const a=stairs?findFlight(s,id):undefined
    const gate=a?endpoint(a,p.f):landingOn(s,p.f)
    const path = stairs ? route(p.f,p,gate,boxes,s.layout?.45:.26) : route(p.f, p, to, boxes, radius)
    if (stairs && path) {
      if (!a||!this.openStairs(a) || !clear(path.at(-1) ?? p, gate, boxes, 0.4)) {
        p.path = []
        p.intent = ""
        return this.note("Clear both stair landings first")
      }
      if (dist(path.at(-1) ?? p, gate) > 0.001) path.push({ ...gate })
    }
    if (!path) {
      p.path = []
      p.intent = ""
      return this.note("No clear path. Try a spot nearby.")
    }
    p.path = path
    p.intent = id
    if(this.room)this.plannedBoxes.set(p.id,new Set(boxes.map(b=>this.boxKey(b))))
    if (!path.length && id) this.arrive()
  }
  private openStairs(a:Flight) {
    return valid(a.low,a.from,obstacles(this.s,a.low))&&valid(a.high,a.to,obstacles(this.s,a.high))
  }
  // Keep the owning floor until the player steps off. The single progress value
  // is measured up the flight, independent of camera, speed, or facing.
  private driveStairs(direction: number) {
    const p = this.s.p
    if (!p.stair) return
    p.stair.direction = direction
    const a=findFlight(this.s,p.stair.flight||"legacy")!
    p.path = direction ? [{ ...(direction>0?a.to:a.from) }] : []
    if(direction)p.angle=Math.atan2((a.to.x-a.from.x)*direction,(a.to.z-a.from.z)*direction)
    this.changed = true
  }
  private stepStairs(input: Input, speed: number) {
    const s = this.s,
      p = s.p,
      stair = p.stair!
    const manual = input.x !== 0 || input.z !== 0
    if (manual && stair.direction) this.driveStairs(0)
    const a=findFlight(s,stair.flight||"legacy")!
    const direction = manual ? Math.sign(input.x*(a.to.x-a.from.x)+input.z*(a.to.z-a.from.z)) : stair.direction
    if (!direction) return
    p.angle=Math.atan2((a.to.x-a.from.x)*direction,(a.to.z-a.from.z)*direction)
    stair.progress = Math.max(
      0,
      Math.min(1, stair.progress + (direction * speed) / Math.hypot(dist(a.from,a.to),rise)),
    )
    Object.assign(p,progressPoint(a,stair.progress))
    if (stair.progress > 0 && stair.progress < 1) return
    const previousFloor=p.f
    p.f = stair.progress === 1 ? a.high : a.low
    if(previousFloor!==p.f)this.learn("stairs")
    if(previousFloor===0&&p.f===1&&s.slot==="normal")this.learn("upstairs")
    if(previousFloor===1&&p.f===0&&s.carry)this.learn("carried_down")
    delete p.stair
    p.path = []
    this.changed = true
    this.note(
      p.f===2
        ? "Lookout · Use the stairs to return upstairs"
        : p.f===-1
          ? "Basement · Use the rear stairs to return outside"
        : p.f===1
        ? "Upstairs · Tap your bed to sleep"
        : get(s,s.carry)?.kind==="bookcase"
          ? "Kitchen · Tap Barricade to fit your shelf"
          : "Downstairs · Kitchen to the left",
    )
  }
  stand() {
    const p = this.s.p
    if (p.seat) {
      get(this.s, p.seat).owner = ""
      p.seat = ""
    }
  }
  arrive() {
    const s = this.s,
      p = s.p,
      id = p.intent
    p.intent = ""
    if(id==="radio_pickup"){
      if(!p.f&&!p.stair&&s.slot==="normal"&&!p.xp.quest_radio&&!p.dead&&dist(p,radioPosition(s))<=2.5){
        this.learn("radio")
        this.note("Radio added to Bag")
      }
      return
    }
    const i = get(s, id)
    if (!i || i.f !== p.f || carriedByAnyone(s,id)) return
    if ((i.kind==="door"||i.kind==="window")&&s.carry&&heavyKinds.has(get(s,s.carry)?.kind)){
      const fit=this.barricadeFit(i)
      if(fit&&dist(p,fit.q)<=3&&typeof this.placement(fit.q,fit.q.rot)!=="string"){this.place(fit.q,fit.q.rot);return}
    }
    if((i.kind!=="stairs"&&dist(p,i)>range(i)+.15)||(!i.on&&i.kind!=="door"&&i.kind!=="window"))return
    const refused=this.room?.authorize({type:"use",id})
    if(refused)return this.note(refused)
    this.changed = true
    if(i.kind.startsWith("supply_")){this.note(gather(s,i));return}
    if (i.kind === "stairs") {
      // An older save can still contain an approach to the old interaction radius.
      const a=findFlight(s,i.id)
      if(!a)return
      if(dist(p,endpoint(a,p.f))>.001)return this.go(i,i.id)
      if(!this.openStairs(a))return this.note("Clear both stair landings first")
      p.stair={progress:p.f===a.high?1:0,direction:0,...(s.layout?{flight:a.id}:{})}
      this.driveStairs(p.f===a.high?-1:1)
    } else if (i.kind === "seat"||i.kind==="armchair") {
      if (i.owner) return this.note("This seat is taken")
      p.seat = id
      i.owner = p.id
      this.note("All cozy! Move to get up.")
    } else if (i.kind === "wardrobe" || furnishing(i.kind)?.shape==="wardrobe") {
      this.command({ type: "pause" })
      this.note("", "look")
    } else if (i.kind === "bed" || furnishing(i.kind)?.shape==="bed") {this.learn("bed");this.command({ type: "sleep" })}
    else if (i.kind === "bookcase") this.command({ type: "carry", id })
    else if (storageKinds.includes(i.kind)) {if(i.kind==="cupboard")this.learn("cupboard");this.note("", "storage")}
    else if(stations.has(i.kind)){this.learn("station");this.learn(i.kind==="workbench"?"bench":i.kind);this.station=i.id;this.note("",i.kind)}
    else if(deployable(i.kind)) activate(this,i)
    else if (i.kind === "well" || i.kind === "sink") {
      const qty=kit(s).weapon==="bucket"&&p.bag.bucket?3:1
      if (!s.craft && (p.bag.cup||p.bag.bucket)) {
        p.bag.raw_water+=qty
        this.learn("water",qty)
        this.note("Cup filled · Boil at the stove")
      } else this.note("Bring your cup or bucket and finish crafting first")
    } else if (["tree", "fiber", "stone", "berry"].includes(i.kind)) {
      if (i.gone >= 0) return this.note("Growing back soon")
      if (s.craft) return this.note("Finish crafting first")
      if (s.carry) return this.note("Put the furniture down first")
      if (p.cool) {
        p.intent = id
        return
      }
      if (i.kind === "tree" && !p.bag.axe&&!kit(s).weapon.endsWith("axe")) return this.note("Chopping requires an axe · Check your bag")
      p.cool = Math.ceil(9/(kit(s).weapon.endsWith("axe")?tier(kit(s).weapon):1)/(kit(s).wear.hands?1.25:1))
      this.sound(i.kind === "tree" ? combatRules.hearing.chop : combatRules.hearing.walk, p)
      if (--i.hp > 0) return this.note("Chop! " + i.hp + " more")
      i.gone = s.day
      p.xp.gathering = (p.xp.gathering || 0) + 1
      if (i.kind === "tree") {
        p.bag.wood += 4
        p.bag.resin = (p.bag.resin || 0) + 1
        this.learn("tree")
        this.note("+4 wood  ·  +1 resin")
      } else {
        const n = i.kind === "stone" ? 3 : 2 + Math.floor(this.random() * 3)
        p.bag[i.kind] += n
        if(i.kind==="fiber")this.learn("fiber_hand",n)
        if(i.kind==="stone")this.learn("stone",n)
        if(i.kind==="berry")this.learn("berries",n)
        this.note("+" + n + " " + i.kind)
      }
    } else if (i.kind === "slow_mat") {
      if (i.charges > 0) this.note(i.charges + " uses left")
      else if (p.bag.wood) {
        p.bag.wood--
        i.charges = 10
        this.note("Slow mat recharged!")
      } else this.note("Bring 1 wood to recharge")
    } else if ((i.kind==="door"||i.kind==="window")&&s.carry&&heavyKinds.has(get(s,s.carry)?.kind)){
      const fit=this.barricadeFit(i)
      if(fit){if(typeof this.placement(fit.q,fit.q.rot)!=="string")this.place(fit.q,fit.q.rot);else this.go(fit.stand,i.id,.2)}
    } else if (i.kind === "door" || i.kind === "gate") {
      this.learn("defense")
      if(s.p.xp.quest_prepared||s.p.xp.done_wave&&!repairable(s).length)this.learn("repair")
      const dir = i.z > 0 ? 1 : -1
      const out=(p.z-i.z)*dir<0
      const distance=i.f===-1?1:1.5
      this.go(pos(i.x,i.z+dir*(out?distance:-distance)))
    } else if (i.id === "window" && get(s,s.carry)?.kind==="bookcase") {
      this.command({ type: "place", to: socket, rot: 1 })
    } else if (i.kind === "window") {this.learn("glass");this.learn("defense");if(s.p.xp.quest_prepared||s.p.xp.done_wave&&!repairable(s).length)this.learn("repair");this.note("Glass " + i.hp + "/60 · Carry heavy furniture here to block it")}
    else if (i.kind === "locked") this.note("This house is locked")
    else if(ordinaryFurniture(i.kind)) this.command({type:"carry",id})
    else this.note(label[i.kind] || "Home")
  }
  command(a: Action) {
    const s = this.s,
      p = s.p
    if (p.dead) return
    const refused=this.makeoverDenied(a)||this.room?.authorize(a)
    if(refused)return this.note(refused)
    if(a.type==="broadcast"){
      // Cosmetic receipt only. The room selects the authenticated actor.
      if(s.slot==="normal"&&p.xp.quest_radio){
        const key="radio_"+"abcdefgh"[a.cue-1]
        if(!p.xp[key]){p.xp[key]=1;p.xp.radio_last=a.cue;s.seq++;this.changed=true}
      }
      return
    }
    if(a.type==="jump"){
      if(s.paused||p.stair||s.carry||p.jump?.launches===2||p.jump?.age===0)return this.note(p.stair?"Finish the stairs before jumping":s.carry?"Put down the furniture to jump":p.jump?"Land before jumping again":"Finish your room edit first")
      if(!valid(p.f,p,obstacles(s,p.f,true)))return this.note("Move clear of the doorway or furniture to jump")
      const launches=p.jump?2:1,from=jumpHeight(p)
      this.stand();p.intent="";p.jump={age:0,from,launches};s.seq++;this.changed=true
      if(launches===1)this.note("Jump again in the air to double jump")
      else this.note("Double jump!")
      return
    }
    if(p.jump&&!['walk','swing','smash','hold','gear','bind','journal-view','journal-settings','journal-track','cancel','stand','resume'].includes(a.type))return this.note("Land first, then try again")
    if(a.type==="house-build"){
      if(!housesEnabled)return this.note("House construction is temporarily paused")
      const result=applyHouse(s,a.choice,a.revision,this.room?.housingActors()??[s.p],this.room?.housingCarries()??[])
      if(!result.ok)return this.note(result.reason)
      s.items=result.state.items;s.layout=result.state.layout;s.undo=null; s.seq++;this.changed=true;strengthen(s)
      if(s.items.some(yardSite))seedYard(s)
      this.note("House updated · Saved with your furniture","room");return
    }
    if (s.paused && !["equip", "toggle", "carry", "place", "undo", "cancel", "resume", "free-furnish", "furniture-remove", "furniture-discard", "furniture-damage", "furniture-repair"].includes(a.type))
      return this.note("Time paused · Finish your makeover first")
    s.seq++
    this.changed = true
    if (p.stair) {
      if (a.type === "climb") return this.driveStairs(a.direction)
      if (a.type === "walk") {const f=findFlight(s,p.stair.flight||"legacy")!;return this.driveStairs(Math.sign((a.to.x-p.x)*(f.to.x-f.from.x)+(a.to.z-p.z)*(f.to.z-f.from.z)))}
      if (a.type === "use" && get(s, a.id)?.kind === "stairs")
        return this.driveStairs(a.id === findFlight(s,p.stair.flight||"legacy")?.lowId ? 1 : -1)
      if (a.type === "cancel" || a.type === "stand") return this.driveStairs(0)
      return this.note("Step off the stairs first")
    }
    switch (a.type) {
      case "lesson":
        if(s.slot!=="normal")break
        if(a.key==="radio"){
          if(p.f!==0||p.stair||s.slot!=="normal"||p.xp.quest_radio)break
          if(dist(p,radioPosition(s))>4)return this.go(radioPosition(s),"radio_pickup",2)
          this.learn("radio")
          this.note("Radio added to Bag")
        }else if(a.key==="skip"){this.learn("rotate");this.learn("zoom")}
        else this.learn(a.key)
        break
      case "journal-view":
        if(a.page==="bag"||a.key&&!Object.hasOwn(Object.prototype,a.key)&&Object.hasOwn(p.bag,a.key)&&p.bag[a.key]>0)this.learn(a.page)
        break
      case "journal-settings":
        if(a.tab!==undefined)p.xp.journal_tab=a.tab
        if(a.selected!==undefined)p.xp.journal_selected=a.selected
        if(a.collapsed!==undefined)p.xp.quest_collapsed=Number(a.collapsed)
        this.changed=true
        break
      case "journal-later":defer(s,a.id);this.changed=true;break
      case "journal-track": {
        const quest=(s.slot==="practice"?legacy:quests).find(q=>q.id===a.id)
        if(quest){toggleTrack(s,quest);if(s.slot==="normal"&&supplyGoal(a.id)&&!s.items.some(yardSite))seedSites(s);this.changed=true}
        break
      }
      case "travel": {
        const why = travelReason(s, a.name)
        if (why) return this.note(why)
        const target = stops.find((d) => d.name === a.name)!
        const boxes = obstacles(s, 0)
        for (const [dx, dz] of [
          [0, 0],
          [-1, 0],
          [1, 0],
          [0, 1],
          [0, -1],
          [-2, 0],
          [2, 0],
          [0, 2],
        ]) {
          const q = pos(target.x + dx, target.z + dz)
          if (!valid(0, q, boxes) || s.units.some((u) => u.hp > 0 && dist(q, u) < 12)) continue
          Object.assign(p, q, { f: 0, path: [], intent: "" })
          return this.note("Arrived · " + a.name)
        }
        return this.note("No safe landing here. Try again later.")
      }
      case "pause":
      case "pause-room":
        if (restriction(s,a.type==="pause")) return this.note(restriction(s,a.type==="pause"))
        s.paused = true
        p.path = []
        p.intent = ""
        s.undo = null
        break
      case "resume":
        s.paused = false
        s.undo = null
        break
      case "equip":
        if ((s.paused||this.makeover) && !restriction(s,true)) {
          this.remember()
          const chosen=look.parse(a.look)
          // Pre-studio commands have no extension data and keep their original replay state.
          if(chosen.details===undefined&&p.xp.avatar_base===undefined&&chosen.brow===undefined)p.look=chosen
          else setAppearance(p,chosen)
          p.dressed = true
          this.learn("dress")
        }
        break
      case "toggle":
        if ((s.paused||this.makeover) && ids.includes(a.id)) {
          this.remember()
          const i = get(s, a.id)
          if(i.gone===storedFurniture||!i.hp)return this.note("Restore or repair this decoration in Room")
          i.on = !i.on
        }
        break
      case "undo":
        if (s.paused && s.undo) {
          s.items = s.undo.items
          if(s.items.some(i=>i.id.startsWith("supply_")))seedYard(s)
          if(p.xp.avatar_base!==undefined)setAppearance(p,s.undo.look)
          else p.look = s.undo.look
          s.carry=s.undo.pending&&s.items.some(i=>i.id===s.undo?.pending&&!i.on&&i.gone<0&&(i.id.startsWith("made_")||i.id.startsWith("free_")))?s.undo.pending:""
          s.undo=null
        }
        break
      case "walk":
        this.go(a.to)
        break
      case "use": {
        const i = get(s, a.id)
        if (!i || i.f !== p.f || carriedByAnyone(s, i.id)) return
        if (i.kind === "locked") return this.note("Locked home · Bluebell Lane")
        if((i.kind==="door"||i.kind==="window")&&heavyKinds.has(get(s,s.carry)?.kind)){
          const fit=this.barricadeFit(i)
          if(!fit)return this.note("Clear space beside the opening first")
          this.go(fit.stand,i.id,.2)
        } else if (i.id === "window") this.go(pos(-8.5, 3.5), i.id, 0.2)
        else this.go(i, i.id, range(i))
        break
      }
      case "stand":
        this.stand()
        break
      case "carry": {
        const i = get(s, a.id)
        if (
          !i ||
          (i.f !== p.f&&i.gone!==storedFurniture) ||
          (i.gone >= 0 && i.gone!==storedFurniture) ||
          (maximum(i.kind)>0&&!i.hp && i.gone!==storedFurniture) ||
          s.carry || carriedByAnyone(s, i.id) ||
          i.owner ||
          !ordinaryFurniture(i.kind)&&!heavyKinds.has(i.kind)&&!deployable(i.kind) && !stations.has(i.kind) ||
          (i.gone!==storedFurniture && (this.room||!s.paused) && dist(p, i) > range(i))
        )
          return this.note("Move closer or choose an empty seat")
        if(i.gone===storedFurniture&&restriction(s,false))return this.note("Restore furniture only when safe at home")
        if ((!i.on&&i.gone!==storedFurniture&&!["moon","stars","lamp","rug"].includes(i.kind)) || s.craft) return this.note("Finish your task first")
        p.path = []
        p.intent = ""
        s.carry = i.id
        if(["bookcase","sofa","wardrobe","dresser","cabinet","table","chest","crate","large_crate"].includes(i.kind))this.learn("carry")
        this.note("Carrying " + furnitureName(i,label[i.kind]||i.kind.replaceAll("_"," ")) + " · Tap a spot or use stairs",undefined,i)
        break
      }
      case "place":
        this.place(a.to, a.rot)
        break
      case "cancel":
        this.cancelWork()
        break
      case "transfer":
        {const result=transfer(s,a.key,a.take);if(result.startsWith("Stored "))this.learn("stored");this.note(result,"storage")}
        break
      case "make":
        this.note(startOrder(s,a.id,a.station))
 break
 case "upgrade":this.note(startOrder(s,a.id,a.station,true));break
 case "bind":this.note(bind(s,a.slot,a.key));break
 case "gear":this.note(useGear(s,a.key));if(kit(s).weapon===a.key&&["sling","axe","bat"].includes(a.key))this.learn(a.key);break
 case "pack":this.note(changePack(s,a.key))
        break
      case "free-furnish": {
        const option=furnitureChoice(a.id)
        if(s.items.length>=1000)return this.note("Home furniture limit reached · Discard stored free furniture in Room")
        if(!option||s.carry||s.craft||restriction(s,false))return this.note("Choose furniture at home with empty hands")
        const i=prop("free_"+s.seq,option.kind,p.f,p.x,p.z,option.w,option.d,0,maximum(option.kind))
        if(s.paused)this.remember()
        i.on=false;i.gone=pendingFree;s.items.push(i);s.carry=i.id
        this.note("Free · Tap a spot, then Place",undefined,i)
        break
      }
      case "furniture-approach": {
        const i=get(s,a.id)
        if(!i||i.f!==p.f||i.gone>=0||carriedByAnyone(s,i.id))return this.note("That furniture is unavailable")
        this.go(i,"",Math.max(.45,range(i)-.18));break
      }
      case "furniture-discard": {
        const i=get(s,a.id)
        if(!i||!furnishing(i.kind)||i.gone!==storedFurniture||carriedByAnyone(s,i.id)||restriction(s,false))return this.note("Only stored free furniture can be discarded")
        if(s.paused)this.remember()
        s.items.splice(s.items.indexOf(i),1);this.note("Discarded · No reward or materials")
        break
      }
      case "furniture-remove":
      case "furniture-damage":
      case "furniture-repair": {
        const i=get(s,a.id)
        if(!i||!ordinaryFurniture(i.kind)||i.f!==p.f||i.gone===storedFurniture||i.gone>=0||carriedByAnyone(s,i.id)||i.owner||s.craft||s.carry||restriction(s,false)||((this.room||!s.paused)&&dist(p,i)>range(i)))return this.note("Move closer to unused furniture in safety")
        if(a.type==="furniture-repair"){
          const result=repairDefense(s,i);this.note(result,undefined,i);break
        }
        if(s.paused)this.remember()
        if(a.type==="furniture-remove"){
          i.on=false;i.gone=storedFurniture;this.note("Stored safely · Restore from Room",undefined,i)
        }else{
          const held=p.held??"bat"
          if(held==="cup"||!p.bag[held])return this.note("Equip a bat or axe to break furniture")
          if(!i.hp)return this.note("This is already broken")
          i.hp=a.destroy?0:Math.max(0,i.hp-100)
          if(!i.hp)i.on=false
          this.sound(combatRules.hearing.construction,p)
          this.note(i.hp?"Damaged · "+i.hp+" HP":"Broken · Repair or store it",undefined,i)
        }
        break
      }
      case "furnish": {
        if (!deployable(a.id)||s.items.length>=1000||s.carry || s.craft || !insideHouse(s,p) || !p.bag[a.id])
          return this.note("Use this inside with empty hands")
        const i = prop(
          "made_" + s.seq,
          a.id === "chair" ? "seat" : a.id,
          p.f,
          p.x,
          p.z,
          a.id === "chair" ? 0.94 : a.id==="long_table"?2.8:a.id==="storage_wall"?2.6:a.id==="large_crate"?1.65:device(a.id)||barriers.includes(a.id)?0:stations.has(a.id)?1.4:a.id==="bookcase"?1.6:1.1,
          a.id === "chair" ? 0.94 : a.id==="bookcase"?.58:1.3,
        )
        if(device(i.kind))i.charges=Object.entries(B.tools).find(([key])=>key===i.kind)?.[1].charges??10
        if(barriers.includes(i.kind))i.hp=40*(recipeFor(i.kind)?.level||1)
        if(maximum(i.kind)){i.hp=maximum(i.kind);(kit(s).defenseItems??=[]).push(i.id)}
        i.on = false
        s.items.push(i)
        p.bag[a.id]--
        s.carry = i.id
        this.note("Tap a spot, then Place",undefined,i)
        break
      }
      case "sleep":
        if (!s.items.some((i) => i.f === p.f && (i.kind === "bed"||furnishing(i.kind)?.shape==="bed") && i.on&&i.hp>0&&dist(p, i) <= range(i)))
          return this.note("Head to a bed upstairs")
        if (s.time < day || s.wave) return this.note(s.wave ? "Wait until the wave ends" : "Sleep after dusk")
        if (this.room) this.room.sleep()
        else this.dawn(true)
        break
      case "dusk":
        if (s.slot === "practice" && s.day === 3 && s.time < day) {
          if (s.craft || s.carry) return this.note("Finish carrying or crafting first")
          s.time = day
          this.startWave()
        }
        break
      case "craft":
        this.note(startOrder(s, "slow_mat"))
        break
      case "mat": {
        if(!p.bag.slow_mat||p.f!==0||s.items.length>=1000)return this.note("Bring a slow mat to a ground-floor entrance")
        const mats=s.items.filter(i=>i.kind==="slow_mat"&&i.f===0&&i.on&&i.gone<0)
        // Keep the fixed Night 3 practice setup. In a normal house every player
        // can place a distinct mat outside a nearby entrance, without stacking.
        let site:Point|undefined
        if(s.slot==="practice"){
          if(!s.items.some(i=>i.kind==="slow_mat")&&dist(p,approach)<4.6)site=approach
        }else{
          const sites=[
            approach,...openings(s).flatMap(i=>[0,-2.5,2.5].map(offset=>i.kind==="window"
              ?pos(i.x-1.5,i.z+offset):pos(i.x+offset,i.z+Math.sign(i.z)*1.5))),
          ]
          const boxes=obstacles(s,0)
          site=sites.filter(q=>dist(p,q)<4.6&&
            !insideHouse(s,{...q,f:0})&&valid(0,q,boxes)&&mats.every(i=>dist(i,q)>=2.2))
            .sort((a,b)=>dist(p,a)-dist(p,b))[0]
        }
        if(!site)return this.note(s.slot==="practice"?"Stand by the kitchen window with a new mat":"Find a clear spot near another door or window")
        const i=prop("mat"+s.seq,"slow_mat",0,site.x,site.z)
        i.charges=10
        s.items.push(i)
        p.bag.slow_mat--
        this.learn("trap_place")
        this.note(s.slot==="practice"?"Mat placed outside the kitchen window":"Slow mat placed near an entrance")
        break
      }
      case "eat":
        if (p.bag.meal) {
          p.bag.meal--
          this.learn("eat")
          p.hp = Math.min(100, p.hp + 25)
          p.food = Math.min(100, p.food + 45)
          this.note("Yum! +25 health")
        } else this.note("No meals left · Cook at the stove")
        break
      case "drink":
        if (p.bag.clean_water) {
          p.bag.clean_water--
          this.learn("drink")
          p.water = Math.min(100, p.water + 50)
          this.note("Refreshing! +50 water")
        } else this.note("Fill your cup and boil water at the stove")
        break
      case "repair": {
        const i=repairable(s)[0]
        if(!i)return this.note("Approach a damaged defense")
        const result=repairDefense(s,i)
        if(result==="Repaired"){if(heavyKinds.has(i.kind)||exteriorKinds.has(i.kind)||i.kind==="door"||i.kind==="window")this.learn("repair");this.note((label[i.kind]||i.kind)+" · "+i.hp+" HP")}else this.note(result)
        break
      }
      case "hold":
        kit(s).weapon=""
        if (!p.bag[a.tool]) return this.note("Check your bag for this tool")
        p.held = a.tool
        this.learn(a.tool)
        break
      case "smash": {
        if (!canReachGlass(s)) return this.note("Stand beside intact kitchen glass with the opening clear")
        if (p.cool) return this.note("Wait for the swing to finish")
        const weapon = p.held ?? "bat"
        if (weapon === "cup" || !p.bag[weapon]) return this.note("Equip the bat or axe to strike glass")
        const glass = get(s, "window")
        p.angle = Math.atan2(glass.x - p.x, glass.z - p.z)
        p.cool = 14
        this.sound(combatRules.hearing.windowHit, p)
        glass.hp = Math.max(0, glass.hp - 12)
        this.note(glass.hp ? "Crack! Glass " + glass.hp + "/60" : "Glass shattered · Repair with wood")
        break
      }
      case "swing":
        this.swing()
        break
    }
  }
  cancelWork(){
    const s=this.s,p=s.p,held=get(s,s.carry)
    if(held?.id.startsWith("free_")&&!held.on&&held.gone===pendingFree){s.items.splice(s.items.indexOf(held),1);s.undo=null}
    if(held?.id.startsWith("made_")&&!held.on&&held.gone===-1){
      const key=held.kind==="seat"?"chair":held.kind
      s.undo=null;p.bag[key]=(p.bag[key]||0)+1;s.items.splice(s.items.indexOf(held),1)
    }
    if(held?.on&&held.w&&held.f===p.f&&near(p,bounds(held)))Object.assign(p,landingOn(s,p.f))
    s.carry="";p.path=[];p.intent=""
    if(s.craft&&!s.paused&&!this.makeover)this.note(settle(s,true))
    this.changed=true
  }
  private placement(q: Point, rot: number, at?:Point) {
    const s = this.s,
      p = s.p,
      i = get(s, s.carry)
    if (!i) return "Missing"
    let x = Math.round(q.x * 4) / 4,
      z = Math.round(q.z * 4) / 4
    const exterior=exteriorKinds.has(i.kind)
    const options=(open:Item)=>exterior?[exteriorAlignment(i,open)]:alignmentOptions(s,i,open)
    const snap = heavyKinds.has(i.kind)||exterior ? openings(s).find(open=>options(open).some(candidate=>dist({x,z},candidate)<1.2)) : undefined
    if(exterior&&snap&&(/door|gate/.test(i.kind)!==(snap.kind==="door")))return "Choose a matching entrance or window"
    if(snap){const best=options(snap).sort((a,b)=>dist({x,z},a)-dist({x,z},b)||Number(b.rot===rot)-Number(a.rot===rot))[0];({x,z,rot}=best)}
    if(["curtain","painting","mirror","clock"].includes(furnishing(i.kind)?.shape||"")){
      const candidates=layoutWalls(s,p.f).map(b=>{
        const vertical=b.d>b.w, side=vertical?Math.sign(p.x-b.x)||1:Math.sign(p.z-b.z)||1
        const a=vertical?{x:b.x+side*(b.w/2+.12),z:Math.max(b.z-b.d/2+.4,Math.min(b.z+b.d/2-.4,z)),rot:side>0?1:3}:{x:Math.max(b.x-b.w/2+.4,Math.min(b.x+b.w/2-.4,x)),z:b.z+side*(b.d/2+.12),rot:side>0?0:2}
        return {a,d:dist(a,{x,z})}
      }).sort((a,b)=>a.d-b.d)
      if(!candidates.length||candidates[0].d>1.75)return "Hang this decoration beside a wall"
      ;({x,z,rot}=candidates[0].a)
    }
    if(exterior&&s.items.some(other=>other.id!==i.id&&other.f===p.f&&other.hp>0&&exteriorKinds.has(other.kind)&&dist(other,{x,z})<.85))return "Move the existing defense first"
    if(snap&&!exterior&&behind(s,snap))return "Move the existing furniture barricade first"
    const b = exterior?defenseBox({...i,x,z,rot}):bounds({ ...i, x, z, rot }),
      boxes = obstacles(s, p.f), actor=at??p
    const garden=!p.f&&(ordinaryFurniture(i.kind)||device(i.kind)||exterior)
    const insideBounds=s.layout?floorAreas(s,p.f).some(a=>Math.abs(x-a.x)+b.w/2<=a.w/2-.1&&Math.abs(z-a.z)+b.d/2<=a.d/2-.1):Math.abs(x)+b.w/2<=9.9&&Math.abs(z)+b.d/2<=6.9
    const propertyBounds=garden&&(s.layout?Math.abs(x)+b.w/2<=17.8&&z-b.d/2>=-14.8&&z+b.d/2<=12.8:Math.abs(x)+b.w/2<=13&&z-b.d/2>=-11&&z+b.d/2<=12.6)
    const deviceBounds=!p.f&&(device(i.kind)||exterior)&&Math.abs(x)+b.w/2<=14&&Math.abs(z)+b.d/2<=13
    if(s.layout&&floorVoids(s,p.f).some(q=>contains({x,z},q,.02)))return "Keep the stair opening clear"
    if(!insideBounds&&!propertyBounds&&!deviceBounds)return "Furnish your home or garden"
    if(furnishing(i.kind)?.outdoor&&(!garden||insideBounds))return "Choose an outdoor garden spot"
    if (
      ((this.room||s.roomPlayers||!s.paused||at) && dist(actor, b) > 3) ||
      ((i.w || exterior) &&
        (boxes.some(
          (t) => !t.terrain&&Math.abs(x - t.x) < (t.w + b.w) / 2 - 0.001 && Math.abs(z - t.z) < (t.d + b.d) / 2 - 0.001,
        ) ||
          near(actor,b)||s.units.some(u=>(u.f??0)===p.f&&!u.stair&&near(u,b))||
          (this.room && !this.room.canPlace(b, p.f, p.id)) ||
          (!this.room&&s.roomPlayers?.some(other=>other.id!==p.id&&other.f===p.f&&!other.dead&&near(other,b))) ||
          (!this.room&&s.roomCarried?.some(id=>id!==s.carry&&s.items.some(other=>other.id===id&&other.on&&other.f===p.f&&near(other,b,Math.max(other.w,other.d)/2)))) ||
          flightAt(s,p.f).some(a=>near(endpoint(a,p.f),b)) ||
          (s.layout&&floorVoids(s,p.f).some(o=>Math.abs(o.x-b.x)<(o.w+b.w)/2&&Math.abs(o.z-b.z)<(o.d+b.d)/2)) ||
          near(spawn, b) ||
          (!s.layout&&!snap&&Math.abs(x)<1+b.w/2)))
    )
      return "Leave a clear path and stand nearby"
    if (i.w || exterior) {
      if(!p.f&&!snap&&!insideBounds&&!clearAttackApproaches(s,obstacles(s,0,true),b))return "Keep the outside approach clear for the house entrances"
      const test = p.f?[...boxes,b]:escapeBoxes(s,[...boxes,b],{...i,x,z,rot,f:p.f})
      if (
        (!(s.layout&&p.f===-1&&snap)&&flightAt(s,p.f).some(a=>!route(p.f,actor,endpoint(a,p.f),test,s.layout?.45:.32))) ||
        (p.f &&
          (p.f===1&&(!route(1, spawn,landingOn(s,1),test)||
            s.items.some((bed) => (bed.kind === "bed"||furnishing(bed.kind)?.shape==="bed")&&bed.on&&bed.f===1 && !route(1,landingOn(s,1),bed,test,range(bed)))))) ||
        (!p.f && ((!route(0,landingOn(s,0),pos(0,8),test)&&!route(0,landingOn(s,0),pos(s.layout?-.8:0,-8),test)) || s.units.some((u) => near(u, b))))
      )
        return "Keep the stairs and exits clear"
    }
    return {x,z,rot,i,snap}
  }
  previewPlacement(q:Point,rot:number){return typeof this.placement(q,rot)!=="string"}
  barricadeFit(open:Item){
    const s=this.s,i=get(s,s.carry);if(!i)return
    const preferred=open.kind==="window"?pos(open.x+1.5,open.z):pos(open.x,open.z-Math.sign(open.z)*2.5)
    const options=exteriorKinds.has(i.kind)?[exteriorAlignment(i,open)]:alignmentOptions(s,i,open)
    for(const q of options){const stand=this.barricadeApproach(q,q.rot,preferred);if(stand)return {q,stand}}
  }
  barricadeApproach(q:Point,rot:number,preferred?:Point):Point|undefined {
    const s=this.s,p=s.p,boxes=obstacles(s,p.f)
    if(preferred&&valid(p.f,preferred,boxes)&&typeof this.placement(q,rot,preferred)!=="string"&&route(p.f,p,preferred,boxes,.2,3000))return preferred
    if(typeof this.placement(q,rot,p)!=="string")return pos(p.x,p.z)
    // Choose a reachable stance that leaves the proposed obstruction clear.
    const around=s.layout?Array.from({length:169},(_,j)=>pos(Math.round(q.x*2)/2+(j%13-6)/2,Math.round(q.z*2)/2+(Math.floor(j/13)-6)/2)).filter(v=>dist(v,q)<=3):Array.from({length:48},(_,j)=>{const r=1.25+Math.floor(j/16)*.75,a=(j%16)*Math.PI/8;return pos(Math.round((q.x+r*Math.cos(a))*4)/4,Math.round((q.z+r*Math.sin(a))*4)/4)})
    const candidates=around.filter(v=>insideHouse(s,{...v,f:p.f})&&valid(p.f,v,boxes)).sort((a,b)=>dist(p,a)-dist(p,b))
    return candidates.find(v=>typeof this.placement(q,rot,v)!=="string"&&route(p.f,p,v,boxes,.22,3000))
  }
  place(q:Point,rotation:number){
    const refused=this.room?.authorize({type:"place",to:q,rot:rotation});if(refused)return this.note(refused)
    const result=this.placement(q,rotation)
    if(typeof result==="string"){if(result!=="Missing")this.note(result);return}
    const {i,x,z,rot,snap}=result,s=this.s,p=s.p
    if (s.paused) this.remember()
    p.path = []
    p.intent = ""
    if(["pennant","bouquet"].includes(i.kind))i.charges=Number(s.items.some(a=>a.kind==="folding_ladder"&&a.f===p.f&&a.on&&dist(a,{x,z})<3))
    Object.assign(i, { x, z, rot, f: p.f, on: !!i.hp||!maximum(i.kind),gone:-1 })
    s.carry = ""
    if(!this.makeover&&!p.f&&s.items.some(yardSite))seedYard(s)
    if(heavyKinds.has(i.kind))this.learn("place")
    if(snap&&p.f===0&&heavyKinds.has(i.kind))this.learn("carried_down")
    if(snap)this.learn(snap.kind==="window"?"window":"door")
    if(["slow_mat","spike_board","spike_strip","snare_mat","dart_trap"].includes(i.kind))this.learn("trap_place")
    this.sound(combatRules.hearing.construction,p)
    this.note(snap ? (label[snap.kind]||snap.kind)+" barricaded · " + i.hp + " HP" : "Placed " + (label[i.kind]||i.kind.replaceAll("_"," ")),undefined,i)
  }
  healSleep() {
    const s=this.s
    s.p.hp=100
    for(const i of s.items)if(i.on&&i.f===s.p.f&&dist(i,s.p)<4){if(i.kind==="blanket")s.p.energy=Math.min(100,s.p.energy+30);if(i.kind==="thick_quilt"){s.p.energy=100;s.p.tired=0}}
  }
  dawn(slept = false) {
    const s = this.s
    s.day++
    s.time = 0
    this.changed = true
    if (slept) this.healSleep()
    for (const i of s.items)
      if (
        i.gone >= 0 &&
        (i.kind.startsWith("supply_")?s.day>=(kit(s).depleted[i.id]??i.gone+5):s.day - i.gone >= (i.kind === "tree" ? 10 : i.kind === "stone" ? 5 : 2)) &&
        !this.participants().some(p=>near(p, bounds(i))) &&
        !maximum(i.kind)
      ) {
        i.gone = -1
        i.hp = i.kind === "tree" ? 3 : 1
      }
    this.note("Day " + s.day + " · " + (s.day % 3 === 0 ? "Wave at dusk!" : s.last || "Good morning!"))
    s.last = ""
  }
  startWave(members = 1) {
    const s = this.s,
      w = B.waves
    if (s.wave || s.paid.includes(s.id + "-" + s.day)) return
    s.wave = B.clock.waveLimit * T
    s.held = 0
    for(const p of this.participants()) {p.xp.quest_wave_damage=0;p.xp.quest_wave_death=0}
    kit(s).nextBurst=0
    s.reserve=Math.round(waveSize(s.day)*(1+w.additionalFractionPerExtraPlayer*(members-1)))
    s.waveHP = Math.round(30 * (1 + 0.1 * s.bosses) * (1 + boost(deployed(s))))
    this.fill()
    this.changed = true
    this.note("Knock knock! Watch the kitchen window and back door.")
  }
  fill() {
    const s = this.s
    if(!s.reserve||kit(s).nextBurst>s.tick)return
    let count=0
    while (s.reserve && s.units.filter((u) => u.wave).length < 6&&(this.room?s.units.filter(u=>u.wave||dist(u,pos(0,0))<75).length:s.units.length)<36&&count++<6) {
      kit(s).nextBurst=s.tick+3*T
      const n = s.units.filter((u) => u.wave && u.lane === "window").length,
        lane = n < 3 ? "window" : "back"
      const cellar=!!s.layout?.modules.includes("basement")&&lane==="back"&&s.reserve%4===0
      const front=!cellar&&lane==="back"&&s.reserve%3===0
      const q = lane === "window" ? pos(-19, n * 3 + this.random()) : pos(((s.reserve-1)%3)*2-2, (front?-1:1)*(17 + this.random()))
      const terrain=obstacles(s,0,true)
      const safe=(x:Point)=>!this.entryVisible(x)&&this.participants().every(p=>p.f||dist(x,p)>10)&&valid(0,x,terrain)&&s.units.every(u=>dist(x,u)>.8)&&stops.every(t=>dist(t,x)>5)
      if(!safe(q)){
       const alternative=Array.from({length:30},(_,i)=>lane==="window"?pos(-18-i%4,-9+i*.65):pos(i-15,(front?-1:1)*(16+i%3))).find(safe)
       if(alternative)Object.assign(q,alternative)
       else{
        let found=false
        for(let radius=20;radius<=145&&!found;radius+=3){
         for(let step=0;step<23;step++){
          const a=(lane==="window"?-Math.PI/2:front?Math.PI:0)+Math.ceil(step/2)*(step%2?1:-1)*.13
          const v=pos(radius*Math.sin(a),radius*Math.cos(a))
          if(safe(v)){Object.assign(q,v);found=true;break}
         }
        }
        if(!found)return
       }
      }
      s.units.push({
        ...q,
        id: s.day + "-" + s.reserve--,
        hp: s.waveHP,
        max: s.waveHP,
        path: [],
        lane:cellar?"cellar":lane,
        hitAt: 0,
        focus: "",
        slow: 0,
        wave: true,
        credit: [],
        hurt: 0,
        investigate: 0,
        noise: pos(0, 0),
      })
    }
  }
  swing() {
    const s = this.s,
      p = s.p
    if (s.carry) return this.note("Put down the furniture to attack")
    if (p.cool) return
    const weapon = kit(s).weapon||p.held||"bat"
    const ranged=rangedWeapon(weapon)
    const stats=rangedStats(weapon)
    const reach=ranged?stats.range:weapon.includes("spear")?3.6:2
    if (weapon === "cup" || weapon==="bucket"||!p.bag[weapon]) return this.note("Equip the bat or axe to attack")
    if(!ranged)this.learn("swing")
    p.cool = ranged?stats.interval:weapon.endsWith("sword")&&weapon!=="greatsword"?10:14
    if(ranged){

      const terrain=p.f?obstacles(s,p.f,true):attackBoxes(s)
      let to=pos(p.x,p.z)
      for(let length=.25;length<=reach;length+=.25){const q=pos(p.x+Math.sin(p.angle)*length,p.z+Math.cos(p.angle)*length);if(!clear(p,q,terrain,.05))break;to=q}
      this.shot={world:s,from:pos(p.x,p.z),to,f:p.f,tick:s.tick}
      if(!p.f&&insideHouse(s,p)&&weapon==="sling"&&dist(p,to)>=1.5&&insideHouse(s,to))this.learn("practice_shot")
    }
    // Respawn protection lasts the entire recovery window.
    this.sound(combatRules.hearing.melee, p)
    const terrain=p.f!==0?obstacles(s,p.f,true):ranged||weapon.includes("spear")?attackBoxes(s):obstacles(s,0,true)
    const targets:(Enemy|Resident)[]=p.f===1?upstairsResidents(s):s.units
    const choices=targets.filter(u=>!p.stair&&!("stair" in u&&u.stair)&&(u.f??0)===p.f&&dist(p,u)<=reach&&clear(p,u,terrain,.05))
    const u = choices.filter(q=>!ranged||active(s,"focus_drops")||dist(q,p)<=2||Math.cos(Math.atan2(q.x-p.x,q.z-p.z)-p.angle)>.25)
      .sort((a, b) => dist(a, p) - dist(b, p))[0]
    if (!u) {
      if(ranged&&p.f>0&&this.shot){if(dist(p,this.shot.to)>.25)this.learn("shot");return this.note("Practice shot · Unlimited ammunition")}
      if(ranged&&this.shot&&insideHouse(s,p)&&!insideHouse(s,this.shot.to)&&protectedCrossing(s,p,this.shot.to)){
        this.learn("shot");this.learn("cover")
        return this.note("Safe practice shot through opening · Unlimited shots")
      }
      return this.note(ranged?"Aim within "+reach+" m · Unlimited shots":"Swing! Get within "+reach+" m")
    }
    if(ranged){this.learn("shot");this.shot={world:s,from:pos(p.x,p.z),to:pos(u.x,u.z),f:p.f,tick:s.tick};if(insideHouse(s,p)&&!insideHouse(s,u)&&protectedCrossing(s,p,u))this.learn("cover")}
    if(!("index" in u)){
      u.noise=pos(p.x,p.z)
      u.investigate=s.tick+combatRules.pursuitSeconds*T
    }
    p.angle = Math.atan2(u.x - p.x, u.z - p.z)
    if(!("index" in u)&&/bat|maul|mace/.test(weapon)&&weapon!=="bat")u.slow=10*tier(weapon)
    if(weapon==="greatsword")for(const q of choices)if(q!==u&&Math.cos(Math.atan2(q.x-p.x,q.z-p.z)-p.angle)>.05)this.damage(q,20,p.id)
    this.damage(u,ranged?stats.damage:12+4*(tier(weapon)-1)+(weapon.includes("sword")?3:0),p.id)
  }
  damage(u: Enemy|Resident, n: number, actor?: string) {
    const s = this.s
    const practice="index" in u
    if (!practice&&!s.units.includes(u) || u.hp<=0) return
    const remaining=Math.max(0,u.hp-n)
    if(practice){
      const hp=kit(s).practiceHp??=[30,30,30]
      if(hp[u.index]!==u.hp)return
      hp[u.index]=remaining
      if(actor)this.withPlayer(actor,()=>this.learn("target"))
    }else{
      if (actor && !u.credit.includes(actor)) u.credit.push(actor)
      u.hp -= n
      u.hurt = 5
    }
    this.changed = true
    const hit={id:u.id,x:u.x,z:u.z,f:u.f??0,dead:remaining===0}
    if(this.room)this.room.impact?.(hit)
    else this.events.push({text:"",hit})
    if(practice)return this.note("Bonk! −"+n+(remaining?" · "+remaining+" HP":" · Down"))
    if (u.hp > 0) return this.note("Bonk! −" + n)
    if(actor) this.withPlayer(actor,()=>this.learn("kill"))
    retire(s,u)
    s.units.splice(s.units.indexOf(u), 1)
    const credit = u.credit.length ? 7 : 0
    s.house += 10 - credit
    const receipts=new Map<string,number>()
    for (let j = 0; j < credit; j++) {
      const receiver=u.credit[s.cursor++ % u.credit.length]
      this.withPlayer(receiver,()=>this.s.p.gold++)
      receipts.set(receiver,(receipts.get(receiver)||0)+1)
    }
    if(this.room){
      for(const id of u.credit)this.withPlayer(id,()=>{
        this.s.p.xp.combat=(this.s.p.xp.combat||0)+1
        this.note("+"+(receipts.get(id)||0)+" My Gold · +"+(10-credit)+" House Gold")
      })
      if(!credit)this.note("+10 House Gold")
    }else{
      s.p.xp.combat = (s.p.xp.combat || 0) + 1
      this.note(credit ? "+7 My Gold · +3 House Gold" : "+10 House Gold")
    }
    this.changed = true
  }
  finish() {
    const s = this.s,
      key = s.id + "-" + s.day
    if (s.paid.includes(key)) return
    s.paid.push(key)
    for(const p of this.participants())if(!p.dead&&!p.xp.quest_wave_death)this.withPlayer(p.id,()=>{this.learn("wave");if(!p.xp.quest_wave_damage)p.xp.quest_prepared=1})
    s.house += B.economy.waveBonusToHouse
    s.wave = 0
    s.reserve = 0
    s.units = s.units.filter((u) => !u.wave)
    s.last = s.held ? "Your shelf held for " + Math.round(s.held / T) + " s!" : "You defended Bluebell Lane!"
    this.note(s.last + " +18 house gold · Sleep upstairs")
    this.changed = true
  }
  tick(input: Input = { x: 0, z: 0 }) {
    this.isSprinting=false;this.sprintExhausted=false
    if(this.makeover){this.tickMakeover(input);return}
    this.awardPlayer()
    if (this.s.paused || !this.advanceClock()) return
    if(this.tickPlayer(input)!==false)this.tickWorld()
  }
  awardPlayer(){award(this.s,message=>{this.note(message);this.changed=true})}
  advanceClock(): boolean {
    const s=this.s
    s.tick++
    s.time = Math.min(cycle, s.time + (s.time >= day ? nightClockRate : 1))
    if (s.time === cycle) this.dawn()
    else if (s.day % 3 === 0) {
      if (s.time === day) {
        this.startWave(this.participants().length)
        return false
      } else if (B.clock.waveWarningsBeforeDusk.includes((day - s.time) / T))
        this.note("Wave in " + (day - s.time) / T / 60 + " min · Come home!")
    }
    return true
  }
  tickPlayer(input:Input = {x:0,z:0}): boolean | void {
    const s=this.s,p=s.p
    this.isSprinting=false;this.sprintExhausted=false
    if(s.paused&&!this.room)return
    if(s.paused)input={x:0,z:0}
    if (s.craft===1) {
      const job=kit(s).job
      const denied=job&&recipeFor(job.output)?.opens ? this.room?.authorize({type:"upgrade",station:job.station,id:job.output}) : undefined
      if(denied){settle(s,true);this.note(denied)}else this.note(settle(s))
      this.changed = true
    }
    else if(s.craft)s.craft--
    if (p.cool) p.cool--
    if (p.shield) p.shield--
    if (p.dead) {
      delete p.jump
      if (!--p.dead) {
        const boxes=obstacles(s,1)
        const safe=[spawn,landingOn(s,1),...Array.from({length:187},(_,n)=>pos(n%17-8,Math.floor(n/17)-5))].find(q=>valid(1,q,boxes)&&(!this.room||!this.participants().some(other=>other.id!==p.id&&!other.dead&&other.f===1&&dist(other,q)<.85)))
        if(!safe){p.dead=T;this.note("Waiting for a safe place");return false}
        Object.assign(p,safe,{f:1,hp:100,shield:200})
        this.note("Home safe · Protected for 10 s")
      }
    } else {
      if(p.jump){p.jump.age++;if(jumpHeight(p)<=0)delete p.jump}
      if(active(s,"regen")&&s.tick%T===0)p.hp=Math.min(100,p.hp+1)
      p.food = Math.max(0, p.food - (active(s,"full")?.3:1) / 1200)
      p.water = Math.max(0, p.water - 1.5 / 1200)
      const oldX=p.x,oldZ=p.z
      const n = Math.hypot(input.x, input.z),
        run = (n || p.path.length) && input.sprint && !s.carry && p.energy >= 0.5
      this.isSprinting=!!run
      this.sprintExhausted=!!(input.sprint&&(n||p.path.length)&&p.energy<.5)
      if (!run && (n || p.path.length) && s.tick % 6 === 0) this.sound(kit(s).wear.feet==="cloth_shoes" || (n && (input.pressure ?? 1)<.5) ? combatRules.hearing.sneak : combatRules.hearing.walk, p)
      if (run) {
        p.tired = 30
        p.energy -= active(s,"endurance")?.3:kit(s).wear.feet==="runner_boots"?.35:kit(s).wear.feet==="hiking_boots"?.42:.5
        this.sound(combatRules.hearing.sprint, p)
      } else if (p.tired) p.tired--
      else p.energy = Math.min(100, p.energy + (active(s,"energy")?1:0.6)*(active(s,"upset")?.5:1) * (p.food < 10 || p.water < 10 ? 0.75 : 1))
      const speed =
        ((s.carry ? kit(s).wear.strap||p.hp<50&&active(s,"splint")?2.2:1.8 : run ? combatRules.sprint : active(s,"chilled")&&!active(s,"warming_balm")?1.8:2.4) / T) * (n && !run ? Math.min(1, Math.max(0, input.pressure ?? 1)) : 1)
      if (p.stair) this.stepStairs(input, speed)
      else if (n) {
        this.stand()
        p.path = []
        p.intent = ""
        if(this.room)this.clearRoomRoute(p.id)
        p.angle = Math.atan2(input.x, input.z)
        const boxes = obstacles(s,p.f,!!p.jump)
        const a=!p.jump&&flightAt(s,p.f).find(a=>{
          const gate=endpoint(a,p.f),other=endpoint(a,p.f===a.low?a.high:a.low)
          return (input.x*(other.x-gate.x)+input.z*(other.z-gate.z))>0&&Math.abs(input.z)+1e-6>=Math.abs(input.x)&&Math.abs(p.x-gate.x)<.41&&Math.abs(p.z-gate.z)<.43&&this.openStairs(a)&&clear(p,gate,boxes,.4)
        })
        if (a) {
          const gate=endpoint(a,p.f)
          follow(p,[gate],speed)
          if(dist(p,gate)<.001){
            p.stair={progress:p.f===a.high?1:0,direction:0,...(s.layout?{flight:a.id}:{})}
            this.changed = true
          }
        } else
          for (const axis of ["x", "z"] as const) {
            const v = p[axis] + (input[axis] * speed) / n
            if (valid(p.f, { ...p, [axis]: v }, boxes)) p[axis] = v
          }
      } else if (p.path.length) {
        const a = p.path[0]
        if(this.room){
          const planned=this.plannedBoxes.get(p.id)
          const fraction=Math.min(1,speed/Math.max(.0001,dist(p,a)))
          const next=pos(p.x+(a.x-p.x)*fraction,p.z+(a.z-p.z)*fraction)
          // Preserve the existing route's corner tolerances. A newly placed
          // obstruction was not part of that route and must stop travel.
          if(planned&&obstacles(s,p.f).some(box=>!planned.has(this.boxKey(box))&&near(next,box))){
            p.path=[];p.intent="";this.plannedBoxes.delete(p.id);this.note("Path changed · Choose another route");return
          }
        }
        p.angle = Math.atan2(a.x - p.x, a.z - p.z)
        if(p.jump){
          const boxes=obstacles(s,p.f,true)
          let budget=speed
          while(p.path.length&&budget>0){
            const target=p.path[0],length=dist(p,target)
            if(length<1e-7){p.path.shift();continue}
            const step=Math.min(budget,length),fraction=step/length,next=pos(p.x+(target.x-p.x)*fraction,p.z+(target.z-p.z)*fraction)
            if(!valid(p.f,next,boxes)||!clear(p,next,boxes))break
            Object.assign(p,next);budget-=step
            if(step===length)p.path.shift()
          }
        }else follow(p, p.path, speed)
        if (!p.path.length){if(this.room)this.clearRoomRoute(p.id);if(p.intent&&!p.jump)this.arrive()}
      } else if (p.intent && !p.cool&&!p.jump) this.arrive()
      // Allow for media startup and remote snapshot cadence before the first step.
      if(!p.f&&!p.stair&&!p.dead&&s.slot==="normal"&&!p.xp.quest_radio&&!p.xp.radio_warned){
        const foot=landingOn(s,0)
        if(dist(p,foot)<=1.6&&clear(p,foot,obstacles(s,0),.05)){
          p.xp.radio_warned=1
          this.changed=true
        }
      }
      if(!p.f&&!p.stair&&(p.x!==oldX||p.z!==oldZ)&&!p.xp.quest_walk&&insideHouse(s,p))record(s,"walk")
    }
    if(!p.dead&&!p.stair&&s.tick%T===0){
      if(s.slot==="normal"&&!p.f&&insideHouse(s,p)){
        for(const i of s.items){
          if(!i.on||i.f!==0||i.gone>=0||carriedByAnyone(s,i.id)||dist(p,i)>3)continue
          if(i.kind==="sewing_table")record(s,"sewing")
          if(i.kind==="workbench"&&i.charges>=1)record(s,"rack")
          if(i.kind==="window"&&i.id==="window"&&behind(s,i)){record(s,"window");record(s,"carried_down")}
          if(i.kind==="door"&&behind(s,i))record(s,"door")
        }
      }
      if(!p.f&&!insideHouse(s,p)&&s.items.some(i=>i.kind==="locked"&&Math.abs(i.x-p.x)<12&&Math.abs(i.z-p.z)<9))record(s,"neighbor")
      if(p.f===1){if(p.x< -2&&p.z<0)record(s,"west");if(p.x>2&&p.z<0)record(s,"east");if(p.x< -3&&p.z>0)record(s,"office")}
      if(!p.f&&dist(p,pos(0,7))<2)record(s,"exit")
      if(!upstairsResidents(s).length&&p.xp.quest_practice_shot)record(s,"target")
      if(s.discovered?.some(n=>/library|school/i.test(n)))record(s,"landmark")
      if(p.f){if(p.x< -2)record(s,"room");else record(s,"hall")}
      else if(forestContains(p.x,p.z))record(s,"forest")
    }
    if (streaming && !p.dead && !p.f && !p.stair)
      for (const d of stops) {
        if (known(s, d.name)) continue
        if (d.name === "Forest" ? forestContains(p.x, p.z) : dist(p, d) <= 18) {
          ;(s.discovered ??= []).push(d.name as NonNullable<State["discovered"]>[number])
          this.changed = true
          this.note(d.name + " discovered · Fast travel unlocked")
        }
      }
    if(!p.f&&!insideHouse(s,p)&&!s.items.at(-1)?.id.startsWith("supply_")&&!s.items.some(i=>i.id.startsWith("supply_")))seedSites(s)
  }
  tickWorld(){
    const s=this.s,players=this.participants()
    if (!s.explored && players.some(p=>!p.f && (p.z > 15 || p.z < -14 || Math.abs(p.x) > 17))) this.explore()
    else if(s.explored&&s.tick%T===0){kit(s);stream(s,obstacles(s,0,true),this.entryVisible,players)}
    runDevices(this)
    if (s.units.length) this.ai()
    if (s.wave) {
      if (!--s.wave || (!s.reserve && !s.units.some((u) => u.wave))) this.finish()
      else this.fill()
    }
  }
  explore() {
    const s = this.s
    s.explored = true
    kit(s);stream(s,obstacles(s,0,true),this.entryVisible,this.participants())
    this.changed = true
    this.note("Wild walkers ahead · Keep your bat handy")
  }
  ai() {
    const s = this.s,
      players = this.participants(),
      boxes = obstacles(s, 0, true),
      glass = get(s, "window"),
      shelf = behind(s,glass)??get(s,"shelf")
    const blocked = !!behind(s,glass)
    if (blocked && !glass.hp && s.units.some((u) => u.lane === "window" && dist(u, target) < 1.8)) s.held++
    let wi = 0,
      bi = 0
    const mats=s.items.filter(i=>i.kind==="slow_mat"&&i.charges&&(i.f===0||i.f===-1))
    const screened=s.items.some(i=>i.on&&i.f===0&&!carriedByAnyone(s,i.id)&&/^(blackout_drapes|curtains)$/.test(i.kind)&&dist(i,glass)<3)
    let searches=0
    const targets=[glass,get(s,"back"),get(s,"front")]
    const vision=players.some(p=>(!p.f||p.stair)&&Math.abs(p.x)<24&&Math.abs(p.z)<20)?attackBoxes(s,true,boxes):boxes
    const defenses=s.wave||s.units.some(u=>u.investigate>s.tick&&insideHouse(s,u.noise))?targets.map(open=>layers(s,open)):[[],[],[]]
    for (const u of s.units) {
      if (u.hurt) u.hurt--
      if (u.slow) u.slow--

      if(!u.stair&&(u.pushed??0)>s.tick&&u.path.length){u.hitAt=0;follow(u,u.path,capped(3.3));continue}
      if((u.immobilized??0)>s.tick){u.hitAt=0;continue}
      if(!u.stair)for(const i of mats)if(i.f===(u.f??0)&&i.charges&&dist(i,u)<1.1&&!u.slow){i.charges--;u.slow=100;this.note("Slowed for 5 seconds")}
      if(s.layout?.modules.includes("basement")&&(u.lane==="cellar"||u.f===-1||u.stair)){this.cellarAI(u);continue}
      const cellar=findFlight(s,"basement")
      if(cellar&&!u.wave&&u.investigate>s.tick&&dist(u.noise,cellar.to)<1.3&&players.some(p=>p.stair?.flight==="basement"&&p.stair.progress<.8)){u.lane="cellar";this.cellarAI(u);continue}
      const pursuingInside=!u.wave&&u.investigate>s.tick&&insideHouse(s,u.noise)&&!insideHouse(s,u)
      let laneIndex=u.lane==="window"?0:Number(u.id.split("-")[1])%3===0?2:1
      if(pursuingInside){
        laneIndex=targets.map((opening,index)=>({index,distance:dist(opening,u)+dist(opening,u.noise)})).sort((a,b)=>a.distance-b.distance)[0].index
      }
      const win=laneIndex===0,idx=!u.wave?0:win?wi++:bi++
      const opening=targets[laneIndex]
      const obstacle=u.wave||pursuingInside?defenses[laneIndex].find(i=>i.hp>0):null
      const exterior=obstacle&&obstacle!==opening&&!heavyKinds.has(obstacle.kind)
      const offset=(idx%3-1)*.5
      const aim=exterior?(win?pos(obstacle.x-1,obstacle.z+offset):pos(obstacle.x+offset,obstacle.z+Math.sign(opening.z))):
        win?pos(opening.x-1,opening.z+offset):pos(opening.x+offset,opening.z+Math.sign(opening.z))
      const seen=players.filter(p=>{
        const work=this.playerKit(p.id)
        return (p.stair ? (findFlight(s,p.stair.flight||"legacy")?.low===0&&p.stair.progress<.28)||(findFlight(s,p.stair.flight||"legacy")?.high===0&&p.stair.progress>.72) : !p.f)&&!p.dead&&dist(p,u)<((work.buffs.hidden||0)>s.tick?4:work.wear.body==="camouflage_coat"?8:12)&&!(screened&&u.x<glass.x&&p.x>glass.x&&Math.abs(u.z+(p.z-u.z)*(glass.x-u.x)/(p.x-u.x)-glass.z)<1.2)&&clear(u,p,vision,.1)
      }).sort((a,b)=>dist(a,u)-dist(b,u))
      const p=seen[0]??players[0]??s.p,sees=!!seen.length
      const playerFocus=this.room?"player:"+p.id:"player"
      if(sees){
       if(u.focus!==playerFocus||s.tick%T===0)for(const ally of s.units)if(!ally.f&&!ally.stair&&!ally.wave&&ally!==u&&dist(u,ally)<8&&!ally.focus.startsWith("player")){
        ally.noise=pos(p.x,p.z);ally.investigate=s.tick+combatRules.pursuitSeconds*T
       }
       u.noise=pos(p.x,p.z);u.investigate=s.tick+12*T
      }
      if(!u.wave&&!sees&&u.investigate<=s.tick){roam(s,u,boxes);continue}
      const canReach=sees&&clear(u,p,boxes,.1)
      const blockedByDefense=sees&&!canReach&&!insideHouse(s,u)&&insideHouse(s,p)&&!!obstacle
      const dest = blockedByDefense?aim:sees ? p : obstacle && (pursuingInside||u.investigate<=s.tick) ? aim : u.investigate > s.tick ? u.noise : obstacle ? aim : pos(-3, 1)
      const focus = dest===p ? playerFocus : dest === aim ? obstacle!.id : "search"
      const close = dest===p ? canReach&&dist(p, u) <= 1.35 : dest === aim && dist(u, aim) < 0.24
      if (focus !== u.focus) {
        u.path = []
        u.focus = focus
        u.hitAt = 0
      }
      if (!close) {
        u.hitAt = 0
        if (u.path[0] && !valid(0, u.path[0], boxes)) u.path = []
        if (
          (!u.path.length && dist(u, dest) > 0.4 && (s.tick % 10 === 0 || s.wave >= 3599)) ||
          (sees && s.tick % 10 === 0)
        )
          {
           const radius=dest===aim?.18:dest===p?.8:.45
           if(u.wave)u.path=route(0,u,dest,boxes,radius)||[]
           else if(clear(u,dest,boxes,.41))u.path=[pos(dest.x,dest.z)]
           else if(searches++<3)u.path=route(0,u,dest,boxes,radius,900)||[]
          }
        if(!u.wave&&u.path.length&&s.units.some(v=>v!==u&&dist(v,u)<.62&&dist(v,u.path[0])<dist(u,u.path[0]))){
          const dx=u.path[0].x-u.x,dz=u.path[0].z-u.z,mag=Math.hypot(dx,dz)||1
          const sidestep=pos(u.x-dz/mag*.04,u.z+dx/mag*.04)
          if(valid(0,sidestep,boxes))Object.assign(u,sidestep)
          continue
        }
        follow(u,u.path,capped((u.wave?1.4:[.9,1.4,1.4,2.6,3.3][(Number(u.id.split("_")[2])||0)%5])*(u.slow?.5:1)))
        continue
      }
      if (!u.hitAt) u.hitAt = s.tick + 40
      if (s.tick < u.hitAt) continue
      u.hitAt = s.tick + 40
      this.changed = true
      if (dest===p&&canReach && !p.shield && !p.dead) {
        this.withPlayer(p.id,()=>this.hitPlayer())
      } else if (dest===aim && obstacle && obstacle.hp) {
        for(const player of players)player.xp.quest_wave_damage=1
        obstacle.hp = Math.max(0, obstacle.hp - 2)
        if (!obstacle.hp && heavyKinds.has(obstacle.kind)) {
          obstacle.on = false
        }
        this.note(
          obstacle.hp
            ? "Knock! " + label[obstacle.kind] + " · " + obstacle.hp + " HP"
            : label[obstacle.kind] + " gave way",
        )
      }
    }
  }
  private cellarAI(u:Enemy){
    const s=this.s,a=findFlight(s,"basement")
    if(!a)return
    const speed=capped(1.4*(u.slow?.5:1))
    if(u.stair){
      u.stair.progress=Math.max(0,Math.min(1,u.stair.progress+u.stair.direction*speed/Math.hypot(dist(a.from,a.to),rise)))
      Object.assign(u,progressPoint(a,u.stair.progress));u.hitAt=0
      if(u.stair.progress===0||u.stair.progress===1){u.f=u.stair.progress===0?-1:0;delete u.stair;u.path=[];u.focus="";if(u.f===0&&!u.wave)u.lane="patrol"}
      return
    }
    const floor=u.f??0,boxes=obstacles(s,floor,true),players=this.participants().filter(p=>p.f===floor&&!p.dead&&!p.stair)
    const target=players.filter(p=>dist(p,u)<12&&clear(u,p,boxes,.1)).sort((x,y)=>dist(u,x)-dist(u,y))[0]
    if(target){u.noise=pos(target.x,target.z);u.investigate=s.tick+combatRules.pursuitSeconds*T}
    const walk=(q:Point,radius=.38)=>{
      if(dist(u,q)<.1){u.path=[];return}
      if(!u.path.length||u.path.some(p=>!valid(floor,p,boxes))||dist(u.path.at(-1)!,q)>1){u.path=route(floor,u,q,boxes,radius,4000)||[];const end=u.path.at(-1)||u;if(dist(end,q)<radius+.1&&clear(end,q,boxes,.38))u.path.push(q)}
      follow(u,u.path,speed)
    }
    if(floor===0){
      if(!u.wave&&u.investigate<=s.tick){u.lane="patrol";u.path=[];return}
      if(dist(u,a.to)<=.12){u.stair={progress:1,direction:-1,flight:"basement"};u.path=[];u.focus="";return}
      walk(a.to,.48);return
    }
    const door=get(s,"mh_basement_door"),returning=!u.wave&&!target&&u.investigate<=s.tick
    const obstacle=layers(s,door).find(i=>i.hp>0)
    const outside=u.z>door.z
    const at=outside?pos(door.x,door.z+.85):pos(door.x,door.z-1)
    if(obstacle&&(outside||returning)){
      if(u.focus!==obstacle.id){u.focus=obstacle.id;u.path=[];u.hitAt=0}
      if(dist(u,at)>.26){u.hitAt=0;walk(at,.48);return}
      if(!u.hitAt)u.hitAt=s.tick+40
      if(s.tick>=u.hitAt){u.hitAt=s.tick+40;obstacle.hp=Math.max(0,obstacle.hp-2);if(!obstacle.hp&&heavyKinds.has(obstacle.kind))obstacle.on=false;this.changed=true;this.note(obstacle.hp?"Knock! Cellar defense · "+obstacle.hp+" HP":"Cellar defense gave way")}
      return
    }
    if(returning){if(dist(u,a.from)<=.12){u.stair={progress:0,direction:1,flight:"basement"};u.path=[];return}walk(a.from,.48);return}
    if(target&&dist(u,target)<=1.35){
      const focus=this.room?"player:"+target.id:"player";if(u.focus!==focus){u.focus=focus;u.hitAt=0;u.path=[]}
      if(!u.hitAt)u.hitAt=s.tick+40
      if(s.tick>=u.hitAt){u.hitAt=s.tick+40;if(!target.shield)this.withPlayer(target.id,()=>this.hitPlayer())}
    }else{u.hitAt=0;walk(target||(!u.wave?u.noise:pos(-1.7,4)),target?.f===-1?.8:.38)}
  }
  hitPlayer(){
    const s=this.s,p=s.p
    const loss=takeHit(s);this.note("Ouch! −"+loss+" HP")
    if (!p.hp) {
          this.stand()
          delete p.stair
          delete p.jump
          if(s.craft)settle(s,true)
          if(this.room){
            for(const u of s.units)if(u.focus==="player:"+p.id||(u.investigate>s.tick&&dist(u.noise,p)<.01)){
              u.investigate=0;u.path=[];u.focus="";u.hitAt=0;u.noise=pos(u.x,u.z)
            }
          }else forget(s)
          p.dead = 100
          s.paused=false
          s.undo=null
          if(s.wave)s.p.xp.quest_wave_death=1
          p.path = []
          p.intent = ""
          const held = get(s, s.carry)
          if(held?.id.startsWith("free_")&&!held.on&&held.gone===pendingFree)s.items.splice(s.items.indexOf(held),1)
          if (held && !held.on && held.gone===-1 && held.id.startsWith("made_")) {
            const key=held.kind==="seat"?"chair":held.kind
          p.bag[key]=(p.bag[key]||0)+1
          s.undo=null
            s.items.splice(s.items.indexOf(held), 1)
          }
          s.carry = ""
          this.note("Home in 5 seconds")
    }
  }
}
export interface SaveStore {
  load(slot: Slot, previous?: boolean): Promise<State | undefined>
  save(state: State, options?:{resetPractice?:boolean}): Promise<void>
}
export type Stamp = { tick: number; seq: number; actor: string; action: Action }
export function apply(g: Game, c: Stamp) {
  if (c.tick !== g.s.tick || c.seq !== g.s.seq + 1 || g.s.p.id !== c.actor) return false
  const result = action.safeParse(c.action)
  if (!result.success) {
    g.note("Choose a spot closer to home")
    return false
  }
  g.command(result.data)
  return g.s.seq === c.seq
}
