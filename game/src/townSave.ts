import { validate, type State, type Slot } from "./sim"
import type { Point } from "./content"

// Keep a v1-readable view at the established slot and the exact new state in its extension.
// Only a rollback reader needs the home fallback for players outside the old lane.
export function laneView(source: State): State {
  const s = structuredClone(source)
  delete s.work
  if (source.work?.job) {
    s.order = "slow_mat"
    s.craft = 0
  }
  const inside = (q: Point) => q.x >= -60 && q.x <= 96 && q.z >= -63 && q.z <= 55
  const walkable = (q: Point) => q.x >= -54 && q.x <= 90 && q.z >= -57 && q.z <= 42
  const home = { x: 0, z: 10 }
  const laneItems = (items: State["items"]) =>
    items.filter((i) => !i.id.startsWith("grove_") && !i.id.startsWith("supply_"))
  s.items = laneItems(s.items)
  if (s.undo) s.undo.items = laneItems(s.undo.items)
  delete s.discovered
  const away = !walkable(s.p)
  if (away){Object.assign(s.p,home,{f:0,seat:""});delete s.p.jump}
  if (away || s.p.path.some((q) => !walkable(q)) || s.p.intent.startsWith("grove_")) {
    s.p.path = []
    s.p.intent = ""
  }
  if (!inside(s.noise)) s.noise = home
  for (const u of s.units) {
    if (!walkable(u)) Object.assign(u, { x: -17, z: -20, path: [] })
    if (u.path.some((q) => !walkable(q))) u.path = []
    if (!inside(u.noise)) u.noise = { x: u.x, z: u.z }
  }
  return s
}
// The previous engine can fill eight wave places even during the first
// tick after loading. Leave those slots free on both older save surfaces.
function projectCrowd(s: State) {
  const walkers = s.units.filter((u) => !u.wave)
  if (walkers.length <= 22) return
  const hidden = new Set(
    walkers
      .sort((a, b) => Math.hypot(a.x - s.p.x, a.z - s.p.z) - Math.hypot(b.x - s.p.x, b.z - s.p.z))
      .slice(22),
  )
  const full = s.units
  s.units = full.filter((u) => !hidden.has(u))
  return full
}
export function snapshot(s: State, stamp: number, crowd?: State["units"]) {
  const work = structuredClone(s.work)
  for (const u of crowd ?? []) {
    if (!u.id.startsWith("mob_") || s.units.some((v) => v.id === u.id)) continue
    const [, i, j] = u.id.split("_"),
      group = work?.groups?.[Number(i)]
    if (group) group.injuries[j] = u.hp
  }
  return { stamp, id: s.id, slot: s.slot, player: s.p.id, tick: s.tick, work }
}
type WorkshopCopy = ReturnType<typeof snapshot>
function refundPlacement(copy: State) {
  const chair = copy.items.find((i) => i.id === copy.p.seat && i.kind === "armchair")
  if (chair) {
    chair.owner = ""
    copy.p.seat = ""
  }
  if (copy.undo?.items.some((i) => i.id.startsWith("made_") && !i.on)) copy.undo = null
  const i = copy.items.find((q) => q.id === copy.carry && !q.on && q.gone < 0 && q.id.startsWith("made_"))
  if (!i) return
  const key = i.kind === "seat" ? "chair" : i.kind
  copy.p.bag[key] = (copy.p.bag[key] || 0) + 1
  copy.items.splice(copy.items.indexOf(i), 1)
  copy.carry = ""
}
export function packWorld(s: State) {
  const townV1 = structuredClone(s)
  // The previous client escrows ingredients. Project an unspent order as idle there.
  if (townV1.work?.job) {
    townV1.order = "slow_mat"
    townV1.craft = 0
  }
  const lane = laneView(s)
  refundPlacement(lane)
  const placed = townV1.items.find(
    (q) => q.id === townV1.carry && !q.on && q.gone < 0 && q.id.startsWith("made_"),
  )
  refundPlacement(townV1)
  projectCrowd(lane)
  const crowd = projectCrowd(townV1)
  return {
    ...lane,
    townV1,
    crowd,
    seated: townV1.p.seat !== s.p.seat ? s.p.seat : undefined,
    edit: s.undo && !townV1.undo ? s.undo : undefined,
    placing: placed,
    pending: s.work?.job ? { order: s.order, craft: s.craft } : undefined,
  }
}
export function readWorld(
  data: unknown,
  slot: Slot,
  continuity?: unknown,
  primary?: WorkshopCopy,
  alternate?: WorkshopCopy,
) {
  const raw = data as {
    townV1?: State
    crowd?: State["units"]
    seated?: string
    edit?: State["undo"]
    placing?: State["items"][number]
    pending?: { order: string; craft: number }
  }
  if (raw?.townV1 !== undefined) {
    const copy = structuredClone(raw.townV1)
    if (raw.crowd && copy.work) copy.units = structuredClone(raw.crowd)
    const side = [primary, alternate].find((x) => x && x.stamp === copy.p.xp.workshop_stamp)
    if (raw.seated) {
      const chair = copy.items.find((i) => i.id === raw.seated && i.kind === "armchair")
      if (!chair || chair.owner || copy.p.seat) throw Error("Invalid chair projection")
      chair.owner = copy.p.id
      copy.p.seat = chair.id
    }
    if (raw.edit) copy.undo = raw.edit
    if (raw.placing) {
      const i = raw.placing,
        k = i.kind === "seat" ? "chair" : i.kind
      if (!i.id.startsWith("made_") || i.gone >= 0 || i.on || !copy.p.bag[k] || copy.carry)
        throw Error("Invalid pending placement")
      copy.p.bag[k]--
      copy.items.push(i)
      copy.carry = i.id
    }
    if (copy.work?.job && raw.pending) {
      copy.order = raw.pending.order
      copy.craft = raw.pending.craft
    }
    if (
      !copy.work &&
      side?.stamp &&
      side.stamp === copy.p.xp.workshop_stamp &&
      side.id === copy.id &&
      side.slot === slot &&
      side.player === copy.p.id &&
      copy.tick >= side.tick
    ) {
      copy.work = structuredClone(side.work)
      // During rollback the cancelled order was never charged.
      if (copy.work) {
        delete copy.work.job
        if (!copy.p.bag[copy.work.pack]) copy.work.pack = ""
        if (!copy.p.bag[copy.work.weapon]) copy.work.weapon = ""
        for (const [key, id] of Object.entries(copy.work.wear))
          if (!copy.p.bag[id]) delete copy.work.wear[key]
        for (const i of copy.items) {
          const expiry = copy.work.depleted[i.id]
          if (i.id.startsWith("supply_") && expiry > copy.day && i.gone < 0) i.gone = copy.day
        }
      }
    }
    return validate(copy, slot)
  }
  const result = validate(data, slot)
  // A legacy writer drops unknown fields. Only reattach the grove and discoveries
  // from this player's same world, never replace progress made during rollback.
  if (continuity && !(data as State).items.some((i) => i.id.startsWith("grove_"))) {
    const prior = continuity as State
    if (
      prior.id === result.id &&
      prior.slot === slot &&
      prior.p?.id === result.p.id &&
      result.tick >= prior.tick
    ) {
      const known = validate(prior, slot)
      const resources = new Map(known.items.filter((i) => i.id.startsWith("grove_")).map((i) => [i.id, i]))
      for (const list of [result.items, result.undo?.items ?? []])
        for (const i of list) {
          const old = resources.get(i.id)
          if (old) Object.assign(i, { hp: old.hp, gone: old.gone, on: old.on })
        }
      if (known.discovered) result.discovered = known.discovered
    }
  }
  return result
}
