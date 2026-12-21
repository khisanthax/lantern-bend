import {readySite} from "./yard"
import { forestContains } from "./district"
import type { State } from "./sim"

type QuestLocation = "Upstairs" | "House" | "Downstairs" | "Yard" | "Forest" | "Anywhere" | "Outdoors"
export type Quest = {
  short:string
  id: string
  chapter: number
  order: number
  title: string
  location: QuestLocation
  objective: string
  guidance: string
  icon: string
  requirements: Record<string, number>
  reward: number
  prerequisites: string[]
}
const rows = [
  [
    "welcome",
    "Getting Comfortable",
    "Upstairs",
    "Walk around the bedroom and hall.",
    "Walk or use the joystick; explore both upstairs rooms.",
    "Footprints",
    {
      room: 1,
      hall: 1,
    },
    10,
  ],
  [
    "bag",
    "What's in My Bag?",
    "Upstairs",
    "Open your bag and inspect supplies.",
    "Tap Bag, then select a starting item.",
    "Backpack",
    {
      bag: 1,
      inspect: 1,
    },
    10,
  ],
  [
    "bat",
    "Ready for Anything",
    "Upstairs",
    "Equip your bat from the hotbar.",
    "Tap the bat shortcut or press its number.",
    "Swords",
    {
      bat: 1,
    },
    10,
  ],
  [
    "aim",
    "Take Aim",
    "Upstairs",
    "Equip and fire your slingshot.",
    "Select the sling. Tap Attack to practice. Shots are unlimited.",
    "Target",
    {
      sling: 1,
      shot: 1,
    },
    20,
  ],
  [
    "care",
    "Take Care of Yourself",
    "Upstairs",
    "Eat a meal and drink clean water.",
    "Open Bag; select a meal and clean water. Hunger and thirst affect energy.",
    "Apple",
    {
      eat: 1,
      drink: 1,
    },
    15,
  ],
  [
    "look",
    "Make It Yours",
    "Upstairs",
    "Choose or confirm your look.",
    "Use Dress while safe inside, then Wear.",
    "Shirt",
    {
      dress: 1,
    },
    10,
  ],
  [
    "rest",
    "A Place to Rest",
    "Upstairs",
    "Find a bed and learn about sleep.",
    "Tap a bed. Sleep after dusk when the wave has ended.",
    "Moon",
    {
      bed: 1,
    },
    10,
  ],
  [
    "stairs",
    "Up and Down",
    "House",
    "Travel between floors.",
    "Use the stairs; walk to the other landing.",
    "Footprints",
    {
      stairs: 1,
    },
    15,
  ],
  [
    "move",
    "Moving Day",
    "House",
    "Carry and place a heavy furnishing.",
    "Tap a bookcase or heavy furnishing; carry, rotate and place it.",
    "Armchair",
    {
      carry: 1,
      place: 1,
    },
    20,
  ],
  [
    "window",
    "Home Security",
    "Downstairs",
    "Barricade a window.",
    "Carry a bookcase to the kitchen window. Select Barricade.",
    "Shield",
    {
      window: 1,
    },
    30,
  ],
  [
    "workshop",
    "The Workshop",
    "Downstairs",
    "Use a physical crafting station.",
    "Walk to the workbench or stove and tap Craft.",
    "Hammer",
    {
      station: 1,
    },
    25,
  ],
  [
    "inspect",
    "Check Your Defenses",
    "Downstairs",
    "Inspect a defense.",
    "Select a door or window to view its durability.",
    "Shield",
    {
      defense: 1,
    },
    15,
  ],
  [
    "gather",
    "Starting from Nothing",
    "Yard",
    "Collect fallen wood and plant fiber by hand.",
    "Leave through the back door; find loose branches and fiber.",
    "TreePine",
    {
      wood_hand: 1,
      fiber_hand: 1,
    },
    15,
  ],
  [
    "stone",
    "Rock Collector",
    "Yard",
    "Gather five stone.",
    "Pick up loose stones by hand. A pick helps at rocky deposits.",
    "Mountain",
    {
      stone: 5,
    },
    20,
  ],
  [
    "forest",
    "Into the Woods",
    "Forest",
    "Visit the forest or grove.",
    "Follow the town map to the forest edge on foot.",
    "TreePine",
    {
      forest: 1,
    },
    10,
  ],
  [
    "timber",
    "Timber!",
    "Forest",
    "Fell three trees.",
    "Equip an axe. Chop until each tree falls.",
    "Axe",
    {
      tree: 3,
    },
    25,
  ],
  [
    "berries",
    "Living off the Land",
    "Forest",
    "Gather five berries.",
    "Tap a berry bush or supply site; pick the fruit.",
    "Apple",
    {
      berries: 5,
    },
    15,
  ],
  [
    "water",
    "Fill Your Cup",
    "Yard",
    "Collect raw water.",
    "Bring the cup or bucket to a well, stream or sink. Boil it first.",
    "Droplet",
    {
      water: 1,
    },
    15,
  ],
  [
    "hand",
    "Made by Hand",
    "Anywhere",
    "Handcraft a useful item.",
    "Open Craft. Gather the listed supplies and make an unlocked recipe.",
    "Hammer",
    {
      hand: 1,
    },
    25,
  ],
  [
    "weapon",
    "Getting Equipped",
    "Anywhere",
    "Craft a basic weapon.",
    "Handcraft a wooden bat or sword using wood and fiber.",
    "Swords",
    {
      weapon: 1,
    },
    30,
  ],
  [
    "boil",
    "Thirsty Work",
    "Downstairs",
    "Boil water at a stove.",
    "Collect raw water and walk to the stove. Select clean water.",
    "Droplet",
    {
      boil: 1,
    },
    20,
  ],
  [
    "cook",
    "What's Cooking?",
    "Downstairs",
    "Cook a meal.",
    "Inspect the stove recipe and gather its ingredients.",
    "Apple",
    {
      cook: 1,
    },
    30,
  ],
  [
    "trade",
    "Learning the Trade",
    "Downstairs",
    "Craft at three different stations.",
    "Build specialists at the bench. Stove cooks, sewing makes packs, forge makes weapons, engineering makes defenses, apothecary makes remedies. Equip a sewn pack in Bag for more spaces.",
    "Hammer",
    {
      station_types: 3,
    },
    50,
  ],
  [
    "upgrade",
    "Better Tools",
    "Downstairs",
    "Upgrade a station.",
    "Open that station's Upgrade button and collect missing materials.",
    "Hammer",
    {
      upgrade: 1,
    },
    40,
  ],
  [
    "door",
    "Lock It Down",
    "Downstairs",
    "Barricade a doorway.",
    "Carry heavy furniture near an entrance. Leave a safe route out.",
    "Shield",
    {
      door: 1,
    },
    30,
  ],
  [
    "trap",
    "Watch Your Step",
    "Downstairs",
    "Craft and place a trap.",
    "Make a slow mat and place it near an entrance.",
    "Footprints",
    {
      trap_craft: 1,
      trap_place: 1,
    },
    40,
  ],
  [
    "cover",
    "Safe Behind Cover",
    "Downstairs",
    "Fire through a defensive opening.",
    "Use the slingshot through a broken or barred window; face an outdoor target.",
    "Target",
    {
      cover: 1,
    },
    35,
  ],
  [
    "kill",
    "Here They Come",
    "Outdoors",
    "Defeat three zombies.",
    "Use Attack. Sprint away, break sight, and hide until they lose interest.",
    "Swords",
    {
      kill: 3,
    },
    50,
  ],
  [
    "wave",
    "Still Standing",
    "House",
    "Survive a zombie wave.",
    "Prepare traps and barricades. Defend or retreat. Death keeps your possessions.",
    "Moon",
    {
      wave: 1,
    },
    100,
  ],
  [
    "repair",
    "After the Storm",
    "House",
    "Repair a defense or inspect your undamaged house after a wave.",
    "Approach a damaged defense, check its materials and select Repair.",
    "Hammer",
    {
      repair: 1,
    },
    35,
  ],
] as const
const shortObjectives=["Explore the rooms","Inspect your bag","Equip the bat","Practice with sling","Eat and drink","Choose your look","Find a bed","Use the stairs","Move furniture","Barricade glass","Use a station","Inspect a defense","Gather wood and fiber","Gather stone","Visit the forest","Fell trees","Gather berries","Collect water","Craft by hand","Craft a weapon","Boil water","Cook a meal","Craft at 3 stations","Upgrade a station","Barricade a door","Craft and set trap","Practice from cover","Defeat zombies","Survive a wave","Repair or inspect"]
export const legacy: Quest[] = rows.map(
  ([id, title, location, objective, guidance, icon, requirements, reward], order) => ({
    id,
    short:shortObjectives[order],
    title,
    location,
    objective,
    guidance,
    icon,
    requirements: { ...requirements },
    reward,
    order,
    chapter: order < 7 ? 1 : order < 12 ? 2 : order < 18 ? 3 : order < 24 ? 4 : order < 27 ? 5 : 6,
    prerequisites:
      (
        {
          trade: ["workshop", "hand"],
          upgrade: ["workshop", "hand"],
          hand: ["gather"],
          weapon: ["gather"],
          boil: ["water"],
          cook: ["workshop", "gather"],
          cover: ["aim", "window"],
          trap: ["hand"],
          repair: ["wave"],
        } as Record<string, string[]>
      )[id] || [],
  }),
)
// Save receipts keep their original identifiers. Retired kill credit stays in XP.
const tips:Record<string,string>={
 camera:"Rotate and zoom, or choose Skip camera.",radio:"Tap the radio on the table beside the green chair.",bag:"Open Bag and tap an item.",cupboard:"Near the stove on the west side.",store:"Store one spare meal.",inspect:"Check the west kitchen window.",workshop:"Look in the southeast workshop.",aim:"Equip the sling. Fire into open space downstairs.",target:"Hit one upstairs target. If clear, practice downstairs.",welcome:"Visit both bedrooms and the office.",move:"Take a heavy piece downstairs.",window:"Carry it close to the kitchen window and choose Barricade.",exit:"Go to the south exit or use another clear door.",gather:"Follow the gold ring to loose branches beside the back door.",hand:"Craft by hand with 2 wood and 3 stone.",pine:"Chop the backyard pine three times or follow the ring to another tree.",berries:"Pick three berries in the backyard. More grow in gardens and the forest.",water:"Use your cup at the yard well.",cook:"Use three berries and one clean water.",trap:"Use two wood and one fiber. Place near an entrance.",door:"Leave another way out.",scrap:"Search the scrap piles beside the backyard. Try cars or salvage piles farther out.",trade:"Make three nails from one scrap.",upgrade:"Use three wood and one nail at the bench.",sewing:"Use six wood and two scrap at the bench.",mine:"Bring a pick to the rocky forest.",cover:"Shoot outward through an open or barred gap.",wave:"Every third night. Keep exploring until then."
}
const route: [string,string,Record<string,number>][] = [
  ["radio","Take your radio",{"radio":1}],
  ["walk","Walk across the lounge",{"walk":1}],
  ["camera","Look around",{"rotate":1,"zoom":1}],
  ["bag","Check your bag",{"bag":1,"inspect":1}],
  ["journal","Open Journal",{"journal":1}],
  ["cupboard","Open the cupboard",{"cupboard":1}],
  ["store","Store one spare item",{"stored":1}],
  ["stove","Look at the stove",{"stove":1}],
  ["inspect","Check the kitchen window",{"glass":1}],
  ["workshop","Look at the workbench",{"bench":1}],
  ["bat","Equip your bat",{"bat":1}],
  ["swing","Swing once",{"swing":1}],
  ["aim","Try the slingshot",{"practice_shot":1}],
  ["stairs","Walk upstairs",{"upstairs":1}],
  ["target","Try a practice target",{"target":1}],
  ["welcome","Check the other rooms",{"west":1,"east":1,"office":1}],
  ["rest","Find a bed",{"bed":1}],
  ["sleep","Learn when to sleep",{"bed":1}],
  ["look","Check your outfit",{"dress":1}],
  ["move","Carry the bookcase downstairs",{"carried_down":1}],
  ["window","Move furniture to the window",{"window":1}],
  ["map","Find Home on the map",{"map":1}],
  ["exit","Find the back door",{"exit":1}],
  ["gather","Pick up loose wood",{"wood_hand":4}],
  ["fiber","Gather fiber",{"fiber_hand":1}],
  ["stone","Gather 3 stone",{"stone":3}],
  ["hand","Make a stone pick",{"pick":1}],
  ["axe","Select your axe",{"axe":1}],
  ["pine","Chop one pine",{"tree":1}],
  ["berries","Pick berries",{"berries":3}],
  ["water","Fill your cup",{"water":1}],
  ["boil","Boil water",{"boil":1}],
  ["cook","Make a meal",{"cook":1}],
  ["care","Eat and drink",{"eat":1,"drink":1}],
  ["trap","Make and place a slow mat",{"mat":1,"trap_place":1}],
  ["weapon","Make a spare bat",{"spare_bat":1}],
  ["door","Secure one doorway",{"door":1}],
  ["neighbor","Find a neighboring house",{"neighbor":1}],
  ["garden","Search a residential garden",{"garden":1}],
  ["scrap","Collect scrap",{"scrap":1}],
  ["landmark","Discover a landmark",{"landmark":1}],
  ["trade","Make nails at home",{"nails":1}],
  ["upgrade","Upgrade the workbench",{"rack":1}],
  ["sewing","Build a sewing table",{"sewing":1}],
  ["forest","Reach the forest",{"forest":1}],
  ["timber","Fell 3 trees in total",{"tree":3}],
  ["mine","Mine a rocky deposit",{"mine":1}],
  ["cover","Fire from cover",{"cover":1}],
  ["wave","Survive a wave",{"wave":1}],
  ["repair","Check the house afterward",{"repair":1}]
]
export const quests:Quest[]=route.map(([id,title,requirements],order)=>{
  const prior=legacy.find(q=>q.id===id)
  const location:QuestLocation=order<13?"Downstairs":order<20?"Upstairs":order<23?"House":order<31?"Yard":order<37?"House":order<41?"Outdoors":order<44?"Downstairs":order<47?"Forest":"House"
  return {id,title,short:title,objective:title,location,order,requirements,chapter:1+[13,21,30,37,44].filter(n=>order>=n).length,
    icon:prior?.icon||"Star",reward:prior?.reward??0,prerequisites:({boil:["water"],cook:["boil"],upgrade:["trade"],repair:["wave"]} as Record<string,string[]>)[id]||[],
    guidance:tips[id]||title}
})
const routeQuests=quests
const sourceFor:Record<string,string>={gather:"wood",fiber:"fiber",stone:"stone",berries:"berry",scrap:"scrap",water:"raw_water"}
export function canDefer(id:string){return !["walk","camera","radio","bag","journal","wave"].includes(id)}
export function defer(s:State,id:string){
 const q=quests.find(q=>q.id===id)
 if(!q||!canDefer(id)||s.slot!=="normal"||completed(s,q))return
 const key="later_"+id
 if(s.p.xp[key])delete s.p.xp[key];else s.p.xp[key]=1
 touch(s)
}
const kill=legacy.find(q=>q.id==="kill")!
const all=[...quests,kill]
function caps(list:Quest[]){
 const limits:Record<string,number>={}
 for(const q of list)for(const [key,n] of Object.entries(q.requirements))limits[key]=Math.max(limits[key]||0,n)
 return limits
}
const limits=caps([...all,...legacy]),practiceLimits=caps(legacy)
const revisions = new WeakMap<State["p"]["xp"], number>()
const awarded = new WeakMap<State["p"]["xp"], number>()
export const journalRevision = (s: State) => revisions.get(s.p.xp) || 0
const touch = (s: State) => revisions.set(s.p.xp, journalRevision(s) + 1)
export const questTotal = all.reduce((sum, q) => sum + q.reward, 0)
export const completed = (s: State, q: Quest) => !!s.p.xp["done_" + q.id]
const value = (s: State, key: string) => s.p.xp["quest_" + key] || 0
export function progress(s: State, q: Quest) {
  const entries = Object.entries(q.requirements)
  const total = entries.reduce((sum, [, n]) => sum + n, 0)
  return { done: entries.reduce((sum, [key, n]) => sum + Math.min(n, value(s, key)), 0), total }
}
export const unlocked = (s: State, q: Quest) => q.prerequisites.every((id) => !!s.p.xp["done_" + id])
export function award(s: State, notify: (message: string) => void = () => {}) {
  const revision = journalRevision(s)
  if (awarded.get(s.p.xp) === revision) return
  let granted = false
  for (const q of s.slot==="practice"?legacy:all) {
    if (completed(s, q)) continue
    const p = progress(s, q)
    if (p.done < p.total) continue
    s.p.xp["done_" + q.id] = 1
    s.p.xp.survivor = (s.p.xp.survivor || 0) + q.reward
    if(q.reward)notify(q.title + " · +" + q.reward + " XP")
    granted = true
  }
  if (granted) touch(s)
  awarded.set(s.p.xp, journalRevision(s))
}
export function record(s: State, key: string, n = 1) {
  const limit = (s.slot==="practice"?practiceLimits:limits)[key]
  if (!limit) return
  const before = value(s, key),
    after = Math.min(limit, before + n)
  if (after === before) return
  s.p.xp["quest_" + key] = after
  touch(s)
}
export function stationCredit(s: State, kind: string) {
  const key = "quest_used_" + kind
  if (s.p.xp[key]) return
  s.p.xp[key] = 1
  record(s, "station_types")
}
export function recommended(s: State) {
  const quests=s.slot==="practice"?legacy:routeQuests
  const current = s.p.f
    ? "Upstairs"
    : Math.abs(s.p.x) < 10 && Math.abs(s.p.z) < 7
      ? "Downstairs"
      : forestContains(s.p.x, s.p.z)
        ? "Forest"
        : "Yard"
  const priority = (q: Quest) =>
    s.wave
      ? [5, 6].includes(q.chapter)
        ? 0
        : 3
      : q.location === current
        ? 0
        : q.location === "House" || q.location === "Anywhere"
          ? 1
          : 2
  const eligible=(q:Quest)=>s.slot==="practice"||q.id!=="cover"||s.items.some(i=>i.f===0&&i.on&&(i.kind==="window"&&!i.hp||["bars","steel_bars","iron_grille"].includes(i.kind)))
  const ready=(q:Quest)=>{
    if(s.slot==="practice")return true
    if(s.p.xp["later_"+q.id])return false
    const material=sourceFor[q.id]
    if(material&&s.work?.depleted){
      const sources=s.items.filter(i=>i.kind==="supply_"+material)
      if(sources.length&&sources.every(i=>!readySite(s,i)))return false
    }
    return true
  }
  const tracked = quests.filter((q) => s.p.xp["track_" + q.id] && !completed(s, q) && unlocked(s, q)&&eligible(q))
  const available = quests
    .filter((q) => !completed(s, q) && unlocked(s, q) && !tracked.includes(q)&&eligible(q))
    .sort((a, b) => a.order - b.order)
  return (
    s.wave ? [...tracked, ...available].sort((a, b) => priority(a) - priority(b)) : [...new Set([quests.find(q=>!completed(s,q)&&unlocked(s,q)&&eligible(q)&&ready(q)&&!["look","weapon","landmark","sewing","cover"].includes(q.id)),...tracked,...available].filter((q):q is Quest=>!!q))]
  ).slice(0, 3)
}
export function toggleTrack(s: State, q: Quest) {
  const key = "track_" + q.id
  if (s.p.xp[key]) {
    delete s.p.xp[key]
    touch(s)
    return
  }
  if (
    !completed(s, q) &&
    unlocked(s, q) &&
    quests.filter((v) => s.p.xp["track_" + v.id] && !completed(s, v)).length < 3
  ) {
    s.p.xp[key] = 1
    touch(s)
  }
}
