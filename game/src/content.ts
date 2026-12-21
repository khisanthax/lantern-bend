import { streaming } from "./district"
import { furnishings } from "./furniture"
import { z } from "zod"
import balance from "../content/balance.json"
import recipes from "../content/recipes.json"
import map from "../content/world.json"

export const B = balance,
  block = map.blocks[0],
  home = block.lots.find((l) => l.starter)!.center
if (B.revision !== 1 || map.schema !== 1 || block.lots.length !== 8) throw Error("Unknown world content")
function numbers(data: unknown) {
  if (typeof data === "number" && (!Number.isFinite(data) || data < 0)) throw Error("Invalid balance")
  if (data && typeof data === "object") Object.values(data).forEach(numbers)
}
numbers(B)
export const plans = z
  .array(
    z.object({
      id: z.string(),
      station: z.string(),
      inputs: z.record(z.string(), z.int().positive()),
      output: z.string(),
      quantity: z.int().positive(),
      seconds: z.number().positive(),
      skill: z.string(),
      minRank: z.int().nonnegative(),
    }),
  )
  .parse(recipes)
export const T = 20,
  day = B.clock.day * T,
  // Keep the original saved night coordinate range. Older versions can read
  // new saves and both versions interpret the same relative night progress.
  storedNight = 1200 * T,
  cycle = day + storedNight,
  nightTicks = B.clock.night * T,
  nightClockRate = storedNight / nightTicks
export function ticksUntilDawn(time: number) {
  return Math.ceil(Math.max(0, day-time) + (cycle-Math.max(day,time))/nightClockRate)
}
export const pos = (x: number, z: number) => ({ x, z })
export type Point = ReturnType<typeof pos>
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z)
export const spawn = pos(-4, -1.25)
export const rise = 3.2,
  treads = 14,
  run = 4
export const landing = [pos(1.5, 0.75), pos(1.5, -3.5)]
export const flight = (progress: number) =>
  pos(landing[0].x, landing[0].z - progress * (landing[0].z - landing[1].z))
export const socket = pos(-9.5, 3.5)
export const target = pos(-10, 3.5)
export const door = pos(0, 7)
export const approach = pos(-11.5, 3.5)
export const point = streaming
  ? z.object({ x: z.number().min(-2200).max(2200), z: z.number().min(-1600).max(1600) })
  : z.object({ x: z.number().min(-60).max(96), z: z.number().min(-63).max(55) })
export const floor = z.union([z.literal(-1), z.literal(0), z.literal(1), z.literal(2)])
export type Floor = z.infer<typeof floor>
export const item = z.object({
  id: z.string().min(1),
  kind: z.string(),
  x: point.shape.x,
  z: point.shape.z,
  f: floor,
  w: z.number().nonnegative(),
  d: z.number().nonnegative(),
  rot: z.int().min(0).max(3),
  hp: z.int().nonnegative(),
  gone: z.int(),
  on: z.boolean(),
  owner: z.string(),
  charges: z.int().nonnegative(),
})
export type Item = z.infer<typeof item>
export const prop = (
  id: string,
  kind: string,
  f: Floor,
  x: number,
  z: number,
  w = 0,
  d = 0,
  rot = 0,
  hp = 1,
): Item => item.parse({ id, kind, f, x, z, w, d, rot, hp, gone: -1, on: true, owner: "", charges: 0 })
export function initial() {
  const list: Item[] = []
  const up = (id: string, k: string, x: number, z: number, w = 0, d = 0, r = 0, hp = 1) =>
    list.push(prop(id, k, 1, x, z, w, d, r, hp))
  up("bed", "bed", -8.65, -3.35, 1.65, 2.35, 1)
  up("shelf", "bookcase", -8.75, -6.45, 1.6, 0.58, 0, 120)
  up("desk", "desk", -5.75, -6.48, 1.8, 0.85)
  up("robe", "wardrobe", -2.95, -6.32, 1.35, 0.85)
  up("lamp", "lamp", -9.43, -1.68, 0.58, 0.58, 1)
  up("rug", "rug", -5.6, -2.95)
  up("moon", "moon", -5.8, -6.79)
  up("stars", "stars", -9.8, -3.35, 0, 0, 1)
  list.at(-2)!.on = false
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    up(
      "bag" + i,
      "seat",
      -5.55 + 1.24 * Math.sin(a),
      -2.92 + 1.24 * Math.cos(a) + (i === 2 ? 0.14 : 0),
      0.94,
      0.94,
      (i + 2) % 4,
    )
  }
  up("stairs-up", "stairs", 1.5, -1.5, 1.5, 2.9)
  for (const [i, x] of [3.4, 5.7, 8.2].entries()) up("bed" + i, "bed", x, -5.5, 1.55, 2.35)
  up("box", "chest", -7, 5.8, 1.7, 0.8)
  up("sink", "sink", 7, 1, 1.5, 0.8)
  const down = (id: string, k: string, x: number, z: number, w = 0, d = 0, r = 0, hp = 1) =>
    list.push(prop(id, k, 0, x, z, w, d, r, hp))
  down("stairs-down", "stairs", 1.5, -1.5, 1.5, 2.9)
  down("window", "window", -10, 3.5, 0, 0, 1, B.structuresHp.glass)
  down("back", "door", 0, 7, 0, 0, 0, 100)
  down("front", "door", 0, -7, 0, 0, 0, 100)
  down("stove", "stove", -9.18, 0.45, 1.35, 1, 1)
  down("cupboard", "cupboard", -9.25, -1.35, 1.64, 0.85, 1)
  down("bench", "workbench", 4.7, 5.8, 2, 0.9, 2)
  down("table", "table", -5.6, 2, 2.3, 1.3)
  down("sofa", "sofa", -6, -5.2, 3, 1)
  down("bath", "sink", 8, -6, 1.6, 0.8)
  down("gate", "gate", 0, 13)
  down("pine", "tree", -3.5, 10, 0.65, 0.65, 0, 3)
  down("fiber", "fiber", 2, 9.5)
  down("stone", "stone", 4, 11)
  down("berries", "berry", 5.4, 10.3)
  down("stream", "well", -6.6, 11, 1.05, 1.05)
  down("kitchen-chair", "seat", -4.3, 3.4, 0.88, 0.88, 2)
  up("board", "board", -5.55, -2.92, 0.78, 0.78)
  down("coffee", "coffee", -6, -3.48, 2.1, 1)
  down("cabinet", "cabinet", 8.48, 0.585, 1.6, 3.94)
  up("study", "desk", -5.3, 5.8, 2, 0.9, 2)
  up("bathroom", "sink", 8, 5.7, 1.8, 1, 2)
  up("toybox", "chest", -8.8, 4.1, 1.6, 0.8, 1)
  up("locker", "wardrobe", 9.48, -3.66, 1.4, 0.78, 3)
  for (let j = 0; j < 24; j++) down("berries" + j, "berry", -49 + ((j * 19) % 134), 17 + ((j * 7) % 22))
  for (const lot of block.lots) {
    const x = lot.center[0] - home[0],
      z = lot.center[1] - home[1]
    if (!lot.starter) down(lot.lotId, "locked", x, z, 20, 14, lot.frontFaces === "south" ? 0 : 2)
    for (let i = 0; i < 4; i++)
      down(lot.lotId + "t" + i, "tree", x + (i % 2 ? 13 : -14), z + (i < 2 ? 10 : -10), 0.7, 0.7, 0, 3)
  }
  for (let i = 0; i < 80; i++) {
    const x = -51 + ((i * 23) % 141),
      z = 18 + ((i * 13) % 21)
    down("oak" + i, "tree", x, z, 0.7, 0.7, 0, 3)
    if (i % 3 === 0) down("wild" + i, i % 2 ? "fiber" : "stone", x + 1.4, z - 1)
  }
  // Leave an open trail from the rear gate. Never consume combat RNG.
  if (streaming) {
    for (const sign of [-1, 1])
      for (let row = 0; row < 7; row++)
        for (let col = 0; col < 7; col++) {
          const id = (sign === 1 ? "e" : "w") + row + "_" + col
          const x = sign * (4 + col * 6.7 + Math.sin(row * 17 + col) * 1.65)
          const z = 46 + row * 7.4 + Math.cos(col * 5 + row * 11) * 1.84
          down("grove_t" + id, "tree", x, z, 0.7, 0.7, 0, 3)
          if ((row + col) % 2 === 0)
            down(
              "grove_r" + id,
              ["fiber", "berry", "stone"][(row + col * 2 + sign + 1) % 3],
              x - sign * 1.85,
              z + 2.2,
            )
        }
  }
  return list
}
export type Box = Point & { w: number; d: number; terrain?: "region"|"void" }
export const defenseBox=(i:Item):Box=>i.w?bounds(i):i.kind==="window"?{x:i.x,z:i.z,w:.2,d:2}:i.kind==="door"?{x:i.x,z:i.z,w:2,d:.2}:{x:i.x,z:i.z,w:i.rot%2?.25:2,d:i.rot%2?2:.25}
export const bounds = ({ x, z, w, d, rot }: Item): Box => (rot % 2 ? { x, z, w: d, d: w } : { x, z, w, d })
export const near = (a: Point, b: Box, r = 0.4) =>
  !b.terrain && Math.abs(a.x - b.x) < b.w / 2 + r - 0.00001 && Math.abs(a.z - b.z) < b.d / 2 + r - 0.00001
export const walls: Box[][] = [
  [
    [-10, -2.25, 0.2, 9.5],
    [-10, 5.75, 0.2, 2.5],
    [10, 0, 0.2, 14],
    [6, -4.9, 0.2, 4.2],
    [8, -2.8, 4, 0.2],
  ],
  [
    [-10, 0, 0.2, 14],
    [10, 0, 0.2, 14],
    [-2, -4.65, 0.16, 4.7],
    [-2, -0.35, 0.16, 0.7],
    [-6, 0, 8, 0.16],
    [0, -7, 20, 0.2],
    [0, 7, 20, 0.2],
    [3, -2.5, 2, 0.15],
    [8, -2.5, 4, 0.15],
    [-7, 3, 6, 0.16],
    [6, 2, 4, 0.18],
  ],
].map((rows) => rows.map(([x, z, w, d]) => ({ x, z, w, d })))
for (const z of [-7, 7]) for (const x of [-5.5, 5.5]) walls[0].push({ x, z, w: 9, d: 0.2 })
export const label: Record<string, string> = {
  bed: "Sleep",
  desk: "Writing desk",
  bookcase: "Bookcase",
  wardrobe: "Pick a look",
  lamp: "Bedside lamp",
  moon: "Moon lights",
  stars: "Wall stars",
  rug: "Woven rug",
  seat: "Beanbag",
  stairs: "Stairs",
  tree: "Chop tree",
  fiber: "Pick fiber",
  stone: "Gather stone",
  window: "Kitchen window",
  door: "Door",
  gate: "Back gate",
  slow_mat: "Slow mat",
  locked: "Locked home",
  workbench: "Workbench", sewing_table:"Sewing table",forge:"Forge",apothecary_table:"Apothecary table", engineering_table:"Engineering table",
  stove: "Stove",
  cupboard: "Cupboard",
  sofa: "Couch",
  armchair: "Armchair",
  table: "Kitchen table",
  sink: "Wash basin",
  chest: "Storage trunk",
  berry: "Pick berries",
  well: "Fill cup",
  board: "Board game",
  coffee: "Coffee table",
  cabinet: "Sideboard",
  plant:"Plant",planter:"Planter",bathtub:"Bath",toilet:"Toilet",fireplace:"Fireplace",
}
for(const option of furnishings)label[option.kind]=option.name
export const colors = ["#ed805b", "#e6b348", "#477491", "#8a68b7", "#329787", "#f1d9bc", "#b34c69", "#34435c"]
export const hairColors = [
  "#422533",
  "#7b432c",
  "#dc823f",
  "#f4c672",
  "#272539",
  "#d6cccc",
  "#7652a3",
  "#40878a",
]
export const skins = ["#ffe2c2", "#f1b77e", "#d88a59", "#b56c48", "#814631", "#522f2a"]
export const irises=["#2b1620","#aa5414","#23738f","#398050","#8054a1"]
export const lips=["#48232b","#ba4449","#903c61","#934225"]
export const look = z.object({
  face:z.int().min(0).max(2).optional(),
  eyes:z.int().min(0).max(2).optional(),
  iris:z.int().min(0).max(4).optional(),
  brow:z.int().min(0).max(2).optional(),
  browTint:z.int().min(0).max(7).optional(),
  nose:z.int().min(0).max(2).optional(),
  mouth:z.int().min(0).max(2).optional(),
  lip:z.int().min(0).max(3).optional(),
  spots:z.int().min(0).max(1).optional(),
  locks:z.int().min(0).max(5).optional(),
  cut:z.int().min(0).max(5).optional(),
  // Optional overlays preserve the original outfit indices for earlier readers.
  details: z.int().min(0).max(1023).optional(),
  accessory: z.int().min(0).max(4).default(0),
  skin: z.int().min(0).max(5),
  hair: z.int().min(0).max(3),
  dye: z.int().min(0).max(7),
  top: z.int().min(0).max(2),
  shirt: z.int().min(0).max(7),
  bottom: z.int().min(0).max(2),
  pants: z.int().min(0).max(7),
  shoe: z.int().min(0).max(2),
  feet: z.int().min(0).max(7),
})
export type Look = z.infer<typeof look>
export const firstLook: Look = {
  accessory: 1,
  skin: 1,
  hair: 3,
  dye: 1,
  top: 0,
  shirt: 0,
  bottom: 0,
  pants: 2,
  shoe: 0,
  feet: 5,
}
