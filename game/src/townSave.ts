import { validate, type State, type Slot } from "./sim"
import type { Point } from "./content"

// Keep a v1-readable view at the established slot and the exact new state in its extension.
// Only a rollback reader needs the home fallback for players outside the old lane.
export function laneView(source: State): State {
  const s = structuredClone(source)
  const inside = (q: Point) => q.x >= -60 && q.x <= 96 && q.z >= -63 && q.z <= 55
  const walkable = (q: Point) => q.x >= -54 && q.x <= 90 && q.z >= -57 && q.z <= 42
  const home = { x: 0, z: 10 }
  const laneItems = (items: State["items"]) => items.filter((i) => !i.id.startsWith("grove_"))
  s.items = laneItems(s.items)
  if (s.undo) s.undo.items = laneItems(s.undo.items)
  delete s.discovered
  const away = !walkable(s.p)
  if (away) Object.assign(s.p, home, { f: 0, seat: "" })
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
export function packWorld(s: State) {
  return { ...laneView(s), townV1: structuredClone(s) }
}
export function readWorld(data: unknown, slot: Slot, continuity?: unknown) {
  const raw = data as { townV1?: unknown }
  if (raw?.townV1 !== undefined) return validate(raw.townV1, slot)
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
