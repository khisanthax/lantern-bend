// One approved disposable managed player and a fresh setup pass per browser. Never use a real player's login.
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
  await page.getByText("Managed Player Login", { exact: true }).waitFor()
  const ps =
    "$ErrorActionPreference='Stop'; $file=Join-Path $HOME '.lantern-bend/infrastructure/disposable-login.development.dpapi'; $v=ConvertTo-SecureString (Get-Content -Raw -LiteralPath $file).Trim();[Console]::Write(([pscredential]::new('qa',$v)).GetNetworkCredential().Password)"
  let step = "loading the disposable player's protected settings"
  try {
    const test = JSON.parse(
      execFileSync("pwsh.exe", ["-NoProfile", "-NonInteractive", "-Command", ps], {
        encoding: "utf8",
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"],
      }),
    )
    assert(test.origin === origin && page.url() === origin && test.words && test.pass && test.alias)
    step = "filling the managed player form"
    const form = page.locator("form").filter({ hasText: "Managed Player Login" })
    await form.locator('input[name="words"]').fill(test.words)
    await form.getByText("New browser? Enter a setup pass", { exact: true }).click()
    await form.locator('input[name="pass"]').fill(test.pass)
    await form.getByRole("checkbox").check()
    assert(page.url() === origin)
    step = "submitting the one-time setup pass"
    const [result] = await Promise.all([
      page.waitForResponse((r) => r.url() === origin + "access/words"),
      form.getByRole("button", { name: "Play Lantern Bend" }).click(),
    ])
    if (result.status() !== 200) {
      step += " (HTTP " + result.status() + ")"
      throw Error()
    }
    step = "loading the private game document"
    await page.locator('meta[name="lb-player"]').waitFor({ state: "attached", timeout: 20000 })
    step = "checking the signed-in test player"
    const profile = await page.request.post(origin + "access/profile", {
      data: {},
      headers: { Origin: new URL(origin).origin },
      maxRedirects: 0,
    })
    const info = await profile.json()
    assert(info.managed && !info.manager && info.alias === test.alias)
  } catch {
    throw Error("Hosted QA stopped while " + step + ". Use one fresh pass per browser.")
  }
}
