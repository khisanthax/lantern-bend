import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { PNG } from "pngjs"

test("standalone installation manifest and private runtime icons are complete",()=>{
 const manifest=JSON.parse(readFileSync("game/public/manifest.webmanifest","utf8"))
 assert.equal(manifest.id,"/")
 assert.equal(manifest.start_url,"/")
 assert.equal(manifest.scope,"/")
 assert.equal(manifest.display,"standalone")
 assert.equal(manifest.orientation,"any")
 assert.deepEqual(manifest.icons.map(i=>i.sizes),["192x192","512x512"])
 for(const size of [180,192,512]){
  const path="game/public/app-icon-"+size+".png"
  const icon=PNG.sync.read(readFileSync(path))
  assert.deepEqual([icon.width,icon.height],[size,size])
  assert.equal(execFileSync("git",["check-ignore",path],{encoding:"utf8"}).trim(),path)
  assert.equal(execFileSync("git",["ls-files",path],{encoding:"utf8"}),"")
 }
 const page=readFileSync("game/index.html","utf8")
 assert.match(page,/viewport-fit=cover/)
 assert.match(page,/apple-mobile-web-app-capable" content="yes"/)
 assert.match(page,/rel="apple-touch-icon" sizes="180x180"/)
})
