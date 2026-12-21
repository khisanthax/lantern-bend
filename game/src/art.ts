import {heavyKinds,exteriorKinds,maximum} from "./defense"
import { furnishing, ordinaryFurniture } from "./furniture"
import { crown } from "./canopy"
import { painted, finish } from "./paint"
import { rise, treads, run } from "./content"
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { firstLook, irises, lips, colors, skins, hairColors, type Item, type Look } from "./content"
export type Style = "Blocky" | "Storybook"
const box = new THREE.BoxGeometry(),
  ball = new THREE.SphereGeometry(0.5, 8, 6),
  compactBall=new THREE.SphereGeometry(.5,6,4),
  poly = new THREE.DodecahedronGeometry(0.54),
  cylinder = new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  cone = new THREE.CylinderGeometry(0.32, 0.5, 1, 12),
  twig = new THREE.ConeGeometry(0.5, 1, 8),
  bevel = new RoundedBoxGeometry(1, 1, 1, 1, 0.14)
// A gathered cover. Sculpt the seat and ridges in the surface itself so the
// pleats take light when the chair turns, without intersecting shells.
function cushionCover() {
  const g = new THREE.SphereGeometry(0.5, 52, 18),
    p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i),
      a = Math.atan2(x, z)
    const radial = Math.hypot(x, z),
      fold = Math.cos(a * 13 + 0.6 * Math.sin(11 * y))
    const tuck = Math.max(0, fold) ** 5 * radial * 0.103
    const d = 1.078 + Math.sin(5 * a) * 0.024 - tuck * 1.6
    const top = Math.max(0, y) * 2
    p.setXYZ(
      i,
      x * d,
      y * 0.76 + 0.421 - top * (0.33 * Math.exp(-radial * radial * 17) + z * 0.54 + tuck),
      z * d,
    )
  }
  g.computeVertexNormals()
  return g
}
const cover = cushionCover()
const pattern = new THREE.Shape()
for (let j = 0; j < 10; j++) {
  const a = (j * Math.PI) / 5,
    r = j % 2 ? 0.225 : 0.5
  pattern[j ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r)
}
const starShape = new THREE.ExtrudeGeometry(pattern, { depth: 0.08, bevelEnabled: false })
const flat = painted(false),
  ink = painted(true), flatFade=painted(false,true),inkFade=painted(true,true)
export function fadeScenery(mesh:THREE.Mesh,fade:boolean){
  mesh.traverse(o=>{
    if(o instanceof THREE.Mesh){if(o.material===flat||o.material===flatFade)o.material=fade?flatFade:flat;else if(o.material===ink||o.material===inkFade)o.material=fade?inkFade:ink}
    if(o instanceof THREE.LineSegments)o.visible=!fade
  })
}
const edge = new THREE.LineBasicMaterial({ color: 0x231622, transparent: true, opacity: 0.55 })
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
    surface: number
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
  surface: number | null = null
  soft: boolean
  constructor(public style: Style,public compact=false) {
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
    const surface =
      this.surface ??
      (["#ffcf64", "#fff4a0", "#ffed83", "#fff2a3"].includes(c)
        ? finish.flame
        : c === gold
          ? finish.brass
          : g === box || g === bevel
            ? finish.timber
            : finish.wash)
    this.parts.push({ g, surface, color: c, x, y, z, w, h, d, rx, ry, rz })
    this.size += 3 * (g.index?.count ?? g.attributes.position.count)
  }
  private geometry() {
    const marks = new Float32Array((this.size / 3) * 4),
      uv = new Float32Array((this.size / 3) * 2)
    const positions = new Float32Array(this.size)
    const normals = new Float32Array(this.size)
    const colors = new Float32Array(this.size)
    const p = new THREE.Vector3(),
      k = new THREE.Color(),
      q = new THREE.Quaternion(),
      euler = new THREE.Euler()
    let index = 0
    for (const { g, surface, color, x, y, z, w, h, d, rx, ry, rz } of this.parts) {
      const a = g.attributes.position,
        b = g.attributes.normal
      k.set(color)
      q.setFromEuler(euler.set(rx, ry, rz))
      for (let i = 0; i < (g.index?.count ?? a.count); i++) {
        const j = g.index ? g.index.getX(i) : i
        const ax = Math.abs(b.getX(j)),
          ay = Math.abs(b.getY(j))
        const l = ax > 0.75 ? d : w,
          v = ay > 0.75 ? d : h
        const u0 = g.attributes.uv.getX(j),
          v0 = g.attributes.uv.getY(j)
        const turn = surface === finish.bark || (surface === finish.timber && v > l)
        const n = index / 3,
          offset = n * 4
        uv[n * 2] = u0
        uv[n * 2 + 1] = v0
        marks[offset] = (turn ? v0 * v : u0 * l) + x + z
        marks[offset + 1] = (turn ? u0 * l : v0 * v) + y + z
        marks[offset + 2] = surface
        marks[offset + 3] = g === box ? Math.min(1, Math.min(l, v) * 5) : 0
        p.set(a.getX(j) * w, a.getY(j) * h, a.getZ(j) * d).applyQuaternion(q)
        positions[index] = p.x + x
        positions[index + 1] = p.y + y
        positions[index + 2] = p.z + z
        p.set(b.getX(j) / w, b.getY(j) / h, b.getZ(j) / d)
          .normalize()
          .applyQuaternion(q)
          .toArray(normals, index)
        k.toArray(colors, index)
        if (g === cover) {
          const crease =
            1 -
            Math.pow(
              Math.max(0, Math.cos(13 * Math.atan2(a.getX(j), a.getZ(j)) + 0.62 * Math.sin(a.getY(j) * 10))),
              5,
            ) *
              0.64
          for (let channel = 0; channel < 3; channel++) colors[index + channel] *= crease
        }
        index += 3
      }
    }
    const out = new THREE.BufferGeometry()
    out.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
    out.setAttribute("stroke", new THREE.BufferAttribute(marks, 4))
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
  ) => this.add(this.compact?box:bevel, c, x, y, z, w, h, d, rx, ry, rz)
  orb = (c: string, x: number, y: number, z: number, w: number, h = w, d = w) =>
    this.add(this.compact?compactBall:ball, c, x, y, z, w, h, d)
  disc = (c: string, x: number, y: number, z: number, w: number, h: number, d = w) =>
    this.add(cylinder, c, x, y, z, w, h, d)
  star = (c: string, x: number, y: number, z: number, w: number, rx = 0) =>
    this.add(starShape, c, x, y, z, w, w, w, rx)
  leaf = (c: string, x: number, y: number, z: number, w: number, h: number, d: number) =>
    this.add(this.soft ? ball : poly, c, x, y, z, w, h, d)
  plant(x: number, y: number, z: number) {
    this.add(cone, "#bb5633", x, y + 0.12, z, 0.33, 0.26, 0.33, Math.PI)
    if (this.soft) {
      this.disc("#61372b", x, y + 0.25, z, 0.385, 0.09)
      for (let n = 0; n < 15; n++) {
        const angle = 2.4 * n,
          dx = Math.sin(angle),
          dz = Math.cos(angle),
          r = 0.18 - 0.008 * n
        this.add(
          ball,
          ["#4a5732", "#839042", "#b3a846"][n % 3],
          x + dx * r,
          y + 0.34 + 0.017 * n,
          z + dz * r,
          0.133,
          0.054,
          0.391,
          0.51 - n * 0.12,
          angle,
          dx * 0.31,
        )
      }
      return
    }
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
    if (this.soft) {
      for (let j = 0; j < 14; j++) {
        const a = (Math.PI * j) / 7
        this.box(
          "#c47b34",
          x + Math.sin(a) * 0.224,
          y + 0.638,
          z + Math.cos(a) * 0.224,
          0.016,
          0.423,
          0.017,
          -0.208,
          a,
        )
      }
      this.disc("#714032", x, y + 0.848, z, 0.349, 0.042)
    }
    this.disc(cream, x, y + 0.45, z, 0.55, 0.046)
    this.orb("#fff4a0", x, y + 0.8, z, 0.22)
  }
  window(x: number, z: number, broken = false, crack = false) {
    const b = this.box
    if (this.soft) {
      if (z !== 0) b("#352724", x, 1.62, z - 0.05, 2.16, 2, 0.13)
      if (!broken) {
        this.surface = finish.glass
        b("#537489", x, 1.62, z + 0.034, 1.93, 1.81, 0.07)
        this.surface = null
      }
      for (const sign of [-1, 1]) {
        b("#653c2d", x + sign, 1.62, z + 0.12, 0.15, 2.02, 0.22)
        b("#ad8159", x + sign * 0.92, 1.62, z + 0.16, 0.052, 1.89, 0.137)
        b(oak, x, 1.62 + sign * 0.94, z + 0.13, 2.15, 0.14, 0.25)
        b("#936547", x + sign * 0.31, 1.62, z + 0.116, 0.046, 1.77, 0.068)
      }
      b("#d2b184", x, 1.62, z + 0.11, 1.88, 0.049, 0.069)
      b("#b17d52", x, 0.712, z + 0.185, 2.24, 0.122, 0.44)
      b(dark, x, 2.65, z + 0.135, 2.27, 0.086, 0.32)
      if (crack || broken)
        for (let j = 0; j < 6; j++)
          b(
            "#312928",
            x + 0.26 * Math.sin(j),
            1.51 + 0.26 * Math.cos(j),
            z + 0.156,
            0.026,
            0.59,
            0.027,
            0,
            0,
            -j,
          )
      return
    }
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
    if (this.soft && outline && this.size < 55000 && !this.parts.some((p) => p.g === cover))
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 38), edge))
    return m
  }
}
export function avatar(style: Style, l: Look, sit = false, monster = false,gear:Record<string,string>={},compact=false) {
  const a = new Art(style,compact),
    b = a.round,
    head = a.soft ? a.orb : b
  const joints: THREE.Mesh[] = []
  const skin = monster ? "#93a181" : skins[l.skin],
    hair = monster ? "#3f514e" : hairColors[l.dye],
    trim = monster ? 0 : (l.details ?? 0),
    shirt = monster ? "#705557" : trim & 64 ? "#217965" : trim & 128 ? "#d9484e" : colors[l.shirt],
    pants = monster ? "#425970" : trim & 256 ? "#788356" : colors[l.pants],
    shoe = colors[l.feet]
  const cut=monster?0:l.cut||0,locks=monster?0:l.locks||0
  for (const s of [-1, 1]) {
    const leg = new Art(style,compact),
      arm = new Art(style,compact)
    const shin = new Art(style,compact)
    leg.round(pants, 0, -0.088, sit ? 0.23 : 0, 0.24, sit ? 0.43 : 0.265, 0.25, sit ? -1.4 : 0)
    shin.round(l.bottom === 1 ? skin : pants, 0, -0.052, sit ? 0.41 : 0, 0.22, 0.219, 0.23)
    shin.round(shoe, 0, -0.136, sit ? 0.5 : 0.045, 0.255, l.shoe === 1 ? 0.32 : 0.2, 0.36)
    shin.round(l.shoe === 2 ? gold : cream, 0, -0.205, sit ? 0.51 : 0.055, 0.26, 0.065, 0.38)
    if (trim & 256) {
      leg.round("#8b9352", s * 0.109, -0.147, 0, 0.096, 0.164, 0.19)
      shin.round(pants, 0, -0.063, 0, 0.24, 0.228, 0.24)
    }
    if (trim & 512) {
      shin.round("#d4ddee", 0, -0.114, 0.044, 0.279, 0.291, 0.389)
      shin.round("#424460", 0, -0.192, 0.056, 0.285, 0.083, 0.403)
    }
    if (!monster && (l.details ?? 0) & 2) leg.round("#ffc968", 0, -0.166, 0, 0.248, 0.131, 0.317)
    if (!monster && (l.details ?? 0) & 4) {
      shin.round("#ffb239", 0, -0.09, 0, 0.287, 0.405, 0.305)
      shin.round("#ffc952", 0, -0.143, 0.108, 0.29, 0.21, 0.306)
    }
    const foot = leg.mesh(true),
      knee = shin.mesh(true)
    knee.position.y = -0.2
    foot.add(knee)
    foot.position.set(s * 0.139, 0.458, 0)
    joints.push(foot)
    arm.round(shirt, 0, -0.19, monster ? 0.24 : 0, 0.183, 0.445, 0.26, monster ? -1.25 : -0.15, 0, s * 0.14)
    if(cut===1)arm.round(skin,s*.017,-.287,.035,.195,.24,.277)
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
  if(cut===2)for(const side of [-1,1])b(cream,side*.22,.7,.18,.05,.5,.04)
  if(cut===3){
    b(shirt,0,1,-.22,.67,.32,.37)
    b(shirt,0,.61,.198,.38,.15,.08)
    for(const side of [-1,1])b(cream,side*.085,.876,.2,.024,.18,.027)
  }
  if(cut===4){
    b("#493644",0,.716,.19,.16,.51,.034)
    for(const side of [-1,1])b(cream,side*.13,.89,.219,.095,.21,.05,0,0,-side*.6)
  }
  if(cut===5||(!monster&&l.bottom===2&&l.cut!==undefined)){
    b(cut===5?shirt:pants,0,.433,0,.65,.215,.444)
    b(cream,0,.346,0,.67,.05,.457)
  }
  const face=monster?0:l.face||0
  head(skin, 0, 1.292, 0, [0.71,.79,.657][face], [0.662,.623,.716][face], 0.606)
  for (const sign of [-1, 1]) {
    a.orb(skin, sign * 0.35, 1.27, 0, 0.125, 0.161, 0.11)
    if (a.soft || (!monster && l.brow!==undefined)) {
      const brow=monster?0:l.brow||0
      b(monster||l.browTint===undefined?hair:hairColors[l.browTint], sign * 0.139, 1.403, 0.28, 0.115, brow===2?.052:.031, 0.036, 0, 0, sign * [.18,-.28,0][brow])
      a.orb(monster ? "#444339" : cream, sign * 0.133, 1.31, 0.282, 0.148, 0.143, 0.083)
      if(sign===1){const n=monster?0:l.nose||0;a.orb(skin,0,1.24,.311,[.076,.116,.058][n],[.075,.061,.111][n],.066)}
      if(monster||l.spots!==0)for (let j = 0; j < 3; j++)
        a.orb("#9b5342", sign * (0.184 + j * 0.024), 1.225 + 0.023 * (j % 2), !monster&&l.brow!==undefined?(a.soft?.262-j*.014:.306):.309, 0.016)
      for (let j = 0; j < 3; j++)
        b("#653536", sign * 0.223, 0.56 + 0.13 * j, 0.17, 0.064, 0.018, 0.017, 0, 0, sign * -0.37)
    }
    a.orb(
      monster ? (a.soft?"#faeab6":"#2b1620") : irises[l.iris||0],
      sign * 0.133,
      1.307,
      0.307,
      monster?.091:[.091,.117,.08][l.eyes||0],
      monster ? 0.118 : [.111,.078,.134][l.eyes||0],
      0.065,
    )
    a.orb(cream, sign * 0.133 - 0.012, 1.33, 0.341, 0.028)
    a.orb(monster ? "#689a60" : "#e18068", sign * 0.212, 1.222, !monster&&l.brow!==undefined&&a.soft?.234:.297, 0.09, 0.044, 0.023)
    const mouth=monster?0:l.mouth||0
    b(monster?"#48232b":lips[l.lip||0], sign * (mouth===1?.05:.037), 1.196, 0.309, mouth===1?.115:.087, mouth===2?.049:.026, 0.018, 0, 0, sign * [.32,.49,0][mouth])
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
    if(l.locks===0&&l.hair===1)for(let j=-2;j<=2;j++)a.orb(hair,j*.126,1.673+.042*Math.cos(j),.127,.225)
    if(locks===1)b(hair,0,1.256,-.242,.77,.69,.251)
    if(locks===2||locks===3)for(const side of [-1,1])for(let j=0;j<5;j++)
      a.orb(hair,side*(.337+.043*Math.sin(j*2)),1.57-j*.137,.07,locks===2?.19:.265,.247,.33)
    if(locks===4)a.orb(hair,0,1.328,-.432,.423,.789,.42)
    if(locks===5)for(const side of [-1,1])b(hair,side*.159,1.502,.295,.323,.158,.112,0,0,side*.16)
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
  if (!monster) {
    const bits = l.details ?? 0
    if (bits & 64)
      for (const side of [-1, 1]) {
        b("#f4dac3", 0, 0.805, side * 0.207, 0.564, 0.093, 0.046)
        for (const j of [-1, 0, 1])
          b("#d99e47", j * 0.168, 0.708, side * 0.212, 0.122, 0.122, 0.044, 0, 0, 0.785)
      }
    if (bits & 128)
      for (const side of [-1, 1]) {
        a.orb("#ffca67", 0, 0.796, side * 0.217, 0.297, 0.297, 0.059)
        b("#ef8753", 0, 0.716, side * 0.25, 0.48, 0.07, 0.032)
      }
    if (bits & 1) {
      for (const side of [-1, 1]) {
        b("#803e48", 0, 0.76, side * 0.199, 0.577, 0.43, 0.042)
        for (const j of [-1, 0, 1]) {
          b("#ffbb79", j * 0.18, 0.76, side * 0.225, 0.026, 0.43, 0.015)
          b("#ffbb79", 0, 0.76 + j * 0.135, side * 0.225, 0.58, 0.026, 0.015)
        }
      }
    }
    if (bits & 8)
      for (const side of [-1, 1])
        for (let j = 0; j < 5; j++)
          a.orb(j === 4 ? gold : hair, side * (0.385 + 0.028 * Math.sin(j)), 1.45 - j * 0.132, -0.14, 0.192)
    if (bits & 16) {
      for (const sign of [-1, 1]) {
        a.orb("#39283c", 0.17 * sign, 1.31, 0.331, 0.31, 0.283, 0.052)
        a.orb("#426378", 0.17 * sign, 1.31, 0.358, 0.245, 0.224, 0.051)
        a.orb(cream, 0.17 * sign + 0.04, 1.357, 0.39, 0.064)
      }
      b(gold, 0, 1.32, 0.34, 0.1, 0.036, 0.037)
    }
    if (bits & 32) {
      b("#51ccad", 0, 0.973, 0, 0.69, 0.171, 0.522)
      b("#309481", -0.163, 0.79, 0.24, 0.16, 0.42, 0.063)
    }
  }
  if (monster) {
    for (const j of [-1, 1]) b("#322835", j * 0.166, 1.391, 0.324, 0.194, 0.053, 0.047, 0, 0, j * 0.32)
    if (a.soft) {
      for (const j of [-1, 1]) {
        b("#4d3934", j * 0.14, 0.78, 0.193, 0.165, 0.27, 0.035, 0, 0, 0.1 * j)
        b("#94816b", j * 0.14, 0.78, 0.215, 0.138, 0.216, 0.026, 0, 0, 0.1 * j)
        a.orb("#f6dc87", j * 0.173, 1.293, 0.307, 0.063)
        b("#ddd09b", j * 0.047, 1.169, 0.321, 0.044, 0.061, 0.016)
      }
    }
    a.orb("#884225", 0, 1.668, 0, 0.83, 0.28, 0.73)
    b("#679452", 0, 1.88, 0, 0.105, 0.2, 0.11)
  }
  const metal="#92adbd"
  if(gear.body)b(gear.body==="camouflage_coat"?"#688159":gear.body==="cloth_vest"?teal:metal,0,.85,0,.63,.46,.46)
  if(gear.head)b(gear.head==="hat"?oak:metal,0,1.67,0,.88,.24,.79)
  if(gear.neck)b("#d84444",0,1.1,0,.69,.14,.54)
  if(gear.pack)b("#92552f",0,.88,-.28,.53,gear.pack==="large_pack"?.68:.45,.26)
  if(gear.belt)b(dark,0,.68,0,.66,.12,.49)
  if(gear.arms)b(gear.arms==="wood_shield"?oak:metal,-.49,.8,.25,.49,.64,.12)
  for(const sign of [-1,1]){
   if(gear.hands)b(metal,sign*.42,.61,.07,.22,.2,.22)
   if(gear.legs)b(gear.legs==="cloth_pants"?teal:oak,sign*.16,.51,0,.29,.25,.32)
   if(gear.feet&&!sit)b(gear.feet==="runner_boots"?gold:oak,sign*.16,.11,.08,.29,.17,.4)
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
  constructor(style: Style,readonly compact=false) {
    this.template = avatar(style, firstLook, false, true,{},compact)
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
  for (const j of [0, 2]) {
    limbs[j].scale.y = 1
    limbs[j].children.at(-1)!.rotation.x = 0
  }
  limbs[0].rotation.x = cycle
  limbs[2].rotation.x = -cycle
  limbs[1].rotation.x = sit ? -0.42 : monster ? -0.12 * Math.sin(t * 0.006) : -cycle * 0.76
  limbs[3].rotation.x = sit ? -0.42 : monster ? -0.12 * Math.sin(t * 0.006) : cycle * 0.76 - swing * 1.38
}
export function jumpPose(body:THREE.Mesh,height:number,swing:number){
  const limbs=body.userData.joints as THREE.Mesh[]
  if(!limbs)return
  const lift=Math.min(1,height/.35)
  for(const index of [0,2]){const leg=limbs[index];leg.rotation.x=-.45*lift;leg.children.at(-1)!.rotation.x=.78*lift}
  limbs[1].rotation.x=-.9*lift
  limbs[3].rotation.x=-.68*lift-1.38*swing
}
// Alternate a planted sole with one swinging to the next tread. Solve in the
// sagittal plane so stopping, turning or restoring a save needs no animation clock.
export function climbPose(body: THREE.Mesh, phase: number, facing: number, held: boolean) {
  const limbs = body.userData.joints as THREE.Mesh[]
  for (const j of [0, 1]) {
    const index = Math.floor(phase),
      u = phase - index,
      planted = index % 2 === j
    const center = index + 0.5
    const foot = THREE.MathUtils.clamp(center + (planted ? 0 : 2 * u - 1), 0, treads)
    const lift = planted ? 0 : 0.116 * Math.sin(u * Math.PI)
    const ahead = ((foot - phase) * facing * run) / treads
    const drop = 0.411 - ((foot - phase) * rise) / treads - lift
    const leg = limbs[j * 2],
      knee = leg.children.at(-1)!
    const length = Math.hypot(drop, ahead)
    const bend = Math.acos(Math.min(1, length / 0.49))
    leg.rotation.x = -Math.atan2(ahead, drop) - bend
    leg.scale.y = Math.max(1, length / 0.42)
    knee.rotation.x = 2 * bend
    limbs[j * 2 + 1].rotation.x = held ? -1.23 : Math.cos(phase * Math.PI + j * Math.PI) * 0.49 * facing
  }
}
export function tool(style: Style, held: string) {
  const a = new Art(style)
  a.round("#814228", 0, -0.38, 0.245, 0.085, 0.09, 0.68)
  if (held === "cup"||held==="bucket") {
    a.disc("#8ee1da", 0, -0.32, 0.36, 0.16, 0.31)
    a.disc("#2f5664", 0, -0.159, 0.36, 0.135, 0.015)
  }else if(/sword|spear/.test(held)){
 const metal=held.startsWith("wood")?"#daae74":held.startsWith("steel")?"#d6f4fc":"#96aabe"
 a.box(metal,0,-.38,.83,.08,.12,held.includes("spear")?1.52:.88)
 a.round("#ebb340",0,-.38,.39,.14,.48,.07)
 }else if(/bow|sling/.test(held)){
 a.round("#754626",0,-.38,.55,.72,.1,.08)
 a.box("#f2d599",0,-.38,.23,.7,.02,.02)
 }else if (held.endsWith("axe")||held.endsWith("pick")) {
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
  return id === "pine" ? 5 : n % 6
}

// Only these scenery variants are interchangeable. Keep private mesh transforms
// for picking and occlusion. This cache is bounded and belongs to one style.
export class Scenery {
  private readonly templates = new Map<string, THREE.Mesh>()
  private readonly shared = new WeakSet<THREE.Mesh>()
  constructor(private readonly style: Style) {}
  create(i: Item, day: number, distant=false) {
    let key: string
    switch (i.kind) {
      case "tree":
        key = "tree:" + treeSize(i, day) + ":" + treeColor(i.id)+":"+Number(distant)
        break
      case "stone":
      case "fiber":
      case "berry":
        key = i.kind
        break
      default:
        if(furnishing(i.kind)){key=i.kind+":"+Number(i.hp>0);break}
        return model(i, this.style, day)
    }
    let base = this.templates.get(key)
    if (!base) {
      base = model(i, this.style, day,distant)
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

function debris(parent: THREE.Mesh, style: Style, glass = false) {
  const a = new Art(style)
  for (let j = 0; j < 9; j++)
    a.box(
      glass ? "#ace7fa" : "#e9ac70",
      0.64 * Math.sin(j),
      0.35 * Math.sin(j * 7),
      0.64 * Math.cos(j),
      0.08,
      0.17,
      0.048,
      j,
      0,
      j,
    )
  const m = a.mesh()
  m.name = "chips"
  m.visible = m.castShadow = false
  parent.add(m)
  return parent
}
export function model(i: Item, style: Style, day: number, distant=false) {
  const a = new Art(style),
    b = a.box,
    r = a.round,
    soft = a.soft,
    w = soft ? "#a7644b" : oak
  const leg = (x: number, z: number, h: number) => {
    for (const t of [-1, 1]) for (const j of [-1, 1]) b(dark, x * t, h / 2, z * j, 0.117, h, 0.117)
  }
  if((heavyKinds.has(i.kind)||exteriorKinds.has(i.kind)||ordinaryFurniture(i.kind))&&!i.hp){
    for(let j=0;j<7;j++)r(j%2?oak:dark,Math.sin(j*2.4)*i.w*.28,.1+(.03*j),Math.cos(j*2.4)*i.d*.26,Math.max(.3,i.w*.44),.14,.18,0,j*.65)
    return a.mesh(true)
  }
  const option=furnishing(i.kind)
  if(option){
    const c=option.color,t=option.trim,w=Math.max(.5,i.w),d=Math.max(.5,i.d)
    const panel=(h:number)=>{r(c,0,h/2,0,w,h,d);r(t,0,h+.04,0,w+.08,.08,d+.08)}
    const legs=(h:number)=>leg(w*.42,d*.38,h)
    switch(option.shape){
      case "bed": legs(.35);r(c,0,.28,0,w,.28,d);r(cream,0,.51,0,w*.95,.24,d*.95);r(c,0,.69,d*.17,w*.94,.22,d*.62);r(t,0,.68,-d*.32,w*.68,.2,d*.23);r(t,0,.83,-d*.46,w,.96,.12);break
      case "wardrobe":panel(2);for(const x of [-1,1]){r(t,x*w*.24,.98,d/2,w*.43,1.75,.08);a.orb(gold,x*.09,1,d*.63,.08)}break
      case "dresser":case "nightstand":case "cabinet":{const h=option.shape==="nightstand"?.7:1.1;panel(h);for(let j=0;j<3;j++){r(t,0,h*(j+.5)/3,d*.51,w*.86,h*.28,.07);a.orb(gold,0,h*(j+.5)/3,d*.6,.07)}break}
      case "sofa":case "armchair":{r(c,0,.38,0,w,.68,d);r(c,0,.85,-d*.4,w,.91,.24);for(const j of [-1,1]){r(c,j*w*.45,.64,0,w*.13,.36,d);r(t,j*w*.22,.75,-d*.28,w*.22,.33,.23)}break}
      case "table":case "desk":legs(.8);r(c,0,.83,0,w,.14,d);r(t,0,.92,0,w*.92,.045,d*.9);if(option.shape==="desk")r(c,w*.33,.51,-d*.22,w*.29,.48,d*.6);break
      case "chair":case "bench":legs(.42);r(c,0,.48,0,w,.18,d);for(const j of [-1,1])b(c,j*w*.41,.82,-d*.42,.09,.73,.09);r(t,0,.96,-d*.42,w,.38,.12);break
      case "bookcase":{b(c,0,1,-d*.45,w,2,.1);for(const j of [-1,1])b(c,j*w*.46,1,0,.11,2,d);for(let y=0;y<=4;y++){r(t,0,.1+y*.46,0,w,.1,d);if(y<4)for(let j=-3;j<=3;j++)b(colors[(j+3+y)%8],j*w*.112,.27+y*.46,0,w*.095,.26,d*.57)}break}
      case "lamp":a.disc(c,0,.08,0,.49,.13);b(c,0,.55,0,.09,.96,.09);a.disc(t,0,1.08,0,.6,.42);a.orb(cream,0,.89,0,.16);break
      case "rug":a.surface=finish.weave;for(let j=0;j<5;j++)a.disc(j%2? t:c,0,.018+j*.004,0,2.15-j*.35,.013);break
      case "curtain":b(t,0,2.55,0,1.8,.07,.07);for(let j=0;j<6;j++)r(c,-.72+j*.29,1.57,0,.28,1.86,.14);break
      case "painting":case "mirror":r(t,0,1.72,0,1.14,.96,.1);b(option.shape==="mirror"?"#9cc9da":c,0,1.72,.059,1.01,.81,.03);if(option.shape==="painting"){a.star(cream,0,1.9,.1,.32);for(let j=-1;j<=1;j++)b(t,j*.26,1.49,.1,.22,.2,.03)}else b(cream,-.25,1.86,.1,.05,.55,.02,0,0,-.6);break
      case "plant":a.disc(c,0,.21,0,.47,.42);a.plant(0,.42,0);break
      case "cushion":a.surface=finish.weave;r(c,0,.13,0,.76,.24,.76);a.star(t,0,.27,0,.23,-Math.PI/2);break
      case "clock":r(c,0,1.8,0,.83,.83,.1);b(t,0,1.8,.06,.67,.67,.03);b(dark,0,1.93,.11,.035,.27,.025);b(dark,.12,1.8,.11,.25,.035,.025);break
      case "planter":r(c,0,.23,0,w,.46,d);r(dark,0,.48,0,w*.84,.07,d*.83);for(const x of [-w*.32,0,w*.32])a.plant(x,.48,0);break
      case "fence":for(let j=-2;j<=2;j++)r(c,j*w*.21,.48,0,.12,.96,d);for(let y of [.22,.65])b(t,0,y,0,w,.12,d);break
    }
    return a.mesh(true)
  }
  switch (i.kind) {
    case "plant":
      a.disc("#a65b3e",0,.22,0,Math.max(.37,Math.min(i.w,i.d)*.7),.43);a.plant(0,.4,0);break
    case "planter":
      r("#876047",0,.23,0,i.w,.46,i.d);r("#4b3930",0,.48,0,i.w*.89,.05,i.d*.89);for(const x of [-i.w*.28,0,i.w*.28])for(const z of [-i.d*.28,i.d*.28])a.plant(x,.48,z);break
    case "bathtub":
      r("#7ba6ad",0,.36,0,i.w,.65,i.d);r(cream,0,.7,0,i.w,.17,i.d);r("#6a9eae",0,.79,0,i.w*.78,.025,i.d*.74);b(cream,0,.91,-i.d*.4,.17,.22,.12);break
    case "toilet":
      r(cream,0,.32,0,i.w*.83,.58,i.d*.76);a.disc("#aaa9a5",0,.63,0,Math.min(i.w,i.d)*.42,.08);r(cream,0,.78,-i.d*.33,i.w*.9,.66,.35);break
    case "fireplace":
      r("#8b5a45",0,.96,0,i.w,1.92,i.d);b(dark,0,.54,i.d*.51,i.w*.55,.86,.035);a.surface=finish.flame;b("#e9a65f",0,.35,i.d*.54,i.w*.4,.37,.04);a.surface=null;b(oak,0,1.94,0,i.w+.18,.15,i.d+.2);break
    case "bed":
      leg(0.742, 1.052, 0.64)
      r(w, 0, 0.32, 0, 1.63, 0.38, 2.28)
      r(cream, 0, 0.56, 0, 1.57, 0.26, 2.19)
      r(w, 0, 0.735, -1.09, 1.73, 1.055, 0.135)
      r(maple, 0, 1.25, -1.09, 1.85, 0.127, 0.185)
      r("#fff3d2", 0, 0.796, -0.726, 1.15, 0.245, 0.55)
      a.surface = finish.weave
      a.surface = 16
      const forestBed=/^bed[012]$/.test(i.id)
      r(forestBed?"#476e55":"#394978",0,.72,.281,1.596,.27,1.66)
      a.surface = finish.weave
      r(forestBed?"#aecba1":"#9da6d9",0,.838,-.452,1.63,.12,.24)
      if(forestBed){for(let k=-1;k<=1;k++)for(let j=0;j<3;j++){const x=k*.48,z=j*.48-.14
        if(i.id==="bed0"){for(let h=0;h<3;h++)b(cream,x,.87,z+h*.065,.1+h*.05,.02,.065);b("#b07a4c",x,.87,z+.19,.045,.02,.07)}
        else if(i.id==="bed1"){b("#c8dcaf",x,.87,z,.11,.02,.24,0,.65);b("#fbebc6",x,.88,z,.025,.01,.24,0,.65)}
        else{a.star("#f6ce91",x,.87,z,.21,-Math.PI/2);a.disc("#b88a52",x,.895,z,.08,.02)}
      }}else for(let k=-1;k<=1;k++)for(let j=0;j<3;j++)a.star(cream,k*.48,.87,j*.48-.14,.22,-Math.PI/2)
      a.surface = null
      if (soft)
        for (const t of [-1, 1]) {
          b(dark, t * 0.785, 0.53, 1.09, 0.117, 0.936, 0.119)
          a.orb("#eab968", t * 0.785, 1.03, 1.09, 0.162)
          for (let j = 0; j < 6; j++)
            b("#253257", t * 0.795, 0.73, 0.992 - j * 0.254, 0.026, 0.196, 0.022, 0.26)
        }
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
    case "storage_wall":case "crate":case "large_crate":case "repair_post":case "chest": {
      const h = i.kind === "chest" ? 0.86 : 2.1,
        books = i.kind === "bookcase",
        wid = i.w,
        d = i.d
      if (soft) {
        b("#4c3128", 0, h + 0.118, 0, wid + 0.17, 0.058, d + 0.164)
        b("#b27547", 0, h + 0.166, 0, wid + 0.21, 0.052, d + 0.18)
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
    case "reading_lamp":case "light_beacon":case "candle":case "lamp":
      r(w, 0, 0.32, 0, 0.67, 0.63, 0.67)
      r(maple, 0, 0.37, 0.344, 0.52, 0.34, 0.074)
      a.orb(gold, 0, 0.391, 0.394, 0.09)
      b(maple, 0, 0.61, 0, 0.7, 0.105, 0.7)
      a.lantern(0, 0.68, 0)
      break
    case "desk":
    case "long_table":case "table":
    case "forge":
    case "engineering_table":
    case "sewing_table":
    case "apothecary_table":
    case "workbench":
    case "sink":
    case "stove":
      leg(i.w * 0.415, i.d * 0.38, 0.818)
      r(maple, 0, 0.85, 0, i.w, 0.128, i.d)
      if(i.kind==="forge"){
 r("#434454",0,1.1,0,1,.38,.7);b("#ff9748",0,1.31,0,.66,.06,.44)
 for(const x of [-.46,.46])b("#793e36",x,1.4,0,.18,.38,.68)
 }else if(i.kind==="apothecary_table"){
 for(let j=0;j<4;j++){a.orb(colors[j],j*.29-.47,1.11,0,.24);b(cream,j*.29-.47,1.28,0,.09,.15,.09)}
 }else if(i.kind==="sewing_table"){
 for(let j=0;j<4;j++)r(colors[j],0,.97+j*.09,0,.72,.09,.51)
 b(dark,-.48,1.2,0,.12,.6,.15)
 }else if(i.kind==="engineering_table"){
 b(dark,0,1.24,-.37,1.24,.71,.12)
 for(const x of [-.42,0,.42])a.disc("#d79f42",x,.99,0,.32,.16)
 }
 if(i.charges>0){
 const metal="#495361",copper="#c87d39"
 const rack=()=>{for(const x of [-.56,.56])b(oak,x,1.36,-.46,.085,.97,.1);b(maple,0,1.75,-.46,1.27,.085,.18)}
 if(i.kind==="workbench"){
 rack()
 for(let j=0;j<4;j++){
 const x=j*.27-.42
 b(maple,x,1.53,-.36,.06,.48,.06);r(metal,x,1.64,-.32,.19,.11,.08)
 }
 if(i.charges>1){
 for(const z of [.45,.68])r(metal,.27,1.01,z,.47,.23,.09)
 b(gold,.27,.93,.71,.07,.08,.49);b(cream,.27,.94,.91,.43,.048,.045)
 }
 }else if(i.kind==="stove"){
 rack()
 for(let j=0;j<5;j++){const x=j*.22-.45;r(colors[j],x,1.89,-.46,.15,.21,.14);b(oak,x,2,-.46,.15,.06,.14)}
 if(i.charges>1)for(const x of [-.33,.33]){
 b(metal,x,1.55,-.34,.05,.39,.09);a.orb(copper,x,1.3,-.34,.38)
 }
 }else if(i.kind==="forge"){
 r(metal,-.26,1.12,.47,.32,.34,.21);b("#8292a2",-.26,1.31,.47,.65,.1,.25)
 if(i.charges>1){for(let j=0;j<5;j++)r(j%2?dark:copper,.57,1.63+j*.08,.02,.39,.09,.52);b(oak,.57,2.04,.32,.09,.08,.39)}
 }else if(i.kind==="sewing_table"){
 a.orb(oak,-.37,1.42,.29,.54);a.orb(cream,-.37,1.42,.37,.42);a.orb(dark,-.37,1.42,.5,.1)
 if(i.charges>1){rack();for(let j=0;j<5;j++)r(colors[j],j*.23-.46,1.4,-.36,.2,.67,.14)}
 }else if(i.kind==="engineering_table"){
 for(let j=0;j<3;j++){const x=j*.4-.4;a.orb(copper,x,1.27,-.25,.38);a.orb(metal,x,1.27,-.13,.17)}
 if(i.charges>1){for(const x of [-.3,.3])b(metal,x,1.42,.33,.09,.99,.1);b(gold,0,1.82,.33,.85,.13,.31);r(metal,0,1.59,.33,.38,.43,.22)}
 }else if(i.kind==="apothecary_table"){
 a.disc("#b4abad",-.37,1.04,.35,.43,.25);b(cream,-.36,1.28,.35,.1,.41,.09)
 if(i.charges>1){a.orb(copper,.41,1.25,.25,.49);b(copper,.41,1.57,.25,.12,.48,.1);b(gold,.21,1.81,.25,.51,.07,.08);b(gold,0,1.61,.25,.07,.41,.08)}
 }
 }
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
    case "armchair":
    r(teal,0,.43,0,1.15,.68,1.12);r(teal,0,.88,-.48,1.18,.86,.24)
    for(const sign of [-1,1])r(cream,.51*sign,.65,0,.2,.32,1)
    break
    case "seat": {
      const c = ["#ac76c5", "#edaf43", "#548fc9", "#d85f59"][Number(i.id.at(-1))] || teal
      a.surface = finish.weave
      if (soft) {
        a.add(cover, c, 0, 0, 0, 1, 1, 1)
        a.orb("#583331", 0, 0.479, 0, 0.069, 0.035, 0.069)
        break
      }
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
      a.surface = 17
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
    case "stairs": {
      // Both interaction IDs point to the same full-height flight.
      const pitch = rise / treads,
        depth = run / treads
      for (let j = 0; j < treads; j++) {
        const y = (j + 0.5) * pitch,
          z = 2 - (j + 0.5) * depth
        b(soft ? "#754128" : oak, 0, y / 2, z, 1.53, y, depth + 0.002)
        b("#bd8050", 0, y, z + 0.01, 1.58, 0.064, depth + 0.044)
        b("#e2aa66", 0, y + 0.02, z + 0.156, 1.57, 0.034, 0.027)
        const end = j === 0 || j === treads - 1
        b(dark, -0.736, y + 0.444, z, end ? 0.14 : 0.069, 0.9, end ? 0.14 : 0.069)
        b("#ab7048", -0.736, y + 0.147, z, 0.098, 0.23, 0.097)
        if (end) a.orb(gold, -0.736, y + 1.03, z, 0.203)
      }
      const angle = Math.atan2(rise, run)
      b("#70422e", -0.736, rise / 2 + 0.91, 0, 0.139, 0.11, Math.hypot(run, rise), angle)
      b("#ce9454", -0.736, rise / 2 + 0.965, 0, 0.133, 0.044, Math.hypot(run, rise), angle)
      break
    }
    case "window":
      if (i.hp) {
        a.window(0, 0, false, i.hp < 60)
        for (let j = 0; j < Math.floor((60 - i.hp) / 12); j++)
          b("#fff5da", 0.57 - j * 0.28, 1.34, 0.19, 0.023, 0.53, 0.024, 0, 0, (-1) ** j * 0.6)
      } else {
        for (const sign of [-1, 1]) {
          b(oak, sign, 1.33, 0, 0.159, 2.66, 0.21)
          b(maple, 0, 1.63 + sign * 0.94, 0, 2.12, 0.14, 0.286)
        }
        for (let j = 0; j < 12; j++)
          b("#a8dee3", 0.84 * Math.sin(j), 0.09, 0.71 * Math.cos(j), 0.134, 0.04, 0.195, 0, j, 0.14)
      }
      break
    case "door": {
      for (const sign of [-1, 1]) {
        b(dark, sign * 1.015, 1.42, 0, 0.206, 2.84, 0.36)
        b(maple, sign * 1.016, 1.42, 0.187, 0.112, 2.84, 0.036)
        a.lantern(sign * 1.16, 2.15, 0.23)
      }
      b(dark, 0, 2.68, 0, 2.34, 0.237, 0.389)
      b(oak, 0, 0.04, 0, 2.04, 0.08, 0.405)
      if (!i.hp)
        for (let j = 0; j < 9; j++)
          b(maple, Math.sin(j * 4) * 0.88, 0.09, 0.51 * Math.cos(j), 0.42, 0.062, 0.121, 0, j, 0)
      const frame = a.mesh()
      if (i.hp) {
        const leaf = new Art(style),
          wood = i.id === "front" ? "#28576e" : i.id==="back"?"#af8537":"#874536"
        leaf.surface = finish.timber
        leaf.box(wood, 0.916, 1.32, 0, 1.832, 2.49, 0.12)
        for (const side of [-1, 1]) {
          for (const x of [0.49, 1.342])
            for (const y of [0.68, 1.94]) {
              leaf.box(dark, x, y, 0.07 * side, 0.69, 0.975, 0.047)
              leaf.box(wood, x, y, 0.101 * side, 0.585, 0.853, 0.03)
            }
          for (const y of [0.36, 1.36, 2.32]) leaf.box("#33303a", 0.104, y, 0.101 * side, 0.236, 0.11, 0.072)
          leaf.orb(gold, 1.62, 1.24, side * 0.181, 0.173)
          for (let k = 0; k < Math.floor((250 - i.hp) / 50); k++)
            leaf.box(
              "#241e24",
              0.4 + k * 0.28,
              1.51 - k * 0.156,
              0.127 * side,
              0.057,
              0.89,
              0.03,
              0,
              0,
              0.42 * (-1) ** k,
            )
        }
        const panel = leaf.mesh()
        panel.name = "leaf"
        panel.position.x = -0.916
        frame.add(panel)
      }
      return debris(frame, style)
    }
    case "gate":
      for (const k of [-1, 1]) {
        b(dark, k, 0.82, 0, 0.16, 1.68, 0.208)
        a.lantern(k, 1.67, 0)
      }
      for(let j=0;j<7;j++)b(j%2?maple:w,-.94,.34,.13+j*.242,.135,.65,.225)
      for(const y of [.18,.55])b(dark,-.94,y,.85,.12,.1,1.76)
      break
    case "tree": {
      const size = treeSize(i, day)
      a.disc(dark, 0, 0.163, 0, 0.73, 0.33)
      a.disc(maple, 0, 0.34, 0, 0.61, 0.018)
      if (!size) break
      crown(a, treeColor(i.id), size,distant)
      return a.mesh()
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
      // The personal radio occupies the coffee table.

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
      if(/shutter|drapes|curtains|bars|grille|iron_door|steel_gate/.test(i.kind)){
 const cloth=/curtains|drapes/.test(i.kind)
 const solid=/shutter|iron_door|steel_gate/.test(i.kind)
 for(let j=-3;j<=3;j++)b(cloth?teal:"#646c77",j*.27,.9,0,cloth||solid?.28:.14,1.8,.15)
 for(const h of [.23,1.5])b(gold,0,h,.1,2,.09,.07)
 if(maximum(i.kind)&&i.hp<maximum(i.kind)*.5)b(dark,.3,.84,.12,.07,.65,.04,0,0,.7)
 break
 }
 if(i.kind==="bouquet"){a.plant(0,0,0);break}
 if(i.kind==="water_filter"){a.disc("#698084",0,.5,0,.55,1);a.disc("#7bcfd9",0,1,0,.48,.08);break}
 if(/quilt|blanket|cushion|pennant/.test(i.kind)){r(teal,0,.12,0,1,.21,1);for(const d of [-.32,0,.32])b(gold,d,.23,0,.07,.04,.96);break}
 if(i.kind==="folding_ladder"){for(const x of [-.34,.34])b(oak,x,1,0,.09,2,.14);for(let j=1;j<7;j++)b(maple,0,j*.28,0,.76,.1,.11);break}
 if(i.kind.startsWith("supply_")){
 const k=i.kind.slice(7)
 const tint:Record<string,string>={wood:"#c88950",fiber:"#b4ca5b",stone:"#a4aaba",resin:"#ea9120",berry:"#a33e71",raw_water:"#56cde2",scrap:"#bd775d",flower:"#ffcbee",herb:"#75c57f",apple:"#d24939",tomato:"#ec653d",potato:"#d5954d",flour:"#efd7ac",sugar:"#fffaed",nuts:"#8b4b2b",hide:"#b36543",iron:"#778591",coal:"#373441"}
 const c=tint[k]
 if(/flower|fiber|herb/.test(k)){
 for(let j=-1;j<=1;j++){b("#529569",.21*j,.25,0,.09,.54,.08,0,0,-j*.23);a.orb(c,.23*j,.58,0,.22)}
 }else{
 if(!/stone|wood|coal/.test(k)){r(oak,0,.15,0,.78,.32,.58);b(maple,0,.22,.29,.72,.06,.03)}
 for(let j=-1;j<=1;j++)if(/wood|iron|scrap/.test(k))r(c,.14*j,.34,.13*j,.61,.14,.13,0,.45*j)
 else a.orb(c,.21*j,.4-.08*Math.abs(j),.1*j,.27)
 }
 break
 }
      if(i.id.startsWith("made_")){
 const spikes=/spike|crusher|clamp|snare|net/.test(i.kind)
 const color=spikes?"#be663d":/ice|frost|mat/.test(i.kind)?"#4dbcc5":"#c18b39"
 r(dark,0,.085,0,1.08,.17,1.08)
 for(const x of [-.38,0,.38])r(i.charges?color:"#666974",x,.2,0,.31,.09,.95)
 if(spikes)for(const x of [-.3,0,.3])for(const z of [-.22,.22])a.disc(cream,x,.36,z,.1,.29)
 if(/dart|bolt|turret/.test(i.kind)){a.disc(dark,0,.42,0,.45,.35);r(cream,0,.6,.22,.21,.21,.84)}
 if(/alarm|lure|bell|decoy|noise/.test(i.kind)){b(oak,0,.66,0,.09,.93,.09);a.orb(gold,0,1.15,0,.47)}
 break
 }
      r("#de6991", 0, 0.6, 0, 0.75, 1.1, 0.75)
      a.star(cream, 0, 0.6, 0.4, 0.4)
  }
  const mesh = a.mesh(true)
  return i.kind === "window" ? debris(mesh, style, true) : i.id === "shelf" ? debris(mesh, style) : mesh
}
