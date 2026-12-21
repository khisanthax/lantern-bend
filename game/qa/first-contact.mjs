import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:"chrome",args:["--autoplay-policy=no-user-gesture-required"]})
try{
 const p=await b.newPage({viewport:{width:1280,height:720},hasTouch:true})
 p.setDefaultTimeout(16000)
 p.on("pageerror",e=>console.error(e.message))
 await p.goto("http://127.0.0.1:5196/")
 await p.getByText("Skip",{exact:true}).tap()
 await p.waitForFunction(()=>window.lb&&!lb.view.init)
 const tap=async key=>{console.log("tap",key);await p.locator('[data-do="'+key+'"]:visible').first().tap()}
 const check=async id=>{await p.waitForFunction(key=>lb.g.s.p.xp["done_"+key],id);console.log("credited",id)}
 const nearby=async id=>{await tap("map");await tap("nearby");await tap(id)}
 await p.keyboard.down("d");await check("walk");await p.keyboard.up("d")
 await p.mouse.move(560,336);await p.mouse.down();await p.mouse.move(625,340,{steps:5});await p.mouse.up()
 await p.mouse.wheel(0,90);await check("camera")
 await p.waitForTimeout(2000)
 await p.locator(".table-radio").tap();await check("radio")
 await tap("bag");await tap("item-bat");await tap("close");await check("bag")
 await tap("journal");await tap("close");await check("journal")
 await nearby("cupboard");await check("cupboard")
 await tap("store-meal");await check("store");await tap("close")
 await nearby("stove");await check("stove");await tap("close")
 await nearby("window");await check("inspect")
 await nearby("bench");await check("workshop");await tap("close")
 await p.keyboard.press("1");await check("bat");await tap("swing");await check("swing")
 await p.waitForFunction(()=>lb.g.s.p.cool===0)
 await p.keyboard.press("7")
 await p.keyboard.down("a");await p.waitForTimeout(480);await p.keyboard.up("a")
 await tap("swing");await check("aim")
 await p.screenshot({path:".work/opening/sling.jpg"})
 await tap("stairs-main");await check("stairs")
 assert(!await p.evaluate(()=>lb.g.s.p.xp.radio_warned))
 console.log("Q01–14 pass")
}finally{await b.close()}