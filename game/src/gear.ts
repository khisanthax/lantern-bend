import { B, near, bounds, type Item, dist, T } from "./content"
import type { State } from "./sim"
import { kit, recipeFor, changePack, packs, friendly, stations } from "./workshop"
export function occupied(s: State, i: Item) {
  return (
    !i.hp &&
    [s.p, ...s.units].some((q) =>
      near(
        q,
        i.w ? bounds(i) : { x: i.x, z: i.z, w: i.id === "window" ? 0.2 : 2, d: i.id === "window" ? 2 : 0.2 },
      ),
    )
  )
}
export const weapon = (k: string) =>
  /^(bat|axe|pick|bucket|sling|spear|greatsword|crossbow)$|_(sword|bat|axe|pick|mace|spear|crossbow|maul)$/.test(
    k,
  )
export const tier = (k: string) =>
  k.startsWith("steel_") || k.startsWith("heavy_") || k === "greatsword"
    ? 4
    : k.startsWith("iron_")
      ? 3
      : /^(metal_|scrap_|reinforced_|studded_)/.test(k)
        ? 2
        : 1
export function gearSlot(id: string) {
  for (const [slot, pattern] of Object.entries({
    arms: /shield$/,
    body: /vest$|coat$/,
    feet: /shoes$|boots$/,
    legs: /pants$/,
    head: /hood$|cap$|^hat$/,
    hands: /gloves$/,
    belt: /^tool_belt$/,
    neck: /^scarf$/,
    strap: /^rescue_sling$/,
  }))
    if (pattern.test(id)) return slot
  return ""
}
export function deployable(id: string) {
  const r = recipeFor(id)
  return (
    !!r &&
    !r.opens &&
    (stations.has(id) ||
      r.station === "engineering_table" ||
      [
        "chair",
        "table",
        "armchair",
        "long_table",
        "bookcase",
        "cupboard",
        "crate",
        "large_crate",
        "storage_wall",
        "lamp",
        "reading_lamp",
        "candle",
        "bouquet",
        "pennant",
        "cushion",
        "curtains",
        "blackout_drapes",
        "blanket",
        "thick_quilt",
        "noise_maker",
        "spike_board",
        "bars",
        "bumper",
        "water_filter",
        "spring_pad",
        "frost_pad",
        "steel_bars",
        "folding_ladder",
        "iron_door",
        "iron_grille",
        "steel_gate",
      ].includes(id))
  )
}
export function active(s: State, k: string) {
  return (kit(s).buffs[k] || 0) > s.tick
}
export function protection(s: State) {
  const worn = Object.values(kit(s).wear)
  const shield = [
    "",
    "wood_shield",
    "reinforced_shield",
    "banded_shield",
    "iron_shield",
    "steel_shield",
  ].indexOf(kit(s).wear.arms)
  const armor: Record<string, number> = {
    cloth_vest: 1,
    quilted_vest: 2,
    hide_vest: 3,
    armored_vest: 4,
    cloth_pants: 1,
    hide_pants: 2,
    reinforced_pants: 3,
    padded_cap: 1,
    guard_hood: 2,
    guard_gloves: 1,
  }
  const points = worn.reduce((n, k) => n + (armor[k] || 0), 0)
  return Math.min(5, Math.max(0, shield) + points + (active(s, "guard") ? kit(s).buffs.guard_power || 2 : 0))
}
export const extraHealth = (s: State) => (active(s, "hearty") ? kit(s).buffs.hearty_hp || 0 : 0)
export function takeHit(s: State) {
  const a = kit(s),
    bonus = extraHealth(s)
  const loss = 6 - protection(s)
  if (bonus) a.buffs.hearty_hp = Math.max(0, bonus - loss)
  s.p.hp = Math.max(0, s.p.hp - Math.max(0, loss - bonus))
  return loss
}
export function useGear(s: State, id: string) {
  const p = s.p,
    a = kit(s),
    r = recipeFor(id)
  if (id === "raw_water" && p.bag.raw_water) {
    if (p.water >= 100) return "Already hydrated"
    p.bag.raw_water--
    p.water = Math.min(100, p.water + 25)
    if (!active(s, "raw_window")) {
      a.buffs.raw_count = 0
      a.buffs.raw_window = s.tick + B.player.rawWindow * T
    }
    if (++a.buffs.raw_count >= B.player.rawDrinksForDebuff) {
      a.buffs.upset = s.tick + B.player.upsetDuration * T
      a.buffs.raw_count = 0
      return "Upset stomach · slower recovery · try antidote"
    }
    return "Raw water · boil next time to avoid an upset stomach"
  }
  if (!r || !p.bag[id]) return "Check your bag"
  if (Object.hasOwn(packs, id)) return changePack(s, id)
  if (weapon(id)) {
    a.weapon = id
    if (a.wear.belt) p.cool = Math.min(p.cool, 5)
    p.held = id.endsWith("axe") ? "axe" : id === "bucket" ? "cup" : "bat"
    return r.name + " equipped"
  }
  const slot = gearSlot(id)
  if (slot) {
    if (a.wear[slot] === id) {
      delete a.wear[slot]
      return r.name + " removed"
    }
    a.wear[slot] = id
    return r.name + " equipped"
  }
  const boost = (key: string, n: number) => (a.buffs[key] = s.tick + n * T)
  if (r.station === "stove") {
    p.food = Math.min(100, p.food + (/tea|water/.test(id) ? 0 : 20 + r.level * 12))
    if (/tea|soup|stew|broth|water|fruit/.test(id)) p.water = Math.min(100, p.water + 40)
    if (/tea/.test(id)) boost("energy", 30 * r.level)
    if (/porridge|toast|stew|night_snack/.test(id)) boost("full", 60 * r.level)
    if (id === "energy_bar") boost("endurance", 90)
    if (id === "medicinal_broth") boost("regen", 60)
    if (id === "hearty_stew") {
      boost("hearty", 60)
      a.buffs.hearty_hp = 15
    }
  } else if (id === "repair_kit" || id === "mallet") {
    const fixture = s.items.find(
      (i) =>
        i.f === p.f &&
        dist(i, p) < 3 &&
        ["door", "window", "bookcase"].includes(i.kind) &&
        i.hp < ({ door: 100, window: 60, bookcase: 120 } as Record<string, number>)[i.kind],
    )
    if (!fixture) return "Stand by a damaged door, window or shelf"
    if (occupied(s, fixture)) return "Wait for the opening to clear"
    if (id === "mallet") {
      if (!p.bag.wood) return "Bring wood for repairs"
      p.bag.wood--
    }
    fixture.hp = fixture.kind === "door" ? 100 : fixture.kind === "window" ? 60 : 120
    fixture.on = true
    fixture.gone = -1
  } else if (id === "bandage" || r.station === "apothecary_table") {
    if (/bandage|salve|kit/.test(id)) {
      if (active(s, "recovery")) return "Wait for recovery"
      p.hp = Math.min(100, p.hp + (id === "bandage" ? 12 : 25 * r.level))
      if (id === "trauma_kit") boost("recovery", 30)
    } else if (/energy|stamina|endurance/.test(id)) {
      p.energy = Math.min(100, p.energy + 30 * r.level)
      if (id === "endurance_elixir") boost("endurance", 120)
    } else if (/herbal_paste|resistance|guard/.test(id)) {
      boost("guard", 25 * r.level)
      a.buffs.guard_power = r.level
    } else if (/scent|mist|repellent/.test(id)) boost("hidden", 20 * r.level)
    else if (id === "antidote") {
      if (!active(s, "upset")) return "Save this for an upset stomach"
      delete a.buffs.upset
    } else boost(id, 45 * r.level)
  } else return "Ingredient · check Craft"
  if (id !== "mallet") p.bag[id]--
  return r.name + " used"
}
