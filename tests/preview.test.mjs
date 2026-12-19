import test from "node:test"
import assert from "node:assert/strict"
import { createHmac, randomBytes } from "node:crypto"
import worker from "../infrastructure/preview/worker.mjs"

const host = "preview.invalid",
  origin = "https://" + host
function fixture() {
  const k = randomBytes(32)
  const code = "Z".repeat(20)
  let calls = 0
  const env = {
    LB_ENVIRONMENT: "development",
    LB_PREVIEW_HOST: host,
    LB_GATE_KEY: k.toString("hex"),
    LB_CODE_MAC: createHmac("sha256", k)
      .update("family/" + code)
      .digest("hex"),
    ASSETS: {
      fetch(request) {
        calls++
        assert.equal(request.headers.get("Cookie"), null)
        return new Response("simulated asset")
      },
    },
  }
  const send = (path, opts = {}, extra = {}) =>
    worker.fetch(new Request(origin + path, opts), { ...env, ...extra })
  const login = (value = code, from = origin) => {
    const body = "code=" + value
    return send("/enter", {
      method: "POST",
      headers: {
        Origin: from,
        "Content-Type": "application/x-www-form-urlencoded",
        "Content-Length": String(body.length),
      },
      body,
    })
  }
  return { send, login, count: () => calls, env, k }
}
test("all private paths and alternate hosts fail closed before asset access", async () => {
  const { send, env, count } = fixture()
  for (const path of [
    "/",
    "/index.html",
    "/assets/example.js",
    "/assets/font.woff2",
    "/assets/image.svg",
    "/assets/style.css",
    "/assets/%65xample.js",
  ]) {
    for (const method of ["GET", "HEAD"]) {
      const r = await send(path, { method, headers: { Range: "bytes=0-4" } })
      assert.equal(r.status, 401)
      assert.match(r.headers.get("Cache-Control"), /no-store/)
      assert.doesNotMatch(await r.text(), /simulated asset|\/assets\//)
    }
  }
  for (const url of ["https://alternate.invalid/", "http://" + host + "/", origin + "/?foo=1"]) {
    assert.equal((await worker.fetch(new Request(url), env)).status, 404)
  }
  assert.equal((await send("/", {}, { LB_ENVIRONMENT: "production" })).status, 404)
  assert.equal((await send("/", {}, { LB_GATE_KEY: undefined })).status, 503)
  assert.equal((await send("/", { method: "PUT" })).status, 405)
  assert.equal(count(), 0)
})
test("valid form grants a scoped expiring cookie, never passed to storage", async () => {
  const { send, login, count } = fixture()
  assert.equal((await login("Z".repeat(19) + "A")).status, 401)
  assert.equal((await login(undefined, "https://other.invalid")).status, 403)
  const r = await login(Array(4).fill("zzzzz").join("-"))
  assert.equal(r.status, 303)
  assert.equal(r.headers.get("Location"), "/")
  const header = r.headers.get("set-cookie")
  assert.match(header, /^__Host-lb-family=.*Path=\/; Secure; HttpOnly; SameSite=Lax; Max-Age=604800$/)
  const headers = { Cookie: header.split(";")[0] }
  for (const path of ["/", "/index.html", "/assets/example.js"]) {
    const response = await send(path, { headers })
    assert.equal(await response.text(), "simulated asset")
    assert.match(response.headers.get("cache-control"), /no-store/)
  }
  assert.equal((await send("/.env", { headers })).status, 404)
  assert.equal((await send("/game/src/main.ts", { headers })).status, 404)
  assert.equal(count(), 3)
})
test("tampered, duplicate, expired and revoked sessions cannot reach assets", async () => {
  const { send, login, k, count } = fixture()
  const good = (await login()).headers.get("set-cookie").split(";")[0]
  const expired = Math.floor(Date.now() / 1000) - 10
  const past =
    "__Host-lb-family=" +
    expired +
    "." +
    createHmac("sha256", k)
      .update("session/" + expired)
      .digest("hex")
  for (const Cookie of [
    good + "; " + good,
    good.slice(0, -1),
    good.slice(0, -1) + (good.endsWith("a") ? "b" : "a"),
    past,
  ]) {
    assert.equal((await send("/assets/example.js", { headers: { Cookie } })).status, 401)
  }
  assert.equal(
    (await send("/", { headers: { Cookie: good } }, { LB_GATE_KEY: randomBytes(32).toString("hex") })).status,
    401,
  )
  assert.equal(count(), 0)
})
