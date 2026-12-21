import { pos } from "./content"
import type { State } from "./sim"

// World-owned practice targets never join hostile AI or wave accounting.
const residents = (locations: [number, number, number][]) =>
  locations.map(([x, z, angle], i) => ({
    ...pos(x, z), angle, index:i, hp:30, id: `passive-upstairs-${i + 1}`, f: 1 as const,
  }))
const moonlight = residents([[-6, -5, .8], [4, -5, 2], [-6, 3, -1]])
const legacy = residents([[-6, -5, .8], [4, -1, 2], [4, 3, -1]])
const none: typeof moonlight = []

export function upstairsResidents(s: Pick<State, "slot" | "layout" | "work">) {
  if(s.slot!=="normal")return none
  const base=s.layout?moonlight:legacy, hp=s.work?.practiceHp
  return hp?base.flatMap((r,i)=>hp[i]?[{...r,hp:hp[i]}]:[]):base
}

export type Resident = ReturnType<typeof upstairsResidents>[number]
