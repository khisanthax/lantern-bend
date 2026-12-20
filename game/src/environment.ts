import { streaming } from "./district"
import { Group } from "three"
import { Art, dark, oak, maple, cream, gold, type Style } from "./art"
import { finish } from "./paint"
import { rise, walls } from "./content"
import type { State } from "./sim"
function house(a: Art, x: number, z: number, k: number, s: number) {
  const b = a.box,
    c = ["#354759", "#593c38", "#425258", "#6b5239", "#42445b"][k % 5]
  b(a.soft ? "#393335" : "#96734c", x, 2.76, z, 19.96, 5.6, 13.97)
  for (let j = 0; j < 22; j++) {
    const paint = a.soft ? ["#657178", "#616969", "#726f64", "#54646c"][j % 4] : "#8f6448"
    b(paint, x, 0.43 + j * 0.237, z, 20.04, 0.221, 14.038)
  }
  b(cream, x, 2.81, z, 20.23, 0.183, 14.1)
  b(dark, x, 0.26, z, 20.15, 0.54, 14.09)
  for (const side of [-1, 1]) {
    b(cream, x + side * 9.85, 2.8, z, 0.29, 5.55, 14.23)
    for (const xx of [-6.4, 5.1]) {
      b("#835339", x + xx, 6.56, z + side * 4.7, 3.64, 2.31, 2.21)
      b(c, x + xx, 7.755, z + side * 4.7, 4.22, 0.24, 2.94, 0.15 * side)
      b(cream, x + xx, 6.648, z + side * 5.83, 1.98, 1.69, 0.172)
      for (const k of [-1, 1]) b("#fbc662", x + xx + k * 0.422, 6.647, z + side * 5.93, 0.726, 1.39, 0.092)
    }
  }
  for (const t of [-1, 1]) {
    a.surface = finish.shingle
    b(c, x, 6.83, z + t * 3.69, 21.67, 0.51, 8.75, 0.389 * t)
    a.surface = null
    b(cream, x, 5.36, z + t * 7, 20, 0.264, 0.47)
    for (const j of [-7, -4, 4, 7])
      for (const y of [1.5, 4.15]) {
        b(dark, x + j, y, z + t * 7.061, 1.94, 1.94, 0.189)
        if ((k + j) % 3 === 0) a.surface = finish.flame
        b((k + j) % 3 === 0 ? "#fcc475" : "#567487", x + j, y, z + t * 7.155, 1.67, 1.67, 0.066)
        a.surface = null
        b("#97694d", x + j, y - 0.93, z + t * 7.15, 2.063, 0.158, 0.411)
        if ((j + k) % 2 === 0 && y < 2)
          for (const sign of [-1, 1])
            b(
              "#866042",
              x + j,
              y + 0.274 * sign,
              z + t * (7.332 + 0.062 * sign),
              2.31,
              0.219,
              0.113,
              0,
              0,
              sign * 0.294,
            )
        b(dark, x + j, y, z + t * 7.19, 0.1, 1.66, 0.15)
        b(dark, x + j, y, z + t * 7.19, 1.66, 0.11, 0.15)
        b("#ffe7a4", x + t * 10.02, y, z + j * 0.71, 0.15, 1.61, 1.5)
      }
  }
  b(oak, x, 1.34, z + s * 7.04, 2.045, 2.67, 0.287)
  b(c, x, 3.14, z + s * 8, 5.32, 0.28, 2.81, 0.164 * s)
  b("#673e32", x - 5, 7.54, z + 1, 1.27, 2.56, 1.41)
  b("#332723", x - 5, 8.89, z + 1, 1.524, 0.24, 1.664)
  for (const sign of [-1, 1]) {
    b("#4f352a", x + sign * 1.1, 1.33, z + s * 7.19, 0.18, 2.69, 0.18)
    b("#503127", x + sign * 0.477, 1.36, z + s * 7.17, 0.825, 2.42, 0.14)
    for (const j of [0, 1]) b("#8c4831", x + sign * 0.47, 0.75 + j * 1.19, z + s * 7.26, 0.736, 0.97, 0.06)
  }
  b(dark, x, 2.76, z + s * 8, 0.067, 0.608, 0.068)
  a.surface = finish.flame
  b("#ffcc69", x, 2.38, z + s * 8, 0.38, 0.491, 0.38)
  a.surface = null
  for (const j of [-1, 1]) b(cream, x + j * 2.33, 1.5, z + s * 9, 0.21, 3, 0.2)
}
export function exterior(style: Style) {
  const a = new Art(style)
  house(a, 0, 0, 0, -1)
  return a.mesh()
}
export function landscape(style: Style, s: State, local = false) {
  const group=new Group()
  const a = new Art(style),
    b = a.box
  a.surface = finish.grass
  b(a.soft ? "#505845" : "#6b783d", 9, -0.26, 0, 370, 0.33, 320)
  if (!streaming) {
    a.surface = finish.road
    b("#484950", 18, -0.079, -21, 370, 0.08, 12)
    a.surface = null
    for (let j = -142; j < 175; j += 6) b("#f1ce87", j, -0.028, -21, 2.77, 0.03, 0.18)
    a.surface = finish.slate
    for (const t of [-1, 1]) b("#847e72", 18, -0.057, -21 + t * 7, 370, 0.082, 2.1)
  }
  a.surface = null
  let k = 0
  for (const i of [...s.items.filter((x) => x.kind === "locked"), { x: 0, z: 0, rot: 2 }]) {
    const { x, z } = i,
      t = i.rot ? -1 : 1
    if (local && (x || z)) continue
    if(s.layout&&!x&&!z)continue
    const a=new Art(style),b=a.box
    a.surface = finish.grass
    b(a.soft ? "#545a40" : k % 2 ? "#70814f" : "#748848", x, -0.133, z, 35.62, 0.121, 28)
    a.surface = finish.slate
    b("#a38f73", x, -0.05, z + t * 11, 2.64, 0.058, 8)
    a.surface = null
    for (const n of [-1, 1]) {
      for (let j = 0; j < 37; j++) {
        const u = x + n * (1.78 + j * 0.415),
          h = 0.77 + 0.18 * Math.cos(j * 68),
          rot = 0.12 * Math.sin(j * 17)
        if ((j + 3) % 13 === 0) continue
        b("#afa38c", u, h * 0.5, z + t * 12.94, 0.292, h, 0.116, 0, 0, rot)
        b("#b7aa91", u, h - 0.03, z + t * 12.94, 0.208, 0.208, 0.112, 0, 0, 0.785 + rot)
      }
      b("#6d4b38", x + n * 9, 0.36, z + t * 12.94, 14.78, 0.114, 0.096)
      b("#895436", x + n * 9, -0.004, z - 13 * t, 14.9, 0.64, 0.16)
      for (let j = 2; j < 17; j += 1.2) b("#f2c17a", x + n * j, 0.324, z - 13 * t, 0.151, 0.932, 0.19)
      for (let j = -2; j < 3; j++)
        a.leaf(j % 2 ? "#595533" : "#3c4d36", x + n * (6 + j * 1.42), 0.36, z + t * 8, 1.87, 1.314, 1.29)
      b(dark, x + n * 3, 1.42, z + t * 12, 0.126, 2.84, 0.126)
      a.surface = finish.flame
      b(gold, x + n * 3, 2.935, z + t * 12, 0.453, 0.651, 0.46)
      a.surface = null
      for (const h of [2.62, 3.27]) b("#392b26", x + n * 3, h, z + t * 12, 0.56, 0.094, 0.56)
      for (const j of [-1, 1]) b(dark, x + n * 3 + j * 0.213, 2.94, z + t * 12 + 0.214, 0.05, 0.64, 0.05)
    }
    if (x || z) house(a, x, z, (k++ % 4) + 1, t)
    for (const n of [-1, 1]) {
      for (let j = 0; j < 7; j++) {
        const xx = x + n * (1.9 + j * 0.77),
          zz = z + 9.33 * t
        a.leaf(j % 2 ? "#434b2e" : "#766038", xx, 0.17, zz, 0.8, 0.54, 0.65)
        a.disc(j % 3 ? "#ffdb75" : "#f58271", xx, 0.47, zz, 0.29, 0.155)
      }
      for (let j = 0; j < 5; j++)
        b(j % 2 ? "#dabe95" : "#f1d29c", x + n * 1.1, -0.009, z + t * (8 + j * 1.26), 0.5, 0.074, 0.98)
    }
    const mesh=a.mesh();mesh.castShadow=false;group.add(mesh)
    if(x||z){
      const distant=new Art(style),b=distant.box
      distant.surface=finish.grass;b('#505845',x,-.133,z,35.62,.121,28);distant.surface=null
      b('#706960',x,2.76,z,19.96,5.6,13.97)
      for(const side of [-1,1]){distant.surface=finish.shingle;b('#425258',x,6.83,z+side*3.69,21.67,.51,8.75,.389*side);distant.surface=null
        for(const xx of [-7,-4,4,7])for(const y of [1.5,4.15])b('#b89d71',x+xx,y,z+side*7.1,1.67,1.67,.08)}
      b(oak,x,1.34,z+t*7.04,2.045,2.67,.287)
      const low=distant.mesh();low.castShadow=false;low.visible=false;group.add(low)
      mesh.userData.lod={x,z,low}
    }
  }
  // Cracks, leaf drifts, broken lane markings and gutters remain flat and passable.
  for (let k = -54; k < 95; k += 5) {
    if (local && Math.abs(k) > 21) continue
    let u = k,
      v = -21 + 4.9 * Math.sin(k * 27)
    for (let j = 0; j < 11; j++) {
      const t = Math.sin(k * j + 3) * 1.36
      b("#282631", u, 0.002, v, 0.462, 0.012, 0.037, 0, t)
      u += 0.391 * Math.cos(t)
      v -= 0.391 * Math.sin(t)
    }
    for (const side of [-1, 1]) {
      for (let j = 0; j < 21; j++) {
        const t = k * 211 + j * 17
        b(
          j % 3 ? "#a04c23" : "#df8827",
          k + Math.cos(t) * 2.31,
          0.013,
          -21 + side * (5.71 + Math.sin(t * 2) * 0.61),
          0.13,
          0.019,
          0.16,
          0,
          t,
        )
      }
      if (k % 2 === 0) continue
      const z = -21 + side * 5.63
      b("#312f34", k, 0.009, z, 1.16, 0.03, 0.549)
      for (let j = -4; j <= 4; j++) b("#746453", k + j * 0.118, 0.033, z, 0.05, 0.028, 0.55)
      a.surface = 15
      const h = 6.17
      b("#64422f", k, h * 0.5, z + side * 1.611, 0.172, h, 0.18, 0, 0, 0.032)
      b("#432f25", k - 0.1, h - 0.39, z + side * 1.61, 0.15, 0.159, 1.83)
      for (const t of [-1, 1])
        for (let j = 0; j < 6; j++) {
          const phase = ((j + 0.5) * Math.PI) / 6
          b(
            "#2d2729",
            k - 0.1 + (j + 0.5) * 1.667,
            h - 0.46 - 0.59 * Math.sin(phase),
            z + side * 1.61 + t * 0.705,
            1.72,
            0.039,
            0.039,
            0,
            0,
            -0.185 * Math.cos(phase),
          )
        }
      a.surface = null
    }
  }
  // Low garden beds, cobbles, pumpkins and lantern posts along the back path.
  for (let j = 0; j < 11; j++)
    b(
      j % 2 ? "#d7b37b" : "#cda079",
      Math.sin(j) * 0.14,
      -0.017,
      7.57 + j * 0.975,
      1.72,
      0.08,
      0.88,
      0,
      0.04 * Math.sin(j),
    )
  for (const side of [-1, 1]) {
    const x = 9 * side
    for (const dx of [-1, 1]) b(maple, x + dx * 1.54, 0.129, 10, 0.119, 0.301, 3)
    for (const dz of [-1, 1]) b(maple, x, 0.129, 10 + dz * 1.46, 3.11, 0.31, 0.119)
    b("#764734", x, 0.055, 10, 3, 0.17, 2.93)
    for (let j = 0; j < 12; j++) {
      const u = x + (j % 4) * 0.695 - 1.05,
        v = 9 + Math.floor(j / 4) * 0.9
      a.leaf("#416f51", u, 0.264, v, 0.72, 0.35, 0.71)
      a.leaf(j % 3 ? "#e98b37" : "#fab646", u, 0.436, v, 0.48, 0.469, 0.47)
      b("#688843", u, 0.716, v, 0.079, 0.159, 0.081)
    }
  }
  // Wildflowers and fallen leaves around the kitchen, quiet paths and a soft forest floor.
  for (let j = 0; j < 380; j++) {
    const x = -18 + ((j * 67) % 353) * 0.102,
      z = -14 + ((j * 31) % 271) * 0.105
    if (
      (Math.abs(x) < 10.6 && Math.abs(z) < 7.4) ||
      Math.abs(x) < 1.48 ||
      (Math.abs(z - 10) < 2 && Math.abs(Math.abs(x) - 9) < 2)
    )
      continue
    b(j % 3 ? "#b88b43" : "#d8a52b", x, 0.016, z, 0.224, 0.033, 0.115, 0, j)
    for (let n = 0; n < 3; n++)
      b(n % 2 ? "#789144" : "#acb552", x + n * 0.094, 0.107, z + 0.155, 0.086, 0.252, 0.064, j, 0.3, n * 0.56)
    if (j % 5 === 0) {
      b("#637d40", x, 0.201, z, 0.064, 0.41, 0.061)
      a.leaf(j % 3 ? "#f8c54f" : "#e97262", x, 0.437, z, 0.264, 0.203, 0.252)
    }
  }
  for (let j = 0; j < 1500; j++) {
    const x = Math.sin(j * 565) * 79 + 16,
      z = Math.cos(j * 491) * 49
    if (local && (Math.abs(x) > 19 || Math.abs(z) > 20)) continue
    if (
      ((Math.abs(z) < 7 || Math.abs(z + 42) < 7) && Math.abs(x - Math.round(x / 36) * 36) < 10) ||
      Math.abs(z + 21) < 8
    )
      continue
    for (let d = 0; d < 3; d++)
      b(
        ["#8ca34b", "#d0bd63", "#718e4c"][d],
        x + d * 0.095,
        0.006,
        z,
        0.093,
        0.218,
        0.066,
        0,
        j,
        d * 0.4 - 0.4,
      )
  }
  if (!local)
    for (const side of [-1, 1])
      for (let j = 0; j < 7; j++) {
        b("#eee2be", 18 + side * 63, -0.022, -26 + j * 1.67, 2.95, 0.034, 0.694)
      }
  for (let j = 0; j < 510; j++) {
    const x = Math.sin(j * 778) * 63,
      z = Math.cos(j * 91) * 38
    if (local && (Math.abs(x) > 19 || Math.abs(z) > 20)) continue
    if ((z < -14 && z > -28) || (Math.abs(z) < 7 && Math.abs(x) < 10)) continue
    b(j % 3 ? "#ddae4b" : "#e88c3a", x, -0.011, z, 0.174, 0.031, 0.11, 0, j)
  }
  const terrain=a.mesh();terrain.castShadow=false;group.add(terrain)
  return group
}
export function interior(style: Style, f: number) {
  const a = new Art(style),
    b = a.box
  const plank = a.soft
    ? ["#89573d", "#805442", "#966248", "#a5714e", "#905e48", "#895642"]
    : ["#c88454", "#d28e59", "#bc744b", "#d68e55", "#cd8352", "#c67d50"]
  // Split the decking along both stringers. There's real air below the treads.
  const span = (
    left: number,
    right: number,
    z: number,
    depth: number,
    paint: (x: number, w: number) => void,
  ) => {
    if (right - left < 0.03) return
    if (f && z + depth / 2 > -3.5 && z - depth / 2 < 0.5) {
      const lo = Math.min(right, 0.69),
        hi = Math.max(left, 2.31)
      if (lo - left > 0.03) paint((left + lo) / 2, lo - left)
      if (right - hi > 0.03) paint((right + hi) / 2, right - hi)
    } else paint((left + right) / 2, right - left)
  }
  for (let j = 0; j < 40; j++) {
    const z = -6.825 + j * 0.35
    span(-10.12, 10.12, z, 0.35, (x, w) => b("#372427", x, -0.146, z, w, 0.24, 0.35))
    for (let k = 0; k < 6; k++) {
      const start = -12 + k * 4 + (j % 3) * 0.84
      span(Math.max(-10, start), Math.min(10, start + 4), z, 0.35, (x, w) => {
        b(plank[(j * 7 + k * 13 + j * k) % 6], x, -0.035, z, w - 0.012, 0.069, 0.338)
        if (a.soft && w > 0.27) {
          b("#b28158", x, 0.001, z + 0.147, w - 0.076, 0.005, 0.015)
          for (const t of [-1, 1])
            b("#3b2928", x + t * (w / 2 - 0.074), 0.004, z + t * 0.086, 0.031, 0.008, 0.032)
        }
      })
    }
  }
  for (const t of walls[f]) {
    const along = t.w > t.d,
      high = along ? t.z <= -2 : t.x < -8 && f === 1
    const wall = (c: string, y: number, h: number, pad = 0) => b(c, t.x, y, t.z, t.w + pad, h, t.d + pad)
    const outer = along ? Math.abs(t.z) === 7 : Math.abs(t.x) === 10
    if (!high && outer) {
      a.surface = 16
      wall(a.soft ? "#4b4b61" : "#4c716e", 1.66, 2.35)
      a.surface = null
    }
    const h = high ? 2.87 : 0.31
    a.surface = high ? finish.print : finish.timber
    wall(high ? (a.soft ? "#444860" : "#426f70") : "#825037", h / 2, h)
    a.surface = null
    wall("#462b26", h, 0.12, 0.134)
    wall(a.soft ? "#a16d49" : "#db9e61", h + 0.069, 0.071, 0.17)
    wall(oak, 0.119, 0.24, 0.085)
    if (high) {
      wall("#9a6043", 0.364, 0.37, 0.049)
      wall("#e6ac77", 0.596, 0.122, 0.095)
    }
  }
  const framed = (x: number, z: number, c: string) => {
    b(dark, x, 1.73, z, 1.45, 1.145, 0.092)
    b(cream, x, 1.733, z + 0.061, 1.35, 1.058, 0.04)
    b(c, x, 1.74, z + 0.099, 1.2, 0.92, 0.04)
    a.orb("#ffe1a3", x + 0.226, 1.939, z + 0.13, 0.27, 0.27, 0.05)
    for (let j = -1; j <= 1; j++)
      b(
        j === 0 ? "#3f7f78" : "#92b89a",
        x + j * 0.294,
        1.494,
        z + 0.14 + j * 0.01,
        0.455,
        0.417,
        0.03,
        0,
        0,
        0.785,
      )
    b(maple, x, 1.223, z + 0.166, 1.454, 0.094, 0.079)
  }
  if (f) {
    framed(-4.056, -6.857, "#cd8474")
    framed(8, -6.84, "#527186")
    framed(3.44, -6.84, "#a77e89")
    for (let j = 0; j < 13; j++) b("#734a33", -9.759, 0.374, -6.65 + j * 0.495, 0.09, 0.38, 0.041)
    for (const [x, z, col] of [
      [5.7, -4.7, "#6387a8"],
      [-7, 5, "#906b92"],
      [5.5, 4.6, "#4a9689"],
      [0.4, 3.8, "#cb664b"],
    ] as const) {
      a.surface = finish.weave
      b("#b38459", x, 0.013, z, 4, 0.03, 1.64)
      b(a.soft ? "#732e32" : col, x, 0.035, z, 3.86, 0.025, 1.5)
      if (a.soft) {
        for (const sign of [-1, 1]) {
          for (let j = -13; j <= 13; j++)
            b("#c4864a", x + j * 0.134, 0.051, z + sign * 0.64, 0.073, 0.012, 0.071, 0, 0.785)
          b("#411f29", x, 0.05, z + sign * 0.554, 3.79, 0.019, 0.04)
        }
        for (let j = -2; j <= 2; j++)
          for (const [n, c] of ["#b6844b", "#403045", "#a04f32", "#dfab59"].entries())
            b(c, x + j * 0.623, 0.054 + n * 0.004, z, 0.411 - n * 0.097, 0.009, 0.411 - n * 0.097, 0, 0.785)
      }
      a.surface = null
      for (const k of [-1, 1])
        for (let n = -1; n <= 1; n++)
          b(cream, x + 1.65 * k, 0.051, z + n * 0.37, 0.186, 0.02, 0.186, 0, 0.785)
    }
    if (a.soft) {
      // A small gallery and mullioned side light on the formerly bare plaster.
      for (const [z, y, w] of [
        [-0.83, 1.69, 0.95],
        [0.36, 1.94, 0.82],
        [3.72, 1.79, 1.21],
        [5.29, 1.87, 0.95],
      ]) {
        b("#382422", -9.838, y, z, 0.14, w * 1.12, w)
        b("#b88a55", -9.764, y, z, 0.062, w * 1.01, w * 0.91)
        b("#4b3839", -9.724, y, z, 0.036, w * 0.892, w * 0.806)
        b("#996440", -9.69, y, z, 0.039, w * 0.777, w * 0.688)
        a.orb("#ffca7a", -9.659, y + w * 0.136, z + w * 0.119, 0.034, 0.24 * w, 0.24 * w)
        for (let j = 0; j < 3; j++)
          b(
            "#37343b",
            -9.65 + j * 0.009,
            y - w * 0.188,
            z + (j - 1) * w * 0.152,
            0.021,
            w * 0.211,
            w * 0.21,
            0.766,
          )
      }
      b("#31222a", -9.84, 1.68, 1.98, 0.132, 1.91, 1.95)
      a.surface = finish.glass
      b("#7592a0", -9.74, 1.68, 1.98, 0.066, 1.662, 1.707)
      a.surface = null
      for (let j = -1; j <= 1; j++) {
        b("#976845", -9.68, 1.68 + j * 0.82, 1.98, 0.092, 0.079, 1.83)
        b("#976845", -9.68, 1.68, 1.98 + j * 0.86, 0.09, 1.752, 0.063)
      }
      b("#af7957", -9.63, 0.802, 1.98, 0.38, 0.126, 2.168)
      a.plant(-9.57, 0.861, 2.41)
    }
    // Gallery posts, apron and the clapboard story below the open floor.
    for (const side of [-1, 1]) {
      const x = 1.5 + side * 0.854
      for (let j = 0; j <= 10; j++) {
        const z = 0.55 - j * 0.404,
          end = j % 10 === 0
        b("#542d25", x, 0.456, z, end ? 0.145 : 0.067, 0.93, end ? 0.145 : 0.068)
        b("#965236", x, 0.224, z, end ? 0.194 : 0.096, 0.28, end ? 0.192 : 0.093)
        b("#cc935c", x, 0.73, z, 0.106, 0.062, 0.112)
        if (end) {
          b(dark, x, 0.988, z, 0.238, 0.14, 0.232)
          a.orb("#cc8842", x, 1.126, z, 0.198)
        }
      }
      b("#562f24", x, 0.927, -1.45, 0.15, 0.115, 4.17)
      b("#bf8c57", x, 1, -1.45, 0.183, 0.047, 4.19)
      b("#784a36", x, -0.21, -1.46, 0.13, 0.45, 4.2)
      for (let j = 0; j < 11; j++) {
        const y = -0.44 - j * 0.253,
          c = a.soft ? ["#58616a", "#606973", "#55616a"][j % 3] : "#46748b"
        b(c, 10 * side, y, 0, 0.29, 0.247, 14.12)
        b(c, 0, y, 7 * side, 20.25, 0.247, 0.292)
      }
      for (const offset of [-7, -4, 4, 7]) {
        b(dark, offset, -1.57, side * 7.19, 1.6, 1.77, 0.164)
        for (const t of [-1, 1])
          for (const k of [-1, 1])
            b("#ffc568", offset + t * 0.34, -1.57 + k * 0.384, side * 7.28, 0.608, 0.693, 0.068)
      }
      for (const z of [-4.5, -1.5, 3.5]) {
        b("#34272b", 10.18 * side, -1.584, z, 0.184, 1.879, 1.776)
        a.surface = finish.flame
        for (const t of [-1, 1])
          for (const k of [-1, 1])
            b("#ffd487", 10.283 * side, -1.566 + k * 0.395, z + t * 0.373, 0.061, 0.707, 0.657)
        a.surface = null
        b("#ad7452", 10.224 * side, -2.508, z, 0.331, 0.12, 1.86)
      }
      if (a.soft)
        for (let j = 0; j < 44; j++) {
          const z = 6.45 - j * 0.222 + Math.sin(j * 17) * 0.29
          b(
            j % 2 ? "#983b1b" : "#c7722b",
            side * (10.29 + 0.064 * Math.sin(j)),
            -0.33 - (j % 12) * 0.201,
            z,
            0.051,
            0.218,
            0.164,
            j,
            0.13,
            j * 0.388,
          )
        }
      b(dark, 10.11 * side, -1.73, 7.11, 0.268, 3, 0.265)
      b("#926145", 0, -0.22, 7.125 * side, 20.51, 0.253, 0.311)
      b("#926145", 10.13 * side, -0.22, 0, 0.324, 0.253, 14.5)
      b("#815339", side * 2.03, -1.92, 8.48, 0.205, 2.46, 0.21)
    }
    a.surface = finish.shingle
    b("#434650", 0, -0.56, 8.02, 4.72, 0.235, 2.24, 0.178)
    a.surface = null
    a.surface = finish.flame
    b("#fed471", 1.62, -1.24, 7.38, 0.326, 0.409, 0.266)
    a.surface = null
    b(dark, 1.62, -0.997, 7.38, 0.412, 0.079, 0.31)
    b("#96583a", 0, -1.98, 7.19, 1.92, 2.4, 0.21)
    b("#633a2b", 0, -rise + 0.05, 7.94, 4.88, 0.17, 2.22)
    a.window(-6, -6.92)
    a.window(1.21, -6.92)
    a.window(6, -6.92)
    for (let i = 0; i < 26; i++) {
      const y = 2.626 + 0.132 * Math.cos(i * 0.52),
        x = -9.78 + i * 0.308
      b("#52382d", x, y, -6.73, 0.324, 0.027, 0.037, 0, 0, -0.21 * Math.sin(i * 0.52))
      if (i % 2 === 0) a.orb("#ffed83", x, y - 0.064, -6.717, 0.113)
    }
    for (let k = 0; k < 24; k++) {
      const z = -6.6 + k * 0.277,
        y = 2.638 + 0.127 * Math.sin(k * 0.55)
      b(dark, -9.792, y, z, 0.04, 0.028, 0.302)
      if (k % 2 === 0) a.orb("#fff2a3", -9.792, y - 0.077, z, 0.12)
    }
    a.plant(-3.12, 0, -0.67)
    a.plant(-9.34, 0, -5.29)
    a.plant(3, 0, 3)
  } else {
    a.window(4, -6.86)
    if (a.soft) {
      // The far kitchen wall faces the camera. Frame the real breakable window.
      a.surface = finish.print
      b("#405254", -10, 1.38, -1.28, 0.24, 2.76, 7.52)
      b("#405254", -10, 1.38, 5.71, 0.24, 2.76, 2.4)
      a.surface = null
      for (let j = 0; j < 7; j++) b("#573626", -9.86, 0.412, -4.55 + j, 0.095, 0.84, 0.976)
      b("#b48660", -9.8, 0.837, -1.28, 0.12, 0.094, 7.46)
      b(dark, -9.79, 2.68, -1.25, 0.24, 0.212, 7.65)
      b("#272b2d", -9.67, 2.19, 0.35, 0.12, 0.078, 2.397)
      for (const offset of [0, 0.64, 1.19]) {
        b("#352725", -9.62, 2.04, offset, 0.074, 0.337, 0.062)
        a.orb("#342d2a", -9.62, 1.73, offset, 0.082, 0.54, 0.547)
        a.orb("#676262", -9.561, 1.73, offset, 0.087, 0.446, 0.454)
      }
    }
    a.window(-5, -6.86)
    framed(-7.39, -6.83, "#d7885e")
    framed(-2.58, -6.83, "#467b9c")
    for (const p of [
      [-2, -5],
      [5, -5],
      [9, 5],
      [-8, 6],
      [-8, -6],
      [4, -2],
    ])
      a.plant(p[0], 0, p[1])
    for (const [j, c] of ["#38556c", "#f0c577", "#467584"].entries())
      b(c, -5.97, 0.033 + j * 0.007, -3, 4.7 - j * 0.25, 0.016, 2.69 - j * 0.25)
    a.lantern(-8.4, 0, -4.9)
    a.surface = finish.wash
    for (let j = 0; j < 10; j++)
      for (let k = 0; k < 12; k++)
        b((j + k) % 2 ? "#48464a" : "#bfab8a", -9.5 + j * 0.75, 0.009, -2.03 + k * 0.75, 0.74, 0.012, 0.74)
  }
  return a.mesh()
}
