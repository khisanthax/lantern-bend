import {illustrate} from "./illustrations"
import {InteractionMarkers} from "./interactions"
import {restoreAppearance,setAppearance} from "./avatar-continuity"
import { creator } from "./creator"
import town from "./town.json"
import { atlas } from "./atlas"
import { stops, forestContains, streaming, places, north, streamPrefix } from "./district"
import "@fontsource/nunito/latin-800.css"
import "@fontsource/nunito/latin-900.css"
import "@fontsource/fraunces/latin-700.css"
import "./style.css"
import "./family.css"
import { movement, controls, initialYaw, initialPitch } from "./controls"
import { canvasPoint, gameplayViewport } from "./gameplay-viewport"
import { restriction, canReachGlass } from "./sim"
import { furnishings,furnitureCategories,ordinaryFurniture,furnitureName,storedFurniture } from "./furniture"
import "./furniture.css"
import { Soundtrack } from "./audio"
import { dispatch, localSession } from "./session"
import {strengthen,maximum,repairInfo,repairable,heavyKinds,alignment,openings,exteriorKinds,exteriorAlignment} from "./defense"
import {nearestSupply,supplyGoal,readySite,stock,yardSite} from "./yard"
import {quests as routeQuests,legacy,canDefer,recommended,progress,completed,unlocked,toggleTrack,journalRevision} from "./journal"
import "./journal.css"
import {combatRules} from "./combat"
import {extraHealth,deployable,weapon,gearSlot} from "./gear"
import {kit,stations,level,upgrades,reason,stationFor,packs,ingredientCount,houseStock} from "./workshop"
import materialGuide from "./workshop.private.json"
import { available, friendly, recipeFor } from "./kitchen"
import {
  createElement,
  Apple,
  Flame,
  Cherry,
  Droplet,
  TreePine,
  Mountain,
  Footprints as Walk,
  Music2,
  Volume2,
  CookingPot,
  Package,
  Box,
  Flower2,
  GlassWater,
  Shield,
  Shirt,
  Armchair,
  BedDouble, DoorClosed, Archive, Sofa, Table, BookOpen, Laptop, Image, Square, Circle, Clock, Fence,
  Backpack,
  Axe,
  Hammer,
  Swords,
  ArrowUpFromLine,
  Sun,
  Moon,
  Menu,
  Grid2X2,
  Map as MapIcon,
  Plus,
  Minus,
  X,
  Heart,
  Zap,
  ChevronRight,
  House,
  Palette,
  RotateCw,
  Lamp,
  Coins,
  Save,
  Play,
  Footprints,
  Star,
  Undo2,
  UsersRound, Anvil, Scissors, Settings, FlaskConical, Soup, Sandwich, Cookie, Utensils, Hand, Bell, Magnet, Pill, Bandage,
} from "lucide"
import { Game, fresh, get, range, apply, validate, home, type Slot, type Action, type State } from "./sim"
import { day, ticksUntilDawn, T, dist, label, look as appearanceSchema, pos, type Point, type Look } from "./content"
import { FrameReadout } from "./quality"
import { View, gameplaySpan, modes } from "./view"
import { importPreview, prepareWorldStorage, store, StorageUnavailableError, WorldConflictError, exportDeviceWorldCopy, importDeviceWorldCopy } from "./store"
import { placeName, initName, displayName, editName, supportCode, identityAlert } from "./username"
import { makeoverReason } from "./sim"
import type { MakeoverView } from "./room"
import { syncItems, updateShortcuts } from "./item-panel"
import { makeoverControls } from "./makeover-ui"
import { RoomClient } from "./room-client"
import { sharedMenu,worldRequest } from "./shared-menu"
import { guardPlayer, player, prefix } from "./player"
import { flightAt,endpoint,insideHouse,moduleIds,moduleNames,moduleDescriptions,hasModule,layoutKey,findFlight } from "./house"
import { previewHouse,type HouseChoice } from "./housing"
import { housesEnabled } from "./house-release"
const $ = (id: string) => document.querySelector<HTMLElement>(id)!
const standalone = matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & {standalone?:boolean}).standalone === true
const hud = $("#hud"),
  aside = $("aside"),
  canvas = document.querySelector("canvas")!,
  toast = $("#toast")
const icons = {
  Apple,
  Flame,
  Cherry,
  Droplet,
  TreePine,
  Mountain,
  Walk,
  Music2,
  Volume2,
  CookingPot,
  Package,
  Box,
  Flower2,
  GlassWater,
  Shield,
  Shirt,
  Armchair,
  BedDouble, DoorClosed, Archive, Sofa, Table, BookOpen, Laptop, Image, Square, Circle, Clock, Fence,
  Backpack,
  Axe,
  Hammer,
  Swords,
  ArrowUpFromLine,
  Sun,
  Moon,
  Menu,
  Grid2X2,
  Map: MapIcon,
  Plus,
  Minus,
  X,
  Heart,
  Zap,
  ChevronRight,
  House,
  Palette,
  RotateCw,
  Lamp,
  Coins,
  Save,
  Play,
  Footprints,
  Star,
  Undo2,
  UsersRound, Anvil, Scissors, Settings, FlaskConical, Soup, Sandwich, Cookie, Utensils, Hand, Bell, Magnet, Pill, Bandage,
}
type Icon = keyof typeof icons
const objectiveIcons:Record<string,Icon>={radio:"Volume2",camera:"RotateCw",journal:"BookOpen",cupboard:"Archive",store:"Package",stove:"CookingPot",inspect:"Square",workshop:"Hammer",bat:"Swords",swing:"Swords",target:"Shield",rest:"BedDouble",sleep:"Moon",look:"Shirt",move:"Armchair",window:"Square",map:"Map",exit:"DoorClosed",fiber:"Flower2",hand:"Hammer",pine:"TreePine",berries:"Cherry",water:"GlassWater",care:"Heart",trap:"Shield",weapon:"Swords",door:"DoorClosed",neighbor:"House",garden:"Flower2",scrap:"Box",landmark:"Map",trade:"Hammer",upgrade:"Hammer",sewing:"Shirt",forest:"TreePine",timber:"Axe",mine:"Mountain",cover:"Shield",wave:"Moon",repair:"Hammer"}
const iconMarkup: Partial<Record<Icon, string>> = {}
const ico = (i: Icon) => (iconMarkup[i] ??= createElement(icons[i]).outerHTML)
let category:string="Bedroom",managedFurniture=""
let houseChoice:HouseChoice="base",houseRevision=0,housePreview:ReturnType<typeof previewHouse>|undefined,houseBefore=false,houseExterior=false,houseFloor:import("./content").Floor=0,houseRender:State|undefined,houseBusy=false
function furnitureIcon(shape:string){const iconsByShape:Record<string,Icon>={bed:"BedDouble",wardrobe:"DoorClosed",dresser:"Archive",nightstand:"Archive",sofa:"Sofa",armchair:"Armchair",table:"Table",chair:"Armchair",bookcase:"BookOpen",desk:"Laptop",cabinet:"Archive",lamp:"Lamp",rug:"Circle",curtain:"DoorClosed",painting:"Image",plant:"Flower2",mirror:"Square",cushion:"Circle",clock:"Clock",bench:"Armchair",planter:"Flower2",fence:"Fence"};return ico(iconsByShape[shape]||"Armchair")}
const labels = $("#labels")
initName()
let previousLabels = ""
const meter = new FrameReadout()
const readout = document.createElement("span")
readout.id = "frame-rate"
readout.hidden = true
document.body.append(readout)
import "./minimal.css"
import "./workshop.css"
import { radialControls } from "./radial-controls"
import { picture } from "./pictures"
import { furnitureArtKey, itemArtSlot, itemArtwork } from "./item-art"
const actionWords: Record<string, string> = {
  wear: "Wear",
  move: "Move",
  undo: "Undo",
  backup: "Restore",
  account: "Account",
  room: "Room",
  look: "Dress",
  bed: "Sleep",
  shelf: "Carry",
  window: "Window",
  back: "Yard",
  front: "Entrance",
  tree: "Chop",
  fiber: "Fiber",
  stone: "Stone",
  berry: "Berries",
  stream: "Fill",
  cupboard: "Cupboard",
  stove: "Cook",
  bench: "Workbench",
  floor: "Floor",
  block: "District",
  center: "Center",
  craftMenu: "Craft",
  mat: "Place",
  map: "Map",
  smash: "Break",
  dusk: "Dusk",
  carryOut: "Carry",
  nearby: "Gather",
  homeSoon: "Respawn",
}
const btn = (id: string, name: string, icon?: Icon, css = "", word?: string) => {
  const text = word || actionWords[id] || name
  return (
    '<button type="button" class="' +
    css +
    '" data-do="' +
    id +
    '" aria-label="' +
    name.replaceAll('"', "&quot;") +
    '">' +
    (icon ? ico(icon) : "") +
    text +
    "</button>"
  )
}
const row = (caption: string, action: string) =>
  '<div class="ui-row"><span>' + caption + "</span>" + action + "</div>"
let chosen = "",
  recipe = ""
const square = (id: string, name: string, i: Icon) =>
  '<button title="' + name + '" aria-label="' + name + '" data-do="' + id + '">' + ico(i) + "</button>"
const clock = (ticks: number) => {
  const n = Math.ceil(ticks / T)
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0")
}
const shortAlerts: [string, string][] = [
  ["Chopping requires", "Axe · Missing"],
  ["Move away from zombies", "⚠ Danger"],
  ["Fast travel is locked", "⚠ Wave"],
  ["Stand up, finish", "Busy"],
  ["Keep the stairs", "Exit blocked"],
  ["Leave a clear path", "Blocked · Move closer"],
  ["Equip the bat", "Equip bat or axe"],
  ["Put down the furniture", "Hands full"],
  ["Glass shattered", "Broken!"],
  ["Knock knock", "Incoming!"],
  ["Slowed", "❄ 5s"],
  ["Ouch!", "−6 ♥"],
  ["ZOMBIE WAVE", "⚠ Wave"],
  ["A ZOMBIE", "⚠ Nearby"],
  ["GO INSIDE", "↳ Inside"],
  ["Swing!", "↔ 2 m"],
  ["Bring 1 wood", "Repair · Wood ×1"],
  ["Tap a spot,", "Choose spot"],
  ["Walk to another room", "Carry"],
  ["Making ", "Crafting"],
  ["Wild walkers", "⚠ Walkers"],
  ["Yum!", "+25 ♥"],
  ["Refreshing!", "+50 Water"],
  ["No meals", "Stove → Meal"],
  ["Fill your cup", "Stream → Stove"],
  ["Finish crafting", "Crafting"],
  ["Wait for the swing", "Cooldown"],
  ["All cozy", "Seated"],
  ["Home safe", "Shield · 10s"],
]
function brief(msg: string) {
  if (msg.includes("+18 house gold")) return "Survived!"
  if (msg.includes("discovered ·")) return msg.split(" ")[0] + " ✓"
  if (msg.startsWith("Glass ") && msg.includes(" · Carry")) return msg.split(" ·")[0]
  if (msg.startsWith("Bonk!")) return msg.slice(6)
  return shortAlerts.find(([key]) => msg.startsWith(key))?.[1] ?? msg
}
const itemNotificationNames = new Map<string,string>()
for(const r of [...available,...upgrades]) { itemNotificationNames.set(r.name.toLowerCase(),r.output); itemNotificationNames.set(friendly(r.output),r.output) }
for(const key of Object.keys(materialGuide.Sources))itemNotificationNames.set(friendly(key),key)
for(const option of furnishings)itemNotificationNames.set(option.name.toLowerCase(),option.kind)
for(const [key,title] of Object.entries(label))if(itemArtSlot(key)!==undefined)itemNotificationNames.set(title.toLowerCase(),key)
const beanbagNames:Record<string,string>={bag0:"Plum beanbag",bag1:"Honey beanbag",bag2:"Blue beanbag",bag3:"Rose beanbag"}
function furnitureDisplayName(i:import("./content").Item|{id:string;kind:string}){
  const key=furnitureArtKey(i)
  return beanbagNames[key]||furnitureName(i,key==="chair"?"Chair":key==="seat"?"Cushion":label[i.kind]||friendly(i.kind))
}
function notificationArt(message:string,item?:{id:string;kind:string}){
  if(item)return itemArtwork(furnitureArtKey(item))
  if(message.startsWith("Mat ready!"))return itemArtwork("slow_mat")
  const names=message.split(/\s*·\s*/).map(part=>part.match(/^\+\d+ (.+)$/)?.[1]||part.match(/^(?:Took |Stored |Making |Placed |Carrying |Walking with )(.+?)(?:…)?$/)?.[1]||part.match(/^(.+?) (?:ready!|equipped|linked|used|removed)$/)?.[1]).filter((name):name is string=>!!name)
  return [...new Set(names.map(name=>itemNotificationNames.get(name.toLowerCase())||""))].slice(0,2).map(itemArtwork).join("")
}
const say = (msg: string,item?:{id:string;kind:string}) => {
  if(item&&/^(?:Placed|Carrying|Walking with) /.test(msg)){
    const prefix=msg.match(/^(?:Placed|Carrying|Walking with) /)![0]
    const suffix=msg.includes(" · ")?msg.slice(msg.indexOf(" · ")):""
    msg=prefix+furnitureDisplayName(item)+suffix
  }
  if (!toast.hidden && toast.classList.contains("reason") && /^(Knock|Ouch)/.test(msg)) return
  if (
    msg.startsWith("+7 My Gold") ||
    msg === "+10 House Gold" ||
    msg.startsWith("Home in ") ||
    msg.startsWith("Follow the arrow")
  )
    return
  toast.classList.toggle("reason", msg.includes("\n") || msg.startsWith("GO INSIDE"))
  const carryingNotice=document.body.classList.contains("mobile-radial")&&msg.startsWith("Walking with ")
  toast.setAttribute("aria-label", msg)
  toast.textContent = carryingNotice?"Carrying":brief(msg)
  const artwork=notificationArt(msg,item)
  if(artwork)toast.insertAdjacentHTML("afterbegin",artwork)
  toast.hidden = false
  clearTimeout(timeout)
  timeout = window.setTimeout(() => (toast.hidden = true), carryingNotice?1100:3200)
}
let timeout = 0,
  panel = "",
  overview: number | null = null,
  zoomBefore = gameplaySpan,
  style = localStorage[streamPrefix + "lbStyle"],
  tips = localStorage[streamPrefix + "lbTips"] !== "0",
  running = false,
  recovery = false,
  saving = "Local",
  elapsed = 0,
  lastSave = 0,
  rot = 0,
  ghost: Point | null = null
toast.hidden = true
import {trackButton,headingArt,setting,topic,phonograph,pages,tile, questItemArtwork} from "./compact"
import {drawMenuArt} from "./drawer"
import {Radio} from "./radio"
import "./radio.css"
async function startGameplay() {
const startKey=prefix+"lb-mode-selected"
const freshLogin=sessionStorage.getItem("lb-fresh-login")==="1"
sessionStorage.removeItem("lb-fresh-login")
const worldLink=location.hash.match(/^#world=([a-z]+-[a-z]+-[a-z]+)$/i)
if(worldLink){sessionStorage.setItem("lb-world-add",worldLink[1]);history.replaceState(null,"",location.pathname)}
const addingWorld=!!player&&!!sessionStorage.getItem("lb-world-add")
const explicitInvite=addingWorld?null:sessionStorage.getItem("lb-enter-shared")
const requestedAccount=location.hash==="#account"
const sharedKey=prefix+"lb-active-shared"
let localStarted=!player||(!explicitInvite&&!sessionStorage.getItem(sharedKey)&&sessionStorage.getItem(startKey)==="1"&&!freshLogin)
let startPending=addingWorld||!!player&&!explicitInvite&&(requestedAccount?!localStarted:(freshLogin||sessionStorage.getItem(startKey)!=="1"))
if(startPending)document.body.classList.add("choosing-world")
function markStarted(){
  startPending=false
  document.body.classList.remove("choosing-world")
  if(player)sessionStorage.setItem(startKey,"1")
}
let slot: Slot = !startPending&&localStorage[streamPrefix + prefix + "lbSlot"] === "practice" ? "practice" : "normal"
let s: State = fresh(slot)
let personalExists=false
let startupUnavailable = false
aside.hidden = false
aside.innerHTML = '<h1>Loading your world…</h1><p role="status">Reading saves on this device. If another Lantern Bend tab is open, export any unsaved progress there before closing it.</p>'
if (player) {
  const account = document.createElement("button")
  account.textContent = "Account"
  account.onclick = () => location.assign("/players")
  aside.append(account)
}
try {
  if (await prepareWorldStorage()) {
    slot = "normal"
    s = fresh(slot)
    localStorage[streamPrefix + prefix + "lbSlot"] = slot
    sessionStorage.removeItem(prefix + "lb-active-shared")
  }
  if (player) await importPreview()
  const loaded=await store.load(slot)
  if(slot==="normal")personalExists=!!loaded
  s=loaded||s
} catch (error) {
  recovery = true
  startupUnavailable = error instanceof StorageUnavailableError || error instanceof DOMException
}
if (startupUnavailable) {
  aside.innerHTML = '<h1>Save needs attention</h1><p>Your saved world could not be read. If another game tab is open, export unsaved progress there, close it, then reload. Your current save is untouched.</p><button>Reload</button>'
  aside.querySelector("button")!.onclick = () => location.reload()
  if (player) {
    const account = document.createElement("button")
    account.textContent = "Account"
    account.onclick = () => location.assign("/players")
    aside.append(account)
  }
  return
}
let accountLook:Look|undefined
let firstTime=false
let endStudio:(()=>void)|undefined
async function profile(next?:Look){
 if(!player){
   if(next)localStorage.setItem(prefix+"lb-avatar-v1",JSON.stringify(next))
   const saved=localStorage.getItem(prefix+"lb-avatar-v1")
   return {pending:!saved&&!personalExists&&!import.meta.env.DEV,look:saved?JSON.parse(saved):null}
 }
 const r=await fetch("/access/appearance",{signal:AbortSignal.timeout(12000),method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({player,look:next}),cache:"no-store"})
 if(!r.ok)throw Error("Appearance unavailable")
 return r.json()
}
try{
 const result=await profile()
 if(result.look)accountLook=appearanceSchema.parse(result.look)
 firstTime=result.pending===true&&!personalExists&&!recovery
 if(result.pending===true&&personalExists)await profile(s.p.look)
 if(firstTime){
   startPending=true;localStarted=false
   document.body.classList.add("choosing-world")
 }else restoreAppearance(s.p,slot==="normal"?accountLook:undefined)
}catch{
 aside.innerHTML="<h1>Couldn’t check your look</h1><p>Reconnect and try again. Your saves are untouched.</p><button>Retry</button>"
 aside.querySelector("button")!.onclick=()=>location.reload()
 return
}
let practiceExists = slot === "practice" || recovery || !!(await store.load("practice").catch(() => true))
aside.hidden = true
aside.replaceChildren()
const practiceName = () => (practiceExists ? "Resume Night 3" : "Try Night 3")
const g = new Game(s)
let port = localSession(g)
let sharedClient:RoomClient|undefined
let makeover:MakeoverView|undefined
let resumeAt=0
const displayMakeover=makeoverControls(doAction)
function decorating(){
 return sharedClient?makeover?.phase==="active":g.makeover
}

function updateMakeover(){
 if(worldLoading||startPending||recovery||accountPaused||document.hidden){
   displayMakeover(aside,undefined,false,0,0)
 }else if(sharedClient){
   displayMakeover(aside,makeover,!!makeover?.approved.includes(sharedClient.player),makeover?.approved.length||0,view.remotePlayers.length+1)
 }else if(resumeAt){
   const remaining=Math.ceil((resumeAt-performance.now())/1000)
   if(remaining<=0){resumeAt=0;g.endMakeover();say("Play resumed")}
   displayMakeover(aside,remaining>0?{phase:"resuming",remaining,eligible:false,reason:""}:undefined,false,0,1)
 }else if(g.makeover)displayMakeover(aside,{phase:"active",eligible:false,reason:"",remaining:0},false,0,1)
 else if(panel==="room"){
   const reason=makeoverReason(s)
   displayMakeover(aside,{phase:"idle",eligible:!reason,reason,remaining:0},false,0,1)
 }else displayMakeover(aside,undefined,false,0,1)
}

function sendMakeover(key:string){
 if(worldLoading||worldChanging||recovery||startPending||accountPaused)return
 const request=key==="makeover-request"
 if(request&&panel!=="room")return
 if(sharedClient){
   const m=makeover
   if(!m)return
   if(request&&m.phase==="idle"&&m.eligible){
     if(sharedClient.action({type:"makeover-request"}))close()
     else say("Reconnect before requesting")
   }else if(m.phase==="voting"&&(key==="makeover-yes"||key==="makeover-no")){
     sharedClient.action({type:"makeover-vote",ballot:m.ballot,approve:key==="makeover-yes"})
   }else if(m.phase==="active"&&key==="makeover-resume"){
     sharedClient.action({type:"makeover-resume",ballot:m.ballot})
   }
 }else if(request&&!g.makeover){
   if(g.beginMakeover())close(false)
   else say(makeoverReason(s))
 }else if(key==="makeover-resume"&&g.makeover&&!resumeAt){
   resumeAt=performance.now()+3000
   if(panel)close(false)
   keys.clear();pad.reset()
 }
 updateMakeover()
}
let worldChanging=false
let worldLoading=false
let sharedRole:"owner"|"builder"|"helper"="helper"
let pendingSharedPanel=""
const sharedEnabled=!!player&&document.querySelector<HTMLMetaElement>('meta[name="lb-shared"]')?.content==="enabled"
const sharedStatus=document.createElement("div")
sharedStatus.id="shared-status"
sharedStatus.hidden=true
sharedStatus.setAttribute("role","status")
document.body.append(sharedStatus)
const sound = new Soundtrack(() => s.wave > 0, prefix)
const radio=new Radio(sound,()=>cmd({type:"lesson",key:"radio"}),cue=>cmd({type:"broadcast",cue}))
document.addEventListener("pointerdown", () => sound.unlock())
document.addEventListener("pointerup", () => sound.unlock())
document.addEventListener("touchend", () => sound.unlock(), { passive: true })
document.addEventListener("keydown", () => sound.unlock())
const view = (() => {
  try {
    return new View(canvas, s, style === "Blocky" ? style : "Storybook")
  } catch (error) {
    aside.hidden = false
    aside.innerHTML =
      "<h1>Lantern Bend</h1><p>This browser couldn't start the 3D view. Try closing other tabs and reloading, or open this address in a browser with WebGL 2 enabled. Your saves are untouched.</p><button>Retry</button>"
    aside.querySelector("button")!.onclick = () => location.reload()
    throw error
  }
})()
view.reduced =
  localStorage[streamPrefix + "lbReduced"] === "1" || matchMedia("(prefers-reduced-motion: reduce)").matches
view.mode = Math.max(0, modes.indexOf(localStorage[streamPrefix + prefix + "quality"]))
view.resize()
g.entryVisible=q=>view.entryVisible(q,g.s.p)
view.daylight = localStorage[streamPrefix + prefix + "daylight"] === "1"
const keys = new Set<string>()
function cmd(action: Action) {
  if(houseBusy||worldLoading||resumeAt)return
  if(sharedClient){if(!sharedClient.action(action))say("Reconnect before performing that action");return}
  dispatch(port, g, action)
  events()
}
function followPlayer() {
  if (overview !== null) view.zoom = overview
  overview = null
  view.focus = null
}
function use(id?: string) {
  if (!id) return say("Regrowing")
  followPlayer()
  if (get(s, id)?.kind === "tree" && !kit(s).weapon.endsWith("axe") && s.p.bag.axe && s.p.held !== "axe") cmd({ type: "hold", tool: "axe" })
  if (id === "stream" && s.p.bag.cup) cmd({ type: "hold", tool: "cup" })
  view.focus = null
  cmd({ type: "use", id })
}
const furnitureMarkers=new InteractionMarkers(name=>ico(name as Icon),id=>{if(!panel&&!s.carry)use(id)})
function events() {
  if(questRewardWorld!==s){questRewardWorld=s;questRewards.length=0;questRewardUntil=0;questReward.hidden=true}
  for (const ev of g.events.splice(0)) {
    if(ev.hit){sound.impact(s,view.yaw,ev.hit);view.impact(ev.hit)}
    if (ev.text) {
      const earned=/ · \+\d+ XP$/.test(ev.text)
      if(earned){questRewards.push(ev.text);if(!view.reduced){journalTracker.classList.remove("quest-celebrate");requestAnimationFrame(()=>journalTracker.classList.add("quest-celebrate"))}}
      if (streaming && ev.text.includes("discovered") && ev.text.startsWith(stops[track]?.name ?? "—"))
        track = -1
      if(!earned)say(ev.text,ev.item)
      radio.hint(ev.text,s)
      sound.effect(ev.text)
      if (
        ev.text.startsWith("Upstairs") ||
        ev.text.startsWith("Downstairs") ||
        ev.text.startsWith("Kitchen ·")
      )
        ghost = null
    }
    if (ev.panel) open(ev.panel)
  }
}
let pendingSave: Promise<boolean> | undefined
let saveConflict = false
let retrySaveAfter = 0
async function save(building=false): Promise<boolean> {
  if(worldLoading)return false
  if(houseBusy&&!building)return false
  if(sharedClient){saving="Auto-save";return true}
  if (recovery || saveConflict) return false
  if(startPending||!localStarted)return true
  if (pendingSave) {
    if (!(await pendingSave)) return false
    return save(building)
  }
  saving = "Saving"
  pendingSave = (async () => {
    try {
      await store.save(s)
      saving = "Saved"
      lastSave = performance.now()
      return true
    } catch (error) {
      saveConflict = error instanceof WorldConflictError
      saving = saveConflict ? "Another tab saved" : "Save failed"
      retrySaveAfter = performance.now() + 5000
      say(saveConflict ? "Another tab saved this world. Export from Menu before reloading." : "Can't save here · Export from Menu")
      return false
    }
  })()
  try { return await pendingSave }
  finally { pendingSave = undefined }
}
async function switchWorld(to: Slot, reset = false) {
  if(worldChanging)return
  worldChanging=true
  try{
  if(sharedClient&&!(await sharedClient.finishActions()))return say("Reconnect to finish your actions before switching.")
  if (
    reset &&
    (slot !== "practice" ||
      to !== "practice" ||
      !confirm("Restart Night 3? Only practice will start over. Your Personal World stays safe."))
  )
    return
  if (!(await save())) return
  worldLoading=true
  if(sharedClient){sharedClient.close();sharedClient=undefined;sessionStorage.removeItem(sharedKey);sharedStatus.hidden=true;sharedStatus.textContent="";view.remotePlayers=[];pendingSharedPanel=""}
  resumeAt=0;makeover=undefined;g.makeover=false
  if (to === "practice") practiceExists = true
  try {
    const loaded = reset ? undefined : await store.load(to)
    slot = to
    localStorage[streamPrefix + prefix + "lbSlot"] = slot
    track = -1
    s = g.s = loaded || fresh(to)
    restoreAppearance(s.p,to==="normal"?accountLook:undefined)
    worldLoading=false
    if(to==="normal")personalExists=!!loaded
    localStarted=true
    markStarted()
    port = localSession(g)
    recovery = false
    running = false
    acc = 0
    keys.clear()
    view.focus = null
    overview = null
    view.zoom = gameplaySpan
    view.init = true
    ghost = null
    close(false)
    if (s.paused) open("room")
    say(
      slot === "practice"
        ? loaded
          ? "Night 3 practice · Welcome back"
          : "Practice only · Bring the shelf downstairs"
        : "Day " + s.day + " · Welcome home",
    )
    if (!loaded){if(reset)await store.save(s,{resetPractice:true});else await save()}
  } catch {
    slot = to
    recovery = true
    open("recovery")
  }
  }finally{worldChanging=false;worldLoading=false}
}
function onboard():Promise<boolean>{
 if(!firstTime)return Promise.resolve(true)
 if(endStudio)return Promise.resolve(false)
 return new Promise(resolve=>{
  endStudio=creator(view.style,s.p.look,true,async l=>{
    await profile(l)
    accountLook={...l};setAppearance(s.p,l);firstTime=false;endStudio=undefined;resolve(true)
  },()=>{endStudio=undefined;sessionStorage.removeItem("lb-enter-shared");open("start");resolve(false)})
 })
}
async function selectPersonal(){
  if(!await onboard())return
  sessionStorage.removeItem("lb-enter-shared")
  sessionStorage.removeItem("lb-world-add")
  if(!startPending)return switchWorld("normal")
  localStarted=true
  markStarted()
  sessionStorage.removeItem(sharedKey)
  localStorage[streamPrefix+prefix+"lbSlot"]="normal"
  close(false)
  if(s.paused)open("room")
  if(!personalExists)await save()
}
async function enterShared(id:string){
  if(worldChanging)return
  worldChanging=true
  try{
  if(!player||!sharedEnabled||recovery||!(/^[A-Z2-9]{26}$/.test(id)))return
  if(firstTime)sessionStorage.setItem("lb-enter-shared",id)
  if(!await onboard())return
  if(sharedClient?.id===id){close();return}
  if(sharedClient&&!(await sharedClient.finishActions()))return say("Reconnect to finish your actions before switching.")
  if(!(await save()))return
  sharedClient?.close()
  resumeAt=0;makeover=undefined;g.makeover=false
  pad.reset();keys.clear();ghost=null;view.focus=null;view.zoom=gameplaySpan;view.init=true;acc=0;running=false
  sharedStatus.hidden=false
  sharedStatus.textContent="Connecting…"
  saving="Auto-save"
  let panelReceipt=0,previousCarry="",livePanelKey="",entered=false
  const stablePanels=["username","account","worlds","look","menu","install","transfer","start"]
  const client=new RoomClient(id,player,message=>{
    if(sharedClient!==client)return
    if(!entered){entered=true;sessionStorage.removeItem("lb-enter-shared");markStarted();sessionStorage.setItem(sharedKey,id)}
    if(s!==message.state){s=g.s=message.state;view.init=true;track=-1;ghost=null}
    if(!startPending&&!worldLoading&&!recovery&&s.slot==="normal")radio.checkLanding(s,id)
    view.remotePlayers=message.players
    s.roomPlayers=message.players.map(({id,x,z,f,dead})=>({id,x,z,f,dead}))
    sharedRole=message.role
    const activeBefore=makeover?.phase==="active"
    makeover=message.makeover
    if(activeBefore&&!decorating()&&["room","move","catalog"].includes(panel))close(false)
    g.station=message.station
    g.isSprinting=message.sprinting
    g.sprintExhausted=message.exhausted
    if(message.shot)g.shot={...message.shot,world:s}
    else g.shot=undefined
    g.events.push(...message.events)
    if(pendingSharedPanel&&s.paused){const next=pendingSharedPanel;pendingSharedPanel="";open(next)}
    if(!s.paused&&!decorating()&&(panel==="look"||panel==="catalog"||panel==="move"))close(false)
    const changed=message.ack!==panelReceipt
    if(changed&&pendingSharedPanel&&!s.paused)pendingSharedPanel=""
    panelReceipt=message.ack
    if(s.carry&&!previousCarry&&(panel==="move"||panel==="catalog")){
      rot=get(s,s.carry).rot;ghost=null;close(false);say("Tap a spot, rotate, then Place",get(s,s.carry))
    }
    if(previousCarry&&!s.carry){ghost=null;if((s.paused||decorating())&&panel!=="look")open("room")}
    previousCarry=s.carry
    events()
    // Check only what can affect the open surface. Movement acks are not inventory events.
    if(!panel||stablePanels.includes(panel))livePanelKey=""
    else if(panel==="bag"||panel==="storage"){
      if(!aside.matches(":active")&&inventorySignature()!==lastInventory)renderPanel()
    }else{
      let data:unknown
      if(panel==="journal")data=s.p.xp
      else if(panel==="craft"||stations.has(panel))data=[s.p.bag,s.storage,s.p.xp,!!s.craft,g.station,get(s,g.station),s.roomCarried?.includes(g.station),!!houseStock(s,stationFor(s,panel==="craft"?"hands":panel,g.station))]
      else if(panel==="room")data=["moon","stars","lamp","rug"].map(id=>get(s,id)?.on)
      else if(panel==="move")data=[s.roomCarried,s.items.filter(i=>i.f===s.p.f||i.gone===storedFurniture).map(i=>[i.id,i.x,i.z,i.hp,i.on,i.gone])]
      const key=panel+JSON.stringify(data)
      if((changed||key!==livePanelKey)&&!aside.matches(":active")){
        renderPanel()
        livePanelKey=key
      }
    }
  },(message,fatal)=>{
    sharedStatus.textContent=message
    sharedStatus.hidden=message==="Connected"
    if(fatal){
      if(startPending){
        sharedClient?.close();sharedClient=undefined;sharedStatus.hidden=true;sharedStatus.textContent=""
        open("worlds");say(message)
      }else{
        // A rejected connection has no authoritative pending work to flush.
        worldLoading=true
        sharedClient?.close();sharedClient=undefined
        sessionStorage.removeItem(sharedKey);sharedStatus.hidden=true;sharedStatus.textContent=""
        view.remotePlayers=[]
        void loadPersonalAfterConnectionFailure(message)
      }
    }
  })
  makeover=undefined;resumeAt=0;g.makeover=false
  sharedClient=client
  close(false)
  client.connect()
  }finally{worldChanging=false}
}
async function loadPersonalAfterConnectionFailure(message:string){
  // Never save the last remote projection under a personal slot.
  worldChanging=true
  try{
    const local=await store.load("normal")
    s=g.s=local||fresh("normal")
    personalExists=!!local
    localStarted=!!local
    if(!local){startPending=true;document.body.classList.add("choosing-world");sessionStorage.removeItem(startKey)}
    slot="normal";port=localSession(g);view.init=true;track=-1;ghost=null
    localStorage[streamPrefix+prefix+"lbSlot"]="normal"
    open("worlds");say(message)
  }catch{recovery=true;open("recovery")}
  finally{worldChanging=false;worldLoading=false}
}
let backupRevision:State|undefined,canHost=false
let inviteFromDrawer=false,createFromDrawer=false
let gridPage=0,bagPage=0,gearOpen=false,detailOpen=false
let drawer=1,helpPage=-1,backupAvailable=false
const parentPage:Record<number,number>={2:1,3:2,4:2,5:1,6:5,7:5,8:5,9:2,10:9,11:9,12:1,14:1,15:2,16:5}
function navigateDrawer(page:number){
 helpPage=-1
 drawer=page
 if(page===9){backupAvailable=false;backupRevision=undefined}
 if(page===3){canHost=false;void worldRequest<{host:boolean}>("list",{}).then(list=>{if(panel==="menu"&&drawer===3&&list.host){canHost=true;renderPanel()}}).catch(()=>{})}
 open("menu")
 aside.scrollTop=0
 aside.querySelector("button")?.focus({preventScroll:true})
 if(page===9&&!sharedClient){
   const source=slot
   void store.load(source,true).then(data=>{
     if(panel==="menu"&&drawer===9&&source===slot&&!!data!==backupAvailable){backupRevision=data;backupAvailable=!!data;renderPanel()}
   }).catch(()=>{})
 }
}
function close(resume = true) {
  drawer=1
  if(startPending&&!sharedClient){open("start");return}
  if(houseRender){houseRender=undefined;housePreview=undefined;view.focus=null;view.zoom=gameplaySpan;view.init=true}
  pendingSharedPanel=""
  if (panel === "look") {
    endStudio?.();endStudio=undefined
    view.preview = null
    view.focus = null
    view.zoom = zoomBefore
  }
  panel = ""
  aside.hidden = true
  if (s.paused && resume && !decorating()) cmd({ type: "resume" })
}
let pick = 1,
  track = -1
let nextSupplyCheck=0
function questRequirements(id:string){
 if(id==="camera"&&s.slot==="normal"){
  const touch=navigator.maxTouchPoints>0||matchMedia("(pointer:coarse)").matches
  return `<div class="quest-steps"><p>${s.p.xp.quest_rotate||s.p.xp.done_camera?"✓":"○"} Rotate — ${touch?"Drag the view with one finger.":"Drag with the mouse to orbit."}</p><p>${s.p.xp.quest_zoom||s.p.xp.done_camera?"✓":"○"} Zoom — ${touch?"Pinch with two fingers or tap + / −.":"Scroll the wheel or use + / −."}</p></div>`
 }
 const recipeId=({hand:"pick",weapon:"bat",trade:"nails",sewing:"sewing_table",boil:"clean_water",cook:"meal",trap:"slow_mat",aim:s.p.bag.sling?"":"sling"} as Record<string,string>)[id]
 const material=({gather:"wood",stone:"stone",fiber:"fiber",berries:"berry",garden:"berry",water:"raw_water",scrap:"scrap",mine:"iron"} as Record<string,string>)[id]
 const source=nearestSupply(s,id)
 const available=source?"<p>Available near ("+Math.round(source.x)+", "+Math.round(source.z)+") · "+Math.round(dist(source,s.p))+" m</p>":material?"<p>Check another area or choose another task while supplies return.</p>":""
 const r=id==="upgrade"?upgrades.find(r=>r.station==="workbench"&&r.level===1):recipeId?recipeFor(recipeId):undefined
 const requiredTool=({bat:"Wooden bat",aim:"Slingshot · ∞ ammunition",timber:"Axe",water:"Cup or bucket",cover:"Slingshot or crossbow",kill:"Weapon",window:"Heavy furniture",door:"Heavy furniture",repair:"Wood or scrap"} as Record<string,string>)[id]
 const radioFirst=s.slot==="normal"&&id!=="radio"&&!s.p.xp.quest_radio?"<p>First: Take your radio downstairs.</p>":""
 const steps=({bag:{bag:"Open Bag",inspect:"Select an item"},welcome:{west:"West bedroom",east:"East bedroom",office:"Office"},care:{eat:"Eat",drink:"Drink"},trap:{mat:"Craft slow mat",trap_place:"Place slow mat"}} as Record<string,Record<string,string>>)[id]
 const checklist=steps?`<div class="quest-steps">${Object.entries(steps).map(([key,name])=>`<p>${s.p.xp["quest_"+key]?"✓":"○"} ${name}</p>`).join("")}</div>`:""
 return radioFirst+checklist+available+(requiredTool?`<p>Bring ${requiredTool}</p>`:"")+(r?`<p>${friendly(r.station)} · ${Object.entries(r.inputs).map(([key,n])=>itemSourceCount(key,n)).join(" · ")}</p>`:"")
}
function itemSourceCount(key:string,n:number){return `${itemArtwork(key)} ${friendly(key)} ${ingredientCount(s,key)}/${n}`}
let journalSelected=""
let journalTab="Active"
function open(name: string) {
  if(name!=="house-preview"&&houseRender){houseRender=undefined;housePreview=undefined;view.focus=null;view.zoom=gameplaySpan;view.init=true}
  if (streaming && name === "map") name = "town"
  if (recovery) name = "recovery"
  if (panel === "look" && name !== "look") close(false)
  if (name==="look"&&decorating())return say("Resume play to change clothes")
  if (name === "look" || name === "room") followPlayer()
  if (name === "look" || name === "room") {
    const why = restriction(s, name === "look")
    if (name==="room"&&why&&!s.paused&&!decorating()){
      panel="room";aside.hidden=false;keys.clear();pad.reset();renderPanel();return
    }
    if (!s.paused && why&&!decorating()) return say(why)
    if (!s.paused&&!decorating()) {
      if(sharedClient)pendingSharedPanel=name
      cmd({type:name==="room"?"pause-room":"pause"})
    }
    if (!s.paused&&!decorating()) return
    if (name === "look" && panel !== "look") {
      zoomBefore = view.zoom
      view.zoom = innerWidth < 620 ? 5.5 : 4.55
      view.preview = { ...s.p.look }
      view.turn = 0
      const p = get(s, s.p.seat) || s.p,
        d = Math.min(1.34, (1.12 * 750) / innerHeight)
      view.focus = innerWidth < 620 ? pos(p.x + 1.57, p.z + 1.57) : pos(p.x + d, p.z - d)
    }
  }
  if (name !== panel) {
    aside.scrollTop = 0
    chosen = ""
    recipe = ""
  }
  pad.reset()
  if(panel!==name){gearOpen=false;gridPage=0;bagPage=0}
  panel = name
  journalTracker.hidden=true
  if(s.slot==="normal"&&(name==="journal"||name==="town"||name==="map"))cmd({type:"lesson",key:name==="journal"?"journal":"map"})
  if(name==="bag"){if(sharedClient)cmd({type:"journal-view",page:"bag"});else g.learn("bag")}
  aside.hidden = false
  keys.clear()
  renderPanel()
}
function supplyIcon(k:string):Icon{
 if(iconFor[k])return iconFor[k]
 if(k.endsWith("axe")||k.endsWith("pick"))return "Axe"
 if(k.includes("shield")||/bars|shutter|grille|gate/.test(k))return "Shield"
 if(weapon(k))return "Swords"
 if(k.endsWith("_pack"))return "Backpack"
 if(/cap|vest|shirt|pants|coat|hood|hat|scarf|gloves/.test(k))return "Shirt"
 if(/shoe|boot/.test(k))return "Footprints"
 if(/water|bucket|tea/.test(k))return "GlassWater"
 if(/lamp|candle|beacon/.test(k))return "Lamp"
 if(/herb|flower|bouquet/.test(k))return "Flower2"
 if(/chair|desk|table|case|cupboard/.test(k))return "Armchair"
 if(/coal|iron|stone/.test(k))return "Mountain"
 if(stations.has(k))return "Hammer"
 const r=recipeFor(k)
 if(r?.station==="stove")return "CookingPot"
 if(r?.station==="apothecary_table"||k==="bandage")return "Heart"
 if(r?.station==="engineering_table")return "Zap"
 return "Package"
}
const craftArtSlots:Record<string,number>={
  meal:0,bread:1,iron_sword:2,steel_sword:2,wood_shield:3,hiking_boots:4,
  axe:5,pick:6,bucket:7,crate:8,large_crate:8,mallet:9
}
const iconsByRecipe:Record<string,Icon>={
    jam:"Cherry",soup:"Soup",herb_tea:"GlassWater",porridge:"CookingPot",pie:"Apple",stew:"Soup",fruit_salad:"Apple",toast:"Sandwich",trail_mix:"Cookie",iced_tea:"GlassWater",baked_potato:"Circle",family_feast:"Utensils",hearty_stew:"Soup",energy_bar:"Cookie",field_rations:"Package",medicinal_broth:"Soup",apple_tart:"Apple",spiced_tea:"GlassWater",berry_porridge:"Cherry",night_snack:"Moon",thread:"Scissors",rope:"RotateCw",nails:"Hammer",spring:"RotateCw",hinge:"Settings",wire:"RotateCw",metal_plate:"Square",work_gloves:"Hand",hide_gloves:"Hand",guard_gloves:"Hand",trip_bell:"Bell",motion_alarm:"Bell",sound_lure:"Volume2",alarm_network:"Bell",clamp_trap:"Magnet",repulsor:"Zap",healing_salve:"Bandage",medical_kit:"Heart",trauma_kit:"Heart",splint:"Bandage",stamina_potion:"FlaskConical",antidote:"Pill"
}
function recipeIllustration(key:string){
  if(itemArtSlot(key)!==undefined)return picture(key,"")
  const position=craftArtSlots[key]
  if(position!==undefined)return '<span class="craft-art" aria-hidden="true" style="background-position:'+(position%5*25)+'% '+(Math.floor(position/5)*100)+'%"></span>'
  return picture(key,ico(iconsByRecipe[key]||supplyIcon(key)))
}
function sourceHint(k:string){
 const r=recipeFor(k)
 if(r)return r.name+" · "+friendly(r.station)+(r.level?" "+r.level:"")
 const sources:Record<string,string>=materialGuide.Sources
 return sources[k]||friendly(k)
}
const iconFor: Record<string, Icon> = {
  resin: "Droplet",
  cloth: "Shirt",
  jam: "Cherry",
  sugar: "Box",
  table: "Armchair",
  bat: "Swords",
  axe: "Axe",
  meal: "Apple",
  berry: "Cherry",
  stone: "Mountain",
  wood: "TreePine",
  fiber: "Flower2",
  cup: "GlassWater",
  clean_water: "Droplet",
  raw_water: "GlassWater",
  slow_mat: "Shield",
  chair: "Armchair",
}
function stairName(f:number){return f===-1?"Basement":f===2?"Lookout":f===1?"Upstairs":"Downstairs"}
function stairButtons(){
 const p=s.p
 if(!s.layout)return btn("stairs",p.f?"Downstairs":"Upstairs","House",s.carry?"primary":"")
 return flightAt(s,p.f).map(a=>btn("stairs-"+a.id,stairName(p.f===a.low?a.high:a.low),"House",s.carry?"primary":"")).join("")
}
let lastInventory=""
function inventorySignature(){
  const p=s.p,w=kit(s)
  // World ticks, command acks and unrelated quest events do not affect these panels.
  if(panel==="storage")return JSON.stringify([panel,s.storage,p.bag])
  return JSON.stringify([panel,gearOpen,gridPage,bagPage,chosen,p.bag,w.quick,w.weapon,w.wear,w.pack,p.held,
    Math.ceil(p.food),Math.ceil(p.water),p.gold,s.house,!!p.xp.quest_radio,radio.replayable])
}
function renderPanel() {
  const quests=s.slot==="practice"?legacy:routeQuests
  const p = s.p
  if(panel==="look"){
    aside.hidden=true
    if(!endStudio)endStudio=creator(view.style,s.p.look,false,async l=>{
      const studio=endStudio
      if(!studio||restriction(s,true)||!s.paused)throw Error("Cannot dress now")
      const room=sharedClient
      if(room){
        if(!await room.equip(l)||room!==sharedClient||studio!==endStudio)throw Error("Room did not confirm change")
      }
      if(room||slot==="normal"){await profile(l);accountLook={...l}}
      if(studio!==endStudio)return
      if(!room)cmd({type:"equip",look:l})
      endStudio=undefined
      close();say("Outfit saved!")
    },()=>{endStudio=undefined;close()})
    return
  }
  const heading = (title: string) =>
    "<header><h1>" + title + "</h1>" + square("close", "Close", "X") + "</header>"
  let html = ""
  if(panel==="journal"){
    const group=quests.filter(q=>journalTab==="Completed"?completed(s,q):journalTab==="Upcoming"?!completed(s,q)&&!unlocked(s,q):!completed(s,q)&&unlocked(s,q))
    if(detailOpen)gridPage=Math.max(0,Math.floor(group.findIndex(q=>q.id===journalSelected)/6))
    gridPage=Math.min(gridPage,Math.max(0,Math.ceil(group.length/6)-1))
    const slice=group.slice(gridPage*6,gridPage*6+6)
    const selected=(detailOpen?quests:slice).find(q=>q.id===journalSelected)||slice[0]
    html=headingArt(0,detailOpen?"jgrid":"journalback")
    if(detailOpen&&selected){const counts=progress(s,selected);html+=`<section class="quest-detail"><h2>${questItemArtwork(selected.id)||ico((selected.icon in icons?selected.icon:"Star") as Icon)} ${selected.title}</h2><p>${selected.location} · ${selected.reward} XP · ${counts.done}/${counts.total}</p><progress max="${counts.total}" value="${counts.done}"></progress><p>${selected.objective}</p><p>${selected.guidance}</p>${questRequirements(selected.id)}${s.slot==="normal"&&!completed(s,selected)&&canDefer(selected.id)?btn("later-"+selected.id,p.xp["later_"+selected.id]?"Resume objective":"Do later"):""}${selected.prerequisites.filter(id=>!s.p.xp["done_"+id]).map(id=>"<p>First: "+quests.find(q=>q.id===id)?.title+"</p>").join("")}${!completed(s,selected)&&unlocked(s,selected)?btn("jtrack-"+selected.id,s.p.xp["track_"+selected.id]?"Untrack":"Track"): ""}${selected.location!=="Anywhere"?btn("jlocate-"+selected.id,"Locate","Map"):""}</section>`}
    else{
      html+='<div class="journal-tabs">'+["Active","Upcoming","Completed"].map(tab=>btn("jtab-"+tab,tab,undefined,tab===journalTab?"primary":"")).join("")+'</div>'
      html+='<div class="tiles-six">'+slice.map(q=>{
        const n=progress(s,q)
        return tile("jdetail-"+q.id,q.title,q.id,ico(objectiveIcons[q.id]||(q.icon in icons?q.icon:"Star") as Icon),q===selected,completed(s,q),n.done+"/"+n.total)
      }).join("")+'</div><div class="panel-actions">'+pages(gridPage,group.length)
      if(selected)html+=btn("jdetail-"+selected.id,selected.title,undefined,"",selected.title.length>18?"Details":selected.title)+(!completed(s,selected)&&unlocked(s,selected)?trackButton(selected.id,!!s.p.xp["track_"+selected.id]):"")
      else html+="No objectives here"
      html+='</div>'
    }
    if(detailOpen)html+='<p>'+quests.filter(q=>completed(s,q)).length+'/'+quests.length+' · '+(s.p.xp.survivor||0)+' XP</p>'+(player?'<details><summary>Playing together</summary><p>Add a code in My Worlds, then choose Play. Owners can share a world code. Follow teammates by name and use the cupboard to exchange supplies. Choose Solo to return to your separate personal save.</p></details>':'')
  }
  const itemIcon = (k: string) => picture(k, ico(supplyIcon(k)))
  const tool = (id: string) => ["axe", "bat", "cup"].includes(id)
  if (panel === "username")
    html = heading("Username") + '<section id="username-settings"></section>' + btn(player?"account":"menu",player?"Account":"Menu")
  if(panel==="start"){
    html='<h1>Lantern Bend</h1>'+btn("single-player","Single Player","House","primary","Single Player")+btn("worlds","Multiplayer","UsersRound","","Multiplayer")
    if(!personalExists||!practiceExists)html+=btn("transfer","Copy Safari Saves","Package","","Copy Saves")
  }
  if(panel==="account"||panel==="worlds")html=heading(panel==="account"?"Account":"Multiplayer")+(panel==="account"?row("<span data-name-label></span>",btn("username","Username","Star"))+btn("signin-settings","Players & sign-in","House","","Players")+(player?btn("support-code","Support Code","House")+'<p id="support-info" role="status">'+(identityAlert()||sharedClient?.identityMismatch?"Check player identity.":"")+'</p>':""):"")+(sharedEnabled?'<section class="shared-world-settings"></section>':panel==="worlds"?'<p>Multiplayer is temporarily unavailable.</p>'+btn("single-player","Single Player","House"):"")+(startPending?btn("back-start","Back"):btn("returnDrawer","Back"))
  if(panel==="install")
    html=heading("Add to Home Screen")+
      '<img class="install-icon" src="/app-icon-180.png" width="86" height="86" alt="Lantern Bend app icon">'+
      '<p>On your iPad, open this game in Safari.</p><ol class="install-steps">'+
      '<li>'+ico("ArrowUpFromLine")+'<span>Tap <strong>Share</strong>.</span></li>'+
      '<li>'+ico("Plus")+'<span>Choose <strong>Add to Home Screen</strong> (tap View More if needed).</span></li>'+
      '<li>'+ico("House")+'<span>Enable <strong>Open as Web App</strong> if offered, then tap Add.</span></li></ol>'+
      '<p>Sign in with your usual account. Your shared worlds follow you. Before moving to the home-screen app, use Copy Saves in Menu to copy your personal and practice worlds.</p>'+
      btn("menu","Menu")
  if(panel==="transfer")
    html=heading("Copy Saves")+
      '<p>Copy your personal and practice worlds between Safari and the home-screen app. Your original worlds remain where they are.</p>'+
      '<p>Sign in using the same account on both. Only empty destinations can accept a copy.</p>'+
      btn("transfer-export","Save Copy","Save","","Save Copy")+
      '<label for="transfer-slots">Worlds to copy</label><select id="transfer-slots"><option value="both">Personal and Practice</option><option value="normal">Personal only</option><option value="practice">Practice only</option></select>'+
      btn("transfer-import","Open Copy","Package","primary","Open Copy")+
      '<p id="copy-status" role="status"></p>'+
      (startPending?btn("back-start","Back"):btn("returnDrawer","Back"))
  if (panel === "menu") {
    const toggle = (on: boolean) => (on ? "On" : "Off")
    const page=drawer===1&&sharedClient?13:drawer===2&&sharedClient?14:drawer
    const nav=(n:number,name:string)=>btn("drawer"+n,name)
    const art=(key:string,name:string,img:string)=>'<button class="engraved" data-do="'+key+'" aria-label="'+name+'"><img src="/opening/'+img+'.webp" alt="'+name+'"></button>'
    const title=["","Personal World","Worlds","Multiplayer","Practice","Settings","Display","Audio","Controls","Saves","Transfer","Restore save?","Account","Shared World","Worlds","Practice","Help"][page]
    html=[6,7,8,16].includes(page)?headingArt(({6:2,7:3,8:4,16:5} as Record<number,number>)[page],"drawerback"):'<header>'+(drawer!==1?btn("drawerback","Back"):"")+'<h1>'+title+'</h1>'+square("close","Close","X")+'</header>'
    switch(page){
      case 1:case 13:
        html+=(sharedClient?"<small>Friends keep playing</small>":"")+art("close","Resume","main0")+art("drawer2","Worlds","main1")+art("drawer5","Settings","main2")+(player?art("account","Account","main3")+btn("logout","Log Out"):btn("username","Username","Star"))
        break
      case 2:html+=(sharedEnabled?nav(3,"Multiplayer"):"")+nav(slot==="practice"?15:4,"Practice")+nav(9,"Saves");break
      case 3:html+=btn("worlds","Join")+(canHost?btn("createfromdrawer","Create"):"");break
      case 4:html+='<img class="scenelet" alt="" src="/opening/night.webp"><p>Night 3 · Separate save</p>'+btn("practice",practiceExists?"Resume":"Start","Play","primary");break
      case 5:html+=["Display","Audio","Controls","Help"].map((name,i)=>art("drawer"+[6,7,8,16][i],name,"settings"+i)).join("");break
      case 6:html+=setting("quality","Graphics",modes[view.mode],"Palette")+setting("swap","Art",view.style,"Palette")+setting("light","Daylight",toggle(view.daylight),"Sun")+setting("fps","Stats",toggle(!readout.hidden));break
      case 7:html+=phonograph+setting("quiet","Sounds",toggle(!sound.silent),"Volume2")+setting("music","Music",toggle(sound.playing),"Music2");break
      case 8:html+=setting("reduced","Motion",view.reduced?"Reduced":"Full")+setting("tips","Hints",toggle(tips),"Star")+setting("touchHUD","Touch HUD",radial.mode)+(radial.enabled?setting("touchOpacity","Opacity",radial.opacity):"");break
      case 9:html+=btn("save","Save","Save")+(backupAvailable?nav(11,"Restore"):"")+nav(10,"Transfer");break
      case 10:html+=btn("export","Export")+btn("import","Import")+(player?btn("transfer","Copy Saves","Package","","Copy"):"");break
      case 11:html+="<p>Replace current "+(slot==="normal"?"personal":"practice")+" progress with Day "+backupRevision?.day+" · revision "+backupRevision?.tick+"."+backupRevision?.seq+"?</p>"+nav(9,"Cancel")+btn("backup","Restore","Undo2");break
      case 14:html+="<p>Shared progress saves automatically.</p>"+(sharedRole==="owner"?btn("invitefromdrawer","Invite"):"")+nav(3,"Multiplayer")+btn("single-player","Solo")+btn("transfer","Copy Saves");break
      case 15:html+=art("close","Resume","main0")+btn("retry","Restart Night 3")+btn("return","Return to personal world");break
      case 16:html+=helpPage<0?["Movement","Combat","Building"].map((word,i)=>topic(i,word)).join(""):"<p>"+[radial.enabled?"Move with the stick. Drag to look, pinch to zoom. Tap Jump twice for a double jump.":"Use WASD or the stick. Drag to look. Pinch or scroll to zoom. Jump twice for a double jump. Shift to run.",radial.enabled?"Tap Attack. Open the equipment wheel to switch weapons. Tap nearby objects to use them.":"Attack or press F. Select weapons in Bag. Tap nearby objects or press E to use.",radial.enabled?"Open Actions, then Room. Carry furniture and use the furniture wheel to rotate, place or cancel. Choose Barricade near an opening.":"Open Room. Carry furniture, rotate with R and place it. Choose Barricade near an opening. Escape cancels."][helpPage]+"</p>";break
    }
  }
  if (panel === "recovery")
    html =
      "<h1>Save needs attention</h1><p>Your current save is untouched. Restore an earlier revision or import a local backup.</p>" +
      btn("backup", "Previous save") + btn("import", "Import") +
      btn("reload-world", "Reload") +
      (player ? btn("account", "Player account", "House") : "")
  if (panel === "room"){
    html=heading(sharedClient?"Shared room":"My room")+
      '<div class="makeover-entry">'+btn("makeover-request","Makeover Time","Armchair","primary","Makeover Time")+'<p data-makeover-help></p></div>'
    if(decorating()||s.paused)html+=
      (decorating()?"":sharedClient?"<p>Your movement is paused. Friends keep playing.</p>":"<p>Paused</p>") +
      ["moon", "stars", "lamp", "rug"]
        .map((id) =>
          row(
            (itemArtwork(id)||"")+label[id],
            btn(
              "toggle-" + id,
              (get(s, id).on ? "Hide " : "Add ") + label[id],
              id === "moon" ? "Moon" : id === "lamp" ? "Lamp" : "Star",
              "",
              get(s, id).on ? "Hide" : "Add",
            ),
          ),
        )
        .join("") +
      btn("catalog", "Free furniture", "Armchair", "primary") +
      (decorating()?"":btn("house", "House", "House")) +
      btn("move", "Move or manage a piece", "Armchair") +
      (sharedClient||decorating()?"":btn("undo", "Undo last edit", "Undo2")) +
      btn("close", "Done", "Play", "primary")
  }
  if(panel==="house"){
    html=heading("House")+btn("room","Back to Room","Armchair")
    if(!housesEnabled)html+="<p>House construction is temporarily paused. Existing rooms remain playable.</p>"
    else if(!s.layout)html+='<p>Moonlight House · Two furnished floors, porch and garden. Keep your existing furnishings and possessions.</p>'+btn("hpreview-base","Preview Moonlight House","House","primary","Preview")
    else html+=moduleIds.map(id=>row(ico(id==="basement"?"Footprints":"House")+"<strong>"+moduleNames[id]+"</strong><p>"+moduleDescriptions[id]+"</p>",hasModule(s,id)?"<strong>Built</strong>":btn("hpreview-"+id,"Preview "+moduleNames[id]+" · Free","House","","Preview")+"<small>Free</small>")).join("")
  }
  if(panel==="house-preview"){
    const choice=houseChoice==="base"?"Moonlight House":moduleNames[houseChoice]
    const result=housePreview
    const levels:import("./content").Floor[]=[0,1,...(result?.ok&&hasModule(result.state,"lookout")?[2 as const]:[]),...(result?.ok&&hasModule(result.state,"basement")?[-1 as const]:[])]
    html=heading(choice)+"<p>Free · Preview the changes</p>"+btn("hcompare",houseBefore?"Show proposed house":"Show current house","House","",houseBefore?"After":"Before")+btn("hexterior","Exterior","House",houseExterior?"primary":"")+
      levels.map(f=>btn("hfloor-"+f,f===-1?"Basement":f===2?"Lookout":f===1?"Upstairs":"Ground",undefined,houseFloor===f?"primary":"")).join("")+
      (result?.ok?'<p>Your existing work is preserved. Only verified untouched starter fixtures and new space may change.</p>'+btn("hbuild",houseChoice==="base"?"Apply Moonlight House":"Build "+choice,"Hammer","primary",houseChoice==="base"?"Apply":"Build"):'<p role="alert">'+(result?.reason||"Preview unavailable")+'</p>')+btn("house","Cancel","X","","Cancel")
  }
  if(panel==="catalog"){
    html=heading("Free furniture")+btn("room","Back to Room","Armchair")+
      '<div class="furnishing-categories" aria-label="Furniture categories">'+furnitureCategories.map((name,index)=>btn("fcat-"+index,name,undefined,category===name?"primary":"")).join("")+'</div>'+
      '<div class="furnishing-grid">'+furnishings.filter(i=>i.category===category).map(i=>
        '<button type="button" data-do="freepick-'+i.id+'" aria-label="Place '+i.name+' free" class="furnishing-card" style="--furniture-color:'+i.color+';--furniture-trim:'+i.trim+'">'+
        (itemArtwork(i.kind)||furnitureIcon(i.shape))+'<span>'+i.name+'</span><small>Free'+(i.outdoor?' · Garden':'')+'</small></button>').join("")+'</div>'
  }
  if (panel === "move") {
    const items=s.items.filter(i=>(ordinaryFurniture(i.kind)||deployable(i.kind)||stations.has(i.kind))&&(i.f===p.f||i.gone===storedFurniture)&&!s.roomCarried?.includes(i.id)&&(i.gone===storedFurniture||i.gone<0&&(i.on||!i.hp||["moon","stars","lamp","rug"].includes(i.kind))))
    const selected=items.find(i=>i.id===managedFurniture)
    html=heading(selected?furnitureDisplayName(selected):"Move or manage") + btn(selected?"manage-back":"room",selected?"Back to furniture":"Back to Room","Armchair")
    if(selected){
      const title=furnitureDisplayName(selected)
      const stored=selected.gone===storedFurniture, canCarry=stored||!!selected.hp&&(selected.on||["moon","stars","lamp","rug"].includes(selected.kind))
      const closeEnough=stored||dist(p,selected)<=range(selected)
      const canManage=!sharedClient||closeEnough
      html+= '<div class="furniture-detail">'+picture(furnitureArtKey(selected),ico("Armchair"))+'<p>'+ (stored?"Stored safely":selected.hp?"Condition "+selected.hp+" / "+(maximum(selected.kind)||selected.hp):"Broken · Restore with Repair")+'</p>'+
        (stored&&selected.id.startsWith("free_")?btn("fdiscard-"+selected.id,"Discard stored free "+title,"X","","Discard"):"")+
        (canCarry&&canManage?btn("move-"+selected.id,(stored?"Restore ":"Move ")+title,"Footprints","primary",stored?"Restore":"Move"):"")+
        (!stored&&ordinaryFurniture(selected.kind)&&canManage?btn("fstore-"+selected.id,"Store "+title,"Package","","Store")+
         (decorating()?"":selected.hp?btn("fbreak-"+selected.id,"Break "+title,"Hammer","","Break"):btn("frepair-"+selected.id,"Repair "+title,"Hammer","","Repair")):"")+
        (!closeEnough?btn("fapproach-"+selected.id,"Approach "+title,"Footprints","","Approach")+"<p>Walk closer before handling or repairing this furniture.</p>":"")+"</div>"
    }else html+=items.map(i=>{
      const title=furnitureDisplayName(i)
      return row(picture(furnitureArtKey(i),ico("Armchair"))+title+(i.gone===storedFurniture?" · Stored":!i.hp?" · Broken":""),btn("manage-"+i.id,"Manage "+title,undefined,"","Manage")+((i.on||["moon","stars","lamp","rug"].includes(i.kind))&&i.hp||i.gone===storedFurniture?btn("move-"+i.id,"Move "+title,undefined,"",i.gone===storedFurniture?"Restore":"Move"):""))
    }).join("")
  }

  if (panel === "bag") {
    const id = chosen,
      equipped = kit(s).weapon||p.held||"bat"
    const items = Object.entries(p.bag).filter(([, n]) => n > 0).sort(([a],[b])=>Number(b==="sling")-Number(a==="sling"))
    const pageCount=Math.max(1,Math.ceil(items.length/24))
    bagPage=Math.min(bagPage,pageCount-1)
    const facts: Record<string, string> = {
      bat: "Attack",
      axe: "Attack · Chop",
      cup: "Stream",
      slow_mat: "½ speed · 5s · 10 uses",
      fiber: "Grove",
      stone: "Grove",
      berry: "Grove",
      wood: "Tree",
      resin: "Tree",
      raw_water: "Stove",
      clean_water: "Drink",
      meal: "Eat",
    }
    html =
      heading("Backpack") + btn("equipmentGrid","Equipment","Swords") +
      '<div class="counts">' +
      ico("Apple") +
      Math.ceil(p.food) +
      " " +
      ico("Droplet") +
      Math.ceil(p.water) +
      "</div>" +
      '<div class="radial-money">'+ico("Coins")+" My Gold "+p.gold+" "+ico("House")+" House Gold "+s.house+"</div>" +
      '<div class="tiles">' +
      items.slice(bagPage*24,(bagPage+1)*24)
        .map(
          ([k, n]) =>
            '<div class="tile" data-active="' +
            (k === id) +
            '"><button aria-pressed="' +
            (k === id) +
            '" aria-label="' +
            friendly(k) +
            " × " +
            n +
            (equipped === k ? " equipped" : "") +
            '" data-do="item-' +
            k +
            '">' +
            itemIcon(k) +
            "</button><b>" +
            n +
            "</b>" +
            (equipped === k ? "<i>✓</i>" : "") +
            "</div>",
        )
        .join("") +
      "</div>" + (pageCount>1?'<div class="bag-pages">'+btn("bagprev","Previous items",undefined,"","‹")+`<span>${bagPage+1} / ${pageCount}</span>`+btn("bagnext","Next items",undefined,"","›")+'</div>':"") +
      (id && p.bag[id]
        ? '<div class="focus-card">' +
          itemIcon(id) +
          "<strong>" +
          friendly(id) +
          "</strong>" + (id==="sling"?'<p>∞ Unlimited shots</p>':"") +
          (tool(id) && id !== "cup"
            ? ico("Swords") + "12 · 2 m" + (equipped !== "cup" && equipped !== id ? " =" : "")
            : "") +
          '<details'+(id==="sling"&&!kit(s).quick.includes(id)?" open":"")+'><summary>'+((id==="sling"&&!kit(s).quick.includes(id))?"Add to hotbar":"Shortcuts")+'</summary><div class="bindings">'+kit(s).quick.map((k,i)=>btn("link-"+i,"Link to slot "+((i+1)%10),undefined,k===id?"primary":"",'<b data-count="'+((i+1)%10)+'"></b>')).join("")+(kit(s).quick.includes(id)?btn("unlink","Clear"):"")+'</div></details>'+
          (id==="raw_water"?"Boil first to avoid an upset stomach "+btn("usegear-raw_water","Drink"):deployable(id)?btn("furnish-"+id,"Place"):
           !tool(id)&&id!=="meal"&&id!=="clean_water"&&id!=="slow_mat"&&recipeFor(id)&&!["thread","cloth","rope","nails","spring","metal_plate","wire","hinge"].includes(id)?
           btn("usegear-"+id,kit(s).pack===id||Object.values(kit(s).wear).includes(id)?"Remove":weapon(id)||gearSlot(id)||packs[id]?"Equip":"Use"):
           equipped === id
            ? "✓ Equipped"
            : tool(id)
              ? btn("equip", "Equip", undefined, "primary")
              : id === "meal"
                ? ico("Heart") + "+25 " + ico("Apple") + "+45 " + btn("eat", "Eat")
                : id === "clean_water"
                  ? ico("Droplet") + "+50 " + btn("drink", "Drink")
                  : id === "slow_mat"
                    ? btn("mat", "Place")
                    : ["chair", "table"].includes(id)
                      ? btn("furnish-" + id, "Place")
                      : btn("craftMenu", "Craft")) +
          "<details><summary>Details</summary>" +
          (facts[id] || recipeFor(id)?.effect ||
            available
              .filter((r) => id in r.inputs)
              .map((r) => friendly(r.output))
              .join(" · ") ||
            "Supplies") +
          "</details></div>"
        : "") +
      '<div class="actions">' +
      (!id || tool(id) || ["meal", "clean_water", "chair", "table", "slow_mat"].includes(id)
        ? btn("craftMenu", "Craft", "Hammer")
        : "") +
      "" +
      "</div>"
  }
  if (panel === "storage") {
    const stock = (items: Record<string, number>, way: string) =>
      Object.entries(items)
        .filter(([, n]) => n)
        .map(([k, n]) =>
          row(
            itemIcon(k) + friendly(k) + " × " + n,
            btn(way + "-" + k, way + " " + friendly(k), undefined, "", way === "take" ? "Take" : "Store"),
          ),
        )
        .join("") || "—"
    html = heading("Storage") + stock(s.storage, "take") + "<h2>Backpack</h2>" + stock(p.bag, "store")
  }
  if (stations.has(panel)||panel==="craft") {
    const station=panel==="craft"?"hands":panel
    const list=available.filter(r=>r.station===station)
    const site=stationFor(s,station,g.station)
    const rank=site?level(site):0
    const up=upgrades.find(r=>r.station===station&&r.level===rank)
    const active=list.find(r=>r.output===recipe)??list.find(r=>r.output===(station==="hands"?"slow_mat":"meal"))??list[0]
    const missing=(r:typeof active)=>s.craft?"Finish your current order":reason(s,r,site?.id)
    const materials=(r:typeof active)=>'<div class="ingredients" aria-label="Required ingredients">'+Object.entries(r.inputs).map(([key,n])=>{
      const count=ingredientCount(s,key,site)
      return '<span class="craft-ingredient '+(count>=n?"sufficient":"missing")+'">'+itemIcon(key)+'<span>'+friendly(key)+'<b>'+count+'/'+n+'</b></span></span>'
    }).join("")+'</div>'
    // Keep one primary action and expose the reason without repeating counts.
    const blocker=(r:typeof active)=>{
      const message=missing(r)
      return message&&!message.startsWith("Missing ")?'<p class="craft-blocker">'+message+'</p>':""
    }
    const action=(id:string,label:string,disabled:boolean,icon:Icon)=>
      '<button type="button" data-do="'+id+'" class="craft-primary" aria-label="'+label+'" '+(disabled?"disabled":"")+'>'+ico(icon)+label+'</button>'
    const title=station==="hands"?"Hand crafting":friendly(station)
    html=heading('<span class="station-name">'+title+'</span>'+(station==="hands"?"":'<small class="station-level">'+(rank?"Level "+rank:"Approach station")+'</small>'))
    if(site){
      html+='<section class="craft-upgrade" aria-label="Station upgrade">'+(up?
        '<div class="craft-upgrade-title"><strong>'+itemArtwork(up.output)+up.name+'</strong><small>Level '+rank+' → '+(rank+1)+'</small></div>'+
        '<div class="craft-upgrade-row">'+materials(up)+action("upgrade-"+up.output,"Upgrade",!!missing(up),"ArrowUpFromLine")+'</div>'+
        blocker(up)+'<details><summary>Upgrade benefits</summary><p>Unlocks level '+(rank+1)+' recipes.</p><ul>'+
        list.filter(r=>r.level===rank+1).map(r=>'<li>'+r.name+" · "+r.effect+'</li>').join("")+'</ul>'+radio.requirements(s,up.inputs,up.output,site)+'</details>'
        :'<div class="craft-upgrade-title"><strong>Fully upgraded</strong></div>')+'</section>'
    }
    html+='<div class="craft-grid-caption"><strong>Recipes · '+list.length+'</strong><small>Scroll for more</small></div><div class="plans recipe-grid" role="group" aria-label="Recipes">'+list.map(r=>{
      const ready=!missing(r)
      return '<button type="button" class="plan recipe-tile" data-do="plan-'+r.output+'" data-active="'+(r===active)+
        '" aria-pressed="'+(r===active)+'" aria-label="'+r.name+'" title="'+r.name+'">'+recipeIllustration(r.output)+
        '<strong>'+r.name+'</strong><small class="'+(ready?"sufficient":"missing")+'">'+(r.level>rank&&station!=="hands"?"Level "+r.level:ready?"✓":"○")+'</small></button>'
    }).join("")+'</div>'
    const hint=radio.requirements(s,active.inputs,active.output,site)
    const sources=Object.entries(active.inputs).filter(([k,n])=>ingredientCount(s,k,site)<n)
    html+='<section class="craft-summary"><div class="craft-selected"><strong>'+active.name+' × '+active.quantity+'</strong><span>'+ico("Clock")+' '+active.seconds+'s</span></div>'+
      materials(active)+blocker(active)+
      '<details><summary>'+ (sources.length?"Details & where to find supplies":"Recipe details")+'</summary><p>'+active.effect+'</p>'+
      (sources.length?'<p class="source">'+sources.map(([k])=>sourceHint(k)).join("<br>")+'</p>':"")+hint+'</details></section>'+
      '<footer class="craft-footer"><small>'+(houseStock(s,site)?"Bag + house storage":"Your bag")+'</small>'+
      action(active.output==="slow_mat"?"craft":"make-"+active.output,"Craft",!!missing(active),"Hammer")+'</footer>'
  }
  if (panel === "town") html = heading("Town map") + atlas(s, pick)
  if (panel === "map" || panel === "nearby")
    html =
      heading("Bluebell Lane") +
      stairButtons() +
      (p.f
        ? btn("bed", "Go to bed", "Moon") + btn("shelf", "Carry bookcase", "Armchair")
        : btn("window", "Kitchen window", "Star") +
          btn("back", "Back yard", "Sun") +
          btn("front", "Front door") +
          (Math.hypot(s.p.x,s.p.z)<24&&s.items.some(yardSite)?["wood","fiber","stone","scrap","berry","resin"].map(k=>{
            const pile=nearestSupply(s,({wood:"gather",berry:"berries"} as Record<string,string>)[k]||k,true)
            return pile&&yardSite(pile)?btn("patch-"+k,friendly(k)+" · "+stock(s,pile)+" left",supplyIcon(k)):""
          }).join(""):"")+
          btn("tree", "Chop a tree", "Axe") +
          btn("fiber", "Find fiber") +
          btn("stone", "Gather stone", "Mountain") +
          btn("berry", "Pick berries", "Cherry") +
          btn("stream", "Fill your cup", "GlassWater") +
          btn("cupboard", "Kitchen cupboard", "Package") +
          btn("stove", "Cook at the stove", "CookingPot") +
          btn("bench", "Workbench", "Hammer")) +
      btn("floor", "View whole floor", "Map") +
      btn("block", "View the block", "Map") +
      btn("center", "Follow player", "Footprints")
  if (panel === "nearby" && streaming && forestContains(p.x, p.z)) {
    html =
      heading("Forest") +
      btn("tree", "Chop wood", "Axe") +
      btn("fiber", "Collect fiber", "Flower2") +
      btn("stone", "Gather stone", "Mountain") +
      btn("berry", "Pick berries", "Cherry") +
      btn("map", "Town map", "Map")
  }
  const scroll = aside.scrollTop
  const recipeScroll=aside.dataset.panel===panel?aside.querySelector(".recipe-grid")?.scrollTop||0:0
  if(panel==="bag"&&gearOpen){
    const w=kit(s),keys=Object.keys(p.bag).filter(k=>p.bag[k]>0&&(tool(k)||weapon(k)||gearSlot(k)||packs[k]))
    gridPage=Math.min(gridPage,Math.max(0,Math.ceil(keys.length/6)-1))
    const slice=keys.slice(gridPage*6,gridPage*6+6)
    const active=slice.includes(chosen)?chosen:slice[0]
    const worn=(k:string)=>w.pack===k||Object.values(w.wear).includes(k)
    const equipped=(k:string)=>worn(k)||(w.weapon||p.held||"bat")===k
    html=headingArt(1,"backpackGrid")+'<div class="tiles-six">'+slice.map(k=>tile("selectgear-"+k,friendly(k),k,itemIcon(k),active===k,equipped(k),String(p.bag[k]))).join("")+'</div><div class="panel-actions">'+pages(gridPage,keys.length)
    if(active)html+=btn("gearinfo-"+active,friendly(active))+(equipped(active)&&!worn(active)?"✓":btn("wearitem-"+active,worn(active)?"Remove":"Equip",undefined,"primary"))
    html+='</div>'
  }
  if(panel==="bag"&&!gearOpen&&p.xp.quest_radio)html+="<p>📻 Radio · Personal</p>"+(radio.replayable?btn("replaycue","Replay broadcast"):"")
  if(panel==="journal"&&detailOpen&&journalSelected==="camera"&&s.slot==="normal"&&!p.xp.done_camera)html+=btn("skipcamera","Skip camera")
    const compact=panel==="journal"||panel==="bag"&&gearOpen||panel==="menu"&&[6,7,8,16].includes(drawer)
  aside.classList.toggle("compact",compact)
  aside.classList.toggle("crafting-panel",panel==="craft"||stations.has(panel))
  aside.classList.toggle("parchment",panel==="menu"&&!compact)
  if(panel==="account"&&player&&!standalone)html+=btn("install","Add to Home Screen","ArrowUpFromLine","","Install")
  const focus=aside.contains(document.activeElement)?(document.activeElement as HTMLElement)?.dataset.do:""
  if(panel==="bag"||panel==="storage"){
    syncItems(aside,html)
    lastInventory=inventorySignature()
  }else{
    aside.innerHTML=html
    lastInventory=""
  }
  if((!compact&&panel==="menu")||(panel==="account"&&!startPending))drawMenuArt(aside,panel==="account"?12:drawer===1&&sharedClient?13:drawer===2&&sharedClient?14:drawer,slot==="practice",practiceExists)
  if(panel==="start")illustrate(aside,9,[[aside.querySelector('[data-do="single-player"]'),52,87,111,97],[aside.querySelector('[data-do="worlds"]'),169,87,120,97]],166)
  if (panel === "username") void editName(aside.querySelector<HTMLElement>("#username-settings")!)
  if(sharedEnabled&&(panel==="account"||panel==="worlds"))void sharedMenu(aside.querySelector<HTMLElement>(".shared-world-settings")!,{
    initialInvite:inviteFromDrawer,initialCreate:createFromDrawer,mode:panel,current:sharedClient?.id||"",enter:id=>void enterShared(id),personal:()=>void selectPersonal(),account:()=>open("account"),
    copy:async()=>{if(!sharedClient&&slot==="normal"){if(startPending&&!personalExists)throw Error("Play Single Player first to create your personal world.");if(!(await save()))throw Error("Personal save unavailable");return structuredClone(s)}const personal=await store.load("normal");if(!personal)throw Error("Open Single Player and save your world first.");return personal}
  })
  const labelNode = aside.querySelector("[data-name-label]")
  if (labelNode) labelNode.textContent = displayName()
  aside.dataset.panel = panel
  updateMakeover()
  aside.scrollTop = scroll
  const recipeGrid=aside.querySelector(".recipe-grid")
  if(recipeGrid)recipeGrid.scrollTop=recipeScroll
  if(compact){
   const slider=aside.querySelector<HTMLInputElement>('input[type=range]')
   if(slider)slider.oninput=()=>{
    const value=[15,25,40][Number(slider.value)]
    radial.setOpacity(value)
    slider.setAttribute("aria-valuetext",radial.opacity)
    slider.nextElementSibling!.textContent=radial.opacity
   }
   if(focus)(aside.querySelector<HTMLButtonElement>('[data-do="'+CSS.escape(focus)+'"]')||aside.querySelector("button"))?.focus({preventScroll:true})
  }
}
function nearest(kind?: string) {
  let best: (typeof s.items)[number] | undefined
  let nearest2 = Infinity
  for (const item of s.items) {
    if (item.f !== s.p.f || !item.on || item.id === s.carry || item.gone >= 0) continue
    if(yardSite(item)&&!readySite(s,item))continue
    if (kind ? item.kind !== kind : ["rug", "moon", "stars", "locked"].includes(item.kind)) continue
    const d = (item.x - s.p.x) ** 2 + (item.z - s.p.z) ** 2
    if (d < nearest2) {
      best = item
      nearest2 = d
    }
  }
  return best
}
function updateHousePreview(){
 const result=housePreview
 const source=houseBefore||!result?.ok?s:result.state
 houseRender=structuredClone(source)
 if(houseFloor===2&&!hasModule(houseRender,"lookout")||houseFloor===-1&&!hasModule(houseRender,"basement"))houseFloor=0
 houseRender.p.f=houseExterior?0:houseFloor;houseRender.p.stair=undefined;houseRender.p.path=[];houseRender.p.seat="";houseRender.p.x=0;houseRender.p.z=0
 const span=houseExterior?52:32
 const shift=Math.min(innerWidth*.33,aside.getBoundingClientRect().width)*span/(2*innerHeight)
 const yaw=houseExterior?initialYaw:view.yaw
 view.focus=pos(shift*Math.cos(yaw),(houseFloor===0?-1:0)-shift*Math.sin(yaw));view.zoom=span;view.init=true
}
async function buildHouse(){
 if(houseBusy||!housesEnabled)return
 if(sharedClient){cmd({type:"house-build",choice:houseChoice,revision:houseRevision});houseRender=undefined;open("room");return}
 houseBusy=true
 const original=s,originalSlot=slot
 say("Saving house · Please wait")
 try{
  if(!(await save(true)))return
  if(s!==original||slot!==originalSlot)return
  if((s.layout?.revision??0)!==houseRevision){say("House changed · Preview again");return}
  const result=previewHouse(s,houseChoice)
  if(!result.ok){housePreview=result;say(result.reason);renderPanel();return}
  const draft=result.state;draft.seq++;strengthen(draft)
  await store.save(draft)
  if(s!==original||slot!==originalSlot)return
  Object.assign(original,draft);g.changed=false;houseRender=undefined;lastSave=performance.now();saving="Saved"
  open("room");say("House updated · Saved")
 }catch{say("Build could not be saved · Your house is unchanged")}
 finally{houseBusy=false}
}
function doAction(key: string) {
  if(key.startsWith("makeover-"))return sendMakeover(key)
  if(resumeAt||makeover?.phase==="resuming")return
  if(key==="support-code"){
    const box=aside.querySelector<HTMLElement>("#support-info")
    if(box)void supportCode(box,sharedClient?"shared":startPending?"menu":s.slot==="practice"?"practice":"solo",
      sharedClient?.state?.p.id,sharedClient?.identityMismatch)
    return
  }
  const quests=s.slot==="practice"?legacy:routeQuests
  if(key==="menu")drawer=1
  if(key==="backup"&&sharedClient)return
  if(key==="returnDrawer"){navigateDrawer(drawer);return}
  if(key==="drawerback"&&drawer===16&&helpPage>=0){helpPage=-1;renderPanel();return}
  if(key==="drawerback"){navigateDrawer(parentPage[drawer]||1);return}
  if(/^drawer[0-9]+$/.test(key)){navigateDrawer(Number(key.slice(6)));return}
  if(/^help[0-2]$/.test(key)){helpPage=Number(key.slice(4));renderPanel();return}
  if(key==="invitefromdrawer"&&sharedClient&&sharedRole==="owner"){inviteFromDrawer=true;open("worlds");inviteFromDrawer=false;return}
  if(key==="createfromdrawer"){createFromDrawer=true;open("worlds");createFromDrawer=false;return}
  if(houseBusy||worldLoading)return
  const p = s.p,
    parts = key.split("-"),
    field = parts[1] as keyof Look
  if(parts[0]==="stairs"&&parts[1]){const a=findFlight(s,parts[1]);if(a&&(a.low===p.f||a.high===p.f)){ghost=null;close();use(p.f===a.low?a.lowId:a.highId)}return}
  if(key==="barricade"){
    const i=get(s,s.carry)
    if(i){const candidates=openings(s).filter(open=>!exteriorKinds.has(i.kind)||(/door|gate/.test(i.kind)===(open.kind==="door"))).sort((a,b)=>dist(a,p)-dist(b,p));const target=candidates.find(open=>dist(open,p)<4)||(i.kind==="bookcase"?candidates.find(open=>open.kind==="window"):candidates[0]);if(target){const fit=g.barricadeFit(target);if(!fit){say("Clear space beside this opening or choose another");return}const {q,stand}=fit;ghost=q;rot=q.rot;if(stand){if(dist(p,stand)>.22)cmd({type:"walk",to:stand});say("Barricade · "+i.hp+" HP · Tap Place",i)}else say("Clear space beside this opening or choose another")}}
    return
  }
  if(key==="house"){open("house");return}
  if(parts[0]==="hpreview"){
    houseChoice=parts[1] as HouseChoice;houseRevision=s.layout?.revision??0;houseBefore=false;houseExterior=false;houseFloor=0;housePreview=previewHouse(s,houseChoice);open("house-preview");updateHousePreview();return
  }
  if(key==="hexterior"){houseExterior=!houseExterior;updateHousePreview();renderPanel();return}
  if(key==="hcompare"){houseBefore=!houseBefore;updateHousePreview();renderPanel();return}
  if(parts[0]==="hfloor"){houseExterior=false;houseFloor=Number(key.slice(7)) as import("./content").Floor;updateHousePreview();renderPanel();return}
  if(key==="hbuild"){void buildHouse();return}
  if(key==="catalog"){open("catalog");return}
  if(parts[0]==="fcat"){category=furnitureCategories[Number(parts[1])]||category;renderPanel();return}
  if(parts[0]==="freepick"){cmd({type:"free-furnish",id:parts[1]});if(s.carry){rot=0;ghost=null;close(false)}return}
  if(key==="manage-back"){managedFurniture="";renderPanel();return}
  if(parts[0]==="manage"){managedFurniture=key.slice("manage-".length);renderPanel();return}
  if(parts[0]==="fapproach"){close();cmd({type:"furniture-approach",id:key.slice("fapproach-".length)});return}
  if(parts[0]==="fstore"||parts[0]==="fdiscard"||parts[0]==="fbreak"||parts[0]==="frepair"){
    if(parts[0]==="fdiscard"&&!confirm("Discard this stored free piece? No materials or rewards will be granted."))return
    if(parts[0]==="fbreak"&&!confirm("Break this furniture? You can repair or store the wreck."))return
    cmd({type:parts[0]==="fstore"?"furniture-remove":parts[0]==="fdiscard"?"furniture-discard":parts[0]==="fbreak"?"furniture-damage":"furniture-repair",id:key.slice(parts[0].length+1),...(parts[0]==="fbreak"?{destroy:true}:{})});renderPanel();return
  }
  if(key==="replaycue"){close();radio.replay(s);return}
  if(key==="skipcamera"){cmd({type:"lesson",key:"skip"});close();return}
  if(key==="equipmentGrid"||key==="backpackGrid"){gearOpen=key==="equipmentGrid";gridPage=0;renderPanel();aside.scrollTop=0;return}
  if(key==="bagprev"||key==="bagnext"){bagPage=Math.max(0,bagPage+(key==="bagnext"?1:-1));renderPanel();return}
  if(key==="prevpage"||key==="nextpage"){gridPage=Math.max(0,gridPage+(key==="nextpage"?1:-1));renderPanel();return}
  if(parts[0]==="selectgear"){chosen=parts[1];renderPanel();return}
  if(parts[0]==="gearinfo"){gearOpen=false;doAction("item-"+parts[1]);return}
  if(parts[0]==="wearitem"){chosen=parts[1];doAction(["bat","axe","cup"].includes(chosen)?"equip":"usegear-"+chosen);return}
  if(key==="journalback"){close();return}
  if(key==="jgrid"){detailOpen=false;renderPanel();aside.scrollTop=0;return}
  if(key==="journal"){detailOpen=false;gridPage=0;journalTab=["Active","Upcoming","Completed"][s.p.xp.journal_tab||0]||"Active";journalSelected=quests[(s.p.xp.journal_selected||0)-1]?.id||"";open("journal");return}
  if(key==="jcollapse"){if(sharedClient)cmd({type:"journal-settings",collapsed:!s.p.xp.quest_collapsed});else{s.p.xp.quest_collapsed=s.p.xp.quest_collapsed?0:1;g.changed=true}return}
  if(parts[0]==="jtab"){detailOpen=false;gridPage=0;journalTab=parts[1];journalSelected="";if(sharedClient)cmd({type:"journal-settings",tab:Math.max(0,["Active","Upcoming","Completed"].indexOf(journalTab)),selected:0});else{s.p.xp.journal_tab=Math.max(0,["Active","Upcoming","Completed"].indexOf(journalTab));s.p.xp.journal_selected=0;g.changed=true}renderPanel();return}
  if(parts[0]==="jdetail"){const q=quests.find(q=>q.id===parts[1]);if(q){detailOpen=true;journalSelected=q.id;journalTab=completed(s,q)?"Completed":unlocked(s,q)?"Active":"Upcoming";if(sharedClient)cmd({type:"journal-settings",selected:q.order+1,tab:["Active","Upcoming","Completed"].indexOf(journalTab)});else{s.p.xp.journal_selected=q.order+1;s.p.xp.journal_tab=["Active","Upcoming","Completed"].indexOf(journalTab);g.changed=true}open("journal")}return}
  if(parts[0]==="later"){cmd({type:"journal-later",id:parts[1]});close();return}
  if(parts[0]==="patch"){
    const goal=({wood:"gather",berry:"berries"} as Record<string,string>)[parts[1]]||parts[1]
    const i=nearestSupply(s,goal,true)
    close()
    if(i&&yardSite(i))use(i.id)
    else say("Check another patch while supplies renew.")
    return
  }
  if(parts[0]==="jtrack"){const q=quests.find(q=>q.id===parts[1]);if(q){if(sharedClient)cmd({type:"journal-track",id:q.id});else {toggleTrack(s,q);g.changed=true}renderPanel()}return}
  if(parts[0]==="jlocate"){const q=quests.find(q=>q.id===parts[1]);if(q){if(q.location==="Forest"||q.location==="Yard"||q.location==="Outdoors"){pick=q.location==="Forest"?1:0;open("map")}else open("nearby")}return}
  if (parts[0] === "item") {
    if(panel==="bag"&&s.p.bag[parts[1]]){if(sharedClient)cmd({type:"journal-view",page:"inspect",key:parts[1]});else g.learn("inspect")}
    chosen = parts[1]
    renderPanel()
    return
  }
  if (parts[0] === "plan") {
    recipe = parts[1]
    renderPanel()
    return
  }
  if (key === "equip" && ["bat", "axe", "cup"].includes(chosen)) {
    cmd({ type: "hold", tool: chosen as "bat" | "axe" | "cup" })
    renderPanel()
    return
  }
  if (streaming && panel === "town") {
    const j = Number(parts[1])
    if (key === "nearby") {
      open("nearby")
      return
    }
    if (Number.isInteger(j) && stops[j]) {
      if (parts[0] === "pin") {
        pick = j
        renderPanel()
        return
      }
      if (parts[0] === "track") {
        track = j
        close()
        followPlayer()
        if (stops[j].name === "Forest" && !p.f && dist(p, stops[j]) < 85)
          cmd({ type: "walk", to: pos(stops[j].x, stops[j].z) })
        else say("Follow the arrow to " + stops[j].name)
        return
      }
      if (parts[0] === "travel") {
        close()
        followPlayer()
        track = -1
        view.init = true
        cmd({ type: "travel", name: stops[j].name as Extract<Action, { type: "travel" }>["name"] })
        return
      }
    }
  }
  if(parts[0]==="link"||key==="unlink"){
 cmd({type:"bind",key:key==="unlink"?"":chosen,slot:key==="unlink"?kit(s).quick.indexOf(chosen):Number(parts[1])});renderPanel();return
 }
 if(key==="shiftstation"){close();cmd({type:"carry",id:g.station});return}
 if(parts[0]==="upgrade"){close();cmd({type:"upgrade",station:g.station,id:parts[1]});return}
 if(parts[0]==="quick"||parts[0]==="usegear"){
 const k=parts[0]==="quick"?kit(s).quick[Number(parts[1])]:parts[1]
 if(!k||!p.bag[k])return open("bag")
 if(k==="raw_water"&&parts[0]==="quick")return open("bag")
 close()
 if(["bat","axe","cup"].includes(k))return doAction(k)
 if(k==="meal"||k==="clean_water"||k==="slow_mat")return doAction(k==="meal"?"eat":k==="clean_water"?"drink":"mat")
 if(deployable(k))return cmd({type:"furnish",id:k})
 cmd({type:"gear",key:k});return
 }
  if (parts[0] === "make") {
    const station=stations.has(panel)?g.station:undefined
    close()
    cmd({ type: "make", id: parts[1],station })
    return
  }
  if (parts[0] === "take" || parts[0] === "store") {
    cmd({ type: "transfer", key: parts[1], take: parts[0] === "take" })
    return
  }
  if (parts[0] === "furnish") {
    close()
    cmd({ type: "furnish", id: parts[1] as "chair" | "table" })
    return
  }
  if (parts[0] === "toggle") {
    cmd({ type: "toggle", id: field })
    renderPanel()
    return
  }
  if (parts[0] === "move" && field) {
    const item=get(s,key.slice("move-".length))
    if(sharedClient&&item&&item.gone!==storedFurniture&&dist(p,item)>range(item)){close();cmd({type:"furniture-approach",id:item.id});say("Move closer, then open Room to carry it");return}
    cmd({ type: "carry", id: key.slice("move-".length) })
    if (s.carry) {
      rot = get(s, s.carry).rot
      ghost = null
      close(false)
      say("Tap a spot, rotate, then Place",get(s,s.carry))
    }
    return
  }
  switch (key) {
    case "bag":
    case "room":
    case "username":
    case "install":
    case "transfer":
    case "menu":
    case "look":
    case "nearby":
    case "map":
    case "move":
      if(key==="move")managedFurniture=""
      open(key)
      break
    case "craftMenu":
      open("craft")
      break
    case "close":
      close()
      break
    case "single-player":
      void selectPersonal()
      break
    case "back-start":
      open("start")
      break
    case "carryOut":
      close()
      ghost = null
      say("Walk to another room or use the stairs",get(s,s.carry))
      break
    case "return":
      switchWorld("normal")
      break
    case "quality":
      view.mode = (view.mode + 1) % modes.length
      localStorage[streamPrefix + prefix + "quality"] = modes[view.mode]
      view.quality.reset()
      view.resize()
      renderPanel()
      break
    case "light":
      view.daylight = !view.daylight
      localStorage[streamPrefix + prefix + "daylight"] = view.daylight ? "1" : "0"
      renderPanel()
      break
    case "practice":
      switchWorld("practice")
      break
    case "retry":
      switchWorld("practice", true)
      break
    case "account":
    case "worlds":
      if(player){if(recovery)location.assign("/players");else open(key)}
      break
    case "logout":
      void logOut()
      break
    case "signin-settings":
      if(player)void save().then(ok=>{if(ok||recovery||confirm("Save failed. Leave the game anyway?")){sharedClient?.close();location.assign("/players")}})
      break
    case "save":
      save().then(ok => say(ok ? saving : saveConflict ? "Another tab saved this world. Export from Menu before reloading." : "Can't save here · Export from Menu"))
      close()
      break
    case "reload-world":
      location.reload()
      break
    case "transfer-export":
      void downloadDeviceCopy()
      break
    case "transfer-import":
      $("#world-copy-file").click()
      break
    case "export": {
      const a = document.createElement("a")
      a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: "application/json" }))
      a.download = "Lantern-Bend-" + slot + ".json"
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      break
    }
    case "import":
      $("#file").click()
      break
    case "backup":
      if(panel==="menu"&&drawer===11&&backupRevision){void restore(backupRevision,true);break}
      store
        .load(slot, true)
        .then(restore)
        .catch(() => say("Backup unavailable"))
      break
    case "undo":
      cmd({ type: "undo" })
      renderPanel()
      break
    case "quiet":
      sound.toggleSound()
      renderPanel()
      break
    case "music":
      sound.toggleMusic()
      renderPanel()
      break
    case "fps":
      readout.hidden = !readout.hidden
      meter.reset()
      readout.textContent = "Measuring FPS…"
      renderPanel()
      break
    case "tips":
      tips = !tips
      localStorage[streamPrefix + "lbTips"] = +tips
      renderPanel()
      break
    case "run":
      running = !running
      say(running ? "Running · 4.8 m/s while stamina lasts" : "Back to walking")
      break
    case "reduced":
      view.reduced = !view.reduced
      localStorage[streamPrefix + "lbReduced"] = +view.reduced
      renderPanel()
      break
    case "touchHUD":
      radial.cycleMode()
      renderPanel()
      break
    case "touchOpacity":
      radial.cycleOpacity()
      renderPanel()
      break
    case "swap":
      view.swap(s)
      localStorage[streamPrefix + "lbStyle"] = view.style
      say(view.style)
      if (panel) renderPanel()
      break
    case "plus":
      zoom(0.78)
      break
    case "minus":
      zoom(1.28)
      break
    case "center":
    case "block":
    case "floor":
      close()
      if (key === "center") {
        followPlayer()
        break
      }
      overview ??= view.zoom
      view.focus = key === "floor" ? pos(0, 0) : null
      view.zoom = key === "block" ? 123 : 24
      break
    case "halt":
    case "ascend":
    case "descend":
      close()
      cmd({ type: "climb", direction: key === "halt" ? 0 : key === "ascend" ? 1 : -1 })
      break
    case "stairs":
      if (streaming && !p.f && dist(p, pos(0, 0)) > 100) {
        open("map")
        pick = 0
        renderPanel()
        break
      }
      ghost = null
      close()
      {const a=flightAt(s,p.f).sort((a,b)=>dist(endpoint(a,p.f),p)-dist(endpoint(b,p.f),p))[0];if(a)use(p.f===a.low?a.lowId:a.highId)}
      break
    case "stove":
    case "stream":
    case "bench":
    case "cupboard":
    case "bed":
    case "window":
    case "shelf":
    case "front":
    case "back":
      close()
      use(key)
      break
    case "stone":
    case "berry":
    case "tree":
    case "fiber":
      close()
      if (p.f) {
        say("↓ Downstairs")
        break
      }
      {
        const target = nearest(key)
        if (streaming && target && dist(target, s.p) > 100) return say("Map → Forest")
        use(target?.id)
      }
      break
    case "interact":
      if (p.seat) cmd({ type: "stand" })
      else use(nearest()?.id)
      break
    case "cancel":
      ghost = null
      cmd({ type: "cancel" })
      close()
      break
    case "rotate":
      rot = (rot + 1) % 4
      break
    case "confirm":
      if (ghost) {
        cmd({ type: "place", to: ghost, rot })
        if (!s.carry) {
          ghost = null
          if (s.paused||decorating()) open("room")
          else close()
        }
      } else say("Tap a spot first",get(s,s.carry))
      break
    case "homeView":
      followPlayer()
      view.yaw = initialYaw
      view.pitch = initialPitch
      view.zoom = gameplaySpan
      break
    case "bat":
    case "axe":
    case "cup":
      cmd({ type: "hold", tool: key })
      if (tips && !s.wave) say(key === "axe" ? "Axe · Chop" : key === "bat" ? "Bat · 2 m" : "Cup · Stream")
      break
    case "smash":
    case "swing":
    case "jump":
    case "eat":
    case "drink":
    case "mat":
    case "craft":
    case "dusk":
    case "repair":
      close()
      cmd({ type: key })
      break
  }
}
async function restore(data?: State,confirmed=false) {
  if (!data) return say("No previous save available")
  if(s.layout&&!recovery&&(!data.layout||data.layout.revision<s.layout.revision||s.layout.modules.some(id=>!data.layout!.modules.includes(id))))return say("This backup would remove a built room. Your current world is safe.")
  if (confirmed||confirm("Replace this slot with the selected revision?")) {
    if(houseBusy||saveConflict)return say("Reload before restoring a world.")
    houseBusy=true
    try{
      if(pendingSave&&!(await pendingSave))throw Error("Save unavailable")
      await store.save(data)
    }catch{say("Cannot restore over a newer world. Reload first.");return}
    finally{houseBusy=false}
    track = -1
    resumeAt=0;g.makeover=false
    s = g.s = data
    port = localSession(g)
    ghost = null
    recovery = false
    localStorage[streamPrefix + prefix + "lbSlot"] = slot
    close(false)
    if (s.paused||decorating()) open("room")
  }
}
const file = document.querySelector<HTMLInputElement>("#file")!
file.onchange = async () => {
  try {
    restore(validate(JSON.parse(await file.files![0].text()), slot))
  } catch {
    say("Invalid save or wrong slot")
  }
  file.value = ""
}
function copyMessage(message:string){
  const status=aside.querySelector<HTMLElement>("#copy-status")
  if(status)status.textContent=message
  else say(message)
}
async function downloadDeviceCopy(){
  try{
    if(!startPending&&!(await save()))throw Error("Save your current world before copying.")
    copyMessage("Preparing your copy…")
    const data=await exportDeviceWorldCopy()
    const download=document.createElement("a")
    download.href=URL.createObjectURL(new Blob([data],{type:"application/json"}))
    download.download="Lantern-Bend-World-Copy.json";download.click()
    setTimeout(()=>URL.revokeObjectURL(download.href),5000)
    copyMessage("Copy saved. Open it from Files in the other browser or app.")
  }catch(error){copyMessage(error instanceof Error?error.message:"Could not copy your worlds.")}
}
const worldCopyFile=document.querySelector<HTMLInputElement>("#world-copy-file")!
worldCopyFile.onchange=async()=>{
  const selected=aside.querySelector<HTMLSelectElement>("#transfer-slots")?.value as Slot|"both"
  const source=worldCopyFile.files?.[0]
  if(!source||!["both","normal","practice"].includes(selected))return
  let locked=false
  try{
    if(houseBusy||worldChanging||worldLoading)throw Error("Finish the current action before copying worlds.")
    if(source.size>50*1024*1024)throw Error("World copy is too large.")
    if(!startPending&&!(await save()))throw Error("Save your current world before copying.")
    houseBusy=true
    locked=true
    if(sharedClient&&!(await sharedClient.finishActions()))throw Error("Reconnect to finish your actions before opening this copy.")
    copyMessage("Checking your account and world copy…")
    await importDeviceWorldCopy(await source.text(),selected)
    sessionStorage.removeItem(startKey)
    location.reload()
  }catch(error){copyMessage(error instanceof Error?error.message:"Could not open this copy.")}
  finally{if(locked)houseBusy=false;worldCopyFile.value=""}
}
// Touch release closes a panel even on browsers that suppress the synthetic
// click after a captured radial drag. Require a stationary gesture on Close.
let closeTouch:{id:number;button:HTMLButtonElement;x:number;y:number}|undefined
let closeTapVersion=0
aside.addEventListener("pointerdown",e=>{
  closeTapVersion++
  const button=(e.target as Element).closest<HTMLButtonElement>('button[data-do="close"]')
  if(e.pointerType==="touch"&&button)closeTouch={id:e.pointerId,button,x:e.clientX,y:e.clientY}
})
aside.addEventListener("pointercancel",e=>{if(closeTouch?.id===e.pointerId)closeTouch=undefined})
aside.addEventListener("pointerup",e=>{
  const start=closeTouch
  if(!start||start.id!==e.pointerId)return
  closeTouch=undefined
  if((e.target as Element).closest("button")!==start.button||Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)return
  const expected=panel,expectedDrawer=drawer,version=closeTapVersion
  // Let the normal click dispatch first. If the browser suppresses it,
  // finish the close only while the same panel remains open.
  setTimeout(()=>{if(version===closeTapVersion&&panel===expected&&drawer===expectedDrawer&&!aside.hidden)close()},100)
})
document.addEventListener("click", (e) => {
  const pin = (e.target as Element).closest("[data-marker]")
  if (panel === "town" && pin) {
    doAction("pin-" + pin.getAttribute("data-marker"))
    return
  }
  const key = (e.target as HTMLElement).closest("button")?.dataset.do
  if(key==="close")closeTapVersion++
  if ((key === "swing"||key==="jump") && e.detail > 0) return
  if (key) doAction(key)
})
function zoom(m: number) {
  if (view.preview) return
  if(!startPending&&!worldLoading&&s.slot==="normal"&&m!==1&&!s.p.xp.quest_zoom)cmd({type:"lesson",key:"zoom"})
  const next = Math.max(4, Math.min(164, view.zoom * m))
  if (next > 50) overview ??= view.zoom
  else if (next < 22) {
    overview = null
    view.focus = null
  }
  view.zoom = next
  view.focus = null
}
const deck = document.createElement("div")
deck.id = "deck"
deck.innerHTML =
  '<div id="stick" aria-label="Movement joystick"><i></i></div><div id="tools"></div>' +
  '<div id="combat-controls">'+btn("jump","Jump","ArrowUpFromLine","jump-action")+btn("swing", "Attack", "Swords", "attack")+'</div>'
document.body.append(deck)
const radial=radialControls(streamPrefix+prefix,doAction,{
  main:ico("Grid2X2"),equipment:ico("Swords"),context:ico("ChevronRight"),furniture:ico("Armchair"),close:ico("X"),
})
const journalTracker=document.createElement("section")
journalTracker.id="quest-tracker"
journalTracker.setAttribute("aria-label","Quest tracker")
document.body.append(journalTracker)
const questReward=document.createElement("div")
questReward.id="quest-reward";questReward.role="status";questReward.hidden=true;document.body.append(questReward)
const questRewards:string[]=[]
let questRewardUntil=0
let questRewardWorld:State|undefined
let journalMarkup=""
let trackerWorld:State|undefined
let trackerXp:State["p"]["xp"]|undefined
let trackerKey=""
// Mobile browsers suppress compatibility clicks during multi-touch.
for(const [selector,type] of [[".attack","swing"],[".jump-action","jump"]] as const)$(selector).onpointerdown=e=>{
  if(e.button===0&&!panel&&!recovery){e.preventDefault();cmd({type})}
}
const pad = controls(
  canvas,
  $("#stick"),
  zoom,
  (x, y) => {
    if (panel || recovery) return
    followPlayer()
    if(!startPending&&!worldLoading&&s.slot==="normal"&&x&&!s.p.xp.quest_rotate)cmd({type:"lesson",key:"rotate"})
    view.yaw += x
    view.pitch = Math.max(0.08, Math.min(1.18, view.pitch + y))
  },
  worldTap,
)
const viewportGuard = gameplayViewport(() => pad.reset())
function worldTap(e: PointerEvent, start: number) {
  if (recovery) return
  if (panel) {
    if (!recovery) close()
    return
  }
  const point = canvasPoint(canvas, e.clientX, e.clientY)
  const { id, to } = view.pick(point.x, point.y)
  if (!to) return
  if (view.zoom > 50) {
    const i = s.items.find(
      (i) => i.kind === "locked" && Math.abs(i.x - to.x) <= 10 && Math.abs(i.z - to.z) <= 10,
    )
    view.focus = i ? pos(i.x, i.z + (i.rot ? -7 : 7)) : to
    view.zoom = 19
    if (i) say("Locked home · Bluebell Lane")
    return
  }
  followPlayer()
  if (s.p.stair) {
    const dy = view.screen(s.p, 0.84).y - point.y
    cmd({ type: "climb", direction: Math.abs(dy) < 18 ? 0 : Math.sign(dy) })
    return
  }
  if (id?.startsWith("stairs") || id === "window") {
    use(id)
    return
  }
  if (s.carry) {
    if (!s.paused && dist(s.p, to) > 3) {
      ghost = null
      cmd({ type: "walk", to })
      const item=get(s,s.carry)
      say("Walking with " + furnitureDisplayName(item),item)
      return
    }
    ghost = to
    say("Confirm spot",get(s,s.carry))
    return
  }
  if (id === "hero") {
    open("look")
    return
  }
  if (id && view.actors.has(id)) {
    cmd({ type: "swing" })
    return
  }
  const obj = id && get(s, id)
  if (
    obj &&
    performance.now() - start > 420 &&
    !(streaming && ["tree", "berry", "fiber", "stone"].includes(obj.kind))
  ) {
    rot = obj.rot
    cmd({ type: "carry", id })
    return
  }
  if (obj && obj.kind !== "rug") {
    use(obj.id)
    return
  }
  cmd({ type: "walk", to })
}
canvas.onwheel = (e) => {
  if (e.ctrlKey && !document.documentElement.classList.contains("gameplay-active")) return
  e.preventDefault()
  zoom(Math.exp(e.deltaY * 0.0015))
}
window.onresize = () => view.resize()
window.visualViewport?.addEventListener("resize", () => view.resize())
window.onkeydown = (e) => {
  if (e.code === "Escape") {
    if (!recovery) {
      if(!startPending&&["transfer","worlds","account"].includes(panel))navigateDrawer(drawer)
      else if(panel==="menu"&&drawer!==1)doAction("drawerback")
      else if(panel==="bag"&&gearOpen)doAction("backpackGrid")
      else if(panel==="journal"&&detailOpen)doAction("jgrid")
      else if (panel) close()
      else doAction("cancel")
    }
    return
  }
  if (streaming && e.code === "KeyM" && !e.repeat && !s.paused) {
    if (panel === "town") close()
    else if (!panel) open("map")
    return
  }
  if (panel) return
  if(e.code==="Space"||e.code==="KeyF"){
    e.preventDefault()
    if(!e.repeat)cmd({type:e.code==="Space"?"jump":"swing"})
  }
  if (e.code === "KeyE" && !e.repeat) doAction("interact")
  if (e.code === "KeyR" && !e.repeat) doAction("rotate")
  if(!panel&&!e.repeat&&/^Digit[0-9]$/.test(e.code))doAction("quick-"+((Number(e.code.at(-1))+9)%10))
  keys.add(e.code)
}
window.onkeyup = (e) => keys.delete(e.code)
window.onblur = () => keys.clear()
let last = performance.now(),
  acc = 0,
  html = "",
  lastHUD = 0
let graphicsPaused = false
let loggingOut = false
async function logOut() {
  if (!player || loggingOut || worldLoading || houseBusy) return
  loggingOut = true
  try {
    if (!(await save()) && !confirm("Your latest changes couldn't be saved. Log out anyway?")) return
    const response = await fetch("/access/logout", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{}",
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000),
    })
    if (!response.ok) throw Error("Logout failed")
    sharedClient?.close()
    try { localStorage.setItem("lb-session-change", crypto.randomUUID()) } catch {}
    location.replace("/")
  } catch {
    alert("Couldn't confirm logout. Check your connection and try again.")
  } finally {
    loggingOut = false
  }
}
let accountPaused = false
function suspend() {
  keys.clear()
  pad.reset()
  sound.pause()
  sharedClient?.suspend()
  void save()
}
function resume() {
  last = performance.now()
  if (document.hidden || graphicsPaused || accountPaused) return
  meter.reset()
  view.quality.reset()
  view.resize()
  sound.resume()
  sharedClient?.resume()
}
document.addEventListener("visibilitychange", () => (document.hidden ? suspend() : resume()))
window.addEventListener("pagehide", suspend)
window.addEventListener("pageshow", resume)
canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault()
  graphicsPaused = true
  suspend()
  say("Restoring the picture…")
  clearTimeout(timeout)
})
canvas.addEventListener("webglcontextrestored", () => {
  graphicsPaused = false
  resume()
  say("Welcome back!")
})
const quick = [
  ["look", "Look", "Shirt"],
  ["room", "Room", "Armchair"],
  ["tree", "Chop · Axe", "Axe"],
  ["craftMenu", "Craft", "Hammer"],
  ["bag", "Bag", "Backpack"],
] as const
let placementKey = "",
  placement = false
let slotTemplates:string[]=[]
let barKey = "",
  balances: [State, number, number] | undefined
let balanceNotice: HTMLDivElement | undefined, balanceNoticeTimer: number | undefined
const balanceDelta = [0, 0]
const hudTemplates: string[] = []
function update() {
  const hideTracker=!!panel||!!recovery
  if(journalTracker.hidden!==hideTracker)journalTracker.hidden=hideTracker
  if(questRewardUntil<performance.now()&&questRewards.length){questReward.textContent=questRewards.shift()!;questReward.hidden=false;questRewardUntil=performance.now()+2300}else if(questRewardUntil<performance.now()&&!questReward.hidden)questReward.hidden=true
  const panelHeader = panel && !aside.hidden ? aside.querySelector("header") : null
  for (const notice of [toast, questReward]) {
    const parent = panelHeader && !notice.hidden ? panelHeader : document.body
    if (notice.parentElement !== parent) parent.append(notice)
  }
  const trackerSignature=[journalRevision(s),s.p.xp.quest_collapsed||0,!!s.wave,s.p.f,home(s.p),forestContains(s.p.x,s.p.z),sharedClient?.id,view.remotePlayers.length].join(":")
  if(!journalTracker.hidden&&(trackerWorld!==s||trackerXp!==s.p.xp||trackerKey!==trackerSignature)){
    trackerWorld=s;trackerXp=s.p.xp;trackerKey=trackerSignature
    const list=s.p.xp.quest_collapsed?[]:recommended(s).filter((q,i)=>!i||s.p.xp["track_"+q.id])
    const markup=(sharedClient&&!s.p.xp.quest_collapsed?`<small>${view.remotePlayers.length+1} players online</small>`:"")+`<div class="quest-head">${btn("journal","Journal","Star")}${btn("jcollapse",s.p.xp.quest_collapsed?"Expand":"Collapse",s.p.xp.quest_collapsed?"Plus":"Minus")}</div>`+list.map(q=>{const n=progress(s,q);return `<div class="quest-track-row">${ico((q.icon in icons?q.icon:"Star") as Icon)}<div>${btn("jdetail-"+q.id,q.title,undefined,"",q.short)}<small>${n.done}/${n.total}</small><progress max="${n.total}" value="${n.done}"></progress></div></div>`}).join("")
    if(markup!==journalMarkup){journalTracker.innerHTML=markup;journalMarkup=markup}
  }
  const bag = s.p.bag,
    held = s.p.held ?? "bat"
  const smash = canReachGlass(s)
  const bar=kit(s).quick
  const equipped=kit(s).weapon||held
  const key=[equipped,smash,...bar,...bar.map(k=>bag[k])].join(":")
  if(barKey!==key){
   barKey=key
   const cells=bar.map((k,i)=>{
    const n=bag[k]||0,digit=(i+1)%10
    const code=n&&["bat","axe","cup"].includes(k)?k:"quick-"+i
    return btn(code,"Slot "+digit+" "+(n?friendly(k)+" × "+n+(/sling|bow/.test(k)?" · ∞ shots":""):"empty"),undefined,n&&equipped===k?"held":"",'<small data-count="'+digit+'"></small>'+(n?picture(k,ico(supplyIcon(k)))+'<b data-count="'+(/sling|bow/.test(k)?"∞":n)+'"></b>':'<i data-count="＋"></i>'))
   })
   if(smash)cells.push(btn("smash","Strike glass","Hammer"))
   slotTemplates=updateShortcuts($("#tools"),cells,slotTemplates)
  }
  if (balances?.[0] !== s) {
    clearTimeout(balanceNoticeTimer)
    balanceNotice?.remove()
    balanceNotice = undefined
    balanceDelta.fill(0)
  } else {
    const delta = [s.p.gold - balances[1], s.house - balances[2]]
    if (delta.some(Boolean)) {
      delta.forEach((n, i) => {
        if (n) balanceDelta[i] = Math.sign(n) === Math.sign(balanceDelta[i]) ? balanceDelta[i] + n : n
      })
      if (!balanceNotice) {
        balanceNotice = document.createElement("div")
        balanceNotice.className = "earn"
        document.body.append(balanceNotice)
      }
      balanceNotice.textContent = balanceDelta
        .map((n, i) => (n ? (i ? "House Gold " : "My Gold ") + (n > 0 ? "+" : "") + n : ""))
        .filter(Boolean).join(" · ")
      clearTimeout(balanceNoticeTimer)
      balanceNoticeTimer = window.setTimeout(() => {
        balanceNotice?.remove()
        balanceNotice = undefined
        balanceDelta.fill(0)
      }, 2600)
    }
  }
  balances = [s, s.p.gold, s.house]
  hud.toggleAttribute("data-defense", s.wave > 0 && s.p.f === 0)
  const p = s.p,
    night = s.time >= day,
    next = s.day + ((3 - (s.day % 3)) % 3) + (night && s.day % 3 === 0 ? 3 : 0)
  const damaged = repairable(s)[0]
  const repair = damaged ? repairInfo(s,damaged) : undefined
  const near = nearest(),
    hint = p.stair
      ? btn("ascend", "Up", "House") + btn("halt", "Stop", "X") + btn("descend", "Down", "Footprints")
      : p.seat
        ? btn("interact", "Stand", "Footprints")
        : s.carry
          ? btn("rotate", "Rotate", "RotateCw") +
            btn("confirm", "Place", "Armchair", "primary") +
            btn("cancel", "Cancel", "X")
          : s.craft
            ? '<span class="making">' +
              (itemArtwork(s.order)||ico(iconFor[s.order] || "Hammer")) +
              '<time></time><progress aria-label="Crafting"></progress></span>' +
              btn("cancel", "Cancel")
            : damaged
              ? '<span class="making">' +
                (label[damaged.kind]||friendly(damaged.kind))+" "+damaged.hp+"/"+repair!.max+" HP · "+repair!.material+" "+repair!.owned+"/"+repair!.cost+(repair!.owned<repair!.cost&&repair!.owned?" · Partial +"+repair!.owned*100+" HP":"")+"</span>" +
                (repair!.owned===0?btn("repair","Repair","Hammer").replace("<button ","<button disabled "):btn("repair","Repair","Hammer"))
              : tips && !p.dressed && !restriction(s)
                ? ""
                : near && dist(p, near) < range(near)
                  ? btn(
                      "interact",
                      label[near.kind] || near.kind,
                      iconFor[near.kind] || "Walk",
                      "",
                      (
                        {
                          bed: "Sleep",
                          bookcase: "Carry",
                          wardrobe: "Dress",
                          seat: "Sit",
                          stairs: (()=>{const a=findFlight(s,near.id);return a?stairName(p.f===a.low?a.high:a.low):"Stairs"})(),
                          tree: "Chop",
                          fiber: "Gather",
                          berry: "Harvest",
                          stone: "Gather",
                          workbench: "Craft",
                          stove: "Cook",
                          cupboard: "Open",
                          chest: "Open",
                          well: "Fill",
                          door: insideHouse(s,p) ? "Exit" : "Enter",
                          gate: "Open",
                          window: "Inspect",
                          lamp: "Light",
                        } as Record<string, string>
                      )[near.kind] || (near.kind.startsWith("supply_")?near.kind==="supply_raw_water"?"Water":friendly(near.kind.slice(7)):stations.has(near.kind)?"Craft":"Use"),
                    )
                  : streaming && forestContains(p.x, p.z)
                    ? btn("nearby", "Gather…", "TreePine")
                    : ""
  const status = s.paused
    ? "Paused"
    : s.wave
      ? "Wave · " + (s.units.filter((u) => u.wave).length + s.reserve) + " · " + clock(s.wave)
      : (night ? "Night · Dawn " : "Dusk ") + clock(night ? ticksUntilDawn(s.time) : day - s.time) + " · Wave " + next
  const task =
    !tips || slot !== "practice" || s.carry || s.wave || s.paused || p.seat
      ? ""
      : s.day === 3 && s.time < day
        ? p.f && get(s, "shelf").f === 1
          ? btn("shelf", "Carry bookcase", "Armchair")
          : !p.f &&
              p.bag.wood < 2 &&
              !s.craft &&
              !p.bag.slow_mat &&
              !s.items.some((i) => i.kind === "slow_mat")
            ? btn("tree", "Axe · Chop · " + (nearest("tree")?.hp || 3) + " left", "Axe")
            : !p.f &&
                !p.bag.fiber &&
                !s.craft &&
                !p.bag.slow_mat &&
                !s.items.some((i) => i.kind === "slow_mat")
              ? btn("fiber", "Gather fiber", "Flower2")
              : !p.f && p.bag.slow_mat
                ? dist(p, get(s, "window")) < 2
                  ? btn("mat", "Place mat", "Footprints")
                  : btn("window", "To the window", "Star")
                : !p.f && !s.craft && !s.items.some((i) => i.kind === "slow_mat")
                  ? btn("craftMenu", "Craft slow mat", "Hammer")
                  : ""
        : night && p.f
          ? btn("bed", "Sleep", "Moon")
          : ""
  const life =
    '<div class="meter">' +
    ico("Heart") +
    '<i><u style="width:' +
    p.hp +
    '%"></u></i>' +
    p.hp + (extraHealth(s)?' +'+extraHealth(s):'') +
    '</div><div class="meter">' +
    ico("Zap") +
    '<i><u style="width:' +
    p.energy +
    '%"></u></i>' +
    Math.ceil(p.energy) +
    "</div>" +
    [
      [p.food, "Apple", "Food"],
      [p.water, "Droplet", "Water"],
    ]
      .map(([n, i, title]) =>
        Number(n) < 45
          ? '<span class="low" role="status" aria-label="' +
            title +
            '">' +
            (Number(n) < 20 ? "⚠ " : "") +
            ico(i as Icon) +
            Math.ceil(Number(n)) +
            "</span>"
          : "",
      )
      .join("")
  const h =
    '<div class="stats pane">' +
    life +
    '<small class="money">' +
    ico("Coins") +
    "My Gold " +
    p.gold +
    " &nbsp; " +
    ico("House") +
    "House Gold " +
    s.house +
    '</small></div><div class="time pane"><div>' +
    ico(night ? "Moon" : "Sun") +
    " Day " +
    s.day +
    " <span>·</span> " +
    (p.f===-1?"Basement":p.f===2?"Lookout":p.f===1
      ? "Upstairs"
      : insideHouse(s,p)
        ? "Downstairs"
        : streaming && forestContains(p.x, p.z)
          ? "Forest"
          : streaming && dist(p, pos(0, 0)) > 95
            ? (stops.find((d) => dist(p, d) < 18)?.name ?? "Town")
            : "Bluebell Lane") +
    (sharedClient||slot==="practice"?'<span class="radial-world-mode"> · '+(sharedClient?"Shared":"Practice")+"</span>":"")+
    "</div><small>" +
    status +
    "</small></div>" +
    '<div class="menu">' +
    btn("menu", "Menu", "Menu") +
    square("map", streaming ? "Town map" : "Walk and map", "Map") +
    '<small id="save-status"></small></div>' +
    '<div class="side">' +
    square("homeView", "Recenter camera", "RotateCw") +
    square("plus", "Zoom in", "Plus") +
    square("minus", "Zoom out", "Minus") +
    square("swap", "Switch art style", "Palette") +
    square("run", running ? "Walk" : "Run", "Footprints") + (running||g.isSprinting||g.sprintExhausted ? `<span class="run-status">${g.sprintExhausted?"Rest · No energy":g.isSprinting?"Running":"Run ready"}</span>` : "") +
    "</div>" +
    '<div class="slot">' +
    (sharedClient?"":slot !== "practice"
      ? btn("practice", practiceName(), "Moon", "", practiceExists ? "Resume" : "Practice")
      : s.time < day && s.day === 3
        ? btn("dusk", "Ready for dusk", "Moon")
        : "") +
    "<small>" +
    (sharedClient?"Shared World":slot === "practice" ? "Practice" : "Night 3") +
    "</small></div>" +
    '<div class="bottom"><div class="hint">' +
    (p.dead
      ? '<span class="making">⌂ ' + clock(p.dead) + "</span>"
      : p.stair || s.carry || s.craft || p.seat
        ? hint
        : damaged
          ? hint
          : s.wave && p.f
          ? ""
          : s.wave && !p.f
            ? damaged
              ? hint
              : btn("window", "Kitchen window", "Shield")
            : !s.wave && night && !p.f
              ? ""
              : task || hint) +
    '</div><div class="bar pane">' +
    quick.map(([id, name, i]) => btn(id, name, i)).join("") +
    "</div></div>" +
    '<div class="travel">' +
    (p.stair
      ? ""
      : s.carry && s.paused
        ? btn("carryOut", "Carry with me", "Footprints")
        : (heavyKinds.has(get(s,s.carry)?.kind)||exteriorKinds.has(get(s,s.carry)?.kind)) && openings(s).length
          ? btn("barricade", "Barricade", "Shield", "primary", "Barricade")+stairButtons()
          : streaming && !p.f && dist(p, pos(0, 0)) > 32
            ? ""
            : stairButtons()) +
    "</div>"
  const prompt = tips && !s.wave && !s.carry && !s.craft && !p.dead && !p.stair && !p.seat
  hud.classList.toggle("guiding", !!task && !view.reduced)
  hud.classList.toggle("firstLook", prompt && !task && !p.dressed && !restriction(s))
  hud.classList.toggle("alert", !!s.wave)
  // Compare templates, not the live timer. Replacing the controls mid-touch drops Cancel.
  if (h !== html) {
    const copy = document.createElement("div")
    copy.innerHTML = h
    Array.from(copy.children).forEach((el, i) => {
      const content = el.innerHTML
      if (!hud.children[i]) hud.append(el)
      else if (hudTemplates[i] !== content) hud.children[i].innerHTML = content
      hudTemplates[i] = content
    })
    html = h
  }
  if(document.body.classList.contains("mobile-radial")){
    // Derive touch actions from the same contextual decisions as the desktop
    // HUD. The wheel dispatches those existing gameplay actions by ID.
    const hintButtons=Array.from(hud.querySelectorAll<HTMLButtonElement>(".hint button"))
    const travelButtons=Array.from(hud.querySelectorAll<HTMLButtonElement>(".travel button"))
    const choice=s.carry?hintButtons.find(b=>b.dataset.do==="confirm"):hintButtons.find(b=>!b.disabled)||travelButtons[0]
    const contextual=new Map<string,string>()
    for(const b of [...hintButtons,...travelButtons,...hud.querySelectorAll<HTMLButtonElement>(".slot [data-do=dusk]")]){
      if(b===choice)continue
      contextual.set(b.dataset.do!,b.outerHTML)
    }
    if(!s.carry){
      if(smash)contextual.set("smash",btn("smash","Strike glass","Hammer"))
      if(!p.f&&!s.craft)contextual.set("nearby",btn("nearby","Nearby gathering and places","TreePine"))
      if(near&&(ordinaryFurniture(near.kind)||stations.has(near.kind)))contextual.set("move",btn("move","Manage furniture","Armchair"))
      contextual.set("run",btn("run",running?"Walk":"Run","Footprints"))
    }
    const camera=[
      btn("homeView","Recenter camera","RotateCw","", "Center"),
      btn("plus","Zoom in","Plus","", "Closer"),
      btn("minus","Zoom out","Minus","", "Wider"),
      btn("swap","Switch art style","Palette","", "Art"),
      btn("floor","View whole floor","House","", "Floor"),
      btn("block","View the block","Map","", "District"),
      btn("center","Follow player","Footprints","", "Follow"),
    ].join("")
    const mainWheel=s.carry
      ? [btn("rotate","Rotate furniture","RotateCw"),btn("confirm","Place furniture","Armchair","primary","Place"),
          ...(contextual.has("barricade")?[contextual.get("barricade")!]:[]),
          btn("cancel","Cancel placement","X","", "Cancel"),btn("radial-camera","Camera","Map"),
          ...travelButtons.filter(b=>b.dataset.do!=="barricade").map(b=>b.outerHTML)].join("")
      : [btn("bag","Bag","Backpack"),btn("craftMenu","Craft","Hammer"),btn("room","Build and furnish room","Armchair","", "Room"),
          btn("look","Dress","Shirt"),btn("journal","Journal","Star"),btn("radial-camera","Camera","Map")].join("")
    const equipmentMarkup=Array.from($("#tools").querySelectorAll<HTMLButtonElement>("button:not([data-do=smash])")).map(b=>b.outerHTML).join("")
    const qty=bag[equipped]||0
    radial.update({
      hidden:!!panel||recovery||startPending||worldLoading||accountPaused||graphicsPaused,
      carrying:!!s.carry,
      main:mainWheel,
      equipment:equipmentMarkup,
      equipped:picture(equipped,ico(supplyIcon(equipped)))+"<b>"+(/sling|bow/.test(equipped)?"∞":qty)+"</b>",
      equippedTitle:"Equipment · "+friendly(equipped),
      protectedPoints:[view.screen(p,.84),...(s.carry&&ghost?[view.screen(ghost,.5)]:[])],
      context:s.carry?"":Array.from(contextual.values()).join(""),
      camera,
      primary:choice?.outerHTML||"",
      progress:hud.querySelector(".hint .making")?.outerHTML||"",
    })
  }
  // A save can finish between pointerdown and click. Keep Menu and Map mounted.
  const statusNode = hud.querySelector("#save-status")
  if (statusNode && statusNode.textContent !== saving) statusNode.textContent = saving
  if (s.craft) {
    const time = hud.querySelector(".making time")
    if (time && time.textContent !== clock(s.craft)) time.textContent = clock(s.craft)
    const progress = hud.querySelector<HTMLProgressElement>(".making progress")
    if (progress) progress.value = 1 - s.craft / ((recipeFor(s.order)?.seconds || 1) * T)
  }
  const tags: string[] = []
  if (streaming) for (const q of places) if (dist(q, p) < view.span) tag(q, 3, q.name)
  function tag(q: Point, y: number, name: string) {
    const c = view.screen(q, y)
    if(c.x<0||c.x>innerWidth||c.y<0||c.y>innerHeight)return
    tags.push('<span style="left:' + c.x + "px;top:" + c.y + 'px">' + name + "</span>")
  }
  if (!p.f && !p.stair && view.zoom < 25) {
    for (const id of ["front", "back"]) {
      const door = get(s, id)
      if (!s.wave && dist(p, door) < 5.5)
        tag(door, 3.08, (id === "front" ? "Front" : "Back") + " exit" + (door.hp ? "" : " · Broken"))
    }
  }
  const trunk = !p.f && near?.kind === "tree" ? near : undefined
  if (trunk && dist(p, trunk) < 3) tag(trunk, 1.77, ico("Axe") + trunk.hp + "/3")
  if (s.carry && ghost) {
    const signature = [
      s.carry,
      ghost.x,
      ghost.z,
      rot,
      p.x,
      p.z,
      p.f,
      s.paused,
      Math.floor(s.tick / 10),
    ].join()
    if (placementKey !== signature) {
      placementKey = signature
      placement = g.previewPlacement(ghost, rot)
    }
    tag(ghost, 0.2, (placement ? "✓ " : "× ") + rot * 90 + "°")
  } else placementKey = ""
  if (view.zoom > 50) tag(pos(0, 0), 9, "★ Your home")
  if (view.zoom < 40) {
    const marked: Point[] = []
    for (const u of s.units)
      if (view.actors.get(u.id)?.visible && (u.hp < u.max || (u.hitAt && u.hitAt - s.tick < 13) || u.slow)) {
        if (marked.some((q) => dist(u, q) < 1.3)) continue
        marked.push(u)
        tag(
          u,
          2,
          (u.slow ? "❄ " : u.hitAt && u.hitAt - s.tick < 13 ? "! " : "") +
            u.hp +
            ' ♥<progress max="' +
            u.max +
            '" value="' +
            u.hp +
            '"></progress>',
        )
      }
    if(!p.f)for(const i of s.items){
      if(!maximum(i.kind)||i.kind==="door"||i.kind==="window"||i.id==="shelf"||i.f!==p.f||i.id===s.carry)continue
      if(s.units.some(u=>u.focus===i.id&&u.hitAt)||i.hp<maximum(i.kind)&&dist(p,i)<3)tag(i,1.9,`${label[i.kind]||friendly(i.kind)} ${i.hp}/${maximum(i.kind)}<progress max="${maximum(i.kind)}" value="${i.hp}"></progress>`)
    }
    if (!p.f && (damaged || s.wave || (!sharedClient&&slot === "practice" && s.day === 3) || get(s, "window").hp < 60)) {
      const gl = get(s, "window"),
        sh = get(s, "shelf")
      tag(
        gl,
        3.55,
        "★ Glass " +
          gl.hp +
          (sh.f === 0 && dist(gl, sh) < 1 ? " · Shelf " + sh.hp : "") +
          '<i class="durability"><b style="width:' +
          Math.min(100, (gl.hp / 60) * 100) +
          '%"></b></i>',
      )
      for (const id of ["front", "back"]) {
        const door = get(s, id)
        if (s.wave || door.hp < maximum(door.kind))
          tag(
            door,
            2.5,
            (door.hp ? "Door " + door.hp : "Broken") +
              '<progress max="'+maximum(door.kind)+'" value="' +
              door.hp +
              '"></progress>',
          )
      }
    }
    for (const m of view.items.values())
      if (m.visible && m.userData.fallback) tag(m.position, 1.4, "Missing model")
  }
  if (!p.f && !p.dead && !p.stair && !panel && view.zoom < 40) {
    let enemy,
      distance = Infinity
    for (const u of s.units)
      if (u.hp > 0 && dist(p, u) < distance) {
        enemy = u
        distance = dist(p, u)
      }
    if (enemy) {
      const a = view.screen(p, 1),
        b = view.screen(enemy, 1)
      if (b.x < 25 || b.y < 60 || b.x > innerWidth - 25 || b.y > innerHeight - 104) {
        const r = Math.atan2(b.y - a.y, b.x - a.x)
        tags.push(
          '<span class="warning" aria-label="Nearby enemy" style="left:' +
            (a.x + 66 * Math.cos(r)) +
            "px;top:" +
            (a.y + 66 * Math.sin(r)) +
            'px"><b style="transform:rotate(' +
            r +
            'rad)">➤</b></span>',
        )
      }
    }
  }
  if (
    !p.f &&
    !p.dead &&
    !s.wave &&
    !p.stair &&
    !s.carry &&
    !panel &&
    near &&
    dist(near, p) < range(near) &&
    ["well", "tree", "stone", "fiber", "berry", "cupboard", "workbench", "stove"].includes(near.kind) &&
    near.kind !== "tree"
  )
    tag(near, 1.1, "◆")
  const nextLabels = tags.join("")
  if (nextLabels !== previousLabels) {
    labels.innerHTML = nextLabels
    previousLabels = nextLabels
  }
}
function frame(t: number) {
  viewportGuard.setActive(!document.hidden && !graphicsPaused && !accountPaused && !panel && !startPending && !worldLoading && !recovery && !endStudio && (localStarted || !!sharedClient?.state) && !document.querySelector("dialog[open]"))
  if (document.hidden || graphicsPaused || accountPaused) {
    last = t
    requestAnimationFrame(frame)
    return
  }
  const dt = Math.max(0, Math.min(0.5, (t - last) / 1000))
  last = t
  const down = (...a: string[]) => +a.some((key) => keys.has(key))
  const dx = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
    dy = down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp")
  const input = movement(dx || dy ? dx : pad.vector.x, dx || dy ? dy : pad.vector.z, view.yaw)
  if (input.pressure && !panel) followPlayer()
  if (!startPending && !worldLoading && !recovery && (localStarted || sharedClient?.state)) sound.ambience(s,view.yaw)
  if(sharedClient)sharedClient.input(panel?{x:0,z:0,pressure:0}:{...input,sprint:running||!!down("ShiftLeft","ShiftRight")})
  else if (!document.hidden && !recovery&&!houseBusy&&!startPending&&!worldLoading&&(localStarted||!!sharedClient)) {
    acc += dt
    while (acc >= 1 / T) {
      if(!resumeAt)g.tick({ ...input, sprint: running || !!down("ShiftLeft", "ShiftRight") })
      acc -= 1 / T
      elapsed++
    }
  }
  events()
  if (!recovery&&!houseBusy&&!sharedClient&&!saveConflict&&!pendingSave&&!startPending&&localStarted&&!worldLoading&&t>=retrySaveAfter&&(g.changed||t-lastSave>5000)) {
    g.changed = false
    save()
  }
  if (s.p.stair) ghost = null
  view.ghost = ghost
  view.rot = rot
  view.showShot(s,g.shot)
  if(t>=nextSupplyCheck){
    nextSupplyCheck=t+400
    const tracked=s.slot==="normal"&&!s.p.f&&!s.p.stair&&routeQuests.find(q=>s.p.xp["track_"+q.id]&&!completed(s,q)&&supplyGoal(q.id))
    const site=tracked&&nearestSupply(s,tracked.id)
    view.supplyRing.visible=!!site&&!houseRender
    if(site){view.supplyRing.position.set(site.x,.1,site.z);view.supplyRing.scale.setScalar(1.8)}
  }
  view.draw(houseRender??s, dt, t,!!houseRender)
  furnitureMarkers.update(s,view,!!panel||startPending||worldLoading||!!recovery||!!houseRender||accountPaused,t)
  radio.update(s,view,(!startPending&&!worldLoading&&!recovery&&s.slot==="normal"&&(localStarted||sharedClient?.state))?(sharedClient?.id||"personal"):"",!!panel)
  placeName(view, !!s.p.dead)
  if (!readout.hidden) {
    const text = meter.sample(t)
    if (text) readout.textContent = text
  }
  if (t - lastHUD > 80) {
    updateMakeover()
    update()
    lastHUD = t
  }
  requestAnimationFrame(frame)
}
guardPlayer(async () => {
  await save()
  sharedClient?.close()
}, available => {
  accountPaused=!available
  if(accountPaused)suspend()
  else resume()
})
const invitedWorld=explicitInvite||(!startPending?sessionStorage.getItem(sharedKey):null)
const openAccount=location.hash==="#account"
if(openAccount)history.replaceState(null,"",location.pathname)
if(invitedWorld&&!sharedEnabled&&!localStarted){startPending=true;document.body.classList.add("choosing-world")}
if(sharedEnabled&&invitedWorld&&!recovery&&!openAccount)void enterShared(invitedWorld)
if (recovery) open("recovery")
else if(openAccount&&player)open("account")
else if(addingWorld&&sharedEnabled)open("worlds")
else if(startPending&&!endStudio)open("start")
else if (s.paused||decorating()) open("room")
if (streaming) {
  const info = document.createElement("div")
  info.style.cssText =
    "position:fixed;top:calc(81px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);background:#162e3aee;color:white;padding:4px 9px;font:700 12px Nunito,sans-serif;border-radius:10px;pointer-events:none;max-width:95vw;width:max-content;text-align:center"
  document.body.append(info)
  setInterval(() => {
    info.hidden = !!panel || !!s.wave || !!s.p.f || !toast.hidden

    const [x, z] = north(s.p.x, s.p.z)
    const edge = Math.min(x - town.min[0], town.max[0] - x, z - town.min[1], town.max[1] - z)

    if (panel === "town" && !aside.matches(":active")) {
      const sig = [
        s.discovered?.join(),
        s.wave > 0,
        s.p.dead > 0,
        s.craft > 0,
        s.units.some((u) => dist(u, s.p) < 12),
        Math.round(s.p.x),
        Math.round(s.p.z),
      ].join()
      if (aside.dataset.lastMap !== sig) {
        const active = aside.querySelector<HTMLElement>(":focus")?.dataset.do
        aside.dataset.lastMap = sig
        renderPanel()
        if (active)
          aside.querySelector<HTMLElement>('[data-do="' + active + '"]')?.focus({ preventScroll: true })
      }
    }
    if (info.hidden) return
    if (track < 0 && edge >= 8) {
      info.hidden = true
      return
    }
    const compass =
      (edge < 8 ? "Map edge · " : "") +
      (track >= 0 ? [stops[track]] : forestContains(s.p.x, s.p.z) ? [stops[0]] : stops.slice(0, 2))
        .map((q) => {
          const a = Math.atan2(q.x - s.p.x, s.p.z - q.z) + (view.zoom > 50 ? initialYaw : view.yaw)
          return (
            q.name +
            " " +
            `<svg viewBox="0 0 20 20" aria-label="direction" style="width:16px;height:16px;transform:rotate(${a}rad)"><path d="M10 1L18 18L10 14L2 18Z" fill="#fff3bf"/></svg> ` +
            Math.round(dist(q, s.p)) +
            "m"
          )
        })
        .join(" · ")
    if (info.dataset.compass !== compass) {
      info.dataset.compass = compass
      info.innerHTML = compass
    }
  }, 250)
}
if (import.meta.env.DEV) Object.assign(window, { lb: { g, view, cmd, save, store } })
requestAnimationFrame(frame)
}
import {opening} from "./intro"
void opening(startGameplay)
