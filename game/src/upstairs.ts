import { pos } from "./content"
import type { State } from "./sim"

// These idle residents are deliberately outside the hostile population. They
// cannot pursue, deal damage, influence waves or change persistent world data.
const residents = (locations: [number, number, number][]) =>
  locations.map(([x, z, angle], i) => ({
    ...pos(x, z), angle, id: `passive-upstairs-${i + 1}`, f: 1 as const,
  }))
const moonlight = residents([[-6, -5, .8], [4, -5, 2], [-6, 3, -1]])
const legacy = residents([[-6, -5, .8], [4, -1, 2], [4, 3, -1]])
const none: typeof moonlight = []

export function upstairsResidents(s: Pick<State, "slot" | "layout">) {
  return s.slot === "normal" ? s.layout ? moonlight : legacy : none
}
