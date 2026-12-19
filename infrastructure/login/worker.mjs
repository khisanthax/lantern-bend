import { act, initialize, Refused } from "./identity.mjs"
import { page } from "./page.mjs"
import { browser } from "./client.mjs"
import family from "../preview/worker.mjs"

const base = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
  "Content-Security-Policy":
    "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
}
function reply(status, body = null, type = "text/plain", options = {}) {
  return new Response(body, { status, headers: { ...base, "Content-Type": type, ...options } })
}

// Only this Worker can reach the single serialized identity directory.
// There is no client-supplied object name, database binding or SQL endpoint.
export class PlayerDirectory {
  constructor(ctx, env) {
    this.env = env
    this.db = {
      sql: (statement, ...values) => ctx.storage.sql.exec(statement, ...values).toArray(),
      atomic: (fn) => ctx.storage.transactionSync(fn),
    }
    initialize(this.db.sql)
  }
  async fetch(request) {
    try {
      const result = await act(this.db, this.env, await request.json())
      return Response.json(result)
    } catch (err) {
      return new Response(null, { status: err instanceof Refused ? err.status : 503 })
    }
  }
}
const actions = new Set([
  "profile",
  "nickname",
  "start",
  "google",
  "words",
  "backup",
  "pass",
  "replace",
  "create",
  "logout",
  "signout-all",
  "disconnect",
  "forget",
  "pause",
  "resume",
])
async function access(request, env, task, data) {
  const input = {
    task,
    data,
    cookies: request.headers.get("Cookie") || "",
    ip: request.headers.get("CF-Connecting-IP") || "unknown",
  }
  const directory = env.PLAYERS.get(env.PLAYERS.idFromName("development-login-v1"))
  const result = await directory.fetch("https://directory.invalid/", {
    method: "POST",
    body: JSON.stringify(input),
  })
  if (!result.ok) return reply(result.status)
  const { body, set } = await result.json()
  const response = reply(200, JSON.stringify(body), "application/json")
  for (const c of set) response.headers.append("Set-Cookie", c)
  if (body.ok || task === "logout" || task === "signout-all")
    response.headers.append(
      "Set-Cookie",
      "__Host-lb-family=; Secure; HttpOnly; Path=/; SameSite=Lax; Max-Age=0",
    )
  return response
}
function signInPage(google, status = 200) {
  const nonce = crypto.randomUUID().replaceAll("-", "")
  const csp =
    "default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'nonce-" +
    nonce +
    "'"
  const policy = google
    ? csp
        .replace(
          "style-src 'unsafe-inline'",
          "style-src 'unsafe-inline' https://accounts.google.com/gsi/style",
        )
        .replace("connect-src 'self'", "connect-src 'self' https://accounts.google.com/gsi/") +
      " https://accounts.google.com/gsi/client; frame-src https://accounts.google.com/gsi/"
    : csp
  return reply(status, page(google, nonce), "text/html; charset=utf-8", { "Content-Security-Policy": policy })
}
async function serve(request, env) {
  const url = new URL(request.url)
  const path = url.pathname
  if (
    env.LB_ENVIRONMENT !== "development" ||
    !env.LB_PREVIEW_HOST ||
    url.origin !== "https://" + env.LB_PREVIEW_HOST ||
    url.search
  )
    return reply(404)
  if (!["verify", "players"].includes(env.LB_MODE)) return reply(503)
  const transitional = env.LB_MODE === "verify"
  if (path.startsWith("/access/")) {
    const task = path.slice(8)
    if (!actions.has(task)) return reply(404)
    if (
      request.method !== "POST" ||
      request.headers.get("Origin") !== url.origin ||
      request.headers.get("Content-Type")?.split(";")[0] !== "application/json"
    )
      return reply(403)
    const size = Number(request.headers.get("Content-Length"))
    if (!Number.isInteger(size) || size < 2 || size > 8192) return reply(400)
    let data
    try {
      data = await request.json()
    } catch {
      return reply(400)
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) return reply(400)
    return access(request, env, task, data)
  }
  if (transitional && path === "/enter") return family.fetch(request, env)
  if (!["GET", "HEAD"].includes(request.method)) return reply(405)
  if (path === "/players") return signInPage(false)
  if (["/google", "/google/replace", "/google/remove"].includes(path) && env.LB_GOOGLE_CLIENT)
    return signInPage(true)
  if (path === "/players.js" || path === "/google.js")
    return reply(200, "(" + browser.toString() + ")()", "text/javascript; charset=utf-8")
  const hasCookie = request.headers.get("Cookie")?.includes("__Host-lb-session=")
  let player, previewImport
  if (hasCookie) {
    const checked = await access(request, env, "check", {})
    if (!checked.ok) return reply(503)
    const profile = await checked.json()
    player = profile.id
    previewImport = profile.previewImport === true
  }
  if (!player) {
    if (transitional) {
      const r = await family.fetch(request, env)
      if (path === "/" && request.method === "GET" && r.status === 401) {
        const html = (await r.text()).replace("</h1>", '</h1><p><a href="/players">Player sign-in</a></p>')
        return new Response(html, { status: 401, headers: r.headers })
      }
      return r
    }
    return path === "/" && request.method === "GET" ? signInPage(false, 401) : reply(401)
  }
  if (!/^[A-Z2-9]{26}$/.test(player)) return reply(503)
  const file = path === "/" ? "/index.html" : path
  if (file !== "/index.html" && !/^\/assets\/[A-Za-z0-9_-]+\.(js|css|woff2?|svg)$/.test(file))
    return reply(404)
  const asset = await env.ASSETS.fetch(new Request(url.origin + file, { method: request.method }))
  if (asset.status !== 200) return reply(404)
  const type = asset.headers.get("Content-Type")
  if (file === "/index.html" && request.method === "GET") {
    const html = await asset.text()
    if (!html.includes("<head>")) return reply(503)
    const importer = previewImport ? '<meta name="lb-preview-import" content="allowed">' : ""
    const head = '<head><meta name="lb-player" content="' + player + '">' + importer
    return reply(200, html.replace("<head>", head), type)
  }
  return reply(200, asset.body, type)
}
export default {
  async fetch(request, env) {
    try {
      return await serve(request, env)
    } catch {
      return reply(503)
    }
  },
}
