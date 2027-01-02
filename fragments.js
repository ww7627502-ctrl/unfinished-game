import * as T from 'three'
import {collection} from './collection.js?v=51'
import {paper} from './ink.js?v=38'
import {practice} from './flight.js?v=51'
import {mechanism} from './motion.js?v=37'
import {machinery} from './mechanics.js?v=37'
const V=T.Vector3,clamp=T.MathUtils.clamp
// Tighter lenses where a stair soffit or another shelf sits in front of the piece.
const angles={23:[-.57,.25,1,.85],180:[-.75,.24,-.7,.85],25:[.1,1,.4,.74],
 187:[.35,.04,1,.72],100:[-1,.65,.24,.71],95:[-1,.01,.05,.56],97:[-1,.35,-.7,.75],
 181:[1,.06,.5,.7],157:[-1,.1,-.1,.70]}
export function fragments({ui,fx,capture,world,camera,avatar,shadow,gesture,tone,foley,chapter,cue,buttons,button,notes,save,finish,easel}){
 const nodes=new Map()
 world.traverse(o=>{if(o.userData.sourceId!=null)nodes.set(o.userData.sourceId,o)})
 const exhibits=collection.map(item=>{
  const objects=(item.id===104?[176]:item.id===161?[173]:item.ids).map(id=>nodes.get(id)).filter(Boolean)
  if(!objects.length)throw Error('找不到展品 '+item.name)
  const box=new T.Box3()
  const train=[14,18].includes(item.id)
  const focus={147:148,156:191,115:116}[item.id]
  const displayed=train?[nodes.get(17),nodes.get(14),nodes.get(18)]:focus?[nodes.get(focus)]:objects
  for(const o of displayed)box.expandByObject(o,true)
  const center=box.getCenter(new V()),size=box.getSize(new V())
  const spot=[center.x*200+360,center.z*200+220,center.y]
  const goal=[item.room,item.x,item.z,16,spot,'靠近'+item.name,item.name]
  const view=train?[.24,.93,-1]:item.id===156?[0,1,-.35]:angles[item.id]||item.view
  const [a,b,c,d=.94]=view,dir=new V(a,b,c).normalize()
  const span=Math.max(.038,size.length()*d)
  const eye=new T.PerspectiveCamera(90,1,.001,7)
  eye.position.copy(center).addScaledVector(dir,span);eye.lookAt(center);eye.updateMatrixWorld()
  // Fit the actual silhouette, including when the phone is rotated.
  const p=new V(),area=new T.Box2()
  for(const root of displayed)root.traverse(o=>{
   if(!o.isMesh)return
   const v=o.geometry.attributes.position
   for(let j=0;j<v.count;j+=5){
    p.fromBufferAttribute(v,j).applyMatrix4(o.matrixWorld).project(eye)
    if(p.z<1&&p.z>0)area.expandByPoint(new T.Vector2(p.x,p.y))
   }
  })
  const w=Math.max(.1,-area.min.x,area.max.x),h=Math.max(.1,-area.min.y,area.max.y)
  const ink=['pen','water','marker','stamp','stickers'].includes(item.kind)
  const setup=()=>paper({objects:displayed,eye,id:item.id,kind:item.kind,scale:Math.max(w,h)*1.07})
  const result={...item,objects,center,size,goal,eye,span,w,h,dir,train,ink,setup}
  if(item.id===147){
   const lens=result.lens=eye.clone()
   const at=new V((104.2-360)/200,24/200,(256.1-220)/200)
   lens.position.copy(at).addScaledVector(new V(.08,1,.38).normalize(),.105)
   lens.lookAt(at);lens.updateMatrixWorld()
  }
  try{if(ink&&item.id!==161&&!result.sheet&&localStorage.getItem('unfinished.ink36.'+item.id))result.sheet=setup()}catch{}
  return result
 })
 // The facing page of the open comic and the test card share one pen.
 const testCard=exhibits.find(i=>i.id===156),bookEye=testCard.eye.clone()
 bookEye.lookAt(new V(.189,.334,-1).applyMatrix4(testCard.eye.matrixWorld))
 bookEye.rotateZ(Math.PI)
 bookEye.updateMatrixWorld()
  const comic=exhibits.find(i=>i.id===161)
  Object.assign(comic,{book:true,lens:bookEye,dir:testCard.dir,span:testCard.span,center:testCard.center,
   sheet:paper({objects:comic.objects,id:173,kind:'marker',eye:testCard.eye,scale:.57})})
 const machines=machinery({world,nodes,camera,foley,progress,cue,notes})
 const light=new T.PointLight(0xffdfab,0,1)
 world.add(light)
 // Mount the player's station name on the front beam, facing the track entrance.
 const board=document.createElement('canvas');board.width=512;board.height=126
 const nameMap=new T.CanvasTexture(board);nameMap.colorSpace=T.SRGBColorSpace
 const sign=new T.Mesh(new T.PlaneGeometry(.062,.0153),new T.MeshBasicMaterial({map:nameMap}))
 sign.position.set((332-360)/200,.144,(289-220)/200);sign.rotation.y=Math.PI-.34
 world.add(sign)
 nodes.get(14).attach(sign)
 function label(){
  sign.visible=!!notes.station
  const g=board.getContext('2d')
  g.fillStyle='#5b3424';g.fillRect(0,0,512,126)
  g.lineWidth=5;g.strokeStyle='#d2a66b';g.strokeRect(8,8,496,110)
  g.font='bold 74px KaiTi,serif';g.fillStyle='#fff1c7';g.textAlign='center'
  g.fillText(notes.station||'',256,89,462)
  nameMap.needsUpdate=true
 }
 label()
 function nameStop(){
  const input=document.createElement('input')
  input.maxLength=7;input.value=notes.station||'';input.className='stopName'
  input.placeholder=input.ariaLabel='给小站取名'
  input.oninput=()=>{notes.station=input.value.trim();label();save()}
  input.onkeydown=e=>{
   e.stopPropagation()
   if(!e.isComposing&&(e.key==='Enter'||e.key==='Escape'))input.blur()
  }
  buttons.append(input)
 }
 function writingTool(item){
  const o=nodes.get(({147:155,156:189,161:189})[item.id])
  if(!o)return
  const base=o.position.clone(),q=o.quaternion.clone()
  const v=new V(),a=o.geometry.attributes.position,tip=new V(Infinity,0,0)
  o.updateWorldMatrix(true,false)
  for(let j=0;j<a.count;j++){
   v.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld)
   if(v.x<tip.x)tip.copy(v)
  }
  const axis=new T.Box3().setFromObject(o,true).getCenter(v).sub(tip).normalize()
  const target=new V(.82,.55,.54).normalize().applyQuaternion((item.lens||item.eye).quaternion)
  const rotation=new T.Quaternion().setFromUnitVectors(axis,target)
  const delta=base.clone().sub(tip).applyQuaternion(rotation)

  function place(point){
   o.quaternion.copy(rotation).multiply(q)
   o.position.copy(point).add(delta).addScaledVector(item.dir,.0006)
  }
  function restore(){o.position.copy(base);o.quaternion.copy(q)}
  function rest(){
   restore()
   if(item.id===147){o.position.x+=.038;o.position.z+=.014}
  }
  rest()
  return {place,rest,restore}
 }
 let m=null
 function start(item){
  const {eye,dir,span}=item
  m={item,from:camera.position.clone(),rot:camera.quaternion.clone(),fov:camera.fov,t:0,pulse:0,drag:null}
  ui.classList.add('reading','handling');chapter.hidden=false;chapter.textContent=item.name
  light.position.copy(item.center).addScaledVector(dir,span*.81);light.position.y+=span*.26
  light.distance=span*2
  if(item.id===147){
   light.position.copy(item.lens.position);light.distance=.26
  }
  foley('leaf')
  if(item.ink){
   item.sheet??=item.setup()
   m.removeTools=item.sheet.tools(ui,draw)
   m.tool=writingTool(item)
  }else if(item.id===29)m.motion=practice({world,camera,item,progress,cue,fx})
   else if(machines[item.id]){
   m.motion=machines[item.id];m.motion.reset(true)
  }else m.motion=mechanism({item,camera,nodes,eye,span,foley,tone,progress,cue})
  draw()
 }
 function leave(message){
  if(!m)return
  m.item.sheet?.end();m.removeTools?.();m.motion?.reset();m.tool?.restore()
  m=null;light.intensity=0;ui.classList.remove('handling');finish(message)
 }
 function changePage(next){
  const ink=m.item.sheet.color
  m.item.sheet.end();m.removeTools();m.tool.restore()
  next.sheet??=next.setup()
  next.sheet.pick(ink);start(next)
 }
 function collect(){
  if(!m||m.packing||!m.complete&&!m.item.sheet?.made)return
  const {item}=m
  if(!notes.found[item.id]){notes.found[item.id]=true;notes.spark++;tone(625)}
  notes.marks[item.id]=3
  save()
  const session=m
  m.packing=true
  capture(c=>{
   if(m!==session)return
   try{
    const frame=document.createElement('canvas')
    frame.width=320;frame.height=200
    const h=Math.min(c.height,c.width/1.6),w=h*1.6
    frame.getContext('2d').drawImage(c,(c.width-w)/2,(c.height-h)/2,w,h,0,0,320,200)
    localStorage.setItem('unfinished.print.'+item.id,frame.toDataURL('image/jpeg',.75))
   }catch{} // The item and its story were saved before this best-effort photograph.
   leave(item.memory)
  })
 }
 function draw(){
  const {item,complete}=m
  buttons.replaceChildren()
  cue.textContent=complete?item.memory:item.hint
  if(complete&&item.id===14)nameStop()
  if(item.id===156||item===comic){
   if(!item.book)button('补画小册',()=>changePage(comic),true)
   else button('回到色卡',()=>changePage(testCard))
   button('带颜色去画架',()=>{const color=item.sheet.color;leave();easel(color)})
  }
  if(complete||item.sheet?.made)button('收进随身本',collect,true)
  if(!item.ink)button(complete?'再玩一次':'重置',()=>{
   m.motion.reset();start(item)
  })
  if(!complete)button('先放下',()=>leave())
 }
 function progress(done){
  if(!m)return
  const {item}=m
  if(!notes.found[item.id])notes.marks[item.id]=done?2:1
  if(done){m.pulse=.4;m.complete=true;foley('leaf')}
  save();draw()
 }
 function key(e){
  if(e.code==='Escape')leave()
  else if(e.code==='KeyE'||e.code==='Enter')collect()
  return true
 }
 function pointer(e){
  if(!m)return false
  if(m.t<.55||m.complete)return true
  const sheet=m.item.sheet
  if(e.type==='pointerdown'&&m.drag===null){
   if(m.item===testCard){
    const rect=e.target.getBoundingClientRect(),ray=new T.Raycaster()
    ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},camera)
    if(ray.intersectObject(nodes.get(173),false).length){changePage(comic);return true}
   }
   m.drag=e.pointerId;e.target.setPointerCapture(e.pointerId);m.changed=false
   m.sampling=m.item.id===147&&sheet.samplePalette(e,camera,nodes.get(147))
  }
  if(e.pointerId!==m.drag)return true
  const end=e.type==='pointercancel'||e.type==='pointerup'
  if(end)m.drag=null
  if(m.sampling)return true
  if(!sheet)m.motion.input(e)
  else if(end){
   m.tool?.rest()
   if(m.changed){
    const saved=sheet.end()
    if(sheet.made)progress(false)
    else draw()
    if(!saved)cue.textContent='本机存储空间不足，这一笔暂时只留在画面里。'
   }
  }else if(sheet.paint(e,camera,m.tool?.place))m.changed=true
  return true
 }
 function cinema(dt){
  const {item}=m
  const {span,w,h}=item,eye=item.lens||item.eye
  m.t+=dt;m.pulse=Math.max(0,m.pulse-dt)
  const u=T.MathUtils.smoothstep(m.t,0,.55)
  if(m.t<.28)gesture(dt,item.center,u,.25)
  else avatar.visible=shadow.visible=false
  const framing=item.book?[.224,.212]:{147:[.492,.587],23:[.54,.61],180:[.524,.54]}[item.id]
  const field=framing?Math.max(framing[0],framing[1]/camera.aspect):Math.max(h/(item.ink?.58:.63),w/camera.aspect/(item.ink?.8:.88),item.train?.61:0,item.kind==='throw'?.93:0)
  camera.fov=T.MathUtils.lerp(m.fov,T.MathUtils.radToDeg(2*Math.atan(field)),u)
  camera.position.lerpVectors(m.from,eye.position,u)
  camera.quaternion.slerpQuaternions(m.rot,eye.quaternion,u)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  light.intensity=(item.id===147?.011:span*span)*(1.85+.9*Math.sin(Math.PI*m.pulse/.4))*u
  if(u===1&&item.kind==='stickers'&&!item.sampled){
   item.sampled=true
   capture(c=>{if(m?.item===item)item.sheet.samplePage(c,camera);else item.sampled=false})
  }
  if(u===1)m.motion?.update(dt)
 }
 return {exhibits,start,leave,cinema,key,pointer,get busy(){return !!m}}
}
