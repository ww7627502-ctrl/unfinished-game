import {loadModel} from './models.js?v=51'
import {inventory} from './portable.js?v=50'
import {reachTest} from './reach.js?v=49'
import {walnut} from './patina.js?v=45'
import {mountHud} from './hud.js?v=51'
import {surfaces} from './surface.js?v=36'
import {desk,offsets} from './desk.js?v=36'
import * as T from 'three'
import {story} from './studio.js?v=51'
import {workshopPreview} from './visits.js?v=51'
import {touchStick} from './touch.js?v=36'
import {resident} from './residents.js?v=32'
import {daylight} from './daylight.js?v=51'
import {GLTFLoader} from './assets/GLTFLoader.js'
import {MeshoptDecoder} from './assets/meshopt_decoder.mjs'

// Coordinates share the collision map's 200 px / unit scale.
const rooms=[
 ['画室',[32,413,226,353],.03,.62,0xc99965,[132,330],-1.78],
 ['机械馆',[221,355,497,299],.062,1.14,0xe0bc92,[385,261],0],
 ['信件馆',[491,296,782,369],.058,.83,0x577565,[639,300],-1.25],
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
// Measured in the original floor grid. The two sides of the studio arch
// have different floor heights. The craft doorway has rounded top corners.
const portals=[
 [0,1,197,311,-.34,-1,.03,.095,.254],
 [1,0,205,307,.34,1,.055,.104,.230],
 [1,2,492,241,.19,-1,.056,.081,.154],
 [2,1,530,240,-.47,1,.054,.081,.154],
 [2,3,743,353,1,.31,.054,.111,.252,.043],
 [3,2,723,438,-.74,1,.039,.07,.125],
 [3,4,609,714,1,.44,.307,.075,.152],
 [4,3,757,456,.40,-1,-.373,.065,.171,.018]
]
const passages=rooms.map((_,i)=>portals.filter(d=>d[0]===i).map(([,n,x,z])=>[x,z,n]))
function fitArchitecture(scene){
 // Local backing strips at the scanned joins, behind the original plaster.
 // Never span a window, the skylight, or the stair openings.
 for(const [line,low,high,color,depth] of [
  [[423,62,536,141],113,190,0xb59674,9],
  [[533,125,518,209],100,194,0xb59674,8],
  [[572,595,614,610],-102,0,0x968473,15],
  [[759,378,784,380],-101,156,0x384956,5],
  [[176,218,201,284],104,122,0xac8b68,6],
  [[38,401,74,425],3,91,0xa3835d,5],
  [[715,357,769,374],7,196,0x594538,3]
 ]){
  const {box,len}=frame(scene,line,low/200)
  box(len/2,(high-low)/400,0,len,(high-low)/200,depth/200,mat(color))
 }
 // Continuous stone returns above the two workshop arches.
 for(const [line,base,depth] of [
  [[173,218,219,346],.486,.078],
  [[532,119,482,281],.66,.086]
 ]){
  const {box,len}=frame(scene,line,base)
  const trim=box(len/2,.086,0,len,.172,depth,mat(0xb3936b))
  trim.name='门顶收边'
  box(len/2,.006,0,len,.012,depth+.007,mat(0x8b6749))
 }
 // Cover the stepped inside corner with a rounded stone return.
 const pier=new T.Mesh(new T.CylinderGeometry(.051,.055,.47,12),mat(0x998674))
 pier.position.copy(pos(591,590,-.253));scene.add(pier)
 const shade=document.createElement('canvas')
 shade.width=64;shade.height=128
 const ctx=shade.getContext('2d'),halo=ctx.createRadialGradient(32,86,0,32,84,70)
 halo.addColorStop(0,'#fff5d6');halo.addColorStop(.45,'#efbd83');halo.addColorStop(1,'#885441')
 ctx.fillStyle=halo;ctx.fillRect(0,0,64,128)
 const grain=walnut(),trim=mat(0x563126)
 const leaf=new T.MeshStandardMaterial({map:grain,color:0xbb8664,bumpMap:grain,bumpScale:.00032,roughness:.81})
 wood.map=grain;gold.metalness=.23;gold.roughness=.46
 trim.map=grain;trim.color.setHex(0x774635)
 const doors=portals.map(([from,to,x,z,dx,dz,y,r,s,round=r])=>{
  const {group,box}=frame(scene,[x,z,x+dx,z+dz],y)
  function shape(half,margin=0){
   const path=new T.Shape(),R=r+margin,H=s+round+margin
   path.moveTo(half?0:-R,0)
   if(!half){
    path.lineTo(-R,s)
    path.absarc(round-r,s,round+margin,Math.PI,Math.PI/2,true)
   }else path.lineTo(0,H)
   if(round<r)path.lineTo(r-round,H)
   path.absarc(r-round,s,round+margin,Math.PI/2,0,true)
   path.lineTo(R,0);path.closePath()
   return path
  }
  const map=new T.CanvasTexture(shade);map.colorSpace=T.SRGBColorSpace
  map.repeat.set(.5/r,1/(s+round));map.offset.x=.5
  const glow=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  group.add(new T.Mesh(new T.ShapeGeometry(shape(false)),glow))
  const liner=new T.Mesh(new T.ShapeGeometry(shape(false,.021)),mat(0x543425))
  liner.material.side=T.DoubleSide;liner.position.set(0,-.006,.011);group.add(liner)
  const rim=shape(false,.013)
  rim.holes.push(shape(false,-.001))
  const jamb=new T.Mesh(new T.ExtrudeGeometry(rim,{depth:.023,bevelEnabled:false}),trim)
  jamb.position.z=-.015;group.add(jamb)
  box(0,.0005,0,r*2+.023,.005,.034,wood)
  const hinges=[]
  for(const side of [-1,1]){
   const hinge=new T.Group(),panel=new T.Group()
   group.add(hinge);hinge.position.set(side*r,0,-.009);hinge.scale.x=side
   hinge.add(panel);panel.position.x=-r
   hinges.push(hinge)
   const panelGeo=new T.ExtrudeGeometry(shape(true),{depth:.007,bevelEnabled:false})
   const uv=panelGeo.attributes.uv,pt=panelGeo.attributes.position
   for(let p=0;p<pt.count;p++)uv.setXY(p,pt.getX(p)/r,1-pt.getY(p)/(s+round))
   panel.add(new T.Mesh(panelGeo,leaf))
   function detail(...args){panel.add(box(...args))}
   for(let j=0;j<4;j++){
    const a=j*r/4,h=s+Math.sqrt(Math.max(0,round*round-Math.max(0,a-r+round)**2))
    detail(a,h/2,-.0007,.0013,h,.0015,trim)
   }
   for(const h of [.023,s-.018]){
    detail(r*.5,h,-.002,r*.96,.009,.004,trim)
    detail(r*.5,h+.003,-.0041,r*.92,.00065,.0006,wood)
    for(const a of [.18,.84])detail(r*a,h,-.0045,.003,.003,.002,gold)
   }
   const boss=new T.Mesh(new T.CylinderGeometry(.006,.007,.002,12),gold)
   boss.rotation.x=Math.PI/2;boss.position.set(.23*r,s*.5+.007,-.005);panel.add(boss)
   const ring=new T.Mesh(new T.TorusGeometry(.007,.00165,10,24),gold)
   ring.position.set(.23*r,s*.5,-.007);panel.add(ring)
   detail(.23*r,s*.5+.007,-.005,.007,.009,.005,gold)
  }
  return {from,to,group,hinges,glow,t:0}
 })
 return {doors,update(room,next,near,dt){
  for(const d of doors){
   d.group.visible=d.from===room
   const open=d.group.visible&&near&&next===d.to
   d.t=d.group.visible?T.MathUtils.clamp(d.t+(open?1:-1)*dt*1.85,0,1):0
   const t=d.t*d.t*(3-2*d.t)
   for(const h of d.hinges)h.rotation.y=-h.scale.x*t*1.46
   d.glow.color.setHex(0xffdc99).multiplyScalar(.18+.96*t)
  }
 }}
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
 #gallery footer{position:absolute;bottom:5%;width:100%;text-align:center}
 #gallery output{display:block}
 #gallery::after{content:"";position:fixed;inset:0;pointer-events:none;background:#211916;opacity:var(--cross,0);z-index:99}
 #gallery aside{display:none}
 .clockbar{display:flex;position:absolute;left:4vw;top:calc(3vh + 44px);gap:5px;flex-wrap:wrap;max-width:92vw}
 .clockbar label{position:absolute;top:calc(100% + 6px);background:#27190cad;color:#ffeac3;padding:5px 10px;font-size:14px;white-space:nowrap;pointer-events:auto}
 .clockbar input{accent-color:#ecc57f;vertical-align:middle;width:116px}
 #gallery button{touch-action:none}
 #gallery footer output:not(:empty){margin:0 auto 9px;color:#fff1cc;background:#27190cbd;padding:6px 12px;width:fit-content;border-block:1px solid #ebc48e99}
 @media(max-width:640px){.clockbar svg{display:none}}
 #gallery .clockbar button{font-size:14px;padding:5px 10px;background:#27190cad;border:1px solid #edcb8c80;border-radius:3px;display:flex;gap:5px;align-items:center;justify-content:center}
 .clockbar svg{width:16px;height:16px}
 #gallery .clockbar button:hover{border-color:#ffe1ab}
 #gallery .clockbar [aria-pressed=true]{background:#ffe3a7;color:#3e2613;text-shadow:none}
 @media(pointer:coarse){#gallery aside{display:grid;position:absolute;bottom:5%;left:4%;grid-template-columns:repeat(3,42px)}#gallery aside button{background:#27190caa;padding:8px}#gallery small{display:none}#gallery footer{text-align:right;padding-right:5%}}
 </style><footer><output>正在打开博物馆…</output><button hidden></button></footer><aside><i></i><button data-k="w">↑</button><i></i><button data-k="a">←</button><button data-k="s">↓</button><button data-k="d">→</button></aside>`
 ui.id='gallery'
 const lights=daylight(world,ui,pos)
 const $=s=>ui.querySelector(s),hint=$('output'),go=$('footer button')
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const binary=async name=>{
  const r=await fetch('./assets/'+name+'.bin')
  if(!r.ok)throw Error(name+' 加载失败')
  return r
 }
 const [model,grid,stairs,collision,terrain]=await Promise.all([
  loadModel(loader,'museum'),
  ...['floor','stairs'].map(async name=>new Uint8Array(await (await binary(name)).arrayBuffer())),
  surfaces(),
  binary('ground30').then(async r=>new Int16Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()))
 ])
 sealFloors(world,grid,stairs)
 // Keep architectural shells for shared doorways but skip drawing distant exhibits.
 const exhibits=model.scene.children.filter(o=>o.userData.hall!=null&&o.userData.sourceId>3&&o.userData.sourceId<197)
 const crossWall=model.scene.children.find(o=>o.userData.sourceId===201)
 for(const o of exhibits)o.position.y+=(offsets[o.userData.sourceId]||0)/200
 model.scene.updateMatrixWorld(true)
 const architecture=fitArchitecture(world),animateDoors=architecture.update
 let destination,crossing=null;const walls=rooms.map(r=>frame(world,r[1],r[2]).depth)
 world.add(model.scene,avatar,shadow);lights.setup(avatar,model.scene);avatar.scale.setScalar(.54);shadow.scale.multiplyScalar(.54)
 const keeper=resident(world,shadow,'keeper',.114)
 const stands=[[117,350],[406,254],[617,306],[696,494],[692,473]]
 const keys=new Set()
 const stick=touchStick(ui.querySelector('aside'))
 canvas.onpointerup=canvas.onpointercancel=null
 let room,x,z,angle,tilt,face,drag,lift=0
 let air=0,vy=0,descent=null,mantle=null,queued=false
 let view=0,running=false,grabLock=false
 let path=[],autoSpeed=0,eyeHeight,boom=.206,safeFoot,zoom=false
 const back=document.createElement('button'),trail=[]
 back.className='back31';back.hidden=true;back.textContent='退回上一个落脚点';ui.append(back)
 let blocked=0
 function freeControls(){
  stick.reset()
  drag=pressed=null;keys.clear();path=[];queued=false;autoSpeed=0;blocked=0;back.hidden=true
 }
 function rememberFoot(){
  safeFoot=[x,z]
  const prev=trail.at(-1)
  if(!prev||Math.hypot(prev[0]-x,prev[1]-z)>6){
   trail.push(safeFoot)
   if(trail.length>28)trail.shift()
  }
 }
 back.onclick=()=>{
  freeControls();ladder=null;air=vy=0;mantle=null;grabLock=false;lift=0
  while(trail.length){
   const [a,b]=trail.pop(),h=height(a,b)
   if(Math.hypot(a-x,b-z)<13||!clear(a,b,h,h))continue
   x=a;z=b;rememberFoot();back.blur();return
  }
  home()
 }
 let bags,previousView,ladder=null
 const chapter=story({ladderHint:()=>bags.hint(),atLadder:()=>ladder?.t===1?2:!ladder&&bags.atFoot()?1:0,distance:reachTest(pos,collision),ui,world,pose,camera,avatar,shadow,keeper,rooms,passages,pos,...artwork,lead,home:enter,
  paintPose(dt,foot,facing,tip,bend,speed){
   pose(dt,speed>0,foot,facing,0,0,false,{reachTo:tip,amount:1,bend,painting:true})
   avatar.visible=shadow.visible=true
  },
  gesture(dt,reachTo,amount,bend){
   const point=pos(x,z,contactY(x,z,height(x,z)))
   const delta=Math.atan2(reachTo.x-point.x,reachTo.z-point.z)-face
   face+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*14))
   pose(dt,false,point,face,0,0,false,{reachTo,amount,bend})
   avatar.visible=view!==1
  },
  clear(){freeControls();crossing=null;zoom=false;document.activeElement.blur()},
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
 $('.view').title='切换视角'
 $('.run').onclick=()=>{running=!running;$('.run').setAttribute('aria-pressed',String(running));$('.run').blur()}
 lights.hop.onpointerdown=e=>{lights.hop.setPointerCapture(e.pointerId);queued=true;keys.add(' ')}
 lights.hop.onlostpointercapture=()=>keys.delete(' ')
 lights.hop.onclick=e=>{if(!e.detail)queued=true;lights.hop.blur()}
 function enter(i,atStage=false){
  if(i===4&&!workshopPreview&&chapter.missing!==-1)i=chapter.missing
  bags?.pack();stick.reset();ladder=descent=null
  crossing=null;path=[];eyeHeight=undefined;boom=.206;zoom=false;doorTime=0;lastDoor=-1
  air=vy=0;mantle=null;queued=false;grabLock=false;hint.textContent=''
  go.hidden=true;keys.clear();drag=null
  history.replaceState(null,'','#'+i)
  room=i;[x,z]=rooms[i][5];angle=rooms[i][6];tilt=.16;face=Math.PI-angle;keys.clear();go.hidden=true;lift=0
  if(atStage&&i===0){x=78;z=289;angle=-.09;tilt=-.25;face=Math.PI-angle}
  for(const obj of exhibits)obj.visible=obj.userData.hall===i
  if(crossWall)crossWall.visible=i!==2
  const [a,b]=stands[i]
  keeper.move(pos(a,b,contactY(a,b,height(a,b))))
  chapter.enter(i)
  trail.length=0;rememberFoot();blocked=0;back.hidden=true
 }
 let doorTime=0,lastDoor=-1,arrival=0
 enter(workshopPreview?4:/^#[0-4]$/.test(location.hash)?Number(location.hash.slice(1)):0)
 function home(){
  if(chapter.busy||chapter.paused)chapter.key({code:'Escape'})
  if(chapter.busy)return
  drag=null;running=false;$('.run').setAttribute('aria-pressed','false')
  document.activeElement.blur();enter(room)
 }
 const menuPanel=mountHud(ui,{
  onOpen(){freeControls()},sound:artwork.sound,
  choose:chapter.choose,exit:home,attic:()=>location.assign('?attic'),graphics:artwork.graphics
 })
 new MutationObserver(chapter.pauseTime).observe(menuPanel,{attributes:true,attributeFilter:['open']})
 bags=inventory({ui,world,pos,camera,height,clear,inside,freeBody,collision,passages,foley:artwork.foley,
  read:()=>({room,x,z,angle,climbing:!!ladder,blocked:!!(chapter.busy||chapter.paused||chapter.conversation||chapter.shooting||crossing||air||descent||mantle||menuPanel.open)}),
  stand({a,b,dir}){
   if(Math.hypot(x-a,z-b)>7&&!bags.occupies(x,z,height(x,z)))return
   const u=a-7*Math.sin(dir),v=b-7*Math.cos(dir)
   if(clear(u,v)){x=u;z=v;face=dir;rememberFoot()}
  },
  frame(edit){
   freeControls();document.activeElement.blur()
   if(edit){
    previousView=[view,tilt,zoom];view=0;tilt=.72;zoom=false
   }else [view,tilt,zoom]=previousView
   lift=0;boom=.206
  }
 })
 go.onclick=()=>{if(!go.hidden&&!go.disabled&&!crossing)crossing={to:destination,time:Math.min(.37,doorTime)}}
 hint.textContent=''
 window.onkeydown=e=>{
  if(menuPanel.open||document.getElementById('visits'))return
  if(bags.key(e))return
  if(e.code==='KeyR'&&!e.repeat&&!chapter.busy&&!chapter.paused){home();return}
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
 window.onkeyup=e=>{keys.delete(e.key.toLowerCase());chapter.release(e)}
 window.addEventListener('blur',freeControls)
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
  // The pedestal is closed all the way down. Don't walk beneath the thin top.
  const top=room===2&&desk(a,b)
  if(top)return Math.max(top/200,collision.surface(a,b,room))
  // Smooth the first riser at the seam between the two baked height fields.
  if(room===1&&a>263&&a<293&&b>=241&&b<=255)return .06+Math.min(.034,(255-b)*.0025)
  const key=Math.round(b)*900+Math.round(a)
  let ground=room===1&&a>250&&a<480&&b<250||room===3&&b>580?(stairs[key]-7)/200:
   (grid[key+(room===4?720000:0)]-(room===4?103:7))/200
  // Reject ghost tops left in the old floor map. Only fall back to the
  // current shell where a standing body really fits beneath the object.
  const floor=terrain[key+(room===4?720000:0)]*.0001
  if(!steps(a,b)&&Math.abs(floor-rooms[room][2])<.022&&
    (ground>floor+.023||ground<floor-.022)&&!collision.solid(a,b,floor+.015,floor+.084))ground=floor
  const h=collision.surface(a,b,room)
  // Thin tabletops have clear space below them. Keep their baked upper
  // surface continuous even where the floor sample fell through a gap.
  if(room===3&&a>=696&&a<=793&&b>=450&&b<=587&&h>=.142&&h<=.235||
     room===4&&a>=690&&a<=771&&b>=473&&b<=577&&h>=-.31&&h<=-.246)return h
  if(h>ground&&h<rooms[room][3]&&(h-ground<.083||collision.solid(a,b,ground+.012,ground+.083)))return h
  return ground
 }
 // Use the rendered shell for foot contact. Leave the grid planner and
 // climb targets on their original, conservative collision cells.
 function contactY(a,b,h){
  const k=Math.floor(a)+900*Math.floor(b)+(room===4?720000:0)
  const hi=collision.surface(a,b,room)
  if(hi===h&&hi>rooms[room][2]+.015)return h
  const tx=a-Math.floor(a),tz=b-Math.floor(b)
  const sample=i=>{
   const y=terrain[i]*.0001
   return Math.abs(y-h)<(steps(a,b)?.019:.009)?y:h
  }
  return T.MathUtils.lerp(T.MathUtils.lerp(sample(k),sample(k+1),tx),T.MathUtils.lerp(sample(k+900),sample(k+901),tx),tz)
 }
 function steps(a,b){
  return room===4&&a>=725&&a<=753&&b>=400&&b<=464||
   room===3&&b>588&&a>590&&a<683||
   room===1&&a>257&&a<298&&b>157&&b<253
 }
 const footprint=[[0,0],[3.5,0],[-3.5,0],[0,3.5],[0,-3.5],[2.5,2.5],[-2.5,2.5],[2.5,-2.5],[-2.5,-2.5]]
 function freeBody(a,b,y,head=y+.078){
  if(head>rooms[room][3])return false
  for(const [u,v] of footprint)if(collision.solid(a+u,b+v,y+.025,head))return false
  return true
 }
 function inside(a,b){
  if((a-stands[room][0])**2+(b-stands[room][1])**2<56)return false
  for(let j=0;j<portals.length;j++){
   const [i,,cx,cz,dx,dz,,width]=portals[j]
   if(room!==i)continue
   const u=a-cx,v=b-cz,len=Math.hypot(dx,dz)
   const along=Math.abs(u*dx+v*dz)/len,depth=(u*dz-v*dx)/len
   const radius=width*200
   if(along>radius+5||depth>radius+6||depth< -6)continue
   if(depth<4)return false
   const t=architecture.doors[j].t,angle=t*t*(3-2*t)*1.46
   const c=Math.cos(angle),s=Math.sin(angle)
   const k=T.MathUtils.clamp((radius-along)*c+depth*s,0,radius)
   if(Math.hypot(radius-along-k*c,depth-k*s)<4.7)return false
  }
  if(room===0&&a>197+(b-311)*.34||room===1&&a<205+(b-307)*.34)return false
  if(room===4&&a>751-(b-454)*.4&&b>432&&b<468)return false
  if(room===1&&a>551-b*.225||room===2&&a<562-b*.225)return false
  return walls[room](a,b)>=(room===3&&b<425?.067:.026)
 }
 function clear(a,b,from=height(x,z),feet=from+air){
 if(!inside(a,b)||!ladder&&bags?.occupies(a,b,feet))return false
 const y=height(a,b),base=rooms[room][2]
 if(y<base-.024||y>feet+(steps(a,b)?.039:.021))return false
 // A standing step must fit both at departure and after the feet drop.
 // Airborne sweeps are resolved separately by settle() on landing.
 if(feet===from&&y<from&&(!clear(a,b,y,y)||from-y>.021&&!hasExit(a,b,y)))return false
 if(room===1&&a>265&&a<291&&b>=235&&b<=255&&y<.13)return !collision.solid(a,b,y+.045,y+.078)
 if((y>base+.025||room===3&&b<630)&&steps(a,b))return y<=base+(room===4?.13:.345)&&!collision.solid(a,b,Math.max(y,feet)+.034,Math.max(y,feet)+.074)
 if(!freeBody(a,b,Math.max(y,feet)))return false
 for(let i=1;i<footprint.length;i++){
 const A=a+footprint[i][0],B=b+footprint[i][1]
 const h=height(A,B)
 if(h<base-.025||h>Math.max(y,feet)+.024&&!steps(A,B))return false
 }
 return true
 }
 // At the sides of a stair, an isolated voxel may fit a standing body
 // but have no walkable exit. Don't use it as a landing or recovery point.
 function hasExit(a,b,y){
  for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const A=a+u,B=b+v,h=height(A,B)
   if(Math.abs(h-y)>(steps(A,B)?.039:.021)||!clear(A,B,h,h))continue
   const mid=height(a+u/2,b+v/2)
   if(Math.abs(mid-y)<=.039&&clear(a+u/2,b+v/2,mid,mid))return true
  }
  return false
 }
 // Use the same clearance and height checks as manual movement.
 function lead(goal,minimum=-2){
  let [,a,b,r]=goal
  const tool=bags?.placed
  if(tool&&goal.ladder&&Math.hypot(a-tool.a,b-tool.b)<4){
   a=Math.round(tool.a-7*Math.sin(tool.dir));b=Math.round(tool.b-7*Math.cos(tool.dir))
  }
  if(mantle||air||ladder||descent)return false
  path=[];autoSpeed=0
  // Prefer cells leading toward the exhibit, but keep detours around cabinets.
  const start=[x,z,null,0],queue=[],seen=new Set()
  // A table has a vertical lip. Only walk off to a clear, supported landing
  // after checking the shoulder sweep above the lip and the full fall.
  const lower=!goal.upper&&height(a,b)<height(x,z)-.04
  function stepOff(node,du,dv,from){
   const [u,v]=node
   for(let j=1;j<=11;j++){
    const A=u+du*j,B=v+dv*j,H=height(A,B)
    if(!inside(A,B)||H>from+.015||!freeBody(A,B,from,from+.102)||bags.occupies(A,B,from))return
    if(j<5||H>from-.04||H<from-.24||!clear(A,B,H,H)||!freeBody(A,B,H,from+.102)||!hasExit(A,B,H))continue
    const id=Math.round(B)*900+Math.round(A)
    if(!seen.has(id)){seen.add(id);enqueue([A,B,node,node[3]+j+10,true])}
    return
   }
  }
  const up=room===1&&minimum>.30,down=room===1&&minimum<0&&height(x,z)>.30
  let first=Infinity,pending=0
  function enqueue(node){
   const [u,v]=node,h=height(u,v)
   const distance=up&&h<.32?Math.hypot(u-279,v-153)+Math.hypot(279-a,153-b):
    down&&h>.10?Math.hypot(u-279,v-254)+Math.hypot(279-a,254-b):Math.hypot(u-a,v-b)
   const k=node[3]+Math.round(1.35*distance)
   ;(queue[k]??=[]).push(node);first=Math.min(first,k);pending++
  }
  enqueue(start)
  const directions=[[0,-1],[0,1],[1,0],[-1,0],[1,-1],[-1,-1],[1,1],[-1,1]]
  while(pending){
   while(!queue[first]?.length)first++
   const node=queue[first].pop();pending--
   const [u,v]=node,from=height(u,v)
   if(Math.hypot(u-a,v-b)<=(goal.exact?.75:r*.79)&&from>=minimum&&(room!==4||from<-.395||goal.upper)&&!passages[room].some(([p,q])=>Math.hypot(u-p,v-q)<=32)){
    for(let n=node;n!==start;n=n[2])path.push(n)
    return true
   }
   for(const [du,dv] of directions){
    const h=u+du,k=v+dv,id=Math.round(k)*900+Math.round(h)
    if(lower&&(!du||!dv)&&from-height(h,k)>.034)stepOff(node,du,dv,from)
    if(seen.has(id)||!clear(h,k,from)||from-height(h,k)>.034||du&&dv&&(!clear(h,v,from)||!clear(u,k,from)))continue
    if(!clear(u+du*.5,v+dv*.5,from))continue
    seen.add(id);enqueue([h,k,node,node[3]+1])
   }
  }
  back.hidden=false;blocked=1
  return false
 }
 // Find a supported top in the approach direction. Check the sweep up
 // and over the edge before grabbing it, including space for the head.
 function ledge(X,Z,dir,old){
  const u=Math.sin(dir),v=Math.cos(dir)
  let edge=0
  for(let i=1;i<=27;i++){
   const a=X+u*i,b=Z+v*i,h=height(a,b)
   if(!inside(a,b)||h<old-.035||steps(a,b))return null
   if(h<=old+.026){if(edge)return null;continue}
   if(!edge)edge=i
   if(edge>17)return null
   if(i<edge+4||!freeBody(a,b,h)||!clear(a,b,h,h))continue
   if(!footprint.slice(1,5).every(([j,k])=>Math.abs(height(a+j*.65,b+k*.65)-h)<.023))continue
   const reach=Math.max(0,edge-6),hx=X+u*reach,hz=Z+v*reach
   if(!hasExit(a,b,h)||!freeBody(hx,hz,old,h+.081))continue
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
  if(clear(x,z,old,old)&&hasExit(x,z,old))return
  for(let d=1;d<=7;d++)for(let j=0;j<16;j++){
   const u=Math.cos(j*Math.PI/8),v=Math.sin(j*Math.PI/8),a=x+u*d,b=z+v*d
   const h=height(a,b)
   if(Math.abs(h-old)>.022||!clear(a,b,h,h)||!hasExit(a,b,h))continue
   let ok=true
   for(let n=1;n<=d;n++)if(!inside(x+u*n,z+v*n)||collision.solid(x+u*n,z+v*n,h+.028,h+.07)){ok=false;break}
   if(ok){x=a;z=b;return}
  }
  ;[x,z]=safeFoot
 }
 return dt=>{
 if(arrival>0||!crossing&&ui.style.getPropertyValue('--cross')){
  arrival=Math.max(0,arrival-dt)
  if(arrival)ui.style.setProperty('--cross',arrival/.2)
  else ui.style.removeProperty('--cross')
 }
 if(menuPanel.open){
  lights.update(room,pos(x,z,height(x,z)),angle,tilt,camera,view===1,false,false,false,dt)
  return world
 }
 if(chapter.paused)return world
 if(crossing){
  keys.clear();path=[]
  animateDoors(room,crossing.to,true,dt)
  crossing.time+=dt
  ui.style.setProperty('--cross',T.MathUtils.smoothstep(crossing.time,.37,.54))
  if(crossing.time<.54)return world
  enter(crossing.to);arrival=.2
 }
 if(chapter.busy){
  keeper.root.visible=false
  lights.update(room,pos(x,z,height(x,z)),angle,tilt,camera,false,true,false,false,dt)
  chapter.cinema(dt);return world
 }
 const f=stick.y||Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown')),r=stick.x||Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))
 const run=running||keys.has('shift')||path.length>24,held=keys.has(' ')
 let dx=f*Math.sin(angle)+r*Math.cos(angle),dz=-f*Math.cos(angle)+r*Math.sin(angle),speed=dt*(run?78:46)/Math.max(1,Math.hypot(f,r))
 const ox=x,oz=z,old=height(x,z)
 if(!ladder&&!descent&&!air&&!mantle&&clear(x,z,old,old))rememberFoot()
 if(!held)grabLock=false
 if(dx||dz||queued||held||air||mantle)path=[]
 // Look several cells ahead so alternating diagonal steps don't swivel the torso.
 const aim=path[Math.max(0,path.length-7)]
 const goal=chapter.approach
 const aid=bags.placed
 const foot=bags.atFoot()
 if(descent)queued=false
 if(!descent&&!ladder&&foot&&queued&&!mantle&&!air&&freeBody(aid.a,aid.b,aid.base,aid.base+aid.h+.078)){
  ladder={...aid,t:0,fromX:x,fromZ:z}
  face=aid.dir;queued=false
 }
 const assisted=queued&&goal?.jump!=null&&Math.hypot(x-goal[1],z-goal[2])<3
 const direction=assisted?goal.jump:aim?Math.atan2(aim[0]-x,aim[1]-z):dx||dz?Math.atan2(dx,dz):Math.PI-angle
 let near=null
 if(!descent&&!ladder&&!mantle&&!grabLock&&(queued||held&&air>0)){
  for(const offset of [0,.21,-.21,.43,-.43,.65,-.65]){
   const ledgeHit=ledge(x,z,direction+offset,old)
   if(ledgeHit&&ledgeHit.h>old+air){near=ledgeHit;break}
  }
 }
 if(near&&(queued||held&&air>0)&&air<near.h-old){
  mantle={...near,start:old+air,land:assisted?goal.land:null,t:0,auto:!held,pull:false}
  face=near.dir;air=vy=0
 }else if(queued&&!ladder&&!mantle&&!air)vy=.69
 let progress=0,grip=null,climbY=0
 if(descent){
  const d=descent
  d.t=Math.min(1,d.t+dt/d.duration)
  const t=d.t,slide=T.MathUtils.smoothstep(t,0,.78)
  x=T.MathUtils.lerp(d.x,d.a,slide);z=T.MathUtils.lerp(d.z,d.b,slide)
  climbY=d.from+.016*Math.sin(t*Math.PI)-(d.from-d.to)*Math.max(0,(t-.52)/.48)**2
  if(t>=1){descent=null;artwork.foley('land');rememberFoot()}
 }else if(ladder){
  const s=ladder
  if(s.t===1&&(queued||f<0||Math.abs(r)>.4))s.down=true
  s.t=T.MathUtils.clamp(s.t+(s.down?-1:1)*dt/(.38+s.h*3.4),0,1)
  const approach=T.MathUtils.smoothstep(s.t,0,.2)
  x=T.MathUtils.lerp(s.fromX,s.a,approach);z=T.MathUtils.lerp(s.fromZ,s.b,approach)
  const rise=T.MathUtils.smoothstep(s.t,.18,1)
  // Keep the body on the climbing side until the last step onto the deck.
  const gap=(7-3.6*rise)*approach*(1-T.MathUtils.smoothstep(rise,.9,1))
  x+=(s.endX-s.a)*rise-gap*Math.sin(s.dir);z+=(s.endZ-s.b)*rise-gap*Math.cos(s.dir)
  climbY=s.base+s.h*rise
  if(s.t<1){
   progress=.24+.08*Math.sin(s.t*32)
   const rung=Math.floor(rise*s.h/.026)
   if(s.lastRung!==rung){s.lastRung=rung;artwork.foley('rung')}
   grip=pos(x+4*Math.sin(s.dir),z+4*Math.cos(s.dir),climbY+.064)
  }
  if(!s.t)ladder=null
 }else if(mantle){
  const m=mantle
  if(m.t<.36){
   m.t=Math.min(.36,m.t+dt*.36/Math.max(.29,(m.h-m.old)*3.6))
   if(!held)m.auto=true
  }else if(!m.pull){
   if(f<0){
    x=m.x;z=m.z;air=Math.max(0,m.h-.05-m.old);vy=0
    mantle=null;grabLock=true
   }else if(f>0||m.auto||queued||!held)m.pull=true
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
   if(t===1){
    mantle=null;progress=0;grip=null;settle(height(x,z))
    if(m.land&&dx===0&&dz===0)lead(Object.assign([room,...m.land,1],{upper:true,exact:true}))
   }
  }
 }else{
  // Consume distance, including the fractional last edge, on every frame.
  // Adjacent edges and their midpoints have already been checked by lead().
  const guided=path.length>0
  if(guided){
   const cruise=46+32*T.MathUtils.smoothstep(path.length,8,30)
   autoSpeed=T.MathUtils.damp(autoSpeed,cruise,15,dt)
   let remaining=autoSpeed*dt
   while(path.length&&remaining>0){
    const next=path.at(-1)
    if(next[4]){
     const [a,b]=path.pop(),from=height(x,z),to=height(a,b)
     descent={a,b,x,z,t:0,from,to,duration:.26+Math.sqrt(from-to)}
     climbY=from;autoSpeed=0;break
    }
    const [a,b]=next,dist=Math.hypot(a-x,b-z)
    if(dist<1e-7){path.pop();continue}
    const step=Math.min(dist,remaining),t=step/dist
    const u=T.MathUtils.lerp(x,a,t),v=T.MathUtils.lerp(z,b,t)
    if(!clear(u,v)){path=[];blocked=1;back.hidden=false;break}
    x=u;z=v;remaining-=step
    if(step===dist)path.pop()
   }
  }
  const n=Math.max(1,Math.ceil(speed*Math.hypot(dx,dz)))
  for(let j=0;j<n;j++){
   const A=x+dx*speed/n,B=z+dz*speed/n
   const floor=air?old:height(x,z)
   if(clear(A,B,floor,floor+air)){x=A;z=B}
   else{
    // Project the step along the nearest open tangent, even for a single
    // held direction against a diagonal wall. Never step through a corner.
    const u=A-x,v=B-z
    for(const theta of [.39,-.39,.785,-.785,1.16,-1.16]){
     const c=Math.cos(theta),s=Math.sin(theta)
     const a=x+(u*c-v*s)*c,b=z+(u*s+v*c)*c
     if(clear(a,b,floor,floor+air)&&clear((a+x)/2,(b+z)/2,floor,floor+air)){x=a;z=b;break}
    }
   }
  }
  if(air||vy||!guided&&old-height(x,z)>.036){
   vy-=2.12*dt
   if(vy>0&&!freeBody(x,z,old+air,old+air+.078+vy*dt))vy=0
   air=Math.max(0,air+vy*dt+old-height(x,z))
   if(!air){vy=0;settle(height(x,z))}
  }
 }
 queued=false
 if(!ladder&&!mantle&&!air&&(dx||dz)&&Math.hypot(ox-x,oz-z)<speed*.08)blocked+=dt
 else if(mantle||air||ox!==x||oz!==z)blocked=0
 back.hidden=blocked<.82
 const moving=ox!==x||oz!==z||path.length>0
 if(chapter.conversation&&!moving){
  const [kx,kz]=stands[room],look=Math.atan2(kx-x,z-kz)
  const pan=view===1?0:(room===1?.52:-.52)*Math.min(1,camera.aspect*1.2)
  const delta=look+pan-angle
  angle+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*7))
  tilt=T.MathUtils.damp(tilt,view===1?-.23:.075,7,dt)
 }
 if(!progress&&(moving||lights.lit||view===1||chapter.conversation)){
  const [kx,kz]=stands[room]
  const target=chapter.conversation&&!moving?Math.atan2(kx-x,kz-z):lights.lit||view===1?Math.PI-angle:direction
  let d=target-face
  face+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*18))
 }
 const floor=mantle||ladder||descent?climbY:height(x,z)
 const point=pos(x,z,progress||descent?floor:contactY(x,z,floor))
 const beam=lights.lit?new V(Math.sin(angle),-Math.tan(tilt),-Math.cos(angle)).normalize():null
 pose(dt,moving,point,face,air,progress,steps(x,z)&&moving&&floor>rooms[room][2]+.02,{run,grip,beam,climbing:mantle&&progress<.36?(climbY-mantle.start):0})
 avatar.visible=!bags.editing&&view!==1&&!zoom&&!chapter.shooting;shadow.visible=avatar.visible&&!mantle&&!descent
 const message=ladder?.t===1?'跳跃下梯':foot&&!ladder?'跳跃上梯':mantle&&!mantle.pull&&!mantle.auto?'悬挂中':''
 if(hint.textContent!==message)hint.textContent=message
 const [gx,gz,next]=passages[room].reduce((a,b)=>Math.hypot(a[0]-x,a[1]-z)<Math.hypot(b[0]-x,b[1]-z)?a:b);destination=next;go.hidden=Math.hypot(gx-x,gz-z)>32;
 if(ladder||descent||air||mantle||room===4&&(floor<-.395||z<441)||room===3&&next===4&&floor<.28)go.hidden=true
  const locked=next===4&&chapter.missing!==-1
 doorTime=locked||go.hidden||lastDoor!==next?0:Math.min(.54,doorTime+dt)
 lastDoor=next
 animateDoors(room,next,!path.length&&!locked&&!go.hidden,dt)
 if(!locked&&!go.hidden&&doorTime>=.53&&!path.length&&Math.hypot(gx-x,gz-z)<12&&dx*(gx-x)+dz*(gz-z)>1)
  crossing={to:destination,time:.37}
  const label=locked?'手工馆未开放 · 还差'+chapter.left+'段故事':'前往'+rooms[next][0]
  go.disabled=locked
 if(go.textContent!==label)go.textContent=label
 const baseY=point.y+.052+air
 eyeHeight=eyeHeight==null||air||mantle||Math.abs(baseY-eyeHeight)>.045?baseY:T.MathUtils.damp(eyeHeight,baseY,17,dt)
 const editHeight=bags.editing?Math.min(rooms[room][3]-.06,floor+bags.previewHeight*.45):eyeHeight
 const target=pos(x,z,editHeight),dir=new V(-Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt))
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
  camera.position.copy(target)
  camera.lookAt(camera.position.clone().sub(dir))
  camera.fov=zoom?(camera.aspect<1?50:34):camera.aspect<1?85:73
 }else{
 if(view===2){dir.x*=-1;dir.z*=-1}
 const reach=bags.editing?.38:.206
 function sweep(d){
  for(let i=.008;i<=reach+.001;i+=.004){
   const a=x+d.x*i*200,b=z+d.z*i*200,h=target.y+d.y*i
   if(!inside(a,b)||h<rooms[room][2]+.01||h>rooms[room][3]-.01||
    collision.solid(a,b,h-.009,h+.009)||height(a,b)>h-.009)return Math.max(.009,i-.011)
  }
  return reach
 }
 const available=sweep(dir)
 lift=Math.max(T.MathUtils.smoothstep(.155-available,0,.137),lift*Math.exp(-dt*8))
 const up=dir.clone().lerp(new V(0,1,0),lift*.95).normalize()
 const raised=sweep(up)
 if(raised>available)dir.copy(up)
  const roomForCamera=Math.max(available,raised)
  boom=Math.min(roomForCamera,T.MathUtils.damp(boom,roomForCamera,9,dt))
  const dist=bags.editing?roomForCamera:boom
 camera.fov=bags.editing?(camera.aspect<1?91:78):(camera.aspect<1?72:59)+lift*13
 if(dist<.044)avatar.visible=shadow.visible=false
 camera.position.copy(target).addScaledVector(dir,dist);camera.lookAt(target)
 }
 camera.updateProjectionMatrix()
 lights.update(room,point.clone().addScaledVector(new V(0,1,0),air),angle,tilt,camera,view===1,mantle,moving,run,dt)
 keeper.update(dt,point,!chapter.shooting&&camera.position.distanceTo(keeper.root.position)>.07)
 if(bags.editing)return world
 if(chapter.guide(dt,room,x,z,floor,!air&&!descent&&!mantle&&(!ladder||ladder.t===1),!go.hidden)){
  hint.textContent=''
 }
 return world
 }
}


