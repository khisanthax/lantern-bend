import {seedYard,stock,withdraw,yardSite,yardMax} from "./yard"
import {record} from "./journal"
import data from "./workshop.private.json"
import { initial, prop, dist, label, type Item, T } from "./content"
import { stops } from "./district"
import { obstacles, valid } from "./nav"
import { fits, capacity, kit, friendly } from "./workshop"
import type { State } from "./sim"
import { tier } from "./gear"

const origins: Record<string, [number, number]> = {
  "Starter yard": [-4, 10],
  "Residential gardens": [14, 8],
  "Residential kitchens": [-18, -10],
  Forest: [-8, 62],
  "Forest edge": [16, 46],
  "Abandoned cars": [-15, -19],
  "Rocky forest": [23, 77],
  "Wells and streams": [-23, 48],
  "Residential salvage": [13, -10],
}
for (const d of stops)
  if (["Library", "School"].includes(d.name)) origins[d.name + " grounds"] = [d.x + 6, d.z + 4]
const terrain = initial(),
  boxes = obstacles({ items: terrain, carry: "" }, 0)
export const sites: Item[] = []
for (const [district, materials] of Object.entries(data.Distribution)) {
  const [x, z] = origins[district]
  for (const [j, key] of materials.entries()) {
    const kind = "supply_" + key
    label[kind] = "Gather " + friendly(key)
    const id = "supply_" + district.toLowerCase().replaceAll(" ", "_") + "_" + key
    let placed = false
    for (let i = 0; i < 80; i++) {
      const px = x + 2 * (j % 4) + Math.cos(i * 2.4) * Math.sqrt(i),
        pz = z + 2 * Math.floor(j / 4) + Math.sin(i * 2.4) * Math.sqrt(i)
      const node = prop(id, kind, 0, px, pz)
      if (
        !valid(0, node, boxes) ||
        terrain.some((q) => !q.f && dist(q, node) < 1.25) ||
        sites.some((q) => dist(q, node) < 1.4)
      )
        continue
      sites.push(node)
      placed = true
      break
    }
    if (!placed) throw Error("Unreachable supply site " + id)
  }
}
export function seedSites(s: State) {
  const ids = new Set(s.items.map((i) => i.id))
  const missing = sites.filter((i) => !ids.has(i.id))
  if (s.items.length + missing.length <= 1000) s.items.push(...missing.map((i) => ({ ...i })))
  seedYard(s)
}
export function gather(s: State, i: Item) {
  const p = s.p,
    b = p.bag,
    k = i.kind.slice(7)
  if (kit(s).depleted[i.id] > s.day || p.cool || s.carry || s.craft || i.gone >= 0) return "Wait until ready"
  const owns = (tool: string) =>
    Object.keys(b)
      .filter((k) => b[k] && (k === tool || k.endsWith("_" + tool)))
      .sort((x, y) => tier(y) - tier(x))[0]
  const tool = k === "resin" ? "axe" : k === "raw_water" ? "cup" : i.id.includes("rocky_forest") ? "pick" : ""
  const held = tool && owns(tool)
  if (tool && !held && !(tool === "cup" && b.bucket)) return "Bring a " + tool
  const patch=yardSite(i)
  const amount = patch?Math.min(stock(s,i),yardMax[k]/20):["wood", "fiber", "stone", "scrap"].includes(k)
    ? 4
    : k === "raw_water"
      ? b.bucket
        ? 4
        : 1
      : 2
  if(!amount)return "Picked clean · More grows every 10 minutes"
  if (!fits(b, k, amount, capacity(s))) return "Store items to free bag space"
  if(patch&&!withdraw(s,i,amount))return "Wait until ready"
  b[k] = (b[k] || 0) + amount
  if(!tool && (k==="wood"||k==="fiber"))record(s,k+"_hand",amount)
  if(tool==="pick")record(s,"mine")
  if(k==="scrap")record(s,"scrap",amount)
  if(i.id.includes("residential_gardens"))record(s,"garden")
  if(k==="stone")record(s,k,amount)
  if(k==="berry")record(s,"berries",amount)
  if(k==="raw_water")record(s,"water",amount)
  p.xp.gathering = (p.xp.gathering || 0) + 1
  const recovery = /cars|kitchens|salvage|grounds/.test(i.id) ? 3 : tool === "pick" ? 5 : 2
  if(!patch){i.gone=s.day;kit(s).depleted[i.id]=s.day+recovery}
  p.cool = Math.ceil((tool === "pick" ? T : 9) / (held ? tier(held) : 1) / (kit(s).wear.hands ? 1.3 : 1))
  if(patch)return "+"+amount+" "+friendly(k)+" · "+stock(s,i)+" left · renews every 10 min"
  return "+" + amount + " " + friendly(k) + " · back day " + (s.day + recovery)
}
