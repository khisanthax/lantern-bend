// Local checkout only. Never fetch inputs or overwrite a different file.
import { createHash } from 'node:crypto'
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const expected = 'bde1b728ef300bd136705f6926a1ae5b0c4d4e464472def37cb30b460f12fe65'
const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)))
const input = process.argv[2]
if (!input) throw Error('Supply the owner-held dependency file outside this checkout. See docs/private-build.md.')
const source = realpathSync(resolve(input))
const rel = relative(root, source)
if (!isAbsolute(rel) && !/^\.\.[\\/]/.test(rel)) throw Error('Keep private input outside the repository')
const data = readFileSync(source)
if (createHash('sha256').update(data).digest('hex') !== expected)
  throw Error('Dependency mismatch. No changes made.')
const files = JSON.parse(data)
const allowed = new Set(["game/src/town.json","game/assets/images/roads.svg","game/src/audio.ts"])
const seen = new Set()
const pending = []
for (const [key, encoded] of files) {
  if ((!allowed.has(key) && !/^game\/qa\/town\/-?\d+_-?\d+\.json$/.test(key)) || seen.has(key))
    throw Error('Invalid input path')
  seen.add(key)
  const path = join(root, key)
  let body = Buffer.from(encoded, 'base64')
  if (key === 'game/src/audio.ts') {
    const parts = readFileSync(join(root, 'game/src/audio.ts.in'), 'utf8').split('/* PRIVATE_SCORE */')
    if (parts.length !== 2) throw Error('Audio template mismatch')
    body = Buffer.concat([Buffer.from(parts[0]), body, Buffer.from(parts[1])])
  }
  for (let part = path; part !== root; part = dirname(part)) {
    const st = lstatSync(part, { throwIfNoEntry: false })
    if (st?.isSymbolicLink() || (st && part !== path && !st.isDirectory()))
      throw Error('Unexpected link or parent')
  }
  if (!existsSync(path)) pending.push({path, body})
  else if (!readFileSync(path).equals(body)) throw Error('Local file differs. Use a fresh checkout.')
}
if (seen.size !== 279 || [...allowed].some(name => !seen.has(name))) throw Error('Incomplete dependency package')
for (const {path, body} of pending) {
  mkdirSync(dirname(path), {recursive:true})
  writeFileSync(path, body, {flag:'wx', mode:0o600})
}
console.log('Verified', seen.size, 'private inputs. Created', pending.length)
