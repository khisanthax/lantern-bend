import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { firstLook, colors, skins, hairColors, type Item, type Look } from "./content"
export type Style = "Blocky" | "Storybook"
const box = new THREE.BoxGeometry(),
  ball = new THREE.SphereGeometry(0.5, 8, 6),
  poly = new THREE.DodecahedronGeometry(0.54),
  cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  cone = new THREE.CylinderGeometry(0.32, 0.5, 1, 12),
  twig = new THREE.ConeGeometry(0.5, 1, 8),
  bevel = new RoundedBoxGeometry(1, 1, 1, 1, 0.14)
const pattern = new THREE.Shape()
for (let j = 0; j < 10; j++) {
  const a = (j * Math.PI) / 5,
    r = j % 2 ? 0.225 : 0.5
  pattern[j ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r)
}
const starShape = new THREE.ExtrudeGeometry(pattern, { depth: 0.08, bevelEnabled: false })
const flat = new THREE.MeshLambertMaterial({ vertexColors: true })
const ink = new THREE.MeshToonMaterial({ vertexColors: true })
const edge = new THREE.LineBasicMaterial({ color: 0x462036, transparent: true, opacity: 0.34 })
export const oak = "#995136",
  dark = "#613329",
  maple = "#d48a49",
  cream = "#ffedc3",
  gold = "#ffcc5c",
  teal = "#297e7b"
export class Art {
  // Count the triangles before allocating. The neighborhood alone needs almost a
  // million values per attribute, so avoid growing and copying JS arrays per vertex.
  private size = 0
  private parts: {
    g: THREE.BufferGeometry
    color: string
    x: number
    y: number
    z: number
    w: number
    h: number
    d: number
    rx: number
    ry: number
    rz: number
  }[] = []
  soft: boolean
  constructor(public style: Style) {
    this.soft = style === "Storybook"
  }
  add(
    g: THREE.BufferGeometry,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.parts.push({ g, color: c, x, y, z, w, h, d, rx, ry, rz })
    this.size += 3 * (g.index?.count ?? g.attributes.position.count)
  }
  private geometry() {
    const positions = new Float32Array(this.size)
    const normals = new Float32Array(this.size)
    const colors = new Float32Array(this.size)
    const p = new THREE.Vector3(),
      k = new THREE.Color(),
      q = new THREE.Quaternion(),
      euler = new THREE.Euler()
    let index = 0
    for (const { g, color, x, y, z, w, h, d, rx, ry, rz } of this.parts) {
      const a = g.attributes.position,
        b = g.attributes.normal
      k.set(color)
      q.setFromEuler(euler.set(rx, ry, rz))
      for (let i = 0; i < (g.index?.count ?? a.count); i++) {
        const j = g.index ? g.index.getX(i) : i
        p.set(a.getX(j) * w, a.getY(j) * h, a.getZ(j) * d).applyQuaternion(q)
        positions[index] = p.x + x
        positions[index + 1] = p.y + y
        positions[index + 2] = p.z + z
        p.set(b.getX(j) / w, b.getY(j) / h, b.getZ(j) / d)
          .normalize()
          .applyQuaternion(q)
          .toArray(normals, index)
        k.toArray(colors, index)
        index += 3
      }
    }
    const out = new THREE.BufferGeometry()
    out.setAttribute("position", new THREE.BufferAttribute(positions, 3))
    out.setAttribute("normal", new THREE.BufferAttribute(normals, 3))
    out.setAttribute("color", new THREE.BufferAttribute(colors, 3))
    return out
  }
  box = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => this.add(box, c, x, y, z, w, h, d, rx, ry, rz)
  round = (
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) => this.add(bevel, c, x, y, z, w, h, d, rx, ry, rz)
  orb = (c: string, x: number, y: number, z: number, w: number, h = w, d = w) =>
    this.add(ball, c, x, y, z, w, h, d)
  disc = (c: string, x: number, y: number, z: number, w: number, h: number, d = w) =>
    this.add(cylinder, c, x, y, z, w, h, d)
  star = (c: string, x: number, y: number, z: number, w: number, rx = 0) =>
    this.add(starShape, c, x, y, z, w, w, w, rx)
  leaf = (c: string, x: number, y: number, z: number, w: number, h: number, d: number) =>
    this.add(this.soft ? ball : poly, c, x, y, z, w, h, d)
  plant(x: number, y: number, z: number) {
    this.add(cone, "#bb5633", x, y + 0.12, z, 0.33, 0.26, 0.33, Math.PI)
    for (let n = 0; n < 6; n++)
      this.leaf(
        n % 2 ? "#91bd5b" : "#478554",
        x + 0.14 * Math.sin(2 * n),
        y + 0.33 + n * 0.026,
        z + 0.13 * Math.cos(2 * n),
        0.23,
        0.35,
        0.19,
      )
  }
  lantern(x: number, y: number, z: number) {
    this.disc(dark, x, y + 0.04, z, 0.37, 0.08)
    this.disc(maple, x, y + 0.32, z, 0.075, 0.59)
    this.add(cone, "#ffcf64", x, y + 0.64, z, 0.54, 0.42, 0.54)
    this.disc(cream, x, y + 0.45, z, 0.55, 0.046)
    this.orb("#fff4a0", x, y + 0.8, z, 0.22)
  }
  window(x: number, z: number, broken = false, crack = false) {
    const b = this.box
    if (z === 0 && !broken) b("#8dc1d1", x, 1.65, z, 1.77, 1.65, 0.044)
    if (z !== 0) b(dark, x, 1.63, z, 1.98, 1.84, 0.15)
    if (z !== 0)
      b(broken ? "#384858" : this.soft ? "#84e0db" : "#92b7ce", x, 1.65, z + 0.075, 1.76, 1.68, 0.06)
    if (z === 0) {
      for (let k = -1; k <= 1; k += 2) b(this.soft ? teal : maple, k * 1.036, 1.52, 0, 0.174, 2.94, 0.12)
    }
    if (this.soft) {
      this.orb("#90bdca", x, 2.4, z, 1.84, 0.83, 0.15)
      this.star(gold, x, 2.56, z + 0.12, 0.37)
    }
    for (const i of [-1, 0, 1]) {
      b(cream, x + i * 0.88, 1.61, z + 0.14, 0.08, 1.73, 0.07)
      b(cream, x, 1.65 + i * 0.83, z + 0.14, 1.83, 0.08, 0.07)
    }
    b(maple, x, 0.77, z + 0.19, 2.16, 0.12, 0.37)
    if (crack || broken) {
      for (let i = 0; i < 8; i++)
        b("#39445b", x + 0.31 * Math.sin(i), 1.6 + 0.31 * Math.cos(i), z + 0.2, 0.044, 0.76, 0.036, 0, 0, -i)
    } else
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 3; j++)
          b(
            j % 2 ? "#ea995a" : "#ffbe78",
            x + sign * (0.91 + j * 0.077),
            1.65,
            z + 0.17 + j * 0.035,
            0.105,
            1.91,
            0.09,
            0,
            0,
            0.06 * sign,
          )
        b(gold, x + sign, 1.45, z + 0.28, 0.31, 0.122, 0.13)
      }
  }
  mesh(outline = false) {
    const g = this.geometry()
    const m = new THREE.Mesh(g, this.soft ? ink : flat)
    m.castShadow = true
    m.receiveShadow = true
    if (this.soft && outline && this.size < 55000)
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 38), edge))
    return m
  }
}
export function avatar(style: Style, l: Look, sit = false, monster = false) {
  const a = new Art(style),
    b = a.round,
    head = a.soft ? a.orb : b
  const joints: THREE.Mesh[] = []
  const skin = monster ? "#9bc77a" : skins[l.skin],
    hair = monster ? "#3f514e" : hairColors[l.dye],
    shirt = monster ? "#8270a6" : colors[l.shirt],
    pants = monster ? "#425970" : colors[l.pants],
    shoe = colors[l.feet]
  for (const s of [-1, 1]) {
    const leg = new Art(style),
      arm = new Art(style)
    leg.round(pants, 0, -0.138, sit ? 0.23 : 0, 0.24, 0.43, 0.25, sit ? -1.4 : 0)
    leg.round(l.bottom === 1 ? skin : pants, 0, -0.248, sit ? 0.41 : 0, 0.22, 0.23, 0.23)
    leg.round(shoe, 0, -0.33, sit ? 0.5 : 0.045, 0.255, l.shoe === 1 ? 0.32 : 0.2, 0.36)
    leg.round(l.shoe === 2 ? gold : cream, 0, -0.4, sit ? 0.51 : 0.055, 0.26, 0.065, 0.38)
    const foot = leg.mesh(true)
    foot.position.set(s * 0.139, 0.458, 0)
    joints.push(foot)
    arm.round(shirt, 0, -0.19, monster ? 0.24 : 0, 0.183, 0.445, 0.26, monster ? -1.25 : -0.15, 0, s * 0.14)
    arm.round(cream, s * 0.02, monster ? -0.26 : -0.34, monster ? 0.4 : 0.04, 0.188, 0.064, 0.26)
    arm.round(skin, s * 0.026, monster ? -0.27 : -0.393, monster ? 0.48 : 0.055, 0.176, 0.178, 0.21)
    const hand = arm.mesh(true)
    hand.position.set(s * 0.334, 0.92, 0)
    joints.push(hand)
  }
  b(shirt, 0, 0.708, 0, 0.54, 0.55, 0.36)
  b(l.bottom === 2 ? pants : shirt, 0, 0.5, 0, l.bottom === 2 ? 0.66 : 0.55, 0.12, 0.38)
  b(cream, 0, 0.98, 0, 0.36, 0.08, 0.315)
  if (l.top === 1) a.star("#fff3a3", 0, 0.763, 0.193, 0.344)
  if (l.top === 2) for (const y of [0.65, 0.82]) b(cream, 0, y, 0.18, 0.534, 0.07, 0.024)
  head(skin, 0, 1.292, 0, 0.71, 0.662, 0.606)
  for (const sign of [-1, 1]) {
    a.orb(skin, sign * 0.35, 1.27, 0, 0.125, 0.161, 0.11)
    a.orb("#382133", sign * 0.133, 1.307, 0.3, 0.076, monster ? 0.118 : 0.1, 0.053)
    a.orb(cream, sign * 0.133 - 0.012, 1.33, 0.326, 0.021)
    a.orb(monster ? "#689a60" : "#e18068", sign * 0.212, 1.222, 0.297, 0.09, 0.044, 0.023)
    b("#48232b", sign * 0.037, 1.196, 0.309, 0.087, 0.026, 0.018, 0, 0, sign * 0.32)
  }
  head(hair, 0, 1.559, -0.033, 0.79, 0.328, 0.686)
  b(hair, 0, 1.31, -0.27, 0.723, l.hair === 2 ? 1 : 0.46, 0.186)
  for (const k of [-1, 1]) b(hair, k * 0.321, 1.408, 0, 0.109, 0.232, 0.55)
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.135
    if (l.hair === 1 || a.soft) a.orb(hair, x, 1.584 + 0.025 * Math.cos(i), 0.23, 0.242, 0.235, 0.231)
    else b(hair, x, 1.554 + 0.046 * Math.sin(i * 2), 0.24, 0.165, 0.188, 0.183, 0, 0, -0.24)
  }
  if (l.hair === 3) for (const s of [-1, 1]) a.orb(hair, s * 0.35, 1.667, -0.067, 0.35)
  if (!monster) {
    if (l.accessory === 1) {
      for (const j of [-1, 1]) b("#ee5b57", 0.24 + j * 0.105, 1.658, 0.34, 0.208, 0.153, 0.1, 0, 0, j * 0.39)
      a.orb("#ffdb6a", 0.24, 1.658, 0.4, 0.127)
    }
    if (l.accessory === 2) {
      a.orb("#36a5a1", 0, 1.695, 0, 0.88, 0.38, 0.79)
      b(teal, 0, 1.663, 0.345, 0.65, 0.081, 0.452)
      a.star(gold, 0, 1.749, 0.383, 0.17)
    }
    if (l.accessory === 3) {
      for (const s of [-1, 1]) {
        a.orb("#ec9f53", s * 0.259, 1.794, 0.025, 0.249)
        a.orb("#ffe0ac", s * 0.259, 1.8, 0.098, 0.149)
      }
    }
    if (l.accessory === 4) {
      for (let k = -3; k <= 3; k++) {
        const x = k * 0.103,
          y = 1.694 - k * k * 0.007
        a.orb(k % 2 ? "#f78794" : "#fff4d3", x, y, 0.319, 0.14)
        a.orb("#e3a540", x, y, 0.39, 0.061)
      }
    }
  }
  if (monster) {
    a.orb("#e18b35", 0, 1.668, 0, 0.83, 0.28, 0.73)
    b("#679452", 0, 1.88, 0, 0.105, 0.2, 0.11)
  }
  const body = a.mesh(true)
  body.add(...joints)
  body.userData.joints = joints
  return body
}
// One immutable set of geometry per live group. Each walker gets its own
// transform hierarchy and picking ID. Only this owner releases the shared buffers.
export class WalkerModels {
  private readonly template: THREE.Mesh
  constructor(style: Style) {
    this.template = avatar(style, firstLook, false, true)
    // Object3D.clone serializes userData. Rebind joints to the cloned children instead.
    this.template.userData = {}
  }
  create(id: string) {
    const body = this.template.clone()
    body.userData = { id, joints: body.children.filter((o) => o instanceof THREE.Mesh) }
    return body
  }
  dispose() {
    releaseGeometry(this.template)
  }
}
export function gait(
  body: THREE.Mesh,
  t: number,
  walking: boolean,
  swing: number,
  sit: boolean,
  monster = false,
) {
  const limbs = body.userData.joints as THREE.Mesh[]
  if (!limbs) return
  const cycle = walking && !sit ? 0.53 * Math.sin(t * (monster ? 0.008 : 0.013)) : 0
  limbs[0].rotation.x = cycle
  limbs[2].rotation.x = -cycle
  limbs[1].rotation.x = sit ? -0.42 : monster ? -0.12 * Math.sin(t * 0.006) : -cycle * 0.76
  limbs[3].rotation.x = sit ? -0.42 : monster ? -0.12 * Math.sin(t * 0.006) : cycle * 0.76 - swing * 1.38
}
export function tool(style: Style, axe: boolean) {
  const a = new Art(style)
  a.round("#814228", 0, -0.38, 0.245, 0.085, 0.09, 0.68)
  if (axe) {
    a.round("#798999", 0, -0.37, 0.574, 0.14, 0.352, 0.21)
    a.box("#dfede8", 0, -0.553, 0.574, 0.145, 0.05, 0.244)
  } else {
    a.round("#e5ae6a", 0, -0.38, 0.56, 0.15, 0.15, 0.656)
    a.round("#b95436", 0, -0.38, 0.47, 0.154, 0.157, 0.074)
  }
  return a.mesh()
}
function treeSize(i: Item, day: number) {
  const age = day - i.gone
  return i.gone < 0 ? 1 : age >= 5 ? 0.62 : age >= 2 ? 0.29 : 0
}
function treeColor(id: string) {
  const n = id.split("").reduce((v, c) => v + c.charCodeAt(0), 0)
  return ["#e08b37", "#aa4b35", "#e7b43c", "#367969", "#699649", "#ce6738"][n % 6]
}

// Only these scenery variants are interchangeable. Keep private mesh transforms
// for picking and occlusion. This cache is bounded and belongs to one style.
export class Scenery {
  private readonly templates = new Map<string, THREE.Mesh>()
  private readonly shared = new WeakSet<THREE.Mesh>()
  constructor(private readonly style: Style) {}
  create(i: Item, day: number) {
    let key: string
    switch (i.kind) {
      case "tree":
        key = "tree:" + treeSize(i, day) + ":" + treeColor(i.id)
        break
      case "stone":
      case "fiber":
      case "berry":
        key = i.kind
        break
      default:
        return model(i, this.style, day)
    }
    let base = this.templates.get(key)
    if (!base) {
      base = model(i, this.style, day)
      this.templates.set(key, base)
    }
    const copy = base.clone()
    this.shared.add(copy)
    return copy
  }
  remove(m: THREE.Mesh) {
    m.removeFromParent()
    if (!this.shared.has(m)) releaseGeometry(m)
  }
  dispose() {
    for (const m of this.templates.values()) releaseGeometry(m)
    this.templates.clear()
  }
}
export function releaseGeometry(m: THREE.Object3D) {
  m.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) o.geometry.dispose()
  })
}

export function model(i: Item, style: Style, day: number) {
  const a = new Art(style),
    b = a.box,
    r = a.round,
    soft = a.soft,
    w = soft ? "#a7644b" : oak
  const leg = (x: number, z: number, h: number) => {
    for (const t of [-1, 1]) for (const j of [-1, 1]) b(dark, x * t, h / 2, z * j, 0.117, h, 0.117)
  }
  switch (i.kind) {
    case "bed":
      leg(0.742, 1.052, 0.64)
      r(w, 0, 0.32, 0, 1.63, 0.38, 2.28)
      r(cream, 0, 0.56, 0, 1.57, 0.26, 2.19)
      r(w, 0, 0.735, -1.09, 1.73, 1.055, 0.135)
      r(maple, 0, 1.25, -1.09, 1.85, 0.127, 0.185)
      r("#fff3d2", 0, 0.796, -0.726, 1.15, 0.245, 0.55)
      r("#5662a1", 0, 0.72, 0.281, 1.596, 0.27, 1.66)
      r("#9da6d9", 0, 0.838, -0.452, 1.63, 0.12, 0.24)
      for (let k = -1; k <= 1; k++)
        for (let j = 0; j < 3; j++) a.star(cream, k * 0.48, 0.87, j * 0.48 - 0.14, 0.22, -Math.PI / 2)
      for (const t of [-1, 1]) a.orb(gold, t * 0.771, 1.353, -1.09, 0.16)
      // A tiny fox keeping watch from the pillow.
      if (i.id === "bed") {
        r("#d5642d", 0.38, 1.074, -0.584, 0.31, 0.342, 0.25)
        for (const k of [-1, 1]) a.add(twig, "#cf5824", 0.38 + k * 0.13, 1.483, -0.537, 0.137, 0.19, 0.155)
        r("#e77334", 0.38, 1.32, -0.536, 0.418, 0.3, 0.324)
        r(cream, 0.38, 1.26, -0.364, 0.288, 0.14, 0.06)
        for (const k of [-1, 1]) a.orb(dark, 0.38 + k * 0.103, 1.342, -0.36, 0.042)
        a.orb("#482635", 0.38, 1.29, -0.317, 0.051)
      }
      for (let j = -3; j <= 3; j++) b("#faf1dc", j * 0.19, 0.82, 1.109, 0.104, 0.105, 0.04)
      break
    case "bookcase":
    case "cupboard":
    case "wardrobe":
    case "chest": {
      const h = i.kind === "chest" ? 0.86 : 2.1,
        books = i.kind === "bookcase",
        wid = i.w,
        d = i.d
      if (soft) {
        a.orb(w, 0, h, 0, wid, 0.72, d)
        a.star(gold, 0, h + 0.17, d / 2, 0.32)
      }
      b(dark, 0, h / 2, -d * 0.4, wid, h, 0.1)
      for (const t of [-1, 1]) {
        r(w, t * (wid / 2 - 0.055), h / 2, 0, 0.117, h, d)
        if (!books) {
          r(w, t * wid * 0.24, h / 2, 0.02, wid * 0.465, h, d)
          r(maple, t * wid * 0.24, h / 2, d * 0.54, wid * 0.369, h * 0.825, 0.06)
          a.orb(gold, t * 0.103, h / 2, d * 0.63, 0.106)
        }
      }
      for (let k = 0; k < 5; k++) {
        const y = (k * h) / 4 + 0.061
        if (k === 0 || k === 4 || books) r(k === 4 ? maple : w, 0, y, 0, wid + 0.105, 0.105, d + 0.106)
        if (books && k < 4)
          for (let j = 0; j < 9; j++) {
            const ht = 0.22 + 0.17 * Math.abs(Math.cos(k * 9 + j * 4))
            const x = (j - 4) * 0.145
            b(colors[(j + k * 5) % 8], x, y + ht / 2 + 0.064, 0.035, 0.124, ht, d * 0.68)
            b(cream, x, y + 0.137, 0.239, 0.12, 0.028, 0.016)
          }
      }
      if (books) {
        a.plant(0.48, h + 0.112, 0)
        a.disc(maple, -0.39, h + 0.154, 0, 0.39, 0.092)
        a.orb("#528a9f", -0.39, h + 0.45, 0.028, 0.44)
        a.orb("#a1c36e", -0.43, h + 0.5, 0.162, 0.234, 0.174, 0.12)
      } else {
        for (const k of [-1, 1]) {
          b(cream, k * wid * 0.24, h * 0.77, d * 0.59, wid * 0.28, 0.056, 0.059)
          b(dark, k * wid * 0.24, 0.192, d * 0.56, wid * 0.31, 0.035, 0.066)
        }
        if (i.kind === "wardrobe") {
          a.star(gold, 0, h * 0.84, d * 0.59, 0.24)
          a.plant(0.31, h + 0.13, -0.02)
        }
      }
      break
    }
    case "lamp":
      r(w, 0, 0.32, 0, 0.67, 0.63, 0.67)
      r(maple, 0, 0.37, 0.344, 0.52, 0.34, 0.074)
      a.orb(gold, 0, 0.391, 0.394, 0.09)
      b(maple, 0, 0.61, 0, 0.7, 0.105, 0.7)
      a.lantern(0, 0.68, 0)
      break
    case "desk":
    case "table":
    case "workbench":
    case "sink":
    case "stove":
      leg(i.w * 0.415, i.d * 0.38, 0.818)
      r(maple, 0, 0.85, 0, i.w, 0.128, i.d)
      if (i.kind === "desk") {
        for (let j = 0; j < 3; j++)
          b(colors[6 - j], 0.347, 0.935 + j * 0.055, 0.095, 0.308, 0.049, 0.289, 0, 0.15 * j)
        a.plant(0.62, 0.908, -0.05)
        a.lantern(-0.613, 0.9, 0)
        b(cream, 0, 0.927, 0, 0.526, 0.04, 0.38, 0, -0.18)
      }
      if (i.kind === "sink" || i.kind === "stove") {
        r("#58707a", 0, 0.445, 0, i.w, 0.85, 0.9)
        b(cream, 0, 0.9, 0, i.w, 0.12, 1)
        for (const k of [-1, 1]) a.disc("#314653", k * 0.348, 0.98, 0, 0.441, 0.044)
      }
      if (i.kind === "sink") {
        r("#e1ece7", 0, 1, 0, 1.22, 0.125, 0.7)
        r("#659bb7", 0, 1.061, 0, 1, 0.04, 0.5)
        b("#93a3a9", 0, 1.22, -0.344, 0.08, 0.52, 0.08)
        b("#dde9ec", 0, 1.469, -0.23, 0.08, 0.076, 0.28)
      }
      if (i.kind === "stove") {
        b(dark, 0, 0.48, 0.474, 1.12, 0.56, 0.05)
        b("#e68a43", 0, 0.43, 0.504, 0.85, 0.29, 0.04)
        for (let j = -2; j <= 2; j++) a.orb(cream, j * 0.214, 0.768, 0.482, 0.09)
        a.disc("#cb4836", -0.31, 1.148, 0, 0.46, 0.307)
        a.disc("#ffaf4f", -0.31, 1.313, 0, 0.489, 0.067)
        a.orb(dark, -0.31, 1.389, 0, 0.11)
      }
      if (i.kind === "table") {
        a.plant(0, 0.92, 0)
        a.disc(cream, -0.63, 0.93, 0.11, 0.42, 0.04)
        a.orb("#cb533d", -0.63, 1.07, 0.1, 0.24)
      }
      if (i.kind === "workbench") {
        b(dark, 0, 1.31, -0.4, i.w, 0.9, 0.11)
        for (let j = 0; j < 7; j++) r(colors[j], (j - 3) * 0.21, 1.31, -0.3, 0.13, 0.51, 0.12)
      }
      break
    case "sofa":
      r(teal, 0, 0.38, 0, 3, 0.69, 1)
      r("#3f958b", 0, 0.86, -0.39, 3, 0.9, 0.26)
      for (const t of [-1, 1]) r(cream, t, 1, 0, 0.51, 0.567, 0.21)
      break
    case "seat": {
      const c = ["#ac76c5", "#edaf43", "#548fc9", "#d85f59"][Number(i.id.at(-1))] || teal
      const cushion = soft ? a.orb : a.round
      cushion(c, 0, 0.278, 0, 1.075, 0.558, 1.04)
      cushion(c, 0, 0.52, -0.303, 1, 0.74, 0.56)
      a.disc(c, 0, 0.084, 0, 0.98, 0.093)
      for (const k of [-1, 1]) cushion(c, k * 0.388, 0.409, 0.048, 0.349, 0.454, 0.664)
      a.disc(c, 0, 0.53, 0, 0.826, 0.128)
      a.star(cream, 0, 0.703, -0.012, 0.2)
      for (let j = -2; j <= 2; j++) b(cream, j * 0.126, 0.226, 0.518, 0.061, 0.022, 0.017)
      break
    }
    case "rug":
      for (const [j, c] of [
        "#773943",
        "#e1a557",
        "#fae4bd",
        "#ac5f4c",
        "#e6b973",
        "#fbe1ab",
        "#e2b473",
        "#fae4bc",
      ].entries())
        a.disc(c, 0, 0.014 + j * 0.006, 0, 4 - j * 0.226, 0.014)
      for (let j = 0; j < 32; j++)
        a.disc(cream, 1.73 * Math.cos(j * 0.19635), 0.05, 1.73 * Math.sin(j * 0.19635), 0.092, 0.012)
      break
    case "stars":
      r(maple, 0, 1.893, 0, 1.81, 1.37, 0.09)
      b("#353655", 0, 1.89, 0.056, 1.65, 1.22, 0.04)
      for (let j = -2; j <= 2; j++)
        a.star(gold, j * 0.314, 1.91 + Math.sin(j * 2) * 0.22, 0.095, j === 0 ? 0.55 : 0.249)
      break
    case "moon":
      for (let j = -8; j <= 8; j++) {
        const y = 2.49 + 0.218 * Math.abs(Math.sin(j * 0.38))
        b("#703d28", j * 0.395, y, 0, 0.42, 0.031, 0.046)
        if (j % 2 === 0) {
          a.disc(cream, j * 0.395, y - 0.1, 0.09, 0.053, 0.236)
          a.orb("#ffcb53", j * 0.395, y - 0.32, 0.112, 0.3)
          a.orb("#ffefae", j * 0.395 + 0.066, y - 0.292, 0.172, 0.238)
        } else a.star(cream, j * 0.395, y - 0.106, 0.072, 0.163)
      }
      break
    case "stairs":
      for (let j = 0; j < 9; j++) {
        const y = i.f ? 1.18 - j * 0.12 : 0.078 + (8 - j) * 0.246
        b(j % 2 ? oak : maple, 0, y / 2, j * 0.315 - 1.27, 1.55, y, 0.32)
        b(cream, 0.71, y + 0.37, j * 0.315 - 1.27, 0.082, 0.76, 0.088)
      }
      break
    case "window":
      a.window(0, 0, i.hp === 0, i.hp < 50)
      break
    case "gate":
    case "door":
      for (const k of [-1, 1]) {
        b(dark, k, 0.82, 0, 0.16, 1.68, 0.208)
        a.lantern(k, 1.67, 0)
      }
      if (i.hp) {
        for (let j = -3; j <= 3; j++) b(j % 2 ? maple : w, j * 0.242, 0.34, 0, 0.225, 0.65, 0.135)
      }
      break
    case "tree": {
      const size = treeSize(i, day)
      a.disc(dark, 0, 0.163, 0, 0.73, 0.33)
      a.disc(maple, 0, 0.34, 0, 0.61, 0.018)
      if (!size) break
      a.add(cone, w, 0, 1.29 * size, 0, 0.67 * size, 2.58 * size, 0.67 * size)
      const c = treeColor(i.id)
      for (let j = 0; j < 3; j++) {
        if (soft)
          a.add(
            twig,
            c,
            0,
            (j * 0.94 + 2.65) * size,
            0,
            (3.9 - j * 0.61) * size,
            2.92 * size,
            (3.88 - j * 0.61) * size,
          )
        else
          a.leaf(
            c,
            j === 0 ? -0.63 * size : j === 1 ? 0.72 * size : 0,
            (2.68 + j * 0.711) * size,
            0,
            2.97 * size,
            2.7 * size,
            3.14 * size,
          )
      }
      break
    }
    case "board": {
      // A low board game between the cushions.
      a.disc("#794438", 0, 0.141, 0, 0.94, 0.18)
      a.disc("#e0aa67", 0, 0.254, 0, 1.017, 0.107)
      for (let j = 0; j < 16; j++)
        b(
          ((j % 4) + Math.floor(j / 4)) % 2 ? "#417579" : "#fff0c3",
          -0.238 + (j % 4) * 0.158,
          0.316,
          -0.24 + Math.floor(j / 4) * 0.158,
          0.154,
          0.037,
          0.154,
        )
      for (const j of [2, 5, 11, 13])
        a.orb(
          j < 8 ? "#bc3a50" : gold,
          -0.238 + (j % 4) * 0.158,
          0.397,
          -0.24 + Math.floor(j / 4) * 0.158,
          0.122,
        )

      break
    }
    case "coffee": {
      b("#bf6b39", 0, 0.421, 0, 2.1, 0.126, 1.03)
      for (const side of [-1, 1]) b(dark, 0 + side * 0.772, 0.225, 0, 0.15, 0.452, 0.852)
      for (let i = 0; i < 3; i++)
        b(["#bb5156", "#f8c55f", "#338d89"][i], -0.48, 0.511 + i * 0.081, 0, 0.421, 0.066, 0.53, 0, 0.14 * i)
      a.plant(0.4, 0.502, -3.49)

      break
    }
    case "cabinet": {
      for (let i = 0; i < 4; i++) {
        b(i % 2 ? "#a65e43" : "#c97b4b", 0, 0.447, -1.485 + i * 0.99, 1.566, 0.893, 0.93)
        b(cream, 0, 0.94, -1.485 + i * 0.99, 1.6, 0.072, 0.936)
      }
      a.plant(-0.06, 1.01, -1.495)
      a.lantern(0.06, 1, 1.175)

      break
    }
    case "well":
      a.disc("#866762", 0, 0.317, 0, 1.36, 0.62)
      a.disc("#72c0c5", 0, 0.635, 0, 1.1, 0.04)
      for (let j = 0; j < 12; j++)
        r(
          j % 2 ? "#b4917b" : "#af8666",
          Math.cos((j * Math.PI) / 6) * 0.594,
          0.673,
          Math.sin((j * Math.PI) / 6) * 0.594,
          0.24,
          0.24,
          0.318,
          0,
          (-j * Math.PI) / 6,
        )
      for (const k of [-1, 1]) {
        b(oak, k * 0.57, 1.23, 0, 0.124, 1.4, 0.15)
        b("#486e89", 0, 2.046, k * 0.35, 1.78, 0.178, 0.872, k * 0.414)
      }
      b(dark, 0, 1.575, 0, 1.48, 0.125, 0.126)
      b(cream, 0.16, 1.31, 0, 0.043, 0.68, 0.04)
      a.disc(maple, 0.16, 0.944, 0, 0.38, 0.358)
      break
    case "berry":
      for (let j = 0; j < 7; j++) {
        const x = 0.342 * Math.sin(j * 4),
          z = 0.32 * Math.cos(j * 4)
        a.leaf(j % 2 ? "#377348" : "#77a645", x, 0.31, z, 0.61, 0.66, 0.65)
        a.orb("#e44447", x, 0.641, z, 0.165)
        a.orb("#fc7476", x + 0.12, 0.591, z + 0.1, 0.144)
      }
      break
    case "fiber":
    case "stone":
      for (let j = 0; j < 8; j++)
        a.leaf(
          i.kind === "stone" ? "#99a2ad" : j % 2 ? "#edc865" : "#649443",
          0.374 * Math.sin(j * 4),
          0.251,
          0.332 * Math.cos(j * 4),
          0.31,
          i.kind === "stone" ? 0.45 : 0.89,
          0.297,
        )
      break
    case "slow_mat":
      b(i.charges ? "#31b5a3" : "#645d58", 0, 0.066, 0, 2, 0.069, 2)
      for (let k = -2; k <= 2; k++) b(gold, 0, 0.12, k * 0.37, 1.9, 0.038, 0.105)
      break
    default:
      r("#de6991", 0, 0.6, 0, 0.75, 1.1, 0.75)
      a.star(cream, 0, 0.6, 0.4, 0.4)
  }
  return a.mesh(true)
}
