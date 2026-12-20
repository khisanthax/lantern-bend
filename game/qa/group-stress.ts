import {Game,freshLegacy as fresh} from "../src/sim"
import {stops} from "../src/district"
import {T} from "../src/content"
for(const name of ["School","Forest","Library","street"]){
 const g=new Game(fresh("normal")),s=g.s
 Object.assign(s.p,{f:0,...(stops.find(d=>d.name===name)||{x:0,z:-19})})
 g.explore()
 const a=[]
 for(let j=0;j<1200;j++){
 s.p.shield=100
 const t=performance.now()
 g.tick({x:Math.sin(j/100),z:Math.cos(j/100),sprint:true})
 a.push(performance.now()-t)
 }
 a.sort((a,b)=>a-b)
 console.log(name,[a.reduce((n,b)=>n+b)/a.length,a[1140],a[1188],a.at(-1)!,s.units.length].map(n=>n.toFixed(3)))
}