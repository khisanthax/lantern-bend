import * as THREE from "three"
import type { Style } from "./art"

// Distant scenery begins beyond the walkable block. Allocation is independent of simulation RNG.
export function woodland(style: Style) {
  const group = new THREE.Group()
  let seed = 183
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const palettes =
    style === "Storybook"
      ? ["#db784f", "#f8ad70", "#76a98d", "#509087", "#698e7a", "#de8571"]
      : ["#c44331", "#db642c", "#ed9b36", "#e7af30", "#3e8261", "#2f6861", "#617c40"]
  const crowns: THREE.Matrix4[] = [],
    colors: THREE.Color[] = [],
    shadows: THREE.Matrix4[] = []
  const cone =
    style === "Storybook" ? new THREE.ConeGeometry(0.6, 1, 7) : new THREE.IcosahedronGeometry(0.62, 0)
  for (let x = -138; x < 175; x += 4.1)
    for (let z = -117; z < 100; z += 4.3) {
      const xx = x + random() * 3,
        zz = z + random() * 3
      if ((xx > -57 && xx < 93 && zz > -60 && zz < 46) || Math.abs(zz + 21) < 9 || random() < 0.17) continue
      const size = 3.2 + random() * 4
      const col = new THREE.Color(palettes[Math.floor(random() * palettes.length)])
      crowns.push(
        new THREE.Matrix4()
          .makeScale(size, size * (style === "Storybook" ? 1.53 : 1.23), size)
          .setPosition(xx, size * 0.5, zz),
      )
      colors.push(col)
      shadows.push(
        new THREE.Matrix4().makeScale(size * 0.9, 0.29, size * 0.87).setPosition(xx + 0.4, -0.04, zz + 0.3),
      )
    }
  const trees = new THREE.InstancedMesh(cone, new THREE.MeshLambertMaterial(), crowns.length)
  const ground = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.85, 0),
    new THREE.MeshBasicMaterial({ color: "#486642" }),
    shadows.length,
  )
  crowns.forEach((m, i) => {
    trees.setMatrixAt(i, m)
    trees.setColorAt(i, colors[i])
    ground.setMatrixAt(i, shadows[i])
  })
  group.add(ground, trees)
  return group
}
