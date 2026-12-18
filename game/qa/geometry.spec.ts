import { test } from "node:test"
import assert from "node:assert/strict"
import * as THREE from "three"
import { prop } from "../src/content"
import { gait, WalkerModels, Scenery } from "../src/art"

function parts(body: THREE.Mesh) {
  const list: (THREE.Mesh | THREE.LineSegments)[] = []
  body.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) list.push(obj)
  })
  return list
}

for (const style of ["Blocky", "Storybook"] as const) {
  test(`${style} scenery preserves tree colors, regrowth, occlusion and resource lifetime`, () => {
    const pool = new Scenery(style)
    const pine = prop("T1", "tree", 0, 0, 0)
    const a = pool.create(pine, 3),
      b = pool.create({ ...pine, id: "T7" }, 3)
    assert.equal(a.geometry, b.geometry)
    assert.notEqual(a.geometry, pool.create({ ...pine, id: "T2" }, 3).geometry)
    const cut = { ...pine, gone: 3 }
    const stump = pool.create(cut, 3)
    assert.notEqual(stump.geometry, a.geometry)
    assert.notEqual(pool.create(cut, 5).geometry, stump.geometry)
    assert.notEqual(pool.create(cut, 8).geometry, pool.create(cut, 5).geometry)
    a.scale.y = 0.26
    assert.equal(b.scale.y, 1)
    let count = 0
    b.geometry.addEventListener("dispose", () => count++)
    pool.remove(a)
    pool.remove(b)
    assert.equal(count, 0)
    pool.dispose()
    assert.equal(count, 1)
  })
  test(`${style} walkers share buffers but keep their own poses and picking IDs`, () => {
    const models = new WalkerModels(style),
      a = models.create("a"),
      b = models.create("b")
    const first = parts(a),
      second = parts(b)
    assert.equal(first.length, second.length)
    assert.equal(
      first.some((o) => o instanceof THREE.LineSegments),
      style === "Storybook",
    )
    let released = 0
    first.forEach((part, i) => {
      assert.notEqual(part, second[i])
      assert.equal(part.geometry, second[i].geometry)
      part.geometry.addEventListener("dispose", () => released++)
    })
    assert.equal(a.userData.joints.length, 4)
    const resting = b.userData.joints[0].rotation.x
    gait(a, 125, true, 0, false, true)
    assert.ok(Math.abs(a.userData.joints[0].rotation.x) > 0.1)
    assert.equal(b.userData.joints[0].rotation.x, resting)
    const group = new THREE.Group()
    group.add(a, b)
    b.position.x = 3
    group.updateMatrixWorld()
    function pick(x: number) {
      const ray = new THREE.Raycaster(new THREE.Vector3(x, 0.7, 5), new THREE.Vector3(0, 0, -1))
      return ray.intersectObjects(group.children, false)[0]?.object.userData.id
    }
    assert.equal(pick(0), "a")
    assert.equal(pick(3), "b")
    a.removeFromParent()
    assert.equal(pick(0), undefined)
    assert.equal(pick(3), "b")
    assert.equal(released, 0)
    b.removeFromParent()
    models.dispose()
    assert.equal(released, first.length)
  })
}
