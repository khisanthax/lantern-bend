import {storageKinds} from "./mechanisms"
import {B} from "./content"
import type {State} from "./sim"
import {fits, capacity, kit, friendly, stationFor} from "./workshop"
export * from "./workshop"
export const nearStation=(s:State,k:string)=>k==="hands"||!!stationFor(s,k)
export function transfer(s: State, key: string, take: boolean) {
  if(!storageKinds.some(k=>nearStation(s,k)))
    return "Walk to the cupboard or a trunk"
  if (s.craft) return "Finish crafting first"
  const from = take ? s.storage : s.p.bag,
    to = take ? s.p.bag : s.storage
  if (!Object.hasOwn(from, key) || !from[key]) return "Nothing left"
  if (!take && ["bat", "axe", "cup"].includes(key) && from[key] === 1) return "Keep your last tool handy"
  if(!take&&from[key]===1&&[kit(s).pack,kit(s).weapon,...Object.values(kit(s).wear)].includes(key))return "Unequip this first"
  if (!fits(to, key, 1, take ? capacity(s) : B.house.storageSlots[0]+s.items.reduce((n,i)=>n+(i.on?({crate:6,large_crate:12,storage_wall:24,repair_post:4} as Record<string,number>)[i.kind]||0:0),0))) return "No room here"
  from[key]--
  to[key] = (to[key] || 0) + 1
  return (take ? "Took " : "Stored ") + friendly(key)
}
