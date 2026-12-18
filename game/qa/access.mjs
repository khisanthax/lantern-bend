// Opt-in operator QA only. Never send the code to an argument, an alternate origin or a redirect.
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import assert from "node:assert/strict"
import { resolveTarget } from "../../infrastructure/targets.mjs"

export function previewOrigin() {
  const read = (name) =>
    JSON.parse(readFileSync(join(homedir(), ".lantern-bend", "infrastructure", name + ".json"), "utf8"))
  const pin = read("target")
  const development = resolveTarget("development", pin, read("bootstrap"))
  return "https://" + development.name + "." + pin.subdomain + ".workers.dev/"
}
export async function enterPreview(page) {
  const origin = previewOrigin()
  assert.equal(page.url(), origin)
  await page.locator("#code").waitFor()
  assert.equal(await page.locator("form").getAttribute("action"), "/enter")
  const ps =
    "$ErrorActionPreference='Stop'; $file=Join-Path $HOME '.lantern-bend/infrastructure/family.development.dpapi'; $v=ConvertTo-SecureString (Get-Content -Raw -LiteralPath $file).Trim();[Console]::Write(([pscredential]::new('preview',$v)).GetNetworkCredential().Password)"
  const input = execFileSync("pwsh.exe", ["-NoProfile", "-NonInteractive", "-Command", ps], {
    encoding: "utf8",
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  }).trim()
  assert.equal(page.url(), origin)
  await page
    .locator("#code")
    .fill(input)
    .catch(() => {
      throw Error("Access field not usable")
    })
  await page.getByRole("button", { name: "Play Lantern Bend" }).click()
}
