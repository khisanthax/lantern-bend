import {maximum,openableDefense} from "./defense"
import { dist, T, type Item, pos, near, defenseBox } from "./content"
import type { Game, State, Enemy } from "./sim"
import { valid, clear, obstacles } from "./nav"
import { slots, capacity, recipeFor, kit, friendly } from "./workshop"

export function device(k: string) {
  return (
    recipeFor(k)?.station === "engineering_table" ||
    ["noise_maker", "spike_board", "bumper", "spring_pad", "frost_pad"].includes(k)
  )
}
export const storageKinds = [
  "cabinet",
  "chest",
  "cupboard",
  "crate",
  "large_crate",
  "storage_wall",
  "repair_post",
]
export const barriers = [
  "iron_grille",
  "bars",
  "steel_bars",
  "iron_door",
  "steel_gate",
  "shutter",
  "armored_shutter",
  "curtains",
  "blackout_drapes",
]
export const placed = (s: State, i: Item) => i.on && (i.f===0||i.f===-1) && i.gone < 0 && i.id !== s.carry && !s.roomCarried?.includes(i.id)
export const protectionFor = (s: State, target: Item) =>
  s.items.find(
    (i) =>
      placed(s,i)&&i.f===target.f&&
      i.hp>0 &&
      barriers.includes(i.kind) &&
      !/curtains|drapes/.test(i.kind) &&
      dist(i, target) <= 3 &&
      /door|gate/.test(i.kind) === (target.kind === "door") &&
      !kit(s).depleted[i.id],
  )
export function activate(g: Game, i: Item) {
  const s = g.s,
    k = i.kind
  if (storageKinds.includes(k)) return g.note("", "storage")
  if (openableDefense(k)) {
    const a = kit(s).depleted
    if(a[i.id]&&[s.p,...(s.roomPlayers||[]).filter(p=>p.f===i.f&&!p.dead),...s.units.filter(u=>(u.f??0)===i.f&&!u.stair)].some(actor=>near(actor,defenseBox(i))))return g.note("Wait until the opening is clear")
    a[i.id] = a[i.id] ? 0 : 1
    return g.note(a[i.id] ? "Defense open" : "Defense closed")
  }
  if (k === "reading_lamp") {
    i.charges = (i.charges + 1) % 3
    return g.note(["Reading light", "Bright light", "Dim light"][i.charges])
  }
  if (k === "water_filter") {
    if (!s.p.bag.raw_water) return g.note("Bring raw water")
    if (
      slots({ ...s.p.bag, raw_water: s.p.bag.raw_water - 1, clean_water: (s.p.bag.clean_water || 0) + 1 }) >
      capacity(s)
    )
      return g.note("Keep space for filtered water")
    s.p.bag.raw_water--
    s.p.bag.clean_water = (s.p.bag.clean_water || 0) + 1
    return g.note("Filtered water +1")
  }
  if (k === "remote_switch") return trigger(g, i)
  if (device(k)) {
    if (!i.charges && s.p.bag.scrap) {
      s.p.bag.scrap--
      i.charges = 10
    }
    return g.note(i.charges ? friendly(k) + " · " + i.charges + " uses" : "Refill with scrap")
  }
  g.command({ type: "carry", id: i.id })
}
function trigger(g: Game, i: Item) {
  const s = g.s
  const next = s.items
    .filter(
      (x) => placed(s,x)&&x.f===i.f&&x.charges && device(x.kind) && !x.kind.includes("switch") && dist(i, x) < 9,
    )
    .sort((a, b) => dist(a, i) - dist(b, i))[0]
  if (!next) return g.note("Place a charged device within 9 m")
  fire(g, next, true)
}
function fire(g: Game, i: Item, manual = false) {
  const s = g.s,
    k = i.kind,
    l = recipeFor(k)?.level || 1
  if (!i.charges) return
  const cooldown = kit(s).depleted
  if (cooldown[i.id] > s.tick) return
  const alarm = /alarm|bell/.test(k),
    ranged = /dart|launcher|turret/.test(k),
    lure = /decoy|lure|noise/.test(k)
  const targets = s.units.filter((u) => {
    if((u.f??0)!==i.f||u.stair)return false
    const d = dist(u, i)
    if (ranged) {
      const dot =
        (u.x - i.x) * Math.sin((i.rot * Math.PI) / 2) + (u.z - i.z) * Math.cos((i.rot * Math.PI) / 2)
      return (
        d <= 5 + l * 2 &&
        dot > d * (k === "bolt_turret" ? 0.35 : 0.82) &&
        clear(i,u,obstacles(s,i.f,true),.03)
      )
    }
    return d < (alarm ? 3 + l * 2 : k === "spike_strip" ? 2.2 : 1 + l * 0.45)
  })
  if (k === "repair_drone") {
    const part = s.items.find(
      (x) =>
        placed(s,x)&&x.f===i.f&&
        dist(i,x) < 5 &&
        x.hp > 0 &&
        ((x.kind === "door" && x.hp < maximum(x.kind)) || (x.kind === "window" && x.hp < 60)),
    )
    if (!part || !s.storage.wood) return
    s.storage.wood--
    part.hp = Math.min(maximum(part.kind), part.hp + 20)
    g.note("Repaired " + part.kind)
  } else if (lure) {
    g.sound(9 + 5 * l, i, true)
  } else if (!targets.length) return
  else if (alarm) g.note("Walkers · " + (targets[0].x < i.x ? "west" : "east") + " · " + targets.length)
  else if (k === "pressure_switch") trigger(g, i)
  else {
    for (const u of targets.slice(0, /snare_mat|net|field|repulsor|crusher|spike_strip/.test(k) ? 6 : 1)) {
      if (k === "snare_mat") u.slow = 180
      else if (/snare|clamp|net/.test(k)) {
        u.immobilized = s.tick + 30 * l
        u.slow = 60 * l
        u.hitAt = 0
      } else if (/mat|ice|frost/.test(k)) {
        u.slow = 100 + 40 * l
        if (k === "frost_pad" || k === "ice_field") {
          if (k === "frost_pad") {
            const d = dist(i, u),
              angle = d ? Math.atan2(u.x - i.x, u.z - i.z) : (i.rot * Math.PI) / 2
            const q = pos(u.x + Math.sin(angle) * 4, u.z + Math.cos(angle) * 4),
              boxes = obstacles(s,i.f,true)
            if (valid(i.f,q,boxes) && clear(u, q, boxes)) {
              u.path = [q]
              u.pushed = s.tick + 2 * T
            }
          }
          u.immobilized = Math.max(s.tick, u.pushed || 0) + 3 * T
          for(const p of g.participants())if(p.f===i.f&&dist(i,p)<1.5)g.withPlayer(p.id,()=>{kit(s).buffs.chilled=s.tick+3*T})
        }
      } else if (/plate|bumper|repulsor|spring_pad/.test(k)) {
        const boxes = obstacles(s,i.f,true),
          d = dist(i, u) || 1
        const q = pos(u.x + ((u.x - i.x) / d) * (1 + l), u.z + ((u.z - i.z) / d) * (1 + l))
        if (valid(i.f,q,boxes) && clear(u, q, boxes)) {
          u.path = [q]
          u.pushed = s.tick + 2 * T
        }
        if (k === "bumper") g.damage(u, 12, g.deviceOwner(i.id))
        u.hitAt = s.tick + T
      } else g.damage(u, 4 + l * 4, g.deviceOwner(i.id))
    }
  }
  i.charges--
  cooldown[i.id] = s.tick + (lure ? 6 : alarm ? 4 : 1) * T
}
export function runDevices(g: Game) {
  const s = g.s
  if (s.tick % 5) return
  for (const i of s.items) {
    if (!i.charges || !placed(s, i) || !device(i.kind) || /shutter|remote|beacon|post/.test(i.kind)) continue
    fire(g, i)
  }
}
