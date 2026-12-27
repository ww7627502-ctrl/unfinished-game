import {surfaces} from './surface.js?v=27'
import * as T from 'three'
import {story} from './studio.js?v=27'
import {daylight} from './daylight.js?v=sun19'
import {GLTFLoader} from './assets/GLTFLoader.js'
import {MeshoptDecoder} from './assets/meshopt_decoder.mjs'

// Coordinates share the collision map's 200 px / unit scale.
const rooms=[
 ['画室',[32,413,226,353],.03,.62,0xc99965,[132,330],-1.78],
 ['机械馆',[221,355,497,299],.062,1.14,0xe0bc92,[385,261],0],
 ['信件馆',[491,296,782,369],.058,.83,0x577565,[685,313],-1.25],
 ['旅行馆',[696,350,553,695],.044,1.21,0x34506a,[685,516],1.18],
 ['手工馆',[696,350,553,695],-.481,-.018,0x446477,[681,495],1.18]
]
const V=T.Vector3, pos=(x,z,y)=>new V((x-360)/200,y,(z-220)/200)
const mat=color=>new T.MeshStandardMaterial({color,roughness:.88})
const wood=mat(0x683e26),gold=mat(0xd59d54),stone=mat(0xe4c194)
function frame(scene,[x,z,u,w],floor){
 const group=new T.Group(),len=Math.hypot(u-x,w-z)/200,theta=Math.atan2(w-z,u-x)
 group.position.copy(pos(x,z,floor));group.rotation.y=-theta;scene.add(group)
 function box(x,y,z,a,b,c,m){
  const o=new T.Mesh(new T.BoxGeometry(a,b,c),m)
  group.add(o);o.position.set(x,y,z);return o
 }
 return {group,box,len,depth:(a,b)=>((a-x)*Math.sin(theta)-(b-z)*Math.cos(theta))/200}
}
// Each threshold faces into its room. Coordinates are in the floor grid.
// room, destination, centre, wall tangent, sill, radius, spring height
const portals=[
 [0,1,194,311,-.34,-1,.03,.087,.205],
 [1,0,207,306,.34,1,.059,.087,.176],
 [1,2,492,241,.19,-1,.06,.081,.154],
 [2,1,530,240,-.47,1,.057,.081,.154],
 [2,3,683,335,1,.31,.057,.08,.155],
 [3,2,723,438,-.74,1,.045,.07,.125],
 [3,4,609,714,1,.44,.307,.075,.152],
 [4,3,749,453,-.41,-1,-.378,.076,.156]
]
const passages=rooms.map((_,i)=>portals.filter(d=>d[0]===i).map(([,n,x,z])=>[x,z,n]))
function fitArchitecture(scene){
 const doors=portals.map(([from,to,x,z,dx,dz,y,r,s])=>{
  const {group,box}=frame(scene,[x,z,x+dx,z+dz],y)
  const outline=new T.Shape()
  outline.moveTo(-r,0);outline.lineTo(-r,s);outline.absarc(0,s,r,Math.PI,0,true);outline.lineTo(r,0);outline.closePath()
  const shade=new T.CanvasTexture(Object.assign(document.createElement('canvas'),{width:64,height:128}))
  const ctx=shade.image.getContext('2d'),halo=ctx.createRadialGradient(32,86,0,32,84,70)
  halo.addColorStop(0,'#fff5d6');halo.addColorStop(.45,'#efbd83');halo.addColorStop(1,'#885441')
  ctx.fillStyle=halo;ctx.fillRect(0,0,64,128);shade.colorSpace=T.SRGBColorSpace
  shade.repeat.set(.5/r,1/(s+r));shade.offset.x=.5
  const glow=new T.MeshBasicMaterial({map:shade,side:T.DoubleSide})
  const back=new T.Mesh(new T.ShapeGeometry(outline),glow)
  group.add(back)
  const trim=mat(0x59301d)
  for(const sign of [-1,1])box(sign*(r+.005),s/2,0,.016,s,.035,trim)
  const arc=new T.Mesh(new T.TorusGeometry(r+.005,.009,8,36,Math.PI),trim)
  arc.position.y=s;group.add(arc)
  box(0,.001,0,r*2,.006,.046,wood)
  const hinge=new T.Group(),panel=new T.Group()
  group.add(hinge);hinge.position.set(-r,0,-.011);hinge.add(panel);panel.position.x=r
  panel.add(new T.Mesh(new T.ExtrudeGeometry(outline,{depth:.008,bevelEnabled:false}),wood))
  function detail(...args){const m=box(...args);panel.add(m);return m}
  for(let j=-3;j<=3;j++){
   const a=j*r/4,h=s+Math.sqrt(r*r-a*a)
   detail(a,h/2,-.001,.0017,h,.002,trim)
  }
  for(const h of [.026,s-.017]){
   detail(0,h,-.003,1.96*r,.011,.005,trim)
   for(const side of [-1,1])detail(side*r*.8,h,-.006,.004,.004,.002,gold)
  }
  const ring=new T.Mesh(new T.TorusGeometry(.01,.0025,8,20),gold)
  ring.position.set(.58*r,s*.51,-.009);panel.add(ring)
  detail(.58*r,s*.51+.01,-.006,.009,.01,.008,gold)
  return {from,to,group,hinge,glow,t:0}
 })
 return (room,next,near,dt)=>{
  for(const d of doors){
   d.group.visible=d.from===room
   const open=d.group.visible&&near&&next===d.to
   d.t=d.group.visible?T.MathUtils.clamp(d.t+(open?1:-1)*dt*1.65,0,1):0
   const t=d.t*d.t*(3-2*d.t)
   d.hinge.rotation.y=t*1.39
   d.glow.color.setHex(0xffdc99).multiplyScalar(.18+.96*t)
  }
 }
}


// Each slab follows a single storey. Keep the lower studio separate
// from the travel gallery above, with a continuous bed under its stairs.
function sealFloors(world,grid,stairs){
 const footprints=[
  [[29,413],[37,261],[179,212],[227,355],[62,419]],
  [[179,224],[245,172],[362,21],[534,140],[496,306],[222,357]],
  [[491,301],[529,141],[611,111],[694,103],[815,170],[785,375]],
  [[693,348],[840,397],[864,471],[745,770],[549,695]],
  [[694,348],[796,383],[719,637],[587,597]]
 ]
 footprints.forEach((points,i)=>{
  const base=rooms[i][2],y=base-[.011,.013,.016,.017,.013][i]
  const shape=new T.Shape(points.map(([x,z])=>new T.Vector2((x-360)/200,(220-z)/200)))
  const slab=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:false}),
   mat([0xcaa17a,0xab9983,0xa99168,0x637382,0xb09b82][i]))
  slab.rotation.x=-Math.PI/2;slab.position.y=y-.028;world.add(slab)
  // Bridge only short, bounded gaps. Never turn exterior voids or
  // the opening above a staircase into a new walkable route.
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1])
  const minX=Math.min(...xs),maxX=Math.max(...xs),maxZ=Math.max(...zs)
  const bias=i===4?103:7
  for(let z=Math.min(...zs);z<maxZ;z++)for(let x=minX;x<maxX;x++){
   const map=i===1&&x>250&&x<480&&z<250||i===3&&z>580?stairs:grid
   const k=z*900+x+(i===4?720000:0)
   if(map[k])continue
   const valid=n=>Math.abs(map[n]-bias-base*200)<4
   for(const d of [1,900]){
    if(!valid(k-d))continue
    let gap=1
    while(gap<=7&&!map[k+d*gap])gap++
    if(gap>7||!valid(k+d*gap))continue
    for(let j=0;j<gap;j++)map[k+j*d]=Math.round(y*200)+bias
    break
   }
  }
 })
}
export async function museum(avatar,shadow,camera,canvas,pose,artwork){
 const world=new T.Scene()
 const ui=document.createElement('section')
 document.body.append(ui)
 ui.innerHTML=`<style>
 #gallery{position:fixed;inset:0;pointer-events:none;z-index:50;text-shadow:0 2px 6px #221409;background:linear-gradient(#150f096b,transparent 21%,transparent 79%,#130e0999)}
 #gallery button{pointer-events:auto;color:#fff1cc;font:inherit;cursor:pointer}
 #gallery header{display:flex;align-items:center;gap:1em;padding:3vh 4vw}
 #gallery strong{margin-right:auto;font:24px KaiTi,serif;letter-spacing:.12em}
 #gallery footer{position:absolute;bottom:5%;width:100%;text-align:center}
 #gallery select{background:#412d21dd;color:#ffebc3;font:inherit;padding:.3em;pointer-events:auto;border:1px solid #bf9864}
 #gallery output{display:block}
 #gallery footer button{background:#422816dc;border:1px solid #ebc48e;padding:.28em 1em}
 #gallery aside{display:none}
 .clockbar{display:flex;position:absolute;left:4vw;top:calc(3vh + 44px);gap:5px;flex-wrap:wrap;max-width:92vw}
 .clockbar label{position:absolute;top:calc(100% + 6px);background:#27190cad;color:#ffeac3;padding:5px 10px;font-size:14px;white-space:nowrap;pointer-events:auto}
 .clockbar input{accent-color:#ecc57f;vertical-align:middle;width:116px}
 #gallery button{touch-action:none}
 #gallery footer small{background:#211407aa;padding:5px 12px;border-radius:3px;font-size:clamp(10px,1.35vw,14px)}
 #gallery footer output:not(:empty){margin:0 auto 9px;color:#fff1cc;background:#27190cbd;padding:6px 12px;width:fit-content;border-block:1px solid #ebc48e99}
 @media(max-width:640px){.clockbar svg{display:none}}
 @media(max-width:510px){#gallery .clockbar button{padding:4px 6px!important;font-size:12px!important}#gallery footer small{display:none}}
 #gallery .clockbar button{font-size:14px;padding:5px 10px;background:#27190cad;border:1px solid #edcb8c80;border-radius:3px;display:flex;gap:5px;align-items:center;justify-content:center}
 .clockbar svg{width:16px;height:16px}
 #gallery .clockbar button:hover{border-color:#ffe1ab}
 #gallery .clockbar [aria-pressed=true]{background:#ffe3a7;color:#3e2613;text-shadow:none}
 @media(max-width:560px){#gallery strong{font-size:16px}#gallery header{font-size:14px;gap:8px}}
 @media(pointer:coarse){#gallery aside{display:grid;position:absolute;bottom:5%;left:4%;grid-template-columns:repeat(3,42px)}#gallery aside button{background:#27190caa;padding:8px}#gallery small{display:none}#gallery footer{text-align:right;padding-right:5%}}
 </style><header><strong>未完成博物馆</strong><select aria-label="选择展厅">${rooms.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')}</select><button>回到阁楼</button></header><footer><output>正在打开博物馆…</output><button hidden></button><small hidden>WASD 移动　·　拖动环顾　·　靠近门或楼梯换馆</small></footer><aside><i></i><button data-k="w">↑</button><i></i><button data-k="a">←</button><button data-k="s">↓</button><button data-k="d">→</button></aside>`
 ui.id='gallery'
 const lights=daylight(world,ui,pos)
 ui.querySelector('small').textContent='WASD 移动　·　拖动环顾　·　Shift 跑步　·　空格跳跃 / 攀爬　·　V 视角　·　Q 近看　·　F 手电　·　E 互动'
 const $=s=>ui.querySelector(s),hint=$('output'),go=$('footer button'),select=$('select')
 $('header button').onclick=()=>location.assign('?attic')
 const rescue=document.createElement('button')
 rescue.className='rescue';rescue.textContent='回到入口 · R';rescue.title='保留当前进度，回到本馆入口'
 select.after(rescue)
 const collision=await surfaces()
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const [model,grid]=await Promise.all([loader.loadAsync('./assets/museum.glb?v=27',e=>hint.textContent='正在打开博物馆　'+Math.floor(e.loaded/96667196*100)+'%'),fetch('./assets/floor.bin').then(r=>r.arrayBuffer()).then(b=>new Uint8Array(b))])
 const stairs=new Uint8Array(await (await fetch('./assets/stairs.bin')).arrayBuffer())
 sealFloors(world,grid,stairs)
 const animateDoors=fitArchitecture(world);let destination,crossing=null;const walls=rooms.map(r=>frame(world,r[1],r[2]).depth)
 world.add(model.scene,avatar,shadow);lights.setup(avatar,model.scene);avatar.scale.setScalar(.54);shadow.scale.multiplyScalar(.54)
 const keys=new Set()
 canvas.onpointerup=canvas.onpointercancel=null
 let room,x,z,angle,tilt,face,drag,lift=0
 let air=0,vy=0,mantle=null,queued=false
 let view=0,running=false,grabLock=false
 let path=[],stride=0,safeFoot,zoom=false
 const chapter=story({ui,world,camera,avatar,shadow,rooms,passages,pos,...artwork,lead,home:enter,
  gesture(dt,reachTo,amount,bend){
   const point=pos(x,z,height(x,z)+.002)
   const delta=Math.atan2(reachTo.x-point.x,reachTo.z-point.z)-face
   face+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*14))
   pose(dt,false,point,face,0,0,false,{reachTo,amount,bend})
   avatar.visible=view!==1
  },
  clear(){keys.clear();queued=false;drag=null;crossing=null;path=[];zoom=false;document.activeElement.blur()},
  turn(a,b,h){
   const d=Math.hypot(a-x,b-z)
   angle=Math.atan2(a-x,z-b);tilt=T.MathUtils.clamp(Math.atan2((chapter.shooting?.34:height(x,z)+.057)-h,d/200),-.25,.58)
   if(view===2)$('.view').click()
  }
 })
 const views=['背后','第一人称','正面']
 $('.view').onclick=()=>{
  view=(view+1)%3;$('.view').lastChild.textContent=views[view];$('.view').blur();lift=0
  if(view!==1)tilt=Math.max(tilt,-.32)
 }
 $('.view').title='V 或 F5 切换视角'
 $('.run').onclick=()=>{running=!running;$('.run').setAttribute('aria-pressed',String(running));$('.run').blur()}
 lights.hop.onpointerdown=e=>{lights.hop.setPointerCapture(e.pointerId);queued=true;keys.add(' ')}
 lights.hop.onlostpointercapture=()=>keys.delete(' ')
 lights.hop.onclick=e=>{if(!e.detail)queued=true;lights.hop.blur()}
 function enter(i){
  crossing=null;path=[];zoom=false
  air=vy=0;mantle=null;queued=false;grabLock=false;hint.textContent=''
  go.hidden=true;keys.clear();select.blur();drag=null
  history.replaceState(null,'','#'+i)
  room=i;select.value=i;[x,z]=rooms[i][5];angle=rooms[i][6];tilt=.16;face=Math.PI-angle;keys.clear();go.hidden=true;lift=0;select.blur()
  chapter.enter(i)
  safeFoot=[x,z]
 }
 enter(/^#[0-4]$/.test(location.hash)?Number(location.hash.slice(1)):0)
 function home(){
  if(chapter.busy||chapter.paused)chapter.key({code:'Escape'})
  if(chapter.busy)return
  drag=null;running=false;$('.run').setAttribute('aria-pressed','false')
  document.activeElement.blur();enter(room)
 }
 rescue.onclick=home
 select.onchange=()=>enter(Number(select.value))
 go.onclick=()=>{if(!go.hidden&&!crossing)crossing={to:destination,time:0}}
 hint.textContent='';$('small').hidden=false
 window.onkeydown=e=>{
  if(document.getElementById('visits'))return
  if(e.code==='KeyR'&&!e.repeat){home();return}
  if(e.target===select)return
  if(e.code==='Space'||e.code==='F5')e.preventDefault()
  if(e.repeat)return
  if(chapter.key(e))return
  if(e.code==='KeyQ'){zoom=!zoom;return}
  if(e.code==='Escape'||e.code==='KeyV'||e.code==='F5')zoom=false
  keys.add(e.key.toLowerCase())
  if(e.code==='KeyV'||e.code==='F5')$('.view').click()
  if(lights.lit&&['BracketLeft','BracketRight'].includes(e.code))lights.adjust(e.code==='BracketLeft'?-2:2)
  if(e.code==='KeyF')lights.button.click()
  if(e.code==='Space')queued=true
  if(!go.hidden&&e.code==='KeyE')go.click()
 }
 window.onkeyup=e=>keys.delete(e.key.toLowerCase())
 window.addEventListener('blur',()=>keys.clear())
 for(const b of ui.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.k)}
 b.onlostpointercapture=()=>keys.delete(b.dataset.k)
 }
 canvas.onwheel=e=>{if(lights.lit&&!chapter.busy){e.preventDefault();lights.adjust(Math.sign(e.deltaY)*2)}}
 let pressed=null
 canvas.onpointerdown=e=>{pressed=null;if(chapter.pointer(e))return;drag=pressed=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);document.activeElement.blur()}
 canvas.onpointerup=canvas.onpointercancel=e=>{
  if(!chapter.pointer(e)&&e.type==='pointerup'&&pressed&&Math.hypot(e.clientX-pressed[0],e.clientY-pressed[1])<5)chapter.touchExhibit(e)
  pressed=drag=null
 }
 canvas.onlostpointercapture=()=>drag=null
 canvas.onpointermove=e=>{if(chapter.pointer(e)||!drag)return;angle+=(e.clientX-drag[0])*.006;tilt=T.MathUtils.clamp(tilt+(e.clientY-drag[1])*.005,view===1?-.97:-.42,1.12);drag=[e.clientX,e.clientY]}
 function height(a,b){
  // Smooth the first riser at the seam between the two baked height fields.
  if(room===1&&a>263&&a<293&&b>=241&&b<=255)return .06+Math.min(.034,(255-b)*.0025)
  const key=Math.round(b)*900+Math.round(a)
  const ground=room===1&&a>250&&a<480&&b<250||room===3&&b>580?(stairs[key]-7)/200:
   (grid[key+(room===4?720000:0)]-(room===4?103:7))/200
  const h=collision.surface(a,b,room)
  if(h>ground&&h<rooms[room][3]&&(h-ground<.135||collision.solid(a,b,ground+.012,ground+.10)))return h
  return ground
 }
 function steps(a,b){
  return room===4&&a>=725&&a<=753&&b>=400&&b<=464||
   room===3&&b>588&&a>590&&a<683||
   room===1&&a>257&&a<298&&b>157&&b<253
 }
 const footprint=[[0,0],[4,0],[-4,0],[0,4],[0,-4],[3,3],[-3,3],[3,-3],[-3,-3]]
 function freeBody(a,b,y,head=y+.078){
  if(head>rooms[room][3])return false
  for(const [u,v] of footprint)if(collision.solid(a+u,b+v,y+.025,head))return false
  return true
 }
 function inside(a,b){
  for(const [i,,cx,cz,dx,dz] of portals){
   if(room!==i)continue
   const u=a-cx,v=b-cz,len=Math.hypot(dx,dz)
   if(Math.abs(u*dx+v*dz)<20*len&&Math.abs(u*dz-v*dx)<6*len)return false
  }
  if(room===0&&a>194+(b-309)*.34||room===1&&a<213+(b-309)*.34)return false
  if(room===4&&a>749-(b-453)*.4&&b>425&&b<469)return false
  if(room===1&&(a>551-b*.225||a>465&&b>271)||room===2&&a<562-b*.225)return false
  return walls[room](a,b)>=(room===3&&b<425?.105:.046)
 }
 function clear(a,b,from=height(x,z),feet=from+air){
 if(!inside(a,b))return false
 const y=height(a,b),base=rooms[room][2]
 if(y<base-.024||y>feet+(steps(a,b)?.039:.021))return false
 if(room===1&&a>265&&a<291&&b>=235&&b<=255&&y<.13)return !collision.solid(a,b,y+.045,y+.078)
 if((y>base+.025||room===3&&b<630)&&steps(a,b))return y<=base+(room===4?.13:.345)&&!collision.solid(a,b,Math.max(y,feet)+.034,Math.max(y,feet)+.074)
 if(!freeBody(a,b,Math.max(y,feet)))return false
 for(let i=0;i<8;i++){
 let A=a+4*Math.cos(i*.7854),B=b+4*Math.sin(i*.7854)
 const h=height(A,B)
 if(h<base-.025||h>Math.max(y,feet)+.024&&!steps(A,B))return false
 }
 return true
 }
 // Use the same clearance and height checks as manual movement.
 function lead([,a,b,r],minimum=-2){
  if(air||mantle)return false
  path=[];stride=0
  const start=[x,z,null],queue=[start],seen=new Set()
  const directions=[[0,-1],[0,1],[1,0],[-1,0],[1,-1],[-1,-1],[1,1],[-1,1]]
  for(const node of queue){
   const [u,v]=node,from=height(u,v)
   if(Math.hypot(u-a,v-b)<=r*.79&&from>=minimum&&(room!==4||from<-.395)){
    for(let n=node;n!==start;n=n[2])path.push(n)
    return true
   }
   for(const [du,dv] of directions){
    const h=u+du,k=v+dv,id=Math.round(k)*900+Math.round(h)
    if(seen.has(id)||!clear(h,k,from)||du&&dv&&(!clear(h,v,from)||!clear(u,k,from)))continue
    if(!clear(u+du*.5,v+dv*.5,from))continue
    seen.add(id);queue.push([h,k,node])
   }
  }
  return false
 }
 // Find a supported top in the approach direction. Check the sweep up
 // and over the edge before grabbing it, including space for the head.
 function ledge(X,Z,dir,old){
  const u=Math.sin(dir),v=Math.cos(dir)
  let edge=0
  for(let i=1;i<=23;i++){
   const a=X+u*i,b=Z+v*i,h=height(a,b)
   if(!inside(a,b)||h<old-.035||steps(a,b))return null
   if(h<=old+.026){if(edge)return null;continue}
   if(!edge)edge=i
   if(edge>14)return null
   if(i<edge+3||!freeBody(a,b,h)||!clear(a,b,h,h))continue
   if(!footprint.slice(1,5).every(([j,k])=>Math.abs(height(a+j*.65,b+k*.65)-h)<.023))continue
   const reach=Math.max(0,edge-5),hx=X+u*reach,hz=Z+v*reach
   if(!freeBody(hx,hz,old,h+.081))continue
   let safe=true
   for(let j=0;j<=i;j++){
    if(!freeBody(X+j*u,Z+j*v,j<reach?old:h)){safe=false;break}
   }
   if(!safe)continue
   return {x:X,z:Z,a,b,h,old,dir,u,v,hx,hz,lipX:X+u*edge,lipZ:Z+v*edge}
  }
  return null
 }
 // A landing must leave the full capsule outside the edge, even if the
 // player releases movement halfway off a table. Never hop through a wall.
 function settle(old){
  if(clear(x,z,old,old))return
  for(let d=1;d<=7;d++)for(let j=0;j<16;j++){
   const u=Math.cos(j*Math.PI/8),v=Math.sin(j*Math.PI/8),a=x+u*d,b=z+v*d
   const h=height(a,b)
   if(Math.abs(h-old)>.022||!clear(a,b,h,h))continue
   let ok=true
   for(let n=1;n<=d;n++)if(!inside(x+u*n,z+v*n)||collision.solid(x+u*n,z+v*n,h+.028,h+.07)){ok=false;break}
   if(ok){x=a;z=b;return}
  }
  ;[x,z]=safeFoot
 }
 return dt=>{
 if(chapter.paused)return world
 if(crossing){
  keys.clear();path=[]
  animateDoors(room,crossing.to,true,dt)
  crossing.time+=dt
  if(crossing.time>=.65)enter(crossing.to)
  return world
 }
 if(chapter.busy){
  lights.update(room,pos(x,z,height(x,z)),angle,tilt,camera,false,true,false,false,dt)
  chapter.cinema(dt);return world
 }
 const f=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown')),r=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))
 const run=running||keys.has('shift'),held=keys.has(' ')
 let dx=f*Math.sin(angle)+r*Math.cos(angle),dz=-f*Math.cos(angle)+r*Math.sin(angle),speed=dt*(run?78:46)/Math.max(1,Math.hypot(f,r))
 const ox=x,oz=z,old=height(x,z)
 if(!air&&!mantle&&clear(x,z,old,old))safeFoot=[x,z]
 if(!held)grabLock=false
 if(dx||dz||queued||held||air||mantle)path=[]
 const direction=path.length?Math.atan2(path.at(-1)[0]-x,path.at(-1)[1]-z):dx||dz?Math.atan2(dx,dz):Math.PI-angle
 const near=!mantle&&!grabLock&&ledge(x,z,direction,old)
 if(near&&(queued||held&&air>0)&&air<near.h-old){
  mantle={...near,start:old+air,t:0,auto:!held,pull:false}
  face=direction;air=vy=0
 }else if(queued&&!mantle&&!air)vy=.69
 let progress=0,grip=null,climbY=0
 if(mantle){
  const m=mantle
  if(m.t<.36){
   m.t=Math.min(.36,m.t+dt*.36/Math.max(.29,(m.h-m.old)*3.6))
   if(!held)m.auto=true
  }else if(!m.pull){
   if(f<0||!held&&!m.auto){
    x=m.x;z=m.z;air=Math.max(0,m.h-.05-m.old);vy=0
    mantle=null;grabLock=true
   }else if(f>0||m.auto||queued)m.pull=true
   else if(r){
    const A=m.x-m.v*r*dt*19,B=m.z+m.u*r*dt*19
    const next=ledge(A,B,m.dir,m.old)
    if(next&&Math.abs(next.h-m.h)<.01&&Math.abs(height(A,B)-m.old)<.016&&inside(A,B))Object.assign(m,next)
   }
  }
  if(mantle){
   if(m.pull)m.t=Math.min(1,m.t+dt/.69)
   const t=progress=m.t,reach=T.MathUtils.smoothstep(t,0,.36),top=T.MathUtils.smoothstep(t,.54,1)
   const hang=Math.max(m.start,m.h-.051)
   climbY=T.MathUtils.lerp(m.start,hang,reach)+(m.h-hang)*T.MathUtils.smoothstep(t,.36,.64)+.006*Math.sin(top*Math.PI)
   const across=T.MathUtils.smoothstep(t,.61,1)
   x=T.MathUtils.lerp(T.MathUtils.lerp(m.x,m.hx,reach),m.a,across)
   z=T.MathUtils.lerp(T.MathUtils.lerp(m.z,m.hz,reach),m.b,across)
   grip=pos(m.lipX,m.lipZ,Math.min(m.h+.002,climbY+.065))
   if(t===1){mantle=null;progress=0;grip=null}
  }
 }else{
  // Advance between the same sampled cells the planner checked. Carry the
  // fractional stride forward so variable frame times cannot change a corner.
  if(path.length)stride+=speed
  while(path.length){
   const [a,b]=path.at(-1),dist=Math.hypot(a-x,b-z)
   if(dist>stride)break
   if(!clear(a,b)){path=[];break}
   x=a;z=b;stride-=dist;path.pop()
  }
  const n=Math.max(1,Math.ceil(speed*Math.hypot(dx,dz)))
  for(let j=0;j<n;j++){
   if(dx&&clear(x+dx*speed/n,z,old,old+air))x+=dx*speed/n
   if(dz&&clear(x,z+dz*speed/n,old,old+air))z+=dz*speed/n
  }
  if(air||vy||old-height(x,z)>.036){
   vy-=2.12*dt
   if(vy>0&&!freeBody(x,z,old+air,old+air+.078+vy*dt))vy=0
   air=Math.max(0,air+vy*dt+old-height(x,z))
   if(!air){vy=0;settle(height(x,z))}
  }
 }
 queued=false
 const moving=ox!==x||oz!==z||path.length>0
 if(!progress&&(moving||lights.lit||view===1)){
  let d=(lights.lit||view===1?Math.PI-angle:direction)-face
  face+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*18))
 }
 const floor=mantle?climbY:height(x,z)
 const point=pos(x,z,floor+.002)
 const beam=lights.lit?new V(Math.sin(angle),-Math.tan(tilt),-Math.cos(angle)).normalize():null
 pose(dt,moving,point,face,air,progress,steps(x,z)&&moving&&floor>rooms[room][2]+.02,{run,grip,beam,climbing:mantle&&progress<.36?(climbY-mantle.start):0})
 avatar.visible=view!==1&&!zoom&&!chapter.shooting;shadow.visible=avatar.visible
 const message=mantle&&!mantle.pull&&!mantle.auto?'W 翻上　·　A / D 横移　·　松开空格或按 S 落下':near&&!air?'轻按空格翻上　·　按住空格悬挂':''
 if(hint.textContent!==message)hint.textContent=message
 const [gx,gz,next]=passages[room].reduce((a,b)=>Math.hypot(a[0]-x,a[1]-z)<Math.hypot(b[0]-x,b[1]-z)?a:b);destination=next;go.hidden=Math.hypot(gx-x,gz-z)>32;
 if(air||mantle||room===4&&(floor<-.395||z<441)||room===3&&next===4&&floor<.28)go.hidden=true
 animateDoors(room,next,!go.hidden,dt)
 go.textContent='E　前往'+rooms[next][0];$('small').hidden=!go.hidden||!!message
 const target=pos(x,z,floor+.052+air),dir=new V(-Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt))
 if(chapter.shooting){
  const raise=Math.min(.25,Math.max(0,.34-target.y))
  camera.position.copy(target)
  for(let h=.01;h<=raise;h+=.01){
   if(collision.solid(x,z,target.y+h-.005,target.y+h+.005))break
   camera.position.y=target.y+h
  }
  camera.lookAt(camera.position.clone().sub(dir))
  camera.fov=camera.aspect<1?76:55
 }else if(view===1||zoom){
  camera.position.copy(point);camera.position.y+=.051+air
  camera.lookAt(camera.position.clone().sub(dir))
  camera.fov=zoom?(camera.aspect<1?50:34):camera.aspect<1?85:73
 }else{
 if(view===2){dir.x*=-1;dir.z*=-1}
 function sweep(d){
  for(let i=.008;i<=.207;i+=.004){
   const a=x+d.x*i*200,b=z+d.z*i*200,h=target.y+d.y*i
   if(!inside(a,b)||h<rooms[room][2]+.01||h>rooms[room][3]-.01||
    collision.solid(a,b,h-.009,h+.009)||height(a,b)>h-.009)return Math.max(.009,i-.011)
  }
  return .206
 }
 const available=sweep(dir)
 lift=Math.max(T.MathUtils.smoothstep(.155-available,0,.137),lift*Math.exp(-dt*8))
 const up=dir.clone().lerp(new V(0,1,0),lift*.95).normalize()
 const raised=sweep(up)
 if(raised>available)dir.copy(up)
 const dist=Math.max(available,raised)
 camera.fov=(camera.aspect<1?72:59)+lift*13
 if(dist<.044)avatar.visible=false
 camera.position.copy(target).addScaledVector(dir,dist);camera.lookAt(target)
 }
 camera.updateProjectionMatrix()
 lights.update(room,point.clone().addScaledVector(new V(0,1,0),air),angle,tilt,camera,view===1,mantle,moving,run,dt)
 if(chapter.guide(dt,room,x,z,floor,!air&&!mantle,!go.hidden)){
  hint.textContent='';$('small').hidden=true
 }
 return world
 }
}


