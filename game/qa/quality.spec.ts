import { test } from "node:test"
import assert from "node:assert/strict"
import { FrameQuality, FrameReadout } from "../src/quality"

test("buffer quality ignores isolated stalls, steps down under load and recovers gradually", () => {
  const q = new FrameQuality()
  function play(fps: number, seconds: number) {
    let changes = 0
    for (let i = 0; i < fps * seconds; i++) if (q.sample(1 / fps)) changes++
    return changes
  }
  for (let i = 0; i < 6; i++) {
    q.sample(0.48)
    play(60, 1)
  }
  assert.equal(q.scale, 1)
  q.reset()
  assert.equal(play(20, 2), 0)
  assert.equal(play(20, 2), 1)
  assert.equal(q.scale, 0.87)
  assert.equal(play(20, 8), 1)
  assert.equal(q.scale, 0.74)
  assert.equal(play(32, 8), 0)
  assert.equal(play(60, 4), 0)
  assert.equal(play(60, 3), 1)
  assert.equal(q.scale, 0.87)
  assert.equal(play(60, 12), 1)
  assert.equal(q.scale, 1)
})
test("dense touch startup recovers full resolution only after sustained headroom", () => {
  const q = new FrameQuality(1)
  assert.equal(q.scale, 0.87)
  for (let i = 0; i < 240; i++) q.sample(1 / 60)
  assert.equal(q.scale, 0.87)
  for (let i = 0; i < 180; i++) q.sample(1 / 60)
  assert.equal(q.scale, 1)
})
test("frame readout measures the real clock and excludes suspension", () => {
  const meter = new FrameReadout()
  meter.sample(10)
  meter.sample(30)
  meter.reset()
  meter.sample(40100)
  for (let i = 1; i < 150; i++) assert.equal(meter.sample(40100 + i * 20), undefined)
  assert.equal(meter.sample(43100), "50 FPS · p95 20 ms")
})
