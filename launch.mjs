// Local preview. Serve the compiled assets only. Never serve the checkout.
import { createHash } from "node:crypto"
import { createServer } from "node:http"
import { spawnSync } from "node:child_process"
import { existsSync, statSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { fileURLToPath } from "node:url"
import { join } from "node:path"
process.chdir(fileURLToPath(new URL(".", import.meta.url)))
const port = Number(process.env.LANTERN_PREVIEW_PORT || 4177)
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw Error("Invalid local preview port.")
const host = "127.0.0.1"
const address = host + ":" + port
const url = "http://" + address + "/"
const dist = "game/dist"
const index = dist + "/index.html"
const compiled = existsSync(index)
const sources = existsSync("game/src")
function fingerprint(paths) {
  const hash = createHash("sha256")
  function walk(path) {
    if (statSync(path).isDirectory()) {
      for (const entry of readdirSync(path).sort()) walk(join(path, entry))
    } else hash.update(path).update(readFileSync(path))
  }
  paths.forEach(walk)
  return hash.digest("hex")
}
function matches(file, hash) {
  return existsSync(file) && readFileSync(file, "utf8") === hash
}
function run(command) {
  const result = spawnSync(command, { stdio: "inherit", shell: true })
  if (result.status !== 0)
    throw new Error("Setup stopped. Check Node.js 24 and the installation messages above.")
}
if (sources) {
  const signature = fingerprint([
    "package.json",
    "package-lock.json",
    "game/index.html",
    "game/tsconfig.json",
    "game/src",
    "game/content",
    "game/assets",
  ])
  const dependencies = fingerprint(["package.json", "package-lock.json"])
  if (!compiled || !matches(dist + "/.version", signature)) {
    if (
      !existsSync("node_modules/vite/bin/vite.js") ||
      !matches("node_modules/.lantern-version", dependencies)
    ) {
      run("npm ci --no-audit --no-fund")
      writeFileSync("node_modules/.lantern-version", dependencies)
    }
    run("npm run build")
    writeFileSync(dist + "/.version", signature)
  }
}
if (!existsSync(index)) throw Error("Please extract the entire Lantern Bend folder.")
const signature = "<title>Lantern Bend · Bluebell Lane</title>"
if (!readFileSync(index, "utf8").includes(signature)) throw Error("Unexpected game folder.")
const mime = {
  html: "text/html; charset=utf-8",
  js: "text/javascript",
  css: "text/css",
  woff: "font/woff",
  woff2: "font/woff2",
  svg: "image/svg+xml",
  webp: "image/webp",
  png: "image/png",
  ogg: "audio/ogg",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  glb: "model/gltf-binary",
}
function welcome() {
  console.log("Lantern Bend is ready at " + url + "   Keep this window open while you play.")
  if (
    process.platform === "win32" &&
    !process.argv.includes("--no-open") &&
    process.env.LANTERN_NO_OPEN !== "1"
  ) {
    // A second launch exits immediately. Wait until Windows has handed the URL to the browser.
    const opened = spawnSync("cmd.exe", ["/d", "/c", "start", "", url], {
      windowsHide: true,
      stdio: "ignore",
      timeout: 8000,
    })
    if (opened.status !== 0) console.warn("Please open " + url + " in your browser.")
  }
}
const server = createServer(async (req, res) => {
  try {
    const file = req.url === "/" ? "index.html" : req.url.slice(1)
    const type = mime[file.split(".").pop()]
    if (
      req.headers.host !== address ||
      !["GET", "HEAD"].includes(req.method) ||
      !(file === "index.html" || /^assets\/[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file)) ||
      typeof type !== "string"
    )
      throw Error()
    const data = await readFile(dist + "/" + file)
    res.writeHead(200, {
      "Content-Type": type,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
      "Content-Security-Policy":
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
    })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end()
  }
})
server.on("error", async (e) => {
  if (e.code === "EADDRINUSE") {
    try {
      const r = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(2500) })
      if (r.ok && (await r.text()) === readFileSync(index, "utf8")) return welcome()
    } catch {}
  }
  console.error("Cannot start Lantern Bend. Check whether another program is using port " + port + ".")
  process.exitCode = 1
})
server.listen(port, host, welcome)
