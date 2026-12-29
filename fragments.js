import * as T from 'three'
import {collection} from './collection.js?v=31'
const V=T.Vector3,clamp=T.MathUtils.clamp
// Tighter lenses where a stair soffit or another shelf sits in front of the piece.
const angles={161:[-.36,0,-1,.55],23:[-.57,.44,1,.76],180:[-1,.24,.5,.69],25:[.1,1,.4,.74],
 187:[.35,.04,1,.72],100:[-1,.65,.24,.71],95:[-1,.01,.05,.56],97:[-1,.35,-.7,.75],
 181:[1,.06,.5,.7],157:[-1,.1,-.1,.70]}
export function fragments({ui,world,camera,avatar,shadow,gesture,tone,foley,chapter,cue,buttons,button,notes,save,interruption,finish}){
 const nodes=new Map()
 world.traverse(o=>{if(o.userData.sourceId!=null)nodes.set(o.userData.sourceId,o)})
 const exhibits=collection.map(item=>{
  const objects=item.ids.map(id=>nodes.get(id)).filter(Boolean)
  if(!objects.length)throw Error('找不到展品 '+item.name)
  const box=new T.Box3()
  for(const o of objects)box.expandByObject(o,true)
  const center=box.getCenter(new V()),size=box.getSize(new V())
  const spot=[center.x*200+360,center.z*200+220,center.y]
  const goal=[item.room,item.x,item.z,16,spot,'靠近'+item.name,item.name]
  return {...item,objects,center,size,goal}
 })
 const light=new T.PointLight(0xffdfab,0,1)
 world.add(light)
 const layer=document.createElement('div')
 layer.className='threads';ui.append(layer)
 let m=null
 function current(){return notes.marks[m.item.id]||0}
 function start(item){
  const [a,b,c,d=.94]=angles[item.id]||item.view
  const dir=new V(a,b,c).normalize(),target=item.center
  const eye=camera.clone()
  eye.position.copy(target).add(dir);eye.lookAt(target)
  const size=item.size,extent=size.length()
  const span=Math.max(.062,extent*d)
  const dest=target.clone().addScaledVector(dir,span)
  const poses=item.objects.map(o=>({o,p:o.position.clone(),q:o.quaternion.clone()}))
  m={item,poses,dir,span,dest,q:eye.quaternion,from:camera.position.clone(),rot:camera.quaternion.clone(),fov:camera.fov,t:0,pulse:0,dial:0,drag:null}
  ui.classList.add('reading');chapter.hidden=false;chapter.textContent=item.name
  light.position.copy(target).addScaledVector(dir,span*.81);light.position.y+=span*.26
  light.distance=span*2
  foley('leaf');draw()
 }
 // Pick actual vertices on the exhibited object, not positions on the screen.
 function anchors(){
  const pts=m.item.id===102?[[.12,.17],[.27,.02],[.18,-.14]]:
   m.item.kind==='trace'?[[-.36,-.02],[0,.18],[.36,-.1]]:[[.19,.14],[-.28,.01],[.08,-.21]]
  const found=pts.map(()=>({score:Infinity})),p=new V()
  for(const parent of m.item.objects)parent.traverse(o=>{
   if(!o.isMesh)return
   const v=o.geometry.attributes.position,step=Math.max(1,Math.floor(v.count/2600))
   for(let i=0;i<v.count;i+=step){
    p.fromBufferAttribute(v,i).applyMatrix4(o.matrixWorld).project(camera)
    if(p.z>1||Math.abs(p.x)>.88||Math.abs(p.y)>.57)continue
    for(let k=0;k<3;k++){
     const score=(p.x*camera.aspect-pts[k][0])**2+(p.y-pts[k][1])**2
     if(score<found[k].score)found[k]={score,x:p.x,y:p.y}
    }
   }
  })
  return found.map(({x,y},k)=>[50+50*(x??pts[k][0]/camera.aspect),50-50*(y??pts[k][1])])
 }
 function place(){
  const points=anchors()
  if(m.item.kind==='trace'){
   layer.querySelector('svg')?.remove()
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
   const line=document.createElementNS(svg.namespaceURI,'path')
   const xy=points.map(([x,y])=>[x*innerWidth/100,y*innerHeight/100])
   let path='M'+xy[0].join(' ')
   for(let i=1;i<=Math.min(current(),2);i++){
    const [x,y]=xy[i],prev=xy[i-1]
    path+=' Q '+((prev[0]+x)*.5+8)+' '+((prev[1]+y)*.5-6)+' '+x+' '+y
   }
   line.setAttribute('d',path);svg.append(line);layer.prepend(svg)
  }
  layer.querySelectorAll('.needle').forEach((b,i)=>{
   b.style.left=points[i][0]+'%';b.style.top=points[i][1]+'%'
  })
  m.width=innerWidth;m.height=innerHeight
 }
 function leave(message){
  if(!m)return
  for(const {o,p,q} of m.poses){o.position.copy(p);o.quaternion.copy(q)}
  m=null;light.intensity=0;layer.replaceChildren();finish(message)
 }
 function draw(){
  const {item}=m,n=current()
  buttons.replaceChildren();layer.replaceChildren()
  if(n===3){
   if(item.kind==='trace'&&m.t>=.55)place()
   cue.textContent=item.memory
   button('收进随身本',()=>leave('这段记忆留在了随身本里。'),true)
   button('再试一次',()=>{notes.marks[item.id]=0;save();m.dial=0;draw()})
   return
  }
  cue.textContent=item.hint+'　'+n+' / 3'
  if(item.kind==='trace'||item.kind==='find'){
   layer.classList.add('onMesh')
   for(let j=0;j<=n;j++){
    const dot=document.createElement('button')
    dot.className='needle'+(j===n?' active':'')
    dot.ariaLabel='记忆碎片 '+(j+1);dot.disabled=j!==n
   dot.onclick=()=>{if(m&&current()===j)advance()};layer.append(dot)
   }
   if(m.t>=.55)place()
   cue.textContent=(item.kind==='trace'?'沿亮点描线。':'轻点亮处。')+item.hint+'　'+n+' / 3'
  }else if(item.kind==='echo'){
   cue.textContent=item.hint+'　'+[...item.code].join(' · ')+'　'+n+' / 3'
   for(const c of new Set(item.code))button(c,()=>knock(c))
  }else{
   layer.classList.remove('onMesh')
   layer.innerHTML='<div class="balance"><i></i><b></b></div>'
   m.band=layer.querySelector('i');m.cursor=layer.querySelector('b')
   m.target=[.65,.28,.77][n];m.band.style.left=m.target*100+'%'
   if(item.kind==='balance'){
    button('向左',()=>shift(-.08));button('定住',check,true);button('向右',()=>shift(.08))
    cue.textContent=item.hint+'　把指针移进金色区，再定住。　'+n+' / 3'
   }else button('轻按',check,true)
  }
  button('留在这里',()=>leave('我记住了停下来的地方。'))
 }
 function advance(){
  if(!m||current()>=3)return
  const n=notes.marks[m.item.id]=current()+1
  m.pulse=.38;m.drag=null;foley('leaf')
  if(n===3&&!notes.found[m.item.id]){
   notes.found[m.item.id]=true;notes.spark++;tone(625)
  }
  save();draw()
  if(n===1)interruption(m.item.room,'side',m.item.name,()=>leave('下次再来，就从这一处接上。'),m.item.objects)
 }
 function knock(c){
  const {code}=m.item
  tone(320+[...new Set(code)].indexOf(c)*90)
  if(c===code[current()])advance()
  else cue.textContent='刚才那一声轻了。接着敲「'+code[current()]+'」。　'+[...code].join(' · ')
 }
 function shift(a){m.dial=clamp(m.dial+a,-.5,.5)}
 function check(){
  const value=m.item.kind==='beat'?m.value:.5+m.dial
  if(Math.abs(value-m.target)<=.136)advance()
  else cue.textContent=m.item.kind==='beat'?'再等等，指针走到金色的地方再按。':'再往'+(value<m.target?'右':'左')+'一点。'
 }
 function key(e){
  const k=e.code,n=current(),{item}=m
  if(k==='Escape')leave()
  else if(n===3){if(k==='KeyE'||k==='Enter')leave()}
  else if(item.kind==='echo'){
   const c=[...new Set(item.code)][Number(k.slice(-1))-1]
   if(c)knock(c)
  }else if(item.kind==='balance'&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k))shift(k==='KeyA'||k==='ArrowLeft'?-.08:.08)
  else if(k==='KeyE'||k==='Enter')item.kind==='beat'||item.kind==='balance'?check():advance()
  return true
 }
 function pointer(e){
  if(!m)return false
  if(m.t<.35||current()===3)return true
  const {kind}=m.item,down=e.type==='pointerdown'
  if(down){m.drag=e.pointerId;m.last=e.clientX;e.target.setPointerCapture(e.pointerId)}
  if(m.drag!==e.pointerId)return true
  if(e.type==='pointercancel'||e.type==='pointerup'){m.drag=null;return true}
  if(kind==='balance'){shift((e.clientX-m.last)/Math.min(innerWidth,innerHeight));m.last=e.clientX}
  if(kind==='trace'||kind==='find'){
   const r=layer.querySelector('.active')?.getBoundingClientRect()
   if(r&&Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)<26){
    advance();if(kind==='trace'&&m)m.drag=e.pointerId
   }
  }
  if(kind==='beat'&&down)check()
  return true
 }
 function cinema(dt){
  const {item,dest,span}=m
  m.t+=dt;m.pulse=Math.max(0,m.pulse-dt)
  const u=T.MathUtils.smoothstep(m.t,0,.55)
  if(m.t<.28)gesture(dt,item.center,u,.25)
  else avatar.visible=shadow.visible=false
  const fov=T.MathUtils.radToDeg(2*Math.atan(.79*Math.max(1,.88/camera.aspect)))
  camera.fov=T.MathUtils.lerp(m.fov,fov,u)
  camera.position.lerpVectors(m.from,dest,u)
  camera.quaternion.slerpQuaternions(m.rot,m.q,u)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  const pulse=Math.sin(Math.PI*m.pulse/.38)
  light.intensity=span*span*(1.85+.9*pulse)*u
  if(item.kind==='trace'||item.kind==='find'){
   if(u===1&&(m.width!==innerWidth||m.height!==innerHeight))place()
   layer.style.opacity=u===1?1:0
  }else layer.style.opacity=u
  if(item.kind==='beat'||item.kind==='balance'){
   m.value=item.kind==='beat'?.5+.46*Math.sin(m.t*2.45):.5+m.dial
   if(m.cursor)m.cursor.style.left=100*m.value+'%'
   const angle=item.kind==='balance'?m.dial*1.56:pulse*.056
   const q=new T.Quaternion().setFromAxisAngle(new V(0,1,0),angle)
   for(const {o,p,q:base} of m.poses){
    o.position.copy(p).sub(item.center).applyQuaternion(q).add(item.center)
    o.quaternion.copy(q).multiply(base)
   }
  }
 }
 return {exhibits,start,leave,cinema,key,pointer,get busy(){return !!m}}
}
