import * as THREE from "three"
import {avatar,model,type Style} from "./art"
import {firstLook,label,pos,dist,day,type Point,type Look} from "./content"
import {get,type State} from "./sim"
import {interior,exterior,landscape} from "./environment"
function dispose(m:THREE.Object3D){m.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.LineSegments)o.geometry.dispose()});m.removeFromParent()}
export class View{
 scene=new THREE.Scene()
 camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,620)
 renderer:THREE.WebGLRenderer
 items=new Map<string,THREE.Mesh>()
 actors=new Map<string,THREE.Mesh>()
 world:THREE.Mesh
 house:THREE.Mesh
 floors:THREE.Mesh[]
 hero:THREE.Mesh
 sun=new THREE.DirectionalLight(0xffe6be,2)
 ambient=new THREE.HemisphereLight(0xfff4e8,0xffc6a6,1.72)
 marker=new THREE.Mesh(new THREE.OctahedronGeometry(.132),new THREE.MeshBasicMaterial({color:0xffdf6d}))
 ring=new THREE.Mesh(new THREE.RingGeometry(.4,.45,36),new THREE.MeshBasicMaterial({color:0xffed9e,side:THREE.DoubleSide}))
 at=pos(-5.9,-3.22)
 zoom=10.2
 span=this.zoom
 focus:Point|null=null
 reduced=false
 init=true
 driver=""
 ray=new THREE.Raycaster()
 ghost:Point|null=null
 rot=0
 previewMesh:THREE.Mesh|null=null
 flies=new THREE.Points(new THREE.BufferGeometry().setAttribute("position",new THREE.Float32BufferAttribute(Array.from({length:240},(_,j)=>j%3===1?1+Math.sin(j*43):Math.sin(j*884)*18),3)),new THREE.PointsMaterial({color:0xe2baff,size:.069}))
 key=""
 lastF=1
 preview:Look|null=null
 turn=0
 constructor(public canvas:HTMLCanvasElement,s:State,public style:Style){
 this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance",preserveDrawingBuffer:false})
 const gl=this.renderer.getContext(),debug=gl.getExtension("WEBGL_debug_renderer_info")
 this.driver=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):""
 this.renderer.setPixelRatio(/SwiftShader|Software/i.test(this.driver)?.85:Math.min(devicePixelRatio,1.5))
 this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFShadowMap
 this.scene.background=new THREE.Color("#8fab74")
 this.sun.position.set(5,13,7);this.sun.castShadow=true
 Object.assign(this.sun.shadow.camera,{left:-15,right:15,top:15,bottom:-15,near:.1,far:45})
 this.sun.shadow.mapSize.set(1024,1024);this.sun.shadow.normalBias=.028;this.sun.shadow.bias=-.00035
 this.scene.add(this.sun,this.ambient,this.marker,this.ring,this.flies)
 this.ring.rotation.x=-Math.PI/2
 const lamp=new THREE.PointLight(0xffaa40,7.3,5);lamp.position.set(-8.93,1.73,-1.92)
 const glow=new THREE.PointLight(0xffb854,5.1,5);glow.position.set(-6,1.865,-5.6)
 this.scene.add(lamp,glow)
 this.world=landscape(style,s);this.house=exterior(style)
 this.floors=[interior(style,0),interior(style,1)];this.hero=avatar(style,s.p.look)
 this.scene.add(this.world,this.house,...this.floors,this.hero)
 this.resize()
 }
 resize(){this.renderer.setSize(innerWidth,innerHeight,false)}
 swap(s:State){
 const style=this.style==="Blocky"?"Storybook":"Blocky"
 const floors=[interior(style,0),interior(style,1)],env=landscape(style,s),house=exterior(style)
 for(const o of [...this.floors,this.world,this.house,...this.items.values(),...this.actors.values()])dispose(o)
 this.style=style;this.items.clear();this.actors.clear();this.key="";this.world=env;this.house=house;this.floors=floors;this.scene.add(env,house,...floors)
 }
 screen(p:Point,h=0){const v=new THREE.Vector3(p.x,h,p.z).project(this.camera);return {x:(1+v.x)*innerWidth/2,y:(1-v.y)*innerHeight/2}}
 pick(x:number,y:number){
 this.ray.setFromCamera(new THREE.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),this.camera)
 const hit=this.ray.intersectObjects([...this.items.values(),...this.actors.values(),this.hero].filter(o=>o.visible),false)[0]
 const v=new THREE.Vector3()
 this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),v)
 return {id:hit?.object.userData.id as string|undefined,to:pos(v.x,v.z)}
 }
 draw(s:State,dt:number,t:number){
 const p=s.p,f=p.f,seat=get(s,p.seat),night=s.time>=day,asp=innerWidth/innerHeight
 const k=this.reduced||this.init?1:1-Math.exp(-8*dt)
 if(this.lastF!==f){this.focus=null;this.lastF=f}
 const wide=this.zoom>50
 const aim=this.focus||(wide?pos(18,-18):f&&p.x< -2&&p.z<0?pos(-5.9+(p.x+4)*.26,-3.22+(p.z+1.25)*.26):p)
 this.at.x+=(aim.x-this.at.x)*k;this.at.z+=(aim.z-this.at.z)*k
 const span=this.zoom*Math.max(1,1.1/asp)
 this.span+=(span-this.span)*k
 const v=this.span/2
 Object.assign(this.camera,{left:-v*asp,right:v*asp,top:v,bottom:-v})
 this.camera.position.set(this.at.x+152,152.1,this.at.z+152)
 this.camera.lookAt(this.at.x,.79,this.at.z);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld()
 this.sun.intensity=night?.63:2;this.ambient.intensity=night?1.26:1.69
 this.ambient.color.set(night?"#c5cbff":"#fff5e6")
 this.house.visible=this.span>50;this.floors.forEach((o,j)=>o.visible=j===f&&!this.house.visible)
 this.sun.castShadow=!this.house.visible && !/SwiftShader|Software/i.test(this.driver)
 const look=this.preview||p.look,key=JSON.stringify(look)+!!seat
 if(key!==this.key){this.key=key;dispose(this.hero);this.hero=avatar(this.style,look,!!seat);this.hero.userData.id="hero";this.scene.add(this.hero)}
 const q=seat||p
 const walking=dist(q,this.hero.position)>.045
 this.hero.position.lerp(new THREE.Vector3(q.x,seat?.36:walking&&!this.reduced?.04*Math.abs(Math.sin(t*.012)):0,q.z),this.init||seat||dist(q,this.hero.position)>2?1:Math.min(1,dt*20))
 this.hero.rotation.y=this.preview?.8+this.turn:seat?seat.rot*Math.PI/2:p.angle
 this.hero.rotation.z=p.dead?1.4:p.cool>6?-.135:0
 this.marker.position.set(q.x,(seat?2.51:2.12)+(this.reduced?0:.046*Math.sin(t*.003)),q.z)
 this.marker.scale.setScalar(Math.max(1,this.span/11));this.marker.visible=!this.preview
 this.ring.visible=!!p.path.length;const goal=p.path.at(-1);if(goal)this.ring.position.set(goal.x,.088,goal.z)
 for(const i of s.items){
 const outside=["tree","stone","fiber","gate","slow_mat"].includes(i.kind)
 if(i.kind==="locked")continue
 let m=this.items.get(i.id)
 const visible=(outside||i.f===f&&!this.house.visible)&&i.on&&(i.gone<0||i.kind==="tree")&&i.id!==s.carry&&dist(i,this.at)<this.span*(asp+.65)+5
 if(!visible){if(m)m.visible=false;continue}
 const key=i.kind+":"+i.hp+":"+i.charges+":"+(i.gone<0?0:s.day-i.gone+1)
 if(!m||m.userData.key!==key){
 if(m)dispose(m)
 m=model(i,this.style,s.day);m.userData={id:i.id,key,fallback:!label[i.kind]};this.items.set(i.id,m);this.scene.add(m)
 }
 m.visible=true;m.position.set(i.x,0,i.z);m.rotation.y=i.rot*Math.PI/2
 const hides=i.kind==="tree"&&i.x>p.x&&i.z>p.z&&Math.abs(i.x-p.x-i.z+p.z)<2.1&&dist(i,p)<8
 m.scale.y=hides?.26:1
 }
 for(const [id,m] of this.items)if(!get(s,id)){dispose(m);this.items.delete(id)}
 for(const [id,m] of this.actors)if(!s.units.some(u=>u.id===id)){dispose(m);this.actors.delete(id)}
 for(const u of s.units){
 let m=this.actors.get(u.id)
 if(!m){m=avatar(this.style,firstLook,false,true);m.userData.id=u.id;this.actors.set(u.id,m);this.scene.add(m)}
 m.visible=!f||Math.abs(u.x)>10||Math.abs(u.z)>7
 m.position.set(u.x,0,u.z);m.rotation.y=Math.atan2((u.path[0]||p).x-u.x,(u.path[0]||p).z-u.z)
 m.rotation.z=u.hurt?.31:u.hitAt&&u.hitAt-s.tick<10?-.24:this.reduced?0:.08*Math.sin(t*.007)
 }
 this.flies.visible=night
 if(!this.reduced){this.flies.rotation.y=t*.000038;this.flies.position.y=.28*Math.sin(t*.002)}
 const item=get(s,s.carry)
 if(this.previewMesh&&(!item||this.previewMesh.userData.id!==item.id||!this.ghost)){dispose(this.previewMesh);(this.previewMesh.material as THREE.Material).dispose();this.previewMesh=null}
 if(item&&this.ghost){
 if(!this.previewMesh){
 const m=model(item,this.style,s.day)
 ;(m as THREE.Mesh).material=new THREE.MeshBasicMaterial({color:0xffd976,transparent:true,opacity:.52,depthWrite:false})
 m.userData.id=item.id;this.scene.add(m);this.previewMesh=m
 }
 this.previewMesh.position.set(this.ghost.x,.15,this.ghost.z);this.previewMesh.rotation.y=this.rot*Math.PI/2
 }
 this.renderer.render(this.scene,this.camera);this.init=false
 }
}
