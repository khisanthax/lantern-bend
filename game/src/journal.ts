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
export const quests: Quest[] = rows.map(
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
const limits: Record<string, number> = {}
for (const q of quests)
  for (const [key, n] of Object.entries(q.requirements)) limits[key] = Math.max(limits[key] || 0, n)
const revisions = new WeakMap<State["p"]["xp"], number>()
const awarded = new WeakMap<State["p"]["xp"], number>()
export const journalRevision = (s: State) => revisions.get(s.p.xp) || 0
const touch = (s: State) => revisions.set(s.p.xp, journalRevision(s) + 1)
export const questTotal = quests.reduce((sum, q) => sum + q.reward, 0)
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
  for (const q of quests) {
    if (completed(s, q)) continue
    const p = progress(s, q)
    if (p.done < p.total) continue
    s.p.xp["done_" + q.id] = 1
    s.p.xp.survivor = (s.p.xp.survivor || 0) + q.reward
    notify(q.title + " · +" + q.reward + " XP")
    granted = true
  }
  if (granted) touch(s)
  awarded.set(s.p.xp, journalRevision(s))
}
export function record(s: State, key: string, n = 1) {
  const limit = limits[key]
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
  const tracked = quests.filter((q) => s.p.xp["track_" + q.id] && !completed(s, q) && unlocked(s, q))
  const available = quests
    .filter((q) => !completed(s, q) && unlocked(s, q) && !tracked.includes(q))
    .sort((a, b) => priority(a) - priority(b) || a.order - b.order)
  return (
    s.wave ? [...tracked, ...available].sort((a, b) => priority(a) - priority(b)) : [...tracked, ...available]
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
