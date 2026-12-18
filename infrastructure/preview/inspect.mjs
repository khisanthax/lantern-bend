// This tool can inspect or shut off the pinned development endpoint. It cannot upload or enable a Worker.
import { readFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import assert from "node:assert/strict"
import { profileToken } from "../profile.mjs"
import { compareConfig, resolveTarget, verifyCloud } from "../targets.mjs"

async function run() {
  const [action, env, ...rest] = process.argv.slice(2)
  assert(env === "development" && (action === "status" || action === "disable") && !rest.length)
  const read = (file) =>
    JSON.parse(readFileSync(join(homedir(), ".lantern-bend", "infrastructure", file + ".json"), "utf8"))
  const pin = read("target"),
    prior = read("bootstrap"),
    receipt = read("private-preview.development")
  const target = resolveTarget(env, pin, prior)
  const name = target.name,
    host = name + "." + pin.subdomain + ".workers.dev"
  const path = "workers/scripts/" + name
  function local() {
    compareConfig(read("wrangler.development"), target)
    compareConfig(resolveTarget(env, read("target"), read("bootstrap")), target)
    assert(receipt.account === pin.account && receipt.name === name && receipt.host === host && receipt.etag)
    assert(["game", "probe"].includes(receipt.stage))
  }
  local()
  const token = profileToken()
  async function request(resource, disable = false) {
    const url = "https://api.cloudflare.com/client/v4/" + resource
    const response = await fetch(url, {
      method: disable ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: disable ? JSON.stringify({ enabled: false, previews_enabled: false }) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    })
    assert(response.ok)
    const data = await response.json()
    assert(data.success && !(data.result_info?.total_pages > 1))
    return data.result
  }
  async function scoped(resource, disable = false) {
    assert(["workers/scripts", path + "/settings", path + "/subdomain"].includes(resource))
    if (disable) assert(action === "disable" && resource === path + "/subdomain")
    local()
    compareConfig(await verifyCloud(env, pin, prior, (uri) => request(uri)), target)
    local()
    return request("accounts/" + target.account_id + "/" + resource, disable)
  }
  const scripts = await scoped("workers/scripts")
  const owned = scripts.filter((w) => w.id === name)
  assert(owned.length === 1 && owned[0].etag === receipt.etag)
  if (action === "disable") {
    await scoped(path + "/subdomain", true)
  } else {
    const settings = await scoped(path + "/settings")
    assert.deepEqual(settings.bindings.map((b) => b.type + "/" + b.name).sort(), [
      "assets/ASSETS",
      "plain_text/LB_ENVIRONMENT",
      "plain_text/LB_PREVIEW_HOST",
      "plain_text/LB_SAVE_NAMESPACE",
      "secret_text/LB_CODE_MAC",
      "secret_text/LB_GATE_KEY",
    ])
    const value = (k) => settings.bindings.find((b) => b.name === k).text
    assert(
      value("LB_ENVIRONMENT") === env &&
        value("LB_PREVIEW_HOST") === host &&
        value("LB_SAVE_NAMESPACE") === target.vars.LB_SAVE_NAMESPACE,
    )
  }
  const route = await scoped(path + "/subdomain")
  assert(route.previews_enabled === false && typeof route.enabled === "boolean")
  if (action === "disable") assert(!route.enabled)
  console.log(
    "Verified development route",
    route.enabled ? "enabled" : "disabled",
    "· version previews disabled",
  )
}
run().catch(() => {
  console.error(
    "Stopped. Review the private receipt, target, bindings, permissions and live route before continuing.",
  )
  process.exitCode = 1
})
