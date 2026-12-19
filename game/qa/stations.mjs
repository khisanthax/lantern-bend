import {createServer} from "vite"
const server=await createServer({root:"game",server:{port:5193,host:"127.0.0.1",strictPort:true,hmr:false}});await server.listen()
import {chromium,webkit} from 'playwright'
import assert from 'node:assert/strict'
const tablet=process.argv.includes("webkit")
const browser=await (tablet?webkit.launch():chromium.launch({channel:"chrome"}))
try{
 const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true})
 const errors=[]
 p.on("pageerror",e=>errors.push(e.message))
 p.setDefaultTimeout(12000)
 await p.goto("http://127.0.0.1:5193/")
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const tap=k=>p.locator('[data-do="'+k+'"]:visible').first().tap()
 for(const station of ["workbench","stove","sewing_table","forge","engineering_table","apothecary_table"]){
 await p.evaluate(async station=>{
 const {prop}=await import("/src/content.ts")
 const s=lb.g.s
 s.items=s.items.filter(i=>i.id!=="sample")
 s.items.push(prop("sample",station,1,s.p.x+1.7,s.p.z,1.4,1.3))
 },station)
 for(let rank=1;rank<=3;rank++){
 const action=await p.evaluate(async({station,rank})=>{
 const {upgrades}=await import("/src/workshop.ts")
 const s=lb.g.s,r=upgrades.find(a=>a.station===station&&a.level===rank)
 for(const key in s.p.bag)s.p.bag[key]=0
 if(r)Object.assign(s.p.bag,r.inputs)
 lb.cmd({type:"use",id:"sample"})
 return r?.output
 },{station,rank})
 await p.waitForSelector("aside .improve")
 assert.equal(await p.locator("aside [data-do^=upgrade-]").count(),rank===3?0:1)
 if(rank===3){
 assert.match(await p.locator("aside").innerText(),/Fully Upgraded/i)
 await tap("close")
 break
 }
 await tap("upgrade-"+action)
 await p.waitForFunction(rank=>lb.g.s.items.find(i=>i.id==="sample").charges===rank,rank,{timeout:30000})
 await p.evaluate(()=>lb.save())
 await p.reload()
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 assert.equal(await p.evaluate(()=>lb.g.s.items.find(i=>i.id==="sample").charges),rank)
 console.log(station,rank+1,"passed")
 }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}