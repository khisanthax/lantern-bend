import "@fontsource/nunito/latin-800.css"
import "@fontsource/nunito/latin-900.css"
import "@fontsource/fraunces/latin-700.css"
import "./style.css"
import "./family.css"
import { movement, controls, initialYaw, initialPitch } from "./controls"
import { restriction, canReachGlass } from "./sim"
import { Soundtrack } from "./audio"
import { dispatch, localSession } from "./session"
import { available, friendly, slots, recipeFor } from "./kitchen"
import {
  createElement,
  Apple,
  Flame,
  Cherry,
  Droplet,
  TreePine,
  Mountain,
  Footprints as Walk,
  Music2,
  Volume2,
  CookingPot,
  Package,
  Box,
  Flower2,
  GlassWater,
  Shield,
  Shirt,
  Armchair,
  Backpack,
  Axe,
  Hammer,
  Swords,
  Sun,
  Moon,
  Menu,
  Map as MapIcon,
  Plus,
  Minus,
  X,
  Heart,
  Zap,
  ChevronRight,
  House,
  Palette,
  RotateCw,
  Lamp,
  Coins,
  Save,
  Play,
  Footprints,
  Star,
  Undo2,
} from "lucide"
import { Game, fresh, get, range, apply, validate, home, type Slot, type Action, type State } from "./sim"
import { day, cycle, T, dist, label, colors, hairColors, skins, pos, type Point, type Look } from "./content"
import { FrameReadout } from "./quality"
import { View, gameplaySpan, modes } from "./view"
import { importPreview, store } from "./store"
import { guardPlayer, player, prefix } from "./player"
const $ = (id: string) => document.querySelector<HTMLElement>(id)!
const hud = $("#hud"),
  aside = $("aside"),
  canvas = document.querySelector("canvas")!,
  toast = $("#toast")
const icons = {
  Apple,
  Flame,
  Cherry,
  Droplet,
  TreePine,
  Mountain,
  Walk,
  Music2,
  Volume2,
  CookingPot,
  Package,
  Box,
  Flower2,
  GlassWater,
  Shield,
  Shirt,
  Armchair,
  Backpack,
  Axe,
  Hammer,
  Swords,
  Sun,
  Moon,
  Menu,
  Map: MapIcon,
  Plus,
  Minus,
  X,
  Heart,
  Zap,
  ChevronRight,
  House,
  Palette,
  RotateCw,
  Lamp,
  Coins,
  Save,
  Play,
  Footprints,
  Star,
  Undo2,
}
type Icon = keyof typeof icons
const iconMarkup: Partial<Record<Icon, string>> = {}
const ico = (i: Icon) => (iconMarkup[i] ??= createElement(icons[i]).outerHTML)
const labels = $("#labels")
let previousLabels = ""
const meter = new FrameReadout()
const readout = document.createElement("span")
readout.id = "frame-rate"
readout.hidden = true
document.body.append(readout)
const btn = (id: string, name: string, icon?: Icon, css = "") =>
  '<button class="' + css + '" data-do="' + id + '">' + (icon ? ico(icon) : "") + name + "</button>"
const square = (id: string, name: string, i: Icon) =>
  '<button title="' + name + '" aria-label="' + name + '" data-do="' + id + '">' + ico(i) + "</button>"
const clock = (ticks: number) => {
  const n = Math.ceil(ticks / T)
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0")
}
const say = (msg: string) => {
  if (!toast.hidden && toast.classList.contains("reason") && /^(Knock|Ouch)/.test(msg)) return
  toast.classList.toggle("reason", msg.includes("\n") || msg.startsWith("GO INSIDE"))
  toast.textContent = msg
  toast.hidden = false
  clearTimeout(timeout)
  timeout = window.setTimeout(() => (toast.hidden = true), 3200)
}
let timeout = 0,
  panel = "",
  overview: number | null = null,
  zoomBefore = gameplaySpan,
  style = localStorage.lbStyle,
  tips = localStorage.lbTips !== "0",
  running = false,
  recovery = false,
  saving = "Local",
  elapsed = 0,
  lastSave = 0,
  rot = 0,
  ghost: Point | null = null
toast.hidden = true
let slot: Slot = localStorage[prefix + "lbSlot"] === "practice" ? "practice" : "normal"
let s: State = fresh(slot)
try {
  if (player) await importPreview()
  s = (await store.load(slot)) || s
} catch {
  recovery = true
}
let practiceExists = slot === "practice" || !!(await store.load("practice").catch(() => true))
const practiceName = () => (practiceExists ? "Resume Night 3" : "Try Night 3")
const g = new Game(s)
let port = localSession(g)
const sound = new Soundtrack()
document.addEventListener("pointerdown", () => sound.unlock())
document.addEventListener("pointerup", () => sound.unlock())
document.addEventListener("touchend", () => sound.unlock(), { passive: true })
document.addEventListener("keydown", () => sound.unlock())
const view = (() => {
  try {
    return new View(canvas, s, style === "Blocky" ? style : "Storybook")
  } catch (error) {
    aside.hidden = false
    aside.innerHTML =
      "<h1>Lantern Bend</h1><p>This browser couldn't start the 3D view. Try closing other tabs and reloading, or open this address in a browser with WebGL 2 enabled. Your saves are untouched.</p><button>Try again</button>"
    aside.querySelector("button")!.onclick = () => location.reload()
    throw error
  }
})()
view.reduced = localStorage.lbReduced === "1" || matchMedia("(prefers-reduced-motion: reduce)").matches
view.mode = Math.max(0, modes.indexOf(localStorage[prefix + "quality"]))
view.resize()
view.daylight = localStorage[prefix + "daylight"] === "1"
const keys = new Set<string>()
function cmd(action: Action) {
  dispatch(port, g, action)
  events()
}
function followPlayer() {
  if (overview !== null) view.zoom = overview
  overview = null
  view.focus = null
}
function use(id?: string) {
  if (!id) return say("Try again after the plants grow back")
  followPlayer()
  if (get(s, id)?.kind === "tree" && s.p.bag.axe && s.p.held !== "axe") cmd({ type: "hold", tool: "axe" })
  if (id === "stream" && s.p.bag.cup) cmd({ type: "hold", tool: "cup" })
  view.focus = null
  cmd({ type: "use", id })
}
function events() {
  for (const ev of g.events.splice(0)) {
    if (ev.text) {
      say(ev.text)
      sound.effect(ev.text)
      if (
        ev.text.startsWith("Upstairs") ||
        ev.text.startsWith("Downstairs") ||
        ev.text.startsWith("Kitchen ·")
      )
        ghost = null
    }
    if (ev.panel) open(ev.panel)
  }
}
async function save() {
  if (recovery) return
  try {
    saving = "Saving"
    await store.save(s)
    saving = "Saved"
    lastSave = performance.now()
    return true
  } catch {
    saving = "Save failed"
    say("Can't save here · Export from Menu")
  }
}
async function switchWorld(to: Slot, reset = false) {
  if (
    reset &&
    (slot !== "practice" ||
      to !== "practice" ||
      !confirm("Restart Night 3? Only practice will start over. Your Personal World stays safe."))
  )
    return
  if (!(await save())) return
  if (to === "practice") practiceExists = true
  try {
    const loaded = reset ? undefined : await store.load(to)
    slot = to
    localStorage[prefix + "lbSlot"] = slot
    s = g.s = loaded || fresh(to)
    port = localSession(g)
    recovery = false
    running = false
    acc = 0
    keys.clear()
    view.focus = null
    overview = null
    view.zoom = gameplaySpan
    view.init = true
    ghost = null
    close(false)
    if (s.paused) open("room")
    say(
      slot === "practice"
        ? loaded
          ? "Night 3 practice · Welcome back"
          : "Practice only · Bring the shelf downstairs"
        : "Day " + s.day + " · Welcome home",
    )
    if (!loaded) await save()
  } catch {
    slot = to
    recovery = true
    open("recovery")
  }
}
function close(resume = true) {
  if (panel === "look") {
    view.preview = null
    view.focus = null
    view.zoom = zoomBefore
  }
  panel = ""
  aside.hidden = true
  if (s.paused && resume) cmd({ type: "resume" })
}
const fields: Record<string, string[]> = {
  accessory: ["None", "Berry bow", "Explorer cap", "Bear ears", "Flower crown"],
  hair: ["Fringe", "Curls", "Long", "Buns"],
  top: ["Cozy knit", "Star sweater", "Stripes"],
  bottom: ["Jeans", "Shorts", "Skirt"],
  shoe: ["Trainers", "Boots", "Sparkles"],
}
function open(name: string) {
  if (recovery) name = "recovery"
  if (panel === "look" && name !== "look") close(false)
  if (name === "look" || name === "room") followPlayer()
  if (name === "look" || name === "room") {
    const why = restriction(s, name === "look")
    if (!s.paused && why) return say(why)
    if (!s.paused) cmd({ type: "pause" })
    if (!s.paused) return
    if (name === "look" && panel !== "look") {
      zoomBefore = view.zoom
      view.zoom = innerWidth < 620 ? 5.5 : 4.55
      view.preview = { ...s.p.look }
      view.turn = 0
      const p = get(s, s.p.seat) || s.p,
        d = Math.min(1.34, (1.12 * 750) / innerHeight)
      view.focus = innerWidth < 620 ? pos(p.x + 1.57, p.z + 1.57) : pos(p.x + d, p.z - d)
    }
  }
  if (name !== panel) aside.scrollTop = 0
  pad.reset()
  panel = name
  aside.hidden = false
  keys.clear()
  renderPanel()
}
const iconFor: Record<string, Icon> = {
  bat: "Swords",
  axe: "Axe",
  meal: "Apple",
  berry: "Cherry",
  stone: "Mountain",
  wood: "TreePine",
  fiber: "Flower2",
  cup: "GlassWater",
  clean_water: "Droplet",
  raw_water: "GlassWater",
  slow_mat: "Shield",
  chair: "Armchair",
}
function renderPanel() {
  const p = s.p,
    l = view.preview || p.look
  const choices = (field: keyof Look, title: string) =>
    '<div class="choice">' +
    title +
    btn("cycle-" + field, fields[field][l[field] ?? 0], "ChevronRight") +
    "</div>"
  const swatches = (field: keyof Look, cs: string[]) =>
    '<div class="swatches">' +
    cs
      .map(
        (c, j) =>
          '<button aria-label="' +
          field +
          " color " +
          (j + 1) +
          '" data-do="set-' +
          field +
          "-" +
          j +
          '" style="--c:' +
          c +
          '" class="' +
          (j === l[field] ? "chosen" : "") +
          '"></button>',
      )
      .join("") +
    "</div>"
  const heading = (title: string) =>
    "<header><h1>" + title + "</h1>" + square("close", "Close", "X") + "</header>"
  let html = ""
  if (panel === "menu")
    html =
      heading("Lantern Bend") +
      "<p>On this device · " +
      (slot === "practice" ? "Night 3 practice" : "Personal World") +
      "</p>" +
      btn("close", "Continue Playing", "Play", "primary") +
      "<p>Try Night 3 is a separate practice world for the zombie attack. Your Personal World stays safe.</p>" +
      (slot === "normal"
        ? btn("practice", practiceName(), "Moon")
        : btn("retry", "Restart Night 3") + btn("return", "Return to Personal World", "House")) +
      btn("quality", "Graphics · " + modes[view.mode], "Palette") +
      btn("light", "Daylight Mode · " + (view.daylight ? "On" : "Off"), "Sun") +
      "<p>Brighter nights only. Zombie attacks still happen on schedule.</p>" +
      (player ? btn("account", "Player account", "House") : "") +
      btn("save", "Save now", "Save") +
      btn("backup", "Recover previous save", "Undo2") +
      btn("export", "Export this world") +
      btn("import", "Import saved world") +
      btn("swap", "Art · " + view.style, "Palette") +
      btn("quiet", "Sounds · " + (sound.silent ? "Off" : "On"), "Volume2") +
      btn("music", "Music · " + (sound.playing ? "On" : "Off"), "Music2") +
      btn("tips", "Helpful hints · " + (tips ? "On" : "Off"), "Star") +
      btn("fps", "Frame rate · " + (readout.hidden ? "Off" : "On")) +
      btn("reduced", "Reduced motion · " + (view.reduced ? "On" : "Off")) +
      "<p>Use the stick to move, drag to look and pinch to zoom. Tap objects to interact. WASD or arrows to walk, Shift to run, E to interact, Space to swing. R rotates furniture. Esc cancels.</p>"
  if (panel === "recovery")
    html =
      "<h1>Save needs attention</h1><p>Your current save is untouched. Restore an earlier revision or import a local backup.</p>" +
      btn("backup", "Previous save") +
      btn("import", "Import") +
      (player ? btn("account", "Player account", "House") : "")
  if (panel === "look")
    html =
      heading("Wardrobe") +
      "<p>Time paused · Free starter looks</p><strong>Skin tone</strong>" +
      swatches("skin", skins) +
      choices("hair", "Hair") +
      swatches("dye", hairColors) +
      choices("accessory", "Extra") +
      choices("top", "Top") +
      swatches("shirt", colors) +
      choices("bottom", "Bottom") +
      swatches("pants", colors) +
      choices("shoe", "Shoes") +
      swatches("feet", colors) +
      "<strong>Mix &amp; match</strong><div class='extras'>" +
      [
        "Plaid jacket",
        "Cuffed shorts",
        "Rain boots",
        "Twin braids",
        "Round glasses",
        "Mint scarf",
        "Pine sweater",
        "Sunset tee",
        "Cargo pants",
        "Silver high-tops",
      ]
        .map((name, j) => btn("detail-" + j, name, undefined, (l.details ?? 0) & (1 << j) ? "primary" : ""))
        .join("") +
      "</div>" +
      "<footer>" +
      square("turn", "Turn preview", "RotateCw") +
      btn("wear", "Wear it", "Star", "primary") +
      "</footer>"
  if (panel === "room")
    html =
      heading("My room") +
      "<p>Time paused · Makeover time</p>" +
      ["moon", "stars", "lamp", "rug"]
        .map((id) =>
          btn(
            "toggle-" + id,
            (get(s, id).on ? "Hide " : "Add ") + label[id],
            id === "moon" ? "Moon" : id === "lamp" ? "Lamp" : "Star",
          ),
        )
        .join("") +
      btn("move", "Move a piece", "Armchair") +
      btn("undo", "Undo last edit", "Undo2") +
      btn("close", "Done", "Play", "primary")
  if (panel === "move")
    html =
      heading("Move a piece") +
      s.items
        .filter(
          (i) =>
            ["seat", "lamp", "rug", "bookcase", "chest", "desk", "table", "sofa", "board", "coffee"].includes(
              i.kind,
            ) &&
            i.f === p.f &&
            i.on,
        )
        .map((i) =>
          btn(
            "move-" + i.id,
            i.id.startsWith("bag")
              ? ["Plum beanbag", "Honey beanbag", "Blue beanbag", "Rose beanbag"][Number(i.id.at(-1))]
              : i.kind === "seat"
                ? "Cushion"
                : label[i.kind],
            "Armchair",
          ),
        )
        .join("")
  if (panel === "bag")
    html =
      heading("Backpack") +
      "<p>Bat for walkers · Axe for trees or walkers · Cup for water. Tap a tool below Attack to equip it.</p>" +
      "<p>" +
      slots(p.bag) +
      " / 16 pockets · Food " +
      Math.ceil(p.food) +
      " · Water " +
      Math.ceil(p.water) +
      '</p><div class="grid">' +
      Object.entries(p.bag)
        .filter(([, n]) => n)
        .map(
          ([id, n]) =>
            "<span>" + ico(iconFor[id] || "Package") + " " + friendly(id) + " <b>" + n + "</b></span>",
        )
        .join("") +
      "</div>" +
      btn("eat", "Eat a meal · " + p.bag.meal, "Apple") +
      btn("drink", "Drink water · " + p.bag.clean_water, "Droplet") +
      btn("craftMenu", "Make something", "Hammer") +
      btn("repair", "Repair nearby · 1 wood", "Hammer") +
      ["table", "chair"]
        .filter((k) => p.bag[k])
        .map((k) => btn("furnish-" + k, "Place " + k, "Armchair"))
        .join("")
  if (panel === "storage") {
    const stock = (items: Record<string, number>, way: string) =>
      '<div class="stock">' +
      Object.entries(items)
        .filter(([, n]) => n)
        .map(([k, n]) => btn(way + "-" + k, friendly(k) + " · " + n, iconFor[k] || "Package"))
        .join("") +
      "</div>"
    html =
      heading("Home storage") +
      "<p>Tap an item to take one.</p>" +
      stock(s.storage, "take") +
      "<p>Tap below to put one away.</p>" +
      stock(p.bag, "store") +
      btn("close", "Done", "Play", "primary")
  }
  if (panel === "stove" || panel === "workbench" || panel === "craft") {
    const station = panel === "craft" ? "hands" : panel
    const recipes = available
      .filter((r) => r.station === station)
      .map((r) => {
        const needs = Object.entries(r.inputs)
          .map(([k, n]) => friendly(k) + " " + (p.bag[k] || 0) + "/" + n)
          .join(" · ")
        const ready = Object.entries(r.inputs).every(([k, n]) => (p.bag[k] || 0) >= n)
        return btn(
          r.output === "slow_mat" ? "craft" : "make-" + r.output,
          "<span>" + friendly(r.output) + " · " + r.seconds + "s<small>" + needs + "</small></span>",
          iconFor[r.output] || "Hammer",
          ready ? "primary recipe" : "recipe",
        )
      })
      .join("")
    html =
      heading(station === "hands" ? "Make something" : station === "stove" ? "At the stove" : "Workbench") +
      (station === "hands"
        ? "<p>A slow mat keeps walkers at half speed for 5 seconds. Good for 10 uses.</p>"
        : "<p>Choose a recipe. Missing supplies? Try the cupboard.</p>") +
      recipes +
      (station === "hands"
        ? btn("mat", "Place mat by kitchen · " + p.bag.slow_mat, "Footprints") +
          btn("tree", "Find a tree", "Axe") +
          btn("fiber", "Gather fiber", "Flower2")
        : btn("cupboard", "Visit cupboard", "Package"))
  }
  if (panel === "map")
    html =
      heading("Bluebell Lane") +
      "<p>Tap a destination to walk there.</p>" +
      btn("stairs", p.f ? "Go downstairs" : "Go upstairs", "House") +
      (p.f
        ? btn("bed", "Go to bed", "Moon") + btn("shelf", "Carry bookcase", "Armchair")
        : btn("window", "Kitchen window", "Star") +
          btn("back", "Back yard", "Sun") +
          btn("front", "Front door") +
          btn("tree", "Chop a tree", "Axe") +
          btn("fiber", "Find fiber") +
          btn("stone", "Gather stone", "Mountain") +
          btn("berry", "Pick berries", "Cherry") +
          btn("stream", "Fill your cup", "GlassWater") +
          btn("cupboard", "Kitchen cupboard", "Package") +
          btn("stove", "Cook at the stove", "CookingPot") +
          btn("bench", "Workbench", "Hammer")) +
      btn("floor", "View whole floor", "Map") +
      btn("block", "View the block", "Map") +
      btn("center", "Follow player", "Footprints")
  const scroll = aside.scrollTop
  aside.innerHTML = html
  aside.dataset.panel = panel
  aside.scrollTop = scroll
}
function nearest(kind?: string) {
  return s.items
    .filter(
      (i) =>
        i.f === s.p.f &&
        i.on &&
        i.id !== s.carry &&
        i.gone < 0 &&
        (kind ? i.kind === kind : !["rug", "moon", "stars", "locked"].includes(i.kind)),
    )
    .sort((a, b) => dist(s.p, a) - dist(s.p, b))[0]
}
function doAction(key: string) {
  const p = s.p,
    l = view.preview,
    parts = key.split("-"),
    field = parts[1] as keyof Look
  if (parts[0] === "make") {
    close()
    cmd({ type: "make", id: parts[1] })
    return
  }
  if (parts[0] === "take" || parts[0] === "store") {
    cmd({ type: "transfer", key: parts[1], take: parts[0] === "take" })
    return
  }
  if (parts[0] === "furnish") {
    close()
    cmd({ type: "furnish", id: parts[1] as "chair" | "table" })
    return
  }
  if (parts[0] === "detail" && l) {
    const bit = 1 << Number(parts[1])
    const group = bit & (1 | 64 | 128) ? 193 : bit & (2 | 256) ? 258 : bit & (4 | 512) ? 516 : bit
    const prior = l.details ?? 0
    l.details = (prior & ~group) | (prior & bit ? 0 : bit)
    renderPanel()
    return
  }
  if (parts[0] === "cycle" && l) {
    l[field] = ((l[field] ?? 0) + 1) % fields[field].length
    renderPanel()
    return
  }
  if (parts[0] === "set" && l) {
    l[field] = Number(parts[2])
    renderPanel()
    return
  }
  if (parts[0] === "toggle") {
    cmd({ type: "toggle", id: field })
    renderPanel()
    return
  }
  if (parts[0] === "move" && field) {
    cmd({ type: "carry", id: field })
    if (s.carry) {
      rot = get(s, s.carry).rot
      ghost = null
      close(false)
      say("Tap a spot, rotate, then Place")
    }
    return
  }
  switch (key) {
    case "bag":
    case "room":
    case "menu":
    case "look":
    case "map":
    case "move":
      open(key)
      break
    case "craftMenu":
      open("craft")
      break
    case "close":
      close()
      break
    case "carryOut":
      close()
      ghost = null
      say("Walk to another room or use the stairs")
      break
    case "return":
      switchWorld("normal")
      break
    case "quality":
      view.mode = (view.mode + 1) % modes.length
      localStorage[prefix + "quality"] = modes[view.mode]
      view.quality.reset()
      view.resize()
      renderPanel()
      break
    case "light":
      view.daylight = !view.daylight
      localStorage[prefix + "daylight"] = view.daylight ? "1" : "0"
      renderPanel()
      break
    case "practice":
      switchWorld("practice")
      break
    case "retry":
      switchWorld("practice", true)
      break
    case "account":
      if (player)
        void save().then(() => {
          if (saving === "Saved" || recovery || confirm("Save failed. Leave the game anyway?"))
            location.assign("/players")
        })
      break
    case "save":
      save().then(() => say(saving))
      close()
      break
    case "export": {
      const a = document.createElement("a")
      a.href = URL.createObjectURL(new Blob([JSON.stringify(s)], { type: "application/json" }))
      a.download = "Lantern-Bend-" + slot + ".json"
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      break
    }
    case "import":
      $("#file").click()
      break
    case "backup":
      store
        .load(slot, true)
        .then(restore)
        .catch(() => say("Backup unavailable"))
      break
    case "wear":
      if (l) {
        cmd({ type: "equip", look: l })
        close()
        say("Outfit saved!")
      }
      break
    case "turn":
      view.turn += Math.PI / 2
      break
    case "undo":
      cmd({ type: "undo" })
      renderPanel()
      break
    case "quiet":
      sound.toggleSound()
      renderPanel()
      break
    case "music":
      sound.toggleMusic()
      renderPanel()
      break
    case "fps":
      readout.hidden = !readout.hidden
      meter.reset()
      readout.textContent = "Measuring FPS…"
      renderPanel()
      break
    case "tips":
      tips = !tips
      localStorage.lbTips = +tips
      renderPanel()
      break
    case "run":
      running = !running
      say(running ? "Tap to run!" : "Back to walking")
      break
    case "reduced":
      view.reduced = !view.reduced
      localStorage.lbReduced = +view.reduced
      renderPanel()
      break
    case "swap":
      view.swap(s)
      localStorage.lbStyle = view.style
      say(view.style)
      if (panel) renderPanel()
      break
    case "plus":
      zoom(0.78)
      break
    case "minus":
      zoom(1.28)
      break
    case "center":
    case "block":
    case "floor":
      close()
      if (key === "center") {
        followPlayer()
        break
      }
      overview ??= view.zoom
      view.focus = key === "floor" ? pos(0, 0) : null
      view.zoom = key === "block" ? 123 : 24
      break
    case "halt":
    case "ascend":
    case "descend":
      close()
      cmd({ type: "climb", direction: key === "halt" ? 0 : key === "ascend" ? 1 : -1 })
      break
    case "stairs":
      ghost = null
      close()
      use(p.f ? "stairs-up" : "stairs-down")
      break
    case "stove":
    case "stream":
    case "bench":
    case "cupboard":
    case "bed":
    case "window":
    case "shelf":
    case "front":
    case "back":
      close()
      use(key)
      break
    case "stone":
    case "berry":
    case "tree":
    case "fiber":
      close()
      if (p.f) {
        say("Go downstairs to reach the yard")
        break
      }
      use(nearest(key)?.id)
      break
    case "interact":
      if (p.seat) cmd({ type: "stand" })
      else use(nearest()?.id)
      break
    case "cancel":
      ghost = null
      cmd({ type: "cancel" })
      close()
      break
    case "rotate":
      rot = (rot + 1) % 4
      break
    case "confirm":
      if (ghost) {
        cmd({ type: "place", to: ghost, rot })
        if (!s.carry) {
          ghost = null
          if (s.paused) open("room")
          else close()
        }
      } else say("Tap a spot first")
      break
    case "homeView":
      followPlayer()
      view.yaw = initialYaw
      view.pitch = initialPitch
      view.zoom = gameplaySpan
      break
    case "bat":
    case "axe":
    case "cup":
      cmd({ type: "hold", tool: key })
      say(
        key === "axe"
          ? "Axe · Chop trees or attack"
          : key === "bat"
            ? "Bat · Attack within 2 m"
            : "Cup · Collect water at the stream",
      )
      break
    case "smash":
    case "swing":
    case "eat":
    case "drink":
    case "mat":
    case "craft":
    case "dusk":
    case "repair":
      close()
      cmd({ type: key })
      break
  }
}
function restore(data?: State) {
  if (!data) return say("No previous save available")
  if (confirm("Replace this slot with the selected revision?")) {
    s = g.s = data
    port = localSession(g)
    ghost = null
    recovery = false
    localStorage[prefix + "lbSlot"] = slot
    close(false)
    if (s.paused) open("room")
    save()
  }
}
const file = document.querySelector("input")!
file.onchange = async () => {
  try {
    restore(validate(JSON.parse(await file.files![0].text()), slot))
  } catch {
    say("Invalid save or wrong slot")
  }
  file.value = ""
}
document.addEventListener("click", (e) => {
  const key = (e.target as HTMLElement).closest("button")?.dataset.do
  if (key === "swing" && e.detail > 0) return
  if (key) doAction(key)
})
function zoom(m: number) {
  if (view.preview) return
  const next = Math.max(4, Math.min(164, view.zoom * m))
  if (next > 50) overview ??= view.zoom
  else if (next < 22) {
    overview = null
    view.focus = null
  }
  view.zoom = next
  view.focus = null
}
const deck = document.createElement("div")
deck.id = "deck"
deck.innerHTML =
  '<div id="stick" aria-label="Movement joystick"><i></i></div><div id="tools"></div>' +
  btn("swing", "Attack", "Swords", "attack")
document.body.append(deck)
// Mobile browsers suppress compatibility clicks during multi-touch.
$(".attack").onpointerdown = (e) => {
  if (e.button === 0 && !panel && !recovery) cmd({ type: "swing" })
}
const pad = controls(
  canvas,
  $("#stick"),
  zoom,
  (x, y) => {
    if (panel || recovery) return
    followPlayer()
    view.yaw += x
    view.pitch = Math.max(0.43, Math.min(1.18, view.pitch + y))
  },
  worldTap,
)
function worldTap(e: PointerEvent, start: number) {
  if (recovery) return
  if (panel) {
    if (!recovery) close()
    return
  }
  const { id, to } = view.pick(e.clientX, e.clientY)
  if (view.zoom > 50) {
    const i = s.items.find(
      (i) => i.kind === "locked" && Math.abs(i.x - to.x) <= 10 && Math.abs(i.z - to.z) <= 10,
    )
    view.focus = i ? pos(i.x, i.z + (i.rot ? -7 : 7)) : to
    view.zoom = 19
    if (i) say("Locked home · Bluebell Lane")
    return
  }
  followPlayer()
  if (s.p.stair) {
    const dy = view.screen(s.p, 0.84).y - e.clientY
    cmd({ type: "climb", direction: Math.abs(dy) < 18 ? 0 : Math.sign(dy) })
    return
  }
  if (id?.startsWith("stairs") || id === "window") {
    use(id)
    return
  }
  if (s.carry) {
    if (!s.paused && dist(s.p, to) > 3) {
      ghost = null
      cmd({ type: "walk", to })
      say("Walking with " + label[get(s, s.carry).kind])
      return
    }
    ghost = to
    say("Tap Place to confirm")
    return
  }
  if (id === "hero") {
    open("look")
    return
  }
  if (id && view.actors.has(id)) {
    cmd({ type: "swing" })
    return
  }
  const obj = id && get(s, id)
  if (obj && performance.now() - start > 420) {
    rot = obj.rot
    cmd({ type: "carry", id })
    return
  }
  if (obj && obj.kind !== "rug") {
    use(obj.id)
    return
  }
  cmd({ type: "walk", to })
}
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom(Math.exp(e.deltaY * 0.0015))
}
window.onresize = () => view.resize()
window.visualViewport?.addEventListener("resize", () => view.resize())
window.onkeydown = (e) => {
  if (e.code === "Escape") {
    if (!recovery) {
      if (panel) close()
      else doAction("cancel")
    }
    return
  }
  if (panel) return
  if (e.code === "Space") {
    e.preventDefault()
    cmd({ type: "swing" })
  }
  if (e.code === "KeyE" && !e.repeat) doAction("interact")
  if (e.code === "KeyR" && !e.repeat) doAction("rotate")
  keys.add(e.code)
}
window.onkeyup = (e) => keys.delete(e.code)
window.onblur = () => keys.clear()
let last = performance.now(),
  acc = 0,
  html = "",
  lastHUD = 0
let graphicsPaused = false
function suspend() {
  keys.clear()
  pad.reset()
  sound.pause()
  void save()
}
function resume() {
  last = performance.now()
  if (document.hidden || graphicsPaused) return
  meter.reset()
  view.quality.reset()
  view.resize()
  sound.resume()
}
document.addEventListener("visibilitychange", () => (document.hidden ? suspend() : resume()))
window.addEventListener("pagehide", suspend)
window.addEventListener("pageshow", resume)
canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault()
  graphicsPaused = true
  suspend()
  say("Restoring the picture…")
  clearTimeout(timeout)
})
canvas.addEventListener("webglcontextrestored", () => {
  graphicsPaused = false
  resume()
  say("Welcome back!")
})
const quick = [
  ["look", "Look", "Shirt"],
  ["room", "Room", "Armchair"],
  ["tree", "Chop · Axe", "Axe"],
  ["craftMenu", "Craft", "Hammer"],
  ["bag", "Bag", "Backpack"],
] as const
let barKey = "",
  balances: [State, number, number] | undefined
function update() {
  const bag = s.p.bag,
    held = s.p.held ?? "bat"
  const smash = canReachGlass(s)
  const key = [held, bag.bat, bag.axe, bag.cup, smash].join(":")
  if (barKey !== key) {
    barKey = key
    $("#tools").innerHTML =
      (["bat", "axe", "cup"] as const)
        .filter((k) => bag[k])
        .map((k) =>
          btn(
            k,
            k === "bat" ? "Bat" : k === "axe" ? "Axe" : "Cup",
            k === "bat" ? undefined : k === "axe" ? "Axe" : "GlassWater",
            held === k ? "held" : "",
          ),
        )
        .join("") + (smash ? btn("smash", "Strike glass", "Hammer") : "")
  }
  if (balances?.[0] === s) {
    const delta = [s.p.gold - balances[1], s.house - balances[2]]
      .map((n, i) => (n ? (i ? "House Gold " : "My Gold ") + (n > 0 ? "+" : "") + n : ""))
      .filter(Boolean)
    if (delta.length) {
      const pop = document.createElement("div")
      pop.className = "earn"
      pop.textContent = delta.join(" · ")
      document.body.append(pop)
      setTimeout(() => pop.remove(), 2600)
    }
  }
  balances = [s, s.p.gold, s.house]
  hud.toggleAttribute("data-defense", s.wave > 0 && s.p.f === 0)
  const p = s.p,
    night = s.time >= day,
    next = s.day + ((3 - (s.day % 3)) % 3) + (night && s.day % 3 === 0 ? 3 : 0)
  const near = nearest(),
    hint = p.stair
      ? btn("ascend", "Up", "House") + btn("halt", "Stop", "X") + btn("descend", "Down", "Footprints")
      : p.seat
        ? btn("interact", "Stand up", "Footprints")
        : s.carry
          ? btn("rotate", "Rotate", "RotateCw") +
            btn("confirm", "Place", "Armchair", "primary") +
            btn("cancel", "Cancel", "X")
          : s.craft
            ? btn("cancel", "Making " + friendly(s.order) + " · " + clock(s.craft) + " · Cancel")
            : tips && !p.dressed && !restriction(s)
              ? btn("look", "Pick a look", "Shirt", "primary")
              : near && dist(p, near) < range(near)
                ? btn("interact", label[near.kind] || near.kind, "Footprints")
                : btn("map", "Walk to…", "Map")
  const status = s.paused
    ? "Time paused"
    : s.wave
      ? "Wave · " + (s.units.filter((u) => u.wave).length + s.reserve) + " left · " + clock(s.wave)
      : (night ? "Night · Dawn " : "Dusk ") + clock((night ? cycle : day) - s.time) + " · Wave " + next
  const task =
    !tips || slot !== "practice" || s.carry || s.wave || s.paused || p.seat
      ? ""
      : s.day === 3 && s.time < day
        ? p.f && get(s, "shelf").f === 1
          ? btn("shelf", "Carry bookcase", "Armchair")
          : !p.f &&
              p.bag.wood < 2 &&
              !s.craft &&
              !p.bag.slow_mat &&
              !s.items.some((i) => i.kind === "slow_mat")
            ? btn("tree", "Axe · Chop · " + (nearest("tree")?.hp || 3) + " left", "Axe")
            : !p.f &&
                !p.bag.fiber &&
                !s.craft &&
                !p.bag.slow_mat &&
                !s.items.some((i) => i.kind === "slow_mat")
              ? btn("fiber", "Gather fiber", "Flower2")
              : !p.f && p.bag.slow_mat
                ? dist(p, get(s, "window")) < 2
                  ? btn("mat", "Place mat", "Footprints")
                  : btn("window", "To the window", "Star")
                : !p.f && !s.craft && !s.items.some((i) => i.kind === "slow_mat")
                  ? btn("craftMenu", "Craft slow mat", "Hammer")
                  : ""
        : night && p.f
          ? btn("bed", "Sleep", "Moon")
          : ""
  const life =
    '<div class="meter">' +
    ico("Heart") +
    '<i><u style="width:' +
    p.hp +
    '%"></u></i>' +
    p.hp +
    '</div><div class="meter">' +
    ico("Zap") +
    '<i><u style="width:' +
    p.energy +
    '%"></u></i>' +
    Math.ceil(p.energy) +
    "</div>"
  const h =
    '<div class="stats pane">' +
    life +
    '<small class="money">' +
    ico("Coins") +
    "My Gold " +
    p.gold +
    " &nbsp; " +
    ico("House") +
    "House Gold " +
    s.house +
    '</small></div><div class="time pane"><div>' +
    ico(night ? "Moon" : "Sun") +
    " Day " +
    s.day +
    " <span>·</span> " +
    (p.f ? "Upstairs" : home(p) ? "Downstairs" : "Bluebell Lane") +
    "</div><small>" +
    status +
    "</small></div>" +
    '<div class="menu">' +
    btn("menu", "Menu", "Menu") +
    square("map", "Walk and map", "Map") +
    "<small>" +
    saving +
    "</small></div>" +
    '<div class="side">' +
    square("homeView", "Recenter camera", "RotateCw") +
    square("plus", "Zoom in", "Plus") +
    square("minus", "Zoom out", "Minus") +
    square("swap", "Switch art style", "Palette") +
    square("run", running ? "Walk" : "Run", "Footprints") +
    "</div>" +
    '<div class="slot">' +
    (slot !== "practice"
      ? btn("practice", practiceName(), "Moon")
      : s.time < day && s.day === 3
        ? btn("dusk", "Ready for dusk", "Moon")
        : "") +
    "<small>" +
    (slot === "practice" ? "Night 3 practice" : "Personal World") +
    "</small></div>" +
    '<div class="bottom"><div class="hint">' +
    (p.dead
      ? btn("homeSoon", "Home in " + Math.ceil(p.dead / T) + "s", "Heart")
      : p.stair || s.carry || s.craft || p.seat
        ? hint
        : s.wave && p.f
          ? btn("stairs", "Watch the window", "Shield")
          : s.wave && !p.f
            ? btn("window", "Kitchen window", "Shield")
            : !s.wave && night && !p.f
              ? btn("stairs", "Upstairs to bed", "Moon")
              : task || hint) +
    '</div><div class="bar pane">' +
    quick.map(([id, name, i]) => btn(id, name, i)).join("") +
    "</div></div>" +
    '<div class="travel">' +
    (p.stair
      ? ""
      : s.carry && s.paused
        ? btn("carryOut", "Carry with me", "Footprints")
        : s.carry === "shelf" && !p.f
          ? btn("window", "Barricade", "Star", "primary")
          : btn("stairs", p.f ? "Downstairs" : "Upstairs", "House", s.carry ? "primary" : "")) +
    "</div>"
  if (h !== html) {
    const copy = document.createElement("div")
    copy.innerHTML = h
    if (!html) hud.innerHTML = h
    else
      Array.from(copy.children).forEach((el, i) => {
        if (hud.children[i].innerHTML !== el.innerHTML) hud.children[i].innerHTML = el.innerHTML
      })
    html = h
  }
  const tags: string[] = []
  function tag(q: Point, y: number, name: string) {
    const c = view.screen(q, y)
    tags.push('<span style="left:' + c.x + "px;top:" + c.y + 'px">' + name + "</span>")
  }
  if (!p.f && !p.stair && view.zoom < 25) {
    for (const id of ["front", "back"]) {
      const door = get(s, id)
      if (!s.wave && dist(p, door) < 5.5)
        tag(door, 3.08, (id === "front" ? "Front" : "Back") + " exit" + (door.hp ? "" : " · Broken"))
    }
  }
  const trunk = !p.f && near?.kind === "tree" ? near : undefined
  if (trunk && dist(p, trunk) < 3) tag(trunk, 1.77, "Axe · " + trunk.hp + " chops left")
  if (s.carry && ghost) tag(ghost, 0.2, "Place here · " + rot * 90 + "°")
  if (view.zoom > 50) tag(pos(0, 0), 9, "★ Your home")
  if (view.zoom < 40) {
    const marked: Point[] = []
    for (const u of s.units)
      if (view.actors.get(u.id)?.visible && (u.hp < u.max || (u.hitAt && u.hitAt - s.tick < 13) || u.slow)) {
        if (marked.some((q) => dist(u, q) < 1.3)) continue
        marked.push(u)
        tag(u, 2, (u.slow ? "❄ " : u.hitAt && u.hitAt - s.tick < 13 ? "! " : "") + u.hp + " ♥")
      }
    if (!p.f && (s.wave || (slot === "practice" && s.day === 3) || get(s, "window").hp < 60)) {
      const gl = get(s, "window"),
        sh = get(s, "shelf")
      tag(
        gl,
        3.55,
        "★ Glass " +
          gl.hp +
          (sh.f === 0 && dist(gl, sh) < 1 ? " · Shelf " + sh.hp : "") +
          '<i class="durability"><b style="width:' +
          Math.min(100, (gl.hp / 60) * 100) +
          '%"></b></i>',
      )
      if (s.wave) tag(get(s, "back"), 2.5, "Door " + get(s, "back").hp)
    }
    for (const m of view.items.values())
      if (m.visible && m.userData.fallback) tag(m.position, 1.4, "Missing model")
  }
  const nextLabels = tags.join("")
  if (nextLabels !== previousLabels) {
    labels.innerHTML = nextLabels
    previousLabels = nextLabels
  }
}
function frame(t: number) {
  if (document.hidden || graphicsPaused) {
    last = t
    requestAnimationFrame(frame)
    return
  }
  const dt = Math.max(0, Math.min(0.5, (t - last) / 1000))
  last = t
  const down = (...a: string[]) => +a.some((key) => keys.has(key))
  const dx = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
    dy = down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp")
  const input = movement(dx || dy ? dx : pad.vector.x, dx || dy ? dy : pad.vector.z, view.yaw)
  if (input.pressure && !panel) followPlayer()
  if (!document.hidden && !recovery) {
    acc += dt
    while (acc >= 1 / T) {
      g.tick({ ...input, sprint: running || !!down("ShiftLeft", "ShiftRight") })
      acc -= 1 / T
      elapsed++
    }
  }
  events()
  if (g.changed || (t - lastSave > 5000 && saving !== "Saving")) {
    g.changed = false
    save()
  }
  if (s.p.stair) ghost = null
  view.ghost = ghost
  view.rot = rot
  view.draw(s, dt, t)
  if (!readout.hidden) {
    const text = meter.sample(t)
    if (text) readout.textContent = text
  }
  if (t - lastHUD > 80) {
    update()
    lastHUD = t
  }
  requestAnimationFrame(frame)
}
guardPlayer(async () => {
  await save()
})
if (recovery) open("recovery")
else if (s.paused) open("room")
if (import.meta.env.DEV) Object.assign(window, { lb: { g, view, cmd, save } })
requestAnimationFrame(frame)
