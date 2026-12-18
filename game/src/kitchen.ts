import { plans, T, B, dist } from "./content"
import type { State } from "./sim"

export const projects = [
  "slow_mat",
  "meal",
  "clean_water",
  "jam",
  "cloth",
  "bat",
  "axe",
  "cup",
  "chair",
  "table",
]
export const available = plans.filter((r) => projects.includes(r.output))
export const recipeFor = (id: string) => available.find((r) => r.output === id)
export const friendly = (id: string) => id.replaceAll("_", " ")
export function nearStation(s: State, station: string) {
  return (
    station === "hands" ||
    s.items.some(
      (i) => i.kind === station && i.f === s.p.f && i.on && i.id !== s.carry && dist(i, s.p) <= 2.45,
    )
  )
}
export function slots(bag: Record<string, number>) {
  return Object.values(bag).reduce((a, n) => a + Math.ceil(n / B.player.stack), 0)
}
export function fits(
  bag: Record<string, number>,
  key: string,
  amount: number,
  limit: number = B.player.basePackSlots,
) {
  return slots({ ...bag, [key]: (bag[key] || 0) + amount }) <= limit
}
export function startOrder(s: State, id: string) {
  const r = recipeFor(id),
    bag = s.p.bag
  if (!r || s.craft || s.carry) return "Finish one thing at a time"
  if (!nearStation(s, r.station)) return "Walk to the " + r.station + " first"
  const items = Object.entries(r.inputs)
  if (items.some(([k, n]) => (bag[k] || 0) < n))
    return "Needs " + items.map(([k, n]) => n + " " + friendly(k)).join(" + ")
  if (!fits(bag, id, r.quantity)) return "Make space in your bag first"
  for (const [k, n] of items) bag[k] -= n
  s.order = id
  s.craft = r.seconds * T
  return "Making " + friendly(id) + "…"
}
export function settle(s: State, cancel = false) {
  const r = recipeFor(s.order)!
  const output = cancel ? r.inputs : { [r.output]: r.quantity }
  for (const [key, n] of Object.entries(output)) s.p.bag[key] = (s.p.bag[key] || 0) + n
  if (!cancel) s.p.xp[r.skill] = (s.p.xp[r.skill] || 0) + B.skills.recipeXp
  s.craft = 0
  s.order = "slow_mat"
  return cancel
    ? "Supplies returned"
    : r.output === "slow_mat"
      ? "Mat ready! Place it by the kitchen window"
      : friendly(r.output) + " ready!"
}
export function transfer(s: State, key: string, take: boolean) {
  if (!nearStation(s, "cupboard") && !nearStation(s, "chest") && !nearStation(s, "cabinet"))
    return "Walk to the cupboard or a trunk"
  if (s.craft) return "Finish crafting first"
  const from = take ? s.storage : s.p.bag,
    to = take ? s.p.bag : s.storage
  if (!Object.hasOwn(from, key) || !from[key]) return "Nothing left"
  if (!take && ["bat", "axe", "cup"].includes(key) && from[key] === 1) return "Keep your last tool handy"
  if (!fits(to, key, 1, take ? B.player.basePackSlots : B.house.storageSlots[0])) return "No room here"
  from[key]--
  to[key] = (to[key] || 0) + 1
  return (take ? "Took " : "Stored ") + friendly(key)
}
