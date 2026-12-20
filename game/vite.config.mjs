import { readFileSync } from "node:fs"
// A JSON array is a JS expression. Fetch as data, never evaluate or import it.
// Keep every tile behind the existing Worker-first static asset policy.
export default {
  define:{__LB_HOUSES_ENABLED__:JSON.stringify(process.env.LB_HOUSING_BRIDGE!=="1")},
  plugins: [
    {
      name: "district-sections",
      apply: "build",
      generateBundle() {
        const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8")
        for (const key of JSON.parse(read("./src/town.json")).tiles) {
          if (!/^-?\d+_-?\d+$/.test(key)) throw Error("Invalid road key")
          const source = JSON.stringify(JSON.parse(read("./qa/town/" + key + ".json")))
          this.emitFile({ type: "asset", fileName: "assets/road_" + key + ".js", source })
        }
      },
    },
  ],
}
