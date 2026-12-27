// One local QA executable, one run, one compact result. No shell or automatic retry.
import { spawnSync } from "node:child_process"
import { closeSync, mkdirSync, mkdtempSync, openSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { parseArgs } from "node:util"

const { values: { seconds }, positionals: [label, executable, ...args] } = parseArgs({
  options: {seconds: {type:"string"}}, allowPositionals: true
})
const limit = Number(seconds)
if (!/^[a-z][a-z0-9-]{0,47}$/.test(label) || !executable ||
    !Number.isSafeInteger(limit) || limit < 1 || limit > 86400) {
  console.error("Usage: node tools/qa-once.mjs --seconds 120 -- case-name node --test")
  process.exit(2)
}

const root = ".work/qa"
mkdirSync(root, {recursive:true})
const dir = mkdtempSync(join(root, label + "-"))
const log = openSync(join(dir, "run.log"), "wx", 0o600)
const start = Date.now()
console.log("Private QA run:", dir)
let child
try {
  child = spawnSync(executable === "node" ? process.execPath : executable, args, {
    stdio: ["ignore", log, log], shell: false, windowsHide: true, timeout: limit * 1000
  })
} finally {
  closeSync(log)
}

const failure = child.error?.code
const result = {
  elapsedMs: Date.now() - start,
  exit: child.status,
  signal: child.signal,
  outcome: failure === "ETIMEDOUT" ? "TIMEOUT" : child.error || child.signal ? "INTERRUPTED" :
    child.status === 0 ? "EXIT_ZERO" : "FAILED"
}
writeFileSync(join(dir,"result.json"),JSON.stringify(result) + "\n",{flag:"wx",mode:0o600})
console.log(JSON.stringify(result))
process.exitCode = result.outcome === "EXIT_ZERO" ? 0 : child.status || 1
