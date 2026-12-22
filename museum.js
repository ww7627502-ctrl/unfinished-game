import * as T from 'three'
import {GLTFLoader} from './assets/GLTFLoader.js'
import {MeshoptDecoder} from './assets/meshopt_decoder.mjs'

// Plan coordinates: 200 samples per world unit, +z down.
const rooms=[
 ['画室',[32,409,225,354],.03,.61,.39,0xc99965,[143,324],.32],
 ['机械馆',[221,355,494,294],.062,1.11,.51,0xe0bc92,[359,291],0],
 ['信件馆',[491,296,782,369],.058,.83,.55,0x577565,[685,313],-1.25],
 ['旅行馆',[694,350,551,695],.044,1.21,.48,0x34506a,[666,508],1.18],
 ['手工馆',[694,350,551,695],-.481,-.018,.48,0x446477,[663,509],1.18]
]
const V=T.Vector3, pos=(x,z,y)=>new V((x-360)/200,y,(z-220)/200)
const mat=color=>new T.MeshStandardMaterial({color,roughness:.88})
function wall(scene,[name,[x,z,u,w],floor,top,fraction,color],index){
 const group=new T.Group(),len=Math.hypot(u-x,w-z)/200,theta=Math.atan2(w-z,u-x)
 group.position.copy(pos(x,z,floor));group.rotation.y=-theta;scene.add(group)
 const h=top-floor,mid=len*fraction,r=.093,s=.157
 const wood=mat(0x683e26),gold=mat(0xd59d54),stone=mat(0xe4c194)
 function put(g,m,a,b,c){
  const o=new T.Mesh(g,m);group.add(o);o.position.set(a,b,c);return o
 }
 function box(x,y,z,a,b,c,m){return put(new T.BoxGeometry(a,b,c),m,x,y,z)}
 const outline=new T.Shape()
 outline.moveTo(-.024,-.05);outline.lineTo(mid-r,-.05);outline.lineTo(mid-r,s)
 outline.absarc(mid,s,r,Math.PI,0,true)
 outline.lineTo(mid+r,-.05);outline.lineTo(len+.024,-.05)
 outline.lineTo(len+.024,h);outline.lineTo(-.024,index===1?.59:index===0?.42:h);outline.closePath()
 const plaster=mat(color)
 const surface=document.createElement('canvas');surface.width=surface.height=512
 const c=surface.getContext('2d');c.fillStyle='#fffaee';c.fillRect(0,0,512,512)
 for(let i=0;i<43000;i++){c.fillStyle='rgba(83,49,26,'+Math.random()*.16+')';c.fillRect(Math.random()*512,Math.random()*512,Math.random()*6,Math.random()*3)}
 c.strokeStyle='#50392633';c.lineWidth=2
 for(let i=0;i<16;i++){let y=i*32;c.strokeRect(-2,y,516,32);for(let j=0;j<8;j++)c.strokeRect(j*64+i%2*32,y,64,32)}
 const map=new T.CanvasTexture(surface);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(1.6,1.6);map.colorSpace=T.SRGBColorSpace;plaster.map=map
 put(new T.ExtrudeGeometry(outline,{depth:.052,bevelEnabled:false}),plaster,0,0,-.01)
 for(let [a,b] of [[0,mid-r],[mid+r,len]]){
  box((a+b)/2,.048,-.018,b-a,.112,.02,wood)
  for(let y of [.01,.102])box((a+b)/2,y,-.03,b-a,.009,.012,gold)
  for(let j=a+.035;j<b-.02;j+=.075)box(j,.056,-.03,.006,.082,.006,wood)
 }
 for(let side of [-1,1])for(let j=0;j<4;j++)box(mid+side*(r+.012),s*(j+.5)/4,-.007,.031,s/4-.0004,.079,stone)
 for(let i=0;i<15;i++){
  let angle=Math.PI*(i+.5)/15
  box(mid+.107*Math.cos(angle),s+.107*Math.sin(angle),-.007,.031,.022,.079,i===7?gold:stone).rotation.z=angle
 }
 const glow=new T.MeshBasicMaterial({color:0xffdfa0,side:T.DoubleSide})
 box(mid,.125,.049,.191,.26,.004,glow)
 box(mid,-.023,0,.202,.052,.122,wood)
 box(len/2,-.053,-.015,len+.04,.092,.103,wood)
 const light=new T.PointLight(0xffc880,.046,.59);light.position.set(mid,.146,-.078);group.add(light)
 return (a,b)=>({along:((a-x)*Math.cos(theta)+(b-z)*Math.sin(theta))/200-mid,depth:((a-x)*Math.sin(theta)-(b-z)*Math.cos(theta))/200})
}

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
 </style><header><strong>未完成博物馆</strong><select aria-label="选择展厅">${rooms.map(([n],i)=>'<option value="'+i+'">'+n+'</option>').join('')}</select><button>回到阁楼</button></header><footer><output>正在打开博物馆…</output><button hidden></button><small hidden>WASD 移动　·　拖动环顾　·　走近发光的拱门换馆</small></footer><aside><i></i><button data-k="w">↑</button><i></i><button data-k="a">←</button><button data-k="s">↓</button><button data-k="d">→</button></aside>`
 ui.id='gallery'
 const $=s=>ui.querySelector(s),hint=$('output'),go=$('footer button'),select=$('select')
 $('header button').onclick=()=>location.assign(location.pathname)
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const [model,grid]=await Promise.all([loader.loadAsync('./assets/museum.glb',e=>hint.textContent='正在打开博物馆　'+Math.floor(e.loaded/92642136*100)+'%'),fetch('./assets/floor.bin').then(r=>r.arrayBuffer()).then(b=>new Uint8Array(b))])
 const walls=rooms.map((r,i)=>wall(world,r,i))
 world.add(model.scene,avatar,shadow);avatar.scale.setScalar(.54);shadow.scale.multiplyScalar(.54)
 const keys=new Set()
 canvas.onpointerup=canvas.onpointercancel=null
 let room,x,z,angle,tilt,face,drag,lift=0
 function enter(i){
  room=i;select.value=i;[x,z]=rooms[i][6];angle=rooms[i][7];tilt=.16;face=Math.PI-angle;keys.clear();go.hidden=true;lift=0;select.blur()
 }
 enter(Math.min(4,Math.max(0,parseInt(location.hash.slice(1))||0)))
 select.onchange=()=>enter(Number(select.value))
 go.onclick=()=>enter((room+1)%5)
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
 let gate=walls[room](a,b)
 if(gate.depth<.06&&Math.abs(gate.along)>.064||gate.depth<.005)return false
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
  if(zone!==room){room=zone;select.value=zone}
 }
 const moving=ox!==x||oz!==z
 if(moving){let d=Math.atan2(dx,dz)-face;face+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*18))}
 pose(dt,moving,pos(x,z,height(x,z)+.002),face)
 const gate=walls[room](x,z)
 go.hidden=Math.hypot(gate.depth,gate.along)>.122
 go.textContent='E　前往'+rooms[(room+1)%5][0];$('small').hidden=!go.hidden
 const target=pos(x,z,height(x,z)+.057),dir=new V(-Math.sin(angle)*Math.cos(tilt),Math.sin(tilt),Math.cos(angle)*Math.cos(tilt))
 let dist=.206
 for(let i=.02;i<dist;i+=.005){
 let a=x+dir.x*i*200,b=z+dir.z*i*200
 if(walls[room](a,b).depth<.048||Math.abs(height(a,b)-rooms[room][2])>.025){dist=Math.max(.012,i-.012);break}
 }
 const rise=Math.max(0,.147-dist)
 lift=Math.max(rise,lift*Math.exp(-dt*8))
 dir.y+=lift/dist;camera.fov=(camera.aspect<1?72:59)+lift*115
 camera.position.copy(target).addScaledVector(dir,dist);camera.lookAt(target);camera.updateProjectionMatrix()
 return world
 }
}
