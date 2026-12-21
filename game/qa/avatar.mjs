import {createServer} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const server=await createServer({root:'game',server:{host:'127.0.0.1',port:18365,strictPort:true}})
await server.listen()
const b=await chromium.launch({channel:'chrome'})
const phase=process.argv[2]||'after'
try{
for(const [width,height] of [[1280,768],[390,844],[844,390],[1024,768]]){
 const p=await b.newPage({viewport:{width,height},hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:18365')
 await p.waitForFunction(()=>window.lb?.view.items.size>0)
 await p.waitForTimeout(1000)
 const fps=()=>p.evaluate(async()=>{let times=[],prev=performance.now();for(let i=0;i<120;i++){await new Promise(requestAnimationFrame);const now=performance.now();times.push(now-prev);prev=now}return [120000/times.reduce((a,b)=>a+b),times.sort((a,b)=>a-b)[113]]})
 console.log(width,phase,await fps(),errors)
 const shot=async name=>{await p.waitForTimeout(600);await p.screenshot({path:'.work/avatar-'+phase+width+name+'.jpg'})}
 await shot('game')
 if(await p.locator('[data-do="look"]:visible').count())await p.locator('[data-do="look"]:visible').first().tap()
 else{await p.getByRole('button',{name:'Actions',exact:true}).tap();await p.locator('[data-radial-action="look"]').tap()}
 await shot('dress')
 if(phase!=="before"){
   const studio=p.locator("dialog.portrait-studio")
   const pick=async(selector,i)=>studio.locator(selector).nth(i).tap()
   const image=()=>studio.locator(".live").evaluate(c=>c.toDataURL())
   const original=await image()
   await studio.getByRole("button",{name:"Turn right"}).click()
   assert.notEqual(await image(),original)
   await studio.locator(".live").press("ArrowRight")
   await pick("nav button",0)
   await pick("section button",3)
   await pick("article button",2)
   await shot("face")
   assert.equal(await studio.locator('article [aria-pressed=true]').innerText(),"Blue")
   await studio.getByRole("button",{name:"Randomize"}).click()
   await studio.getByRole("button",{name:"Reset"}).click()
   let count=0
   for(let t=0;t<4;t++){
     await pick("nav button",t)
     const n=await studio.locator("section button").count()
     for(let j=0;j<n;j++){
       await pick("section button",j)
       const k=await studio.locator("article button").count()
       await p.waitForFunction(()=>Array.from(document.querySelectorAll("dialog article canvas")).every(c=>c.getContext("2d").getImageData(0,0,c.width,c.height).data.some(v=>v)))
       assert(await studio.evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1))
       for(let a=width===1280?0:k-1;a<k;a++){
        await pick("article button",a)
        assert.equal(await studio.locator("article button").nth(a).getAttribute("aria-pressed"),"true")
        count++
       }
     }
   }
   await pick("nav button",2);await pick("section button",0);await pick("article button",5)
   await shot("clothes")
   await studio.getByRole("button",{name:"Done"}).click()
   await studio.waitFor({state:"hidden"})
   await p.waitForFunction(()=>lb.g.s.p.look.cut===3)
   const look=await p.evaluate(()=>lb.g.s.p.look)
   await shot("result")
   await p.reload()
   await p.waitForFunction(()=>window.lb?.view.items.size>0)
   assert.deepEqual(await p.evaluate(()=>lb.g.s.p.look),look)
   console.log(width,"verified picks",count,"and appearance reload")
 }
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await b.close();await server.close()}
