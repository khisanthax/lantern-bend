// Install only the owner-reviewed generated runtime icons from private storage.
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs"
import { isAbsolute, join, relative } from "node:path"
import { fileURLToPath } from "node:url"

const pins = {
  "app-icon-180.png": "e6d6d23607392e612d0e1b8d6d5f6af135fb4f450e6ef47b38b5c42af1b65baa",
  "app-icon-192.png": "656fd12da6f3a9df57839fae029233c1d11acf638693504691fd0b0bbbf8f6ae",
  "app-icon-512.png": "f9207a175522e1fed572f90f59e07f027055d8dd32af97e7de5faf4dbfed705a",
}
const root = realpathSync(fileURLToPath(new URL("../", import.meta.url)))
assert(process.argv[2], "Supply the private icon directory")
const source = realpathSync(process.argv[2])
const rel = relative(root, source)
assert(isAbsolute(rel) || /^\.\.[\\/]/.test(rel), "Keep private inputs outside the repository")
const destination = join(root, "game", "public")
for (const folder of [join(root, "game"),destination])
  if(existsSync(folder))assert(lstatSync(folder).isDirectory()&&!lstatSync(folder).isSymbolicLink(),"Unexpected destination")
const pending = Object.entries(pins).map(([name, hash]) => {
  const path = join(source, name)
  assert(lstatSync(path).isFile()&&!lstatSync(path).isSymbolicLink(), "Unexpected icon input")
  const bytes = readFileSync(path)
  assert.equal(createHash("sha256").update(bytes).digest("hex"), hash, "Icon checksum mismatch")
  const output = join(destination, name)
  if (existsSync(output)) {
    assert(lstatSync(output).isFile()&&!lstatSync(output).isSymbolicLink(),"Unexpected icon destination")
    assert(readFileSync(output).equals(bytes), "Existing runtime icon differs")
  }
  return { output, bytes }
})
mkdirSync(destination, {recursive:true})
for (const { output, bytes } of pending)
  if (!existsSync(output)) writeFileSync(output, bytes, {flag:"wx"})
console.log("Verified three private Lantern Bend app icons")
