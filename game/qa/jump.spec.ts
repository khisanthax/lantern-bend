import test from "node:test"
import assert from "node:assert/strict"
import {Game,fresh,get,jumpHeight,validate,type State} from "../src/sim"
import {pos,prop,dist,spawn, T,type Floor} from "../src/content"
import {obstacles,valid} from "../src/nav"
import {previewHouse} from "../src/housing"
import {endpoint,flights} from "../src/house"
import {SharedGame,createArchive,readArchive} from "../src/room"
import {packWorld,readWorld} from "../src/townSave"
const launch=(g:Game)=>g.command({type:"jump"})
function housing(){let s=fresh('normal');for(const id of ['studio','wing','lookout','basement'] as const){const r=previewHouse(s,id);assert.ok(r.ok);s=r.state}return s}
function freeSpot(s:State,f:Floor,desired=pos(0,0)){
 const boxes=obstacles(s,f,true),points=[]
 for(let x=-15;x<=15;x+=.5)for(let z=-13;z<=13;z+=.5)if(valid(f,{x,z},boxes))points.push(pos(x,z))
 return points.sort((a,b)=>dist(a,desired)-dist(b,desired))[0]
}
test('standing and deliberate double jump have a bounded physical arc, third press rejected, landing resets',()=>{
 const s=fresh('normal'),g=new Game(s),original={x:s.p.x,z:s.p.z,f:s.p.f};launch(g);assert.equal(s.p.jump?.launches,1)
 const seq=s.seq;launch(g);assert.equal(s.seq,seq,'cannot double jump before takeoff')
 for(let i=0;i<5;i++)g.tick();const first=jumpHeight(s.p);assert.ok(first>.3);launch(g);assert.equal(s.p.jump?.launches,2)
 const second=s.seq;let peak=0;for(let i=0;i<5;i++){g.tick();peak=Math.max(peak,jumpHeight(s.p))};assert.ok(peak>first+.18&&peak<=.82)
 launch(g);assert.equal(s.seq,second);for(let i=0;i<25;i++)g.tick();assert.equal(s.p.jump,undefined);assert.equal(jumpHeight(s.p),0);assert.deepEqual({x:s.p.x,z:s.p.z,f:s.p.f},original)
 launch(g);assert.equal((s.p as State['p']).jump?.launches,1)
})
for(const sprint of [false,true])test(`${sprint?'running':'walking'} jump preserves horizontal speed, energy and steering`,()=>{
 const s=fresh('normal');Object.assign(s.p,{x:0,z:-30,f:0});const a=new Game(s),b=new Game(structuredClone(s));launch(a)
 for(let n=0;n<7;n++){const input={x:n<4?1:0,z:n<4?0:1,sprint};a.tick(input);b.tick(input)}
 assert.equal(s.p.x,b.s.p.x);assert.equal(s.p.z,b.s.p.z);assert.equal(s.p.energy,b.s.p.energy);assert.equal(s.p.angle,b.s.p.angle)
 assert.ok(jumpHeight(s.p)>0);assert.equal(s.p.f,0)
})
for(const fixture of [
 {name:'closed front door',at:pos(-.8,-8.4),vector:pos(0,1),cross:(p:typeof sPoint)=>p.z>-7},
 {name:'kitchen window',at:pos(-11.4,3.5),vector:pos(1,0),cross:(p:typeof sPoint)=>p.x>-10},
 {name:'boundary fence',at:pos(16.9,0),vector:pos(1,0),cross:(p:typeof sPoint)=>p.x>18},
 {name:'solid wall',at:pos(8.6,-8.4),vector:pos(0,1),cross:(p:typeof sPoint)=>p.z>-7},
 {name:'furniture',at:pos(0,9),vector:pos(0,1),item:prop('fixture','cabinet',0,0,10.5,1.2,1.2),cross:(p:typeof sPoint)=>p.z>10},
 {name:'fortified gate',at:pos(0,10.4),vector:pos(0,1),item:prop('fixture_gate','steel_gate',0,0,12,2,0,0,999),cross:(p:typeof sPoint)=>p.z>12},
 {name:'barricade',at:pos(-.8,-9.4),vector:pos(0,1),item:prop('fixture_shelf','bookcase',0,-.8,-7.9,2.1,.8,0,1000),cross:(p:typeof sPoint)=>p.z>-7.9}
])test('airborne horizontal collision: '+fixture.name,()=>{
 const s=fresh('normal');if(fixture.item)s.items.push(fixture.item);Object.assign(s.p,fixture.at,{f:0});const g=new Game(s)
 assert.ok(valid(0,s.p,obstacles(s,0,true)),fixture.name+' starting point');launch(g);assert.ok(s.p.jump)
 for(let n=0;n<8;n++){g.tick({...fixture.vector,sprint:true});if(n===4)launch(g)}
 assert.ok(!fixture.cross(s.p),fixture.name+' bypassed');assert.equal(s.p.f,0)
})
const sPoint=pos(0,0)
for(const floor of [-1,0,1,2] as const)test('jump stays on floor '+floor+' and reloads safely',()=>{
 let s=housing();Object.assign(s.p,freeSpot(s,floor),{f:floor});let g=new Game(s);launch(g);for(let n=0;n<4;n++)g.tick();assert.ok(jumpHeight(s.p)>0)
 launch(g);const copy=readWorld(JSON.parse(JSON.stringify(packWorld(s))),'normal');assert.equal(copy.p.f,floor);assert.equal(copy.p.jump?.launches,2);assert.deepEqual(copy.p.bag,s.p.bag)
 s=copy;g=new Game(s);for(let n=0;n<22;n++)g.tick();assert.equal(s.p.jump,undefined);assert.equal(s.p.f,floor)
})
test('jump cannot start on a flight or perform floor transfer while airborne and a death clears it',()=>{
 const s=housing(),g=new Game(s)
 for(const flight of flights(s)){
  Object.assign(s.p,endpoint(flight,flight.low),{f:flight.low,path:[],intent:'',stair:undefined,jump:undefined});g.command({type:'use',id:flight.lowId});for(let n=0;n<6&&!s.p.stair;n++)g.tick();assert.ok(s.p.stair,flight.id);launch(g);assert.equal(s.p.jump,undefined);delete s.p.stair
 }
 Object.assign(s.p,freeSpot(s,0),{f:0});launch(g);assert.ok(s.p.jump);const p=s.p,seq=s.seq;g.command({type:'travel',name:'Home'});assert.equal(s.seq,seq);assert.ok(p.jump);p.hp=1;p.shield=0;g.hitPlayer();assert.equal(p.jump,undefined);assert.ok(p.dead)
})
for(const count of [2,3,4])test(`${count} player authority synchronizes jumps and rejects fabricated elevation/replays`,()=>{
 const ids=['A','B','C','D'].slice(0,count).map(c=>c.repeat(26)),world='R'.repeat(26),room=new SharedGame(createArchive(world,ids[0]));for(const id of ids)room.connect(id,'Fixture',id===ids[0]?'owner':'helper')
 const own=ids[0],jump={type:'action',seq:1,action:{type:'jump'}};assert.equal(room.receive(own,{...jump,action:{type:'jump',height:100}}).accepted,false)
 assert.equal(room.receive(own,jump).accepted,true);const initial=room.view(ids[1]).players.find(p=>p.id===own);assert.equal(initial?.jump?.age,0);for(let i=0;i<4;i++)room.step(i*50);assert.equal(initial?.jump?.age,0,'prior snapshot remains immutable');assert.ok((room.view(ids[1]).players.find(p=>p.id===own)?.jump?.age||0)>0);assert.equal(room.receive(own,jump).accepted,true);assert.equal(room.view(own).state.p.jump?.launches,1)
 assert.equal(room.receive(own,{...jump,seq:2}).accepted,true);for(const id of ids.slice(1))assert.equal(room.view(id).players.find(p=>p.id===own)?.jump?.launches,2)
 assert.equal(room.receive(own,{...jump,seq:3}).accepted,false);const restored=new SharedGame(readArchive(room.snapshot()));restored.connect(own,'Fixture','owner');assert.equal(restored.view(own).state.p.jump?.launches,2);for(let i=0;i<25;i++)restored.step(i*50);assert.equal(restored.view(own).state.p.jump,undefined)
 assert.equal(restored.view(own).state.p.f,room.view(own).state.p.f);assert.deepEqual(restored.view(own).state.p.bag,room.view(own).state.p.bag)
})
test('airborne tapped path cannot skip a closed-door collision on its second waypoint',()=>{
 const s=fresh('normal'),g=new Game(s);Object.assign(s.p,{x:-1,z:-7.76,f:0})
 launch(g);g.command({type:'walk',to:pos(-1,-5.5)})
 for(let i=0;i<10;i++){g.tick();assert.ok(valid(0,s.p,obstacles(s,0,true)))}
 assert.ok(s.p.z<=-7.5)
})
