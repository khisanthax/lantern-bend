import {record,stationCredit} from "./journal"
import {group} from "./population"
import { z } from "zod";
import data from "./workshop.private.json";
import { B, T, dist, type Item } from "./content";
import type { State } from "./sim";
import { insideHouse } from "./house";

const ident = z.string().regex(/^[a-z_]{1,32}$/);
const numbers = z.record(ident, z.int().nonnegative());
const row = z.object({
  id: ident,
  output: ident,
  name: z.string(),
  effect: z.string(),
  station: ident,
  level: z.int().min(0).max(3),
  inputs: numbers,
  quantity: z.int().positive(),
  seconds: z.int().positive(),
  skill: ident,
  minRank: z.int().nonnegative(),
  opens: z.tuple([ident, z.int().min(2).max(3)]).nullable(),
  improves: z.string().nullable(),
  action: z.enum(["craft", "upgrade_station"]),
});
export const catalog = row.array().length(185).parse(data.Recipes).map(recipe =>
  /^(small|medium|large)_pack$/.test(recipe.output)
    ? {...recipe, effect:"Wear this backpack to customize your look. Your bag has unlimited space."}
    : recipe
);
export type Recipe = z.infer<typeof row>;
export const upgrades = catalog.filter((a) => a.opens);
export const stations = new Set(upgrades.map((a) => a.station));
export const storageKinds = ["cabinet","chest","cupboard","crate","large_crate","storage_wall","repair_post"];
export const available = catalog.filter((a) => !a.opens);
export const recipeFor = (k: string) => catalog.find((a) => a.output === k);
export const friendly = (id: string) => id === "sling" ? "slingshot" : id.replaceAll("_", " ");
export const packs: Record<string, number> = {
  small_pack: 16,
  medium_pack: 24,
  large_pack: 32,
};
const links = () => [
  "bat",
  "axe",
  "cup",
  "meal",
  "clean_water",
  "slow_mat",
  "sling",
  "",
  "",
  "",
];
const link = z.union([ident, z.literal("")]);
export const workshop = z
  .object({
    version: z.literal(2),
    minimum: z.int().min(10),
    pack: link,
    quick: link.array().length(10),
    weapon: link,
    wear: z.record(ident, ident),
    buffs: numbers,
    job: z.object({ station: z.string(), output: ident }).optional(),
    depleted: z.record(z.string(), z.int().nonnegative()),
    groups:group.array().max(100).optional(),
    nextBurst: z.int().nonnegative().default(0),
    practiceHp: z.array(z.int().min(0).max(30)).length(3).optional(),
    defenseItems: z.array(z.string()).optional(),
  })
  .passthrough();
export function newKit(minimum = 10): z.infer<typeof workshop> {
  return {
    version: 2,
    minimum,
    pack: "",
    quick: links(),
    weapon: "",
    wear: {},
    buffs: {},
    depleted: {},
    nextBurst: 0,
  };
}
export function kit(s: State) {
  return (s.work ??= newKit(B.player.basePackSlots));
}
export function capacity(s: State) {
  const a = kit(s);
  return Math.max(a.minimum, packs[a.pack] || 0);
}
export function slots(bag: Record<string, number>) {
  return Object.values(bag).reduce(
    (a, n) => a + Math.ceil(n / B.player.stack),
    0,
  );
}
export function fits(
  bag: Record<string, number>,
  key: string,
  amount: number,
  limit: number = B.player.basePackSlots,
) {
  return slots({ ...bag, [key]: (bag[key] || 0) + amount }) <= limit;
}
export function changePack(s: State, id: string) {
  const a = kit(s);
  if (id && (!Object.hasOwn(packs, id) || !s.p.bag[id]))
    return "Find this pack first";
  const next = id === a.pack ? "" : id;
  a.pack = next;
  return next ? friendly(next) + " equipped" : "Backpack removed";
}
export function bind(s: State, index: number, key: string) {
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index > 9 ||
    (key && (!link.safeParse(key).success || Object.hasOwn(Object.prototype,key) || !Object.hasOwn(s.p.bag,key) || !Number.isInteger(s.p.bag[key]) || s.p.bag[key]<=0))
  )
    return "Choose an item in your bag";
  const a = kit(s).quick,
    other = key ? a.indexOf(key) : -1;
  if (other >= 0) a[other] = a[index];
  a[index] = key;
  return key ? friendly(key) + " linked" : "Shortcut cleared";
}
export const level = (i: Item) => 1 + Math.min(2, i.charges);
export function stationFor(s: State, kind: string, id?: string) {
  return s.items
    .filter(
      (i) =>
        i.kind === kind &&
        (id === undefined || i.id === id) &&
        i.on &&
        i.gone < 0 &&
        i.f === s.p.f &&
        i.id !== s.carry && !s.roomCarried?.includes(i.id) &&
        dist(i, s.p) <= 2.45,
    )
    .sort((a, b) => dist(a, s.p) - dist(b, s.p))[0];
}
// Each world already has one shared house stock. Physical containers access that
// same stock on every floor. No other actor's bag is part of this transaction.
export function houseStock(s: State, station?: Item) {
  if (!insideHouse(s, s.p) || station && !insideHouse(s, station)) return undefined;
  return s.items.some(i => storageKinds.includes(i.kind) && i.on && i.hp > 0 &&
    i.gone < 0 && i.id !== s.carry && !s.roomCarried?.includes(i.id) &&
    insideHouse(s, i)) ? s.storage : undefined;
}
export function ingredientCount(s: State, key: string, station?: Item) {
  return (s.p.bag[key] || 0) + (houseStock(s, station)?.[key] || 0);
}
export function resultBag(s: State, r: Recipe) {
  const bag = { ...s.p.bag };
  for (const [k, n] of Object.entries(r.inputs)) bag[k] = Math.max(0, (bag[k] || 0) - n);
  if (!r.opens) bag[r.output] = (bag[r.output] || 0) + r.quantity;
  return bag;
}
export function reason(s: State, r: Recipe, station?: string) {
  if (s.carry || s.p.stair || s.p.dead || s.paused)
    return "Finish your current task first";
  const i = r.station !== "hands" ? stationFor(s, r.station, station) : undefined;
  if (r.station !== "hands") {
    if (!i) return "Walk to the " + friendly(r.station) + " first";
    if (r.opens ? level(i) !== r.level : level(i) < r.level)
      return "Needs " + friendly(r.station) + " level " + r.level;
  }
  const xp = B.skills.cumulativeXp[r.minRank];
  if ((s.p.xp[r.skill] || 0) < xp)
    return (
      friendly(r.skill) +
      " rank " +
      r.minRank +
      " · earn " +
      (xp - (s.p.xp[r.skill] || 0)) +
      " XP"
    );
  const stock=houseStock(s,i);
  const count=(k:string)=>(s.p.bag[k]||0)+(stock?.[k]||0);
  const need = Object.entries(r.inputs).filter(([k,n]) => count(k) < n);
  if (need.length)
    return (
      "Missing " +
      need.map(([k, n]) => n - count(k) + " " + friendly(k)).join(", ")
    );
  return "";
}
export function startOrder(
  s: State,
  id: string,
  station?: string,
  upgrade = false,
) {
  const r = recipeFor(id);
  if (!r || s.craft || !!r.opens !== upgrade || (upgrade && !station))
    return "Finish one thing at a time";
  const blocked = reason(s, r, station);
  if (blocked) return blocked;
  kit(s).job = {
    station: stationFor(s, r.station, station)?.id ?? "",
    output: id,
  };
  s.order = id;
  s.craft = r.seconds * T;
  return "Making " + r.name + "…";
}
export function settle(s: State, cancel = false) {
  const a = kit(s),
    job = a.job,
    r = recipeFor(s.order);
  if (!r || (!job && !s.craft)) return "No active order";
  delete a.job;
  s.craft = 0;
  s.order = "slow_mat";
  // Original saves escrowed their inputs. New orders spend once at completion.
  if (!job) {
    const delta = cancel ? r.inputs : { [r.output]: r.quantity };
    for (const [k, n] of Object.entries(delta))
      s.p.bag[k] = (s.p.bag[k] || 0) + n;
  } else if (!cancel) {
    const blocked = reason(s, r, job.station);
    if (blocked || job.output !== r.output) return blocked || "Order changed";
    const target = r.opens ? stationFor(s, r.station, job.station) : undefined;
    if (r.opens && !target) return "Station moved";
    const stock = houseStock(s, stationFor(s, r.station, job.station));
    // Revalidation above and all deductions execute synchronously in the room.
    for (const [k, n] of Object.entries(r.inputs)) {
      const fromBag = Math.min(s.p.bag[k] || 0, n);
      if (stock && n > fromBag) stock[k] -= n - fromBag;
    }
    Object.assign(s.p.bag, resultBag(s, r));
    if (target) target.charges = r.level;
  }
  if (cancel) return "Supplies returned";
  s.p.xp[r.skill] = (s.p.xp[r.skill] || 0) + B.skills.recipeXp;
  if (r.station === "hands") record(s,"hand")
  else if(!r.opens)stationCredit(s,r.station)
  if (r.opens&&r.station==="workbench")record(s,"rack")
  if(r.output==="sewing_table")record(s,"sewing")
  if(r.output==="slow_mat")record(s,"mat")
  if(r.output==="bat")record(s,"spare_bat")
  if(r.output==="pick"||r.output==="nails")record(s,r.output)
  if (r.output === "clean_water") record(s,"boil")
  if (r.output === "meal") record(s,"cook")
  if (["bat","wood_sword","sling","axe"].includes(r.output)) record(s,"weapon")
  if (["slow_mat","spike_board","spike_strip","snare_mat","dart_trap"].includes(r.output)) record(s,"trap_craft")
  return r.output === "slow_mat"
    ? "Mat ready! Place it by the kitchen window"
    : r.name + " ready!";
}
