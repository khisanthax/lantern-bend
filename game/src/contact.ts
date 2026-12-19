import * as THREE from "three"
// One batch of soft, rotating contact shadows. No stale lightmap when an item moves.
export function contactShadows() {
  const n = 64,
    data = new Uint8Array(n * n * 4)
  for (let j = 0; j < n * n; j++) {
    const radius = Math.hypot(((j % n) - 32) / 32, (Math.floor(j / n) - 32) / 32)
    data[j * 4 + 3] = Math.pow(Math.max(0, 1 - radius * radius), 2) * 245
  }
  const map = new THREE.DataTexture(data, n, n)
  map.magFilter = map.minFilter = THREE.LinearFilter
  map.needsUpdate = true
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry().rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    384,
  )
  mesh.frustumCulled = false
  const matrix = new THREE.Matrix4(),
    size = new THREE.Vector3()
  return {
    mesh,
    add(x: number, y: number, z: number, w: number, d: number, angle = 0) {
      if (mesh.count >= 384) return
      matrix
        .makeRotationY(angle)
        .scale(size.set(w, 1, d))
        .setPosition(x, y, z)
      mesh.setMatrixAt(mesh.count++, matrix)
    },
  }
}
