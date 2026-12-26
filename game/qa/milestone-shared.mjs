// Disposable loopback fixture. Reuse the login QA room and actual signed browser.
// Observe projected coordinates; player commands are exclusively rendered UI.
import fs from "node:fs"
import {pathToFileURL} from "node:url"
import {resolve} from "node:path"
fs.mkdirSync(".work/milestone",{recursive:true})
const code=fs.readFileSync("game/qa/login.mjs","utf8").replaceAll("\r\n","\n")
const begin=code.indexOf("    for(let i=1;i<=3;i++){",code.indexOf('const invites=[]'))
const end=code.indexOf("    for(const p of clients)await p.waitForFunction(",begin)
if(begin<0||end<0)throw Error("Multiplayer QA setup changed")
const start=code.lastIndexOf('    await button(a,"returnDrawer").click();await drawer(a,"worlds")',end)
if(start<begin)throw Error("Room selection moved")
const content=code.slice(0,begin)+code.slice(start,end)+`
    const {route}=await import(process.env.LB_MILESTONE_MODULE||"./milestone-route.mjs")
    await a.waitForFunction(()=>!!window.milestoneCamera)
    await route(a,async()=>actions.get(a).state,true)
    console.log("Shared route closed")
  }
  }
`+code.slice(code.lastIndexOf("} finally {"))
const observe=`function observeCamera(file){
  const source=readFileSync(join(assetDirectory,file),"utf8")
  const selected=source.match(/([a-zA-Z_$][\\w$]*)\\.pick\\(\\w+\\.x,\\w+\\.y\\)/)
  if(!selected)throw Error("QA projection unavailable")
  const camera=selected[1]
  const wheel=source.match(/([a-zA-Z_$][\\w$]*)\\.onwheel=/)
  if(!wheel)throw Error("Can't find camera scope")
  return source.replace(wheel[0],"(window.milestoneCamera={screen:(pt,h)=>"+camera+".screen(pt,h),pick:(x,y)=>"+camera+".pick(x,y)},"+wheel[1]+").onwheel=")
}
`
const seedable=content.replace('if(combat||furniture||markerTest||process.argv.includes("permissions")){','if(process.env.LB_MILESTONE_FIXTURE||combat||furniture||markerTest||process.argv.includes("permissions")){')
.replace('const fixture=fresh("normal")','const fixture=process.env.LB_MILESTONE_FIXTURE?JSON.parse(readFileSync(process.env.LB_MILESTONE_FIXTURE,"utf8")):fresh("normal")')
.replace('fixture.p.bag.wood=15','if(!process.env.LB_MILESTONE_FIXTURE)fixture.p.bag.wood=15')
const fixture=seedable.replace('combat?"Day 3":"Day 1"','"Day "+fixture.day').replace('const settings =',observe+'const settings =')
.replace("return new LocalResponse(readFileSync(join(assetDirectory===", 'if(file.startsWith("/assets/index-")&&file.endsWith(".js"))return new LocalResponse(observeCamera(file),{headers:{"Content-Type":"application/javascript"}})\n        return new LocalResponse(readFileSync(join(assetDirectory===')
.replace('await a.screenshot({ path: "evidence/player-login-" + mode + ".png" })','')
.replaceAll('from "./','from "'+pathToFileURL(resolve('game/qa')).href+'/')
.replaceAll('from "../../','from "'+pathToFileURL(process.cwd()).href+'/')
.replaceAll('||"./milestone-route.mjs"','||"'+pathToFileURL(resolve("game/qa/milestone-route.mjs")).href+'"')
fs.writeFileSync(".work/milestone/login.mjs",fixture)
if(!process.env.LB_MILESTONE_GENERATE_ONLY)await import("../../.work/milestone/login.mjs")
