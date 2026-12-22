import * as T from 'three'
import {GLTFLoader} from './assets/GLTFLoader.js'
import {MeshoptDecoder} from './assets/meshopt_decoder.mjs'

// Coordinates share the collision map's 200 px / unit scale.
const rooms=[
 ['画室',[32,413,226,353],.03,.62,0xc99965,[143,324],.32],
 ['机械馆',[221,355,497,299],.062,1.14,0xe0bc92,[359,291],0],
 ['信件馆',[491,296,782,369],.058,.83,0x577565,[685,313],-1.25],
 ['旅行馆',[696,350,553,695],.044,1.21,0x34506a,[666,508],1.18],
 ['手工馆',[696,350,553,695],-.481,-.018,0x446477,[663,509],1.18]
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
function wall(scene,[name,line,floor,top,color],index){
 const {group,box,len,depth}=frame(scene,line,floor)
 const h=top-floor
 const plaster=mat(color)
 const surface=document.createElement('canvas');surface.width=surface.height=512
 const c=surface.getContext('2d');c.fillStyle='#fffaee';c.fillRect(0,0,512,512)
 for(let i=0;i<43000;i++){c.fillStyle='rgba(83,49,26,'+Math.random()*.16+')';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*6,Math.random()*3)}
 c.strokeStyle='#50392633';c.lineWidth=2
 for(let i=0;i<16;i++){let y=i*32;c.strokeRect(-2,y,516,32);for(let j=0;j<8;j++)c.strokeRect(j*64+i%2*32,y,64,32)}
 const map=new T.CanvasTexture(surface);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1.6,1.6);map.colorSpace=T.SRGBColorSpace;plaster.map=map

 const mesh=new T.Mesh(new T.BoxGeometry(len+.035,h+.075,.056),plaster)
 mesh.position.set(len/2,h/2-.0375,.018);group.add(mesh)
 if(index===2){
  // Align opening and wood trim on the same axis.
  const mid=len*.77
  mesh.material.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec2 localXY;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n localXY=position.xy;')
   shader.fragmentShader='varying vec2 localXY;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n if(length(vec2(localXY.x-'+(mid-len/2)+',max(0.0,localXY.y+'+(h/2-.0375-.15)+')))<.088)discard;')
  }
  mesh.material.customProgramCacheKey=()=> 'greenArch'
  entry(group,mid,0,.048,.088,.15)
  box(len-.217,.21,.071,.494,.57,.022,mat(0x34506a))
  box(mid,.001,0,.18,.008,.1,wood);box(len-.217,.025,.087,.494,.15,.016,wood)
 }
 const segments=index===2?[[0,len*.77-.107],[len*.77+.107,len]]:[[0,len]]
 for(const [a,b] of segments){
  box((a+b)/2,.045,-.013,b-a,.124,.012,wood)
  for(let y of [.009,.105])box((a+b)/2,y,-.021,b-a,.008,.008,gold)
  for(let j=a+.035;j<b-.02;j+=.075)box(j,.056,-.021,.006,.082,.005,wood)
 }
 box(len/2,-.046,-.012,len+.028,.082,.072,wood)
 return depth
}
function entry(group,mid,y,z,r,s){
 const face=new T.Group();group.add(face);face.position.set(mid,y,z)
 const plank=mat(0x56311e)
 const arch=new T.Shape()
 arch.moveTo(-r,0);arch.lineTo(-r,s);arch.absarc(0,s,r,Math.PI,0,true);arch.lineTo(r,0);arch.closePath()
 const leaf=new T.Mesh(new T.ExtrudeGeometry(arch,{depth:.008,bevelEnabled:false}),wood)
 face.add(leaf)
 function piece(x,y,z,a,b,c,m){
  const p=new T.Mesh(new T.BoxGeometry(a,b,c),m);p.position.set(x,y,z);face.add(p);return p
 }
 for(let i=-3;i<=3;i++){
  let x=i*r/4,h=s+Math.sqrt(r*r-x*x)
  piece(x,h/2,-.001,.0018,h,.002,plank)
 }
 for(let side of [-1,1])piece(side*(r+.008),s/2,-.029,.019,s,.112,stone)
 for(let i=0;i<19;i++){
  let a=(i+.5)*Math.PI/19
  piece((r+.008)*Math.cos(a),s+(r+.008)*Math.sin(a),-.029,.02,(r+.011)*.167,.112,i===9?gold:stone).rotation.z=a
 }
 for(let h of [.023,s-.012])piece(0,h,-.003,r*1.97,.012,.005,plank)
 const knob=new T.Mesh(new T.TorusGeometry(.01,.0025,8,20),gold);knob.position.set(r*.59,s*.51,-.007);face.add(knob)
 const lamp=new T.PointLight(0xffcc82,.037,.42);lamp.position.set(0,s,-.14);face.add(lamp)
}

function fitArchitecture(scene,model){
 const picture=model.scene.getObjectByName('gy')
 if(picture){picture.rotation.set(0,Math.PI+.3,0);picture.position.copy(pos(117,380,.296))}
 // Right gable meets the vault of the green room. Keep the opening
 // in the same coordinates on both faces of the shared partition.
 const line=[531,140,495,300],mid=.522
 const side=frame(scene,line,.06)
 const brick=mat(0xdab38c)
 side.box(side.len/2,.73,0,side.len+.089,.84,.078,brick)
 for(let y of [.352,.794,1.028])side.box(side.len/2,y,0,side.len+.04,.018,.073,wood)
 const backing=frame(scene,[245,172,365,17],.05)
 backing.box(backing.len/2,.53,.053,backing.len+.02,1.13,.023,brick)
 const rear=frame(scene,[365,17,535,139],.05)
 rear.box(rear.len/2,.53,-.014,rear.len+.035,1.14,.026,brick)
 const green=model.scene.getObjectByName('tripo_node_9a70ff72')
 side.group.updateMatrixWorld()
 const origin=new V(mid,0,0).applyMatrix4(side.group.matrixWorld)
 const cut=green.material=green.material.clone()
 cut.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 gatePos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n gatePos=(modelMatrix*vec4(position,1.)).xyz;')
  shader.fragmentShader='varying vec3 gatePos;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\n vec3 g=gatePos-vec3('+origin.toArray().join(',')+'); if(g.y>-.004 && abs(dot(g.xz,vec2(.9756,.2195)))<.18 && length(vec2(dot(g.xz,vec2(-.2195,.9756)),max(0.,g.y-.156)))<.085)discard;')
 }
 cut.customProgramCacheKey=()=> 'sharedArch'
 for(let sign of [-1,1]){
  const group=new T.Group();side.group.add(group)
  group.position.set(mid,0,sign*.007);group.rotation.y=sign===1?Math.PI:0
  entry(group,0,0,0,.085,.156)
 }
 side.box(mid,-.013,0,.204,.031,.237,wood)
 // Short ramp under the original studio arch.
 const step=frame(scene,[189,293,200,326],.03)
 step.box(step.len/2,.002,-.037,step.len,.025,.153,wood).rotation.x=.203
 // Fill the existing blue arch with a recessed door, preserving its moulding.
 const blue=frame(scene,rooms[3][1],.044)
 blue.box(.251,.088,-.043,.119,.189,.011,wood)
 for(let i=-3;i<=3;i++)blue.box(.251+.015*i,.086,-.05,.0015,.172,.003,mat(0x392016))
 const ring=new T.Mesh(new T.TorusGeometry(.009,.002,8,18),gold)
 ring.position.set(.275,.046,-.055);blue.group.add(ring)
}
const passages=[
 [[201,308,1]],
 [[211,305,0],[508,242,2]],
 [[508,242,1],[715,352,3]],
 [[695,403,2],[646,603,4]],
 [[749,438,3]]
]
export async function museum(avatar,shadow,camera,canvas,pose){
 const world=new T.Scene()
 world.background=new T.Color(0xffe7bc)
 world.add(new T.HemisphereLight(0xfff2d9,0xffd8bd,1.63))
 const sun=new T.DirectionalLight(0xffe3b9,1.46);sun.position.set(-1,3,2);world.add(sun)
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
 @media(pointer:coarse){#gallery aside{display:grid;position:absolute;bottom:5%;left:4%;grid-template-columns:repeat(3,42px)}#gallery aside button{background:#27190caa;padding:8px}#gallery small{display:none}#gallery footer{text-align:right;padding-right:5%}}
 </style><header><strong>未完成博物馆</strong><select aria-label="选择展厅">${rooms.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')}</select><button>回到阁楼</button></header><footer><output>正在打开博物馆…</output><button hidden></button><small hidden>WASD 移动　·　拖动环顾　·　靠近门或楼梯换馆</small></footer><aside><i></i><button data-k="w">↑</button><i></i><button data-k="a">←</button><button data-k="s">↓</button><button data-k="d">→</button></aside>`
 ui.id='gallery'
 const $=s=>ui.querySelector(s),hint=$('output'),go=$('footer button'),select=$('select')
 $('header button').onclick=()=>location.assign(location.pathname)
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const [model,grid]=await Promise.all([loader.loadAsync('./assets/museum.glb',e=>hint.textContent='正在打开博物馆　'+Math.floor(e.loaded/92642136*100)+'%'),fetch('./assets/floor.bin').then(r=>r.arrayBuffer()).then(b=>new Uint8Array(b))])
 fitArchitecture(world,model);let destination;const walls=rooms.map((r,i)=>wall(world,r,i))
 world.add(model.scene,avatar,shadow);avatar.scale.setScalar(.54);shadow.scale.multiplyScalar(.54)
 const keys=new Set()
 canvas.onpointerup=canvas.onpointercancel=null
 let room,x,z,angle,tilt,face,drag,lift=0
 function enter(i){
  room=i;select.value=i;[x,z]=rooms[i][5];angle=rooms[i][6];tilt=.16;face=Math.PI-angle;keys.clear();go.hidden=true;lift=0;select.blur()
 }
 enter(Math.min(4,Math.max(0,parseInt(location.hash.slice(1))||0)))
 select.onchange=()=>enter(Number(select.value))
 go.onclick=()=>enter(destination)
 hint.textContent='';$('small').hidden=false
 window.onkeydown=e=>{if(e.target===select)return;keys.add(e.key.toLowerCase());if(!go.hidden&&!e.repeat&&e.code==='KeyE')go.click()}
 window.onkeyup=e=>keys.delete(e.key.toLowerCase())
 window.addEventListener('blur',()=>keys.clear())
 for(const b of ui.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.k)}
 b.onlostpointercapture=()=>keys.delete(b.dataset.k)
 }
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);select.blur()}
 canvas.onlostpointercapture=()=>drag=null
 canvas.onpointermove=e=>{if(!drag)return;angle+=(e.clientX-drag[0])*.006;tilt=T.MathUtils.clamp(tilt+(e.clientY-drag[1])*.005,-.22,.98);drag=[e.clientX,e.clientY]}
 function height(a,b){return (grid[Math.round(b)*900+Math.round(a)+(room===4?720000:0)]-(room===4?103:7))/200}
 function clear(a,b){
 if(room===1&&a>551-b*.225||room===2&&a<562-b*.225)return false
 if(walls[room](a,b)<(room===3&&b<425?.105:.046))return false
 for(let i=0;i<8;i++){
 let A=a+4*Math.cos(i*.7854),B=b+4*Math.sin(i*.7854)
 if(Math.abs(height(A,B)-rooms[room][2])>.025)return false
 }
 return true
 }
 return dt=>{
 const f=Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown')),r=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))
 let dx=f*Math.sin(angle)+r*Math.cos(angle),dz=-f*Math.cos(angle)+r*Math.sin(angle),speed=dt*46/Math.max(1,Math.hypot(f,r))
 let ox=x,oz=z
 if(clear(x+dx*speed,z))x+=dx*speed
 if(clear(x,z+dz*speed))z+=dz*speed
 if(room<3){
  const zone=x<202+(z-290)*.32?0:x<506-(z-220)*.21?1:2
  if(zone<2&&room<2&&zone!==room){room=zone;select.value=zone}
 }
 const moving=ox!==x||oz!==z
 if(moving){let d=Math.atan2(dx,dz)-face;face+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*18))}
 pose(dt,moving,pos(x,z,height(x,z)+.002),face)
 const [gx,gz,next]=passages[room].reduce((a,b)=>Math.hypot(a[0]-x,a[1]-z)<Math.hypot(b[0]-x,b[1]-z)?a:b);destination=next;go.hidden=Math.hypot(gx-x,gz-z)>32;
 go.textContent='E　前往'+rooms[next][0];$('small').hidden=!go.hidden
 const target=pos(x,z,height(x,z)+.057),dir=new V(-Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt))
 let dist=.206
 for(let i=.02;i<dist;i+=.005){
 let a=x+dir.x*i*200,b=z+dir.z*i*200
 if(walls[room](a,b)<.048||Math.abs(height(a,b)-rooms[room][2])>.025){dist=Math.max(.012,i-.012);break}
 }
 const rise=Math.max(0,.147-dist)
 lift=Math.max(rise,lift*Math.exp(-dt*8))
 dir.y+=lift/dist;camera.fov=(camera.aspect<1?72:59)+lift*115
 camera.position.copy(target).addScaledVector(dir,dist);camera.lookAt(target);camera.updateProjectionMatrix()
 return world
 }
}


