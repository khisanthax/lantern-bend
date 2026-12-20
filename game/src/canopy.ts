import * as THREE from "three"
import type { Art } from "./art"
import { finish } from "./paint"

function dice(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Hand-drawn leaf silhouettes are stamped in small bunches at the tips of
// actual forks. The live trunk remains the picking target, even under bare limbs.
const sprays = new Map<number, THREE.CanvasTexture>()
function spray(kind: number) {
  const known = sprays.get(kind)
  if (known) return known
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 256
  const c = canvas.getContext("2d")!,
    rand = dice(13 + kind)
  for (let j = 0; j < 22; j++) {
    const a = j * 2.4,
      r = (0.3 + 0.7 * rand()) * 94
    const x = 128 + Math.cos(a) * r,
      y = 117 + Math.sin(a) * r * 0.82
    c.strokeStyle = "#3c2d25"
    c.lineWidth = 1.6
    c.beginPath()
    c.moveTo(128, 143)
    c.quadraticCurveTo((x + 128) / 2, (y + 128) / 2 + 28, x, y)
    c.stroke()
    for (let l = 0; l < (kind === 2 ? 28 : 10); l++) {
      c.save()
      c.translate(x + rand() * 42 - 21, y + rand() * 43 - 21)
      c.rotate((rand() - 0.5) * 3.3)
      const v = (0.49 + rand() * 0.49) * (0.59 + j / 40)
      c.scale(v, v)
      c.fillStyle = "hsl(" + (34 + rand() * 14) + " 28% " + (29 + rand() * 53 + j * 0.62) + "%)"
      c.strokeStyle = "#4a3c36"
      c.lineWidth = 1.5
      c.beginPath()
      if (kind === 0) {
        c.moveTo(0, 10)
        for (const [u, v] of [
          [-14, 1],
          [-9, 0],
          [-12, -9],
          [-4, -6],
          [0, -16],
          [4, -5],
          [13, -9],
          [10, 1],
          [14, 2],
        ])
          c.lineTo(u, v)
      } else {
        const w = kind === 1 ? 7 : 3.2
        c.moveTo(0, kind === 2 ? 20 : 10)
        c.quadraticCurveTo(-w * 1.6, -2, 0, -14)
        c.quadraticCurveTo(w * 1.6, -4, 0, 8)
      }
      c.closePath()
      c.fill()
      c.stroke()
      c.beginPath()
      c.moveTo(0, 11)
      c.lineTo(0, -6)
      c.stroke()
      c.restore()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  sprays.set(kind, tex)
  return tex
}
const fork = new THREE.CylinderGeometry(0.265, 0.5, 1, 7)
const bark = new THREE.CylinderGeometry(0.39, 0.5, 1, 9)
const plane = new THREE.PlaneGeometry().rotateX(-0.61).rotateY(Math.PI / 4)
export function crown(a: Art, variant: number, size: number, distant=false) {
  const rand = dice(271 + variant),
    kind = variant % 3,
    birch = kind === 1,
    pine = kind === 2
  const wood = birch ? "#b4a584" : pine ? "#624238" : "#55372c"
  const leaf = ["#ce5326", "#d99636", "#719486", "#a83e21", "#ddac4b", "#839463"][variant]
  a.surface = finish.bark
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
  function limb(p: THREE.Vector3, q: THREE.Vector3, w: number, color = wood) {
    const line = q.clone().sub(p),
      m = q
        .clone()
        .add(p)
        .multiplyScalar(0.5 * size)
    const rot = new THREE.Euler().setFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), line.clone().normalize()),
    )
    a.add(
      w > 0.48 ? bark : fork,
      color,
      m.x,
      m.y,
      m.z,
      w * size,
      (line.length() + w * 0.42) * size,
      w * size,
      rot.x,
      rot.y,
      rot.z,
    )
  }
  const branch = v(pine ? 0 : -0.23, 2.17, 0.072),
    root = v(0, 0.27, 0)
  limb(root, branch, birch ? 0.42 : 0.69)
  for (let j = 0; j < 8; j++) {
    const theta = 2.41 * j
    limb(v(0, 0.47, 0), v(Math.sin(theta) * (0.5 + rand() * 0.47), 0, Math.cos(theta) * 0.82), 0.29)
    if (birch && !distant)
      limb(
        v(0.02 - j * 0.024, 0.41 + j * 0.196, 0.213),
        v(-0.108 - j * 0.026, 0.43 + j * 0.196, 0.21),
        0.065,
        "#403939",
      )
  }
  const layers = pine ? 7 : 5
  let last = branch
  for (let j = 0; j < layers; j++) {
    const p = last.clone(),
      y = 2.64 + j * (pine ? 0.56 : 0.62)
    last = v(pine ? 0 : (rand() - 0.5) * 0.67, y, (rand() - 0.5) * 0.35)
    limb(p, last, 0.45 - j * 0.047)
    for (let k = 0; k < (distant?2:pine ? 4 : 3); k++) {
      const t = j * 2.42 + (k * 6.283) / (pine ? 4 : 3),
        r = (pine ? 1.8 - j * 0.225 : birch ? 1.35 : 2.14) * (0.61 + rand() * 0.55)
      const end = v(Math.cos(t) * r, y + (pine ? -0.89 : rand() * 0.64), Math.sin(t) * r)
      const joint = p.clone().lerp(end, 0.56)
      joint.y -= 0.12 + rand() * 0.39
      if(distant)limb(p,end,.17-j*.009)
      else{limb(p, joint, 0.227 - j * 0.014);limb(joint, end, 0.127 - j * 0.011)}
      for (const sign of [-1, 1]) {
        const tip = end.clone().add(v((rand() - 0.5) * 0.81, pine ? 0.08 : 0.23 + rand() * 0.54, sign * 0.44))
        if(!distant)limb(end, tip, 0.06)
        if (!pine && rand() < 0.13) continue
        const w = (pine ? 1.91 - j * 0.125 : 1.27 + rand() * 0.91) * size
        a.surface = 11 + kind
        a.add(plane, leaf, tip.x * size, tip.y * size, tip.z * size, w, w * (pine ? 0.76 : 1), 1)
        a.surface = finish.bark
      }
    }
  }
}
export function leafMaps() {
  return [0, 1, 2].map(spray)
}
