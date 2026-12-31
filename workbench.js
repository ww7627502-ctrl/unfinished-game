import * as T from 'three'
import {grip} from './grip.js?v=47'
import {relief,inks,supplies} from './papier.js?v=47'
import {narration,cues} from './workshop-voice.js?v=47'
import {workshopPreview} from './visits.js?v=48'

const V=T.Vector3
const labels={build:'揉报纸',cut:'压低',glue:'白乳胶',paint:'上色'}
const help={build:'在纸上拖出形状，叠着揉能长高。再蘸左上角的白乳胶',cut:'在凸起的地方拖动，压低纸团',glue:'在纸塑上刷白乳胶，刷白的部分可以上色',paint:'点右边的颜料，给刷过胶的地方上色'}
const sizes=['细','中','粗']
export function workshop({ui,world,camera,avatar,shadow,pos,fx,foley,button,cue,buttons,chapter,finish,data,save,voiceChannel}){
 const record=data.paperStudio??={draft:[]}
 const work=record.draft
 const objects=[]
 world.traverse(o=>{if([53,66].includes(o.userData.sourceId))objects.push(o)})
 const root=new T.Group(),ray=new T.Raycaster(),light=new T.PointLight(0xffdcaa,0,.52)
 world.add(root,light)
 root.visible=false
 root.position.copy(pos(721,525,-.249));root.rotation.y=-1.96;root.scale.setScalar(.204)
 root.updateMatrixWorld()
 const eye=root.localToWorld(new V(0,.923,.44)),target=root.localToWorld(new V(0,0,.036))
 light.position.copy(root.localToWorld(new V(-.49,.85,-.25)))
 const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye,target,new V(0,1,0)))
 const inv=root.matrixWorld.clone().invert()
 const history=[]
 const tools=document.createElement('div'),caption=document.createElement('div')
 tools.className='benchTools';caption.className='benchVoice';caption.setAttribute('aria-live','polite')
 tools.hidden=caption.hidden=true;ui.append(tools,caption)
 const voice=narration(voiceChannel,caption)
 let mode,model,pans,bowl,hands,stroke,warning,repeat
 const done=()=>!!record.piece
 function prepare(){
  if(model)return
  model=relief(work);root.add(model.group)
  ;({pans,bowl}=supplies(root))
  hands=grip(world,camera,avatar)
 }
 function say(id){repeat=id;voice.play(id)}
 window.addEventListener('pagehide',()=>voice.stop())
 function hint(text){
  cue.textContent=text;clearTimeout(warning)
  warning=setTimeout(()=>{if(mode&&!mode.review)cue.textContent=help[mode.tool]},2500)
 }
 function tool(id){
  if(stroke)return
  if(id==='glue'&&!model.built)return hint('先揉出一块纸，大小随你。')
  if(id==='paint'&&!model.glued)return hint('先在纸塑上刷一点白乳胶。')
  mode.intro=false
  mode.tool=record.tool=id
  mode.pinching=id==='build'||id==='cut'
  mode.width=record[id]??(id==='paint'?0:2)
  say(id);draw()
 }
 function select(i){
  if(!model.glued)return hint('先揉纸，再给想涂色的地方刷胶。')
  if(mode.tool!=='paint')tool('paint')
  record.color=i;fx('brush');draw()
 }
 function display(){
  for(let i=0;i<pans.length;i++)pans[i].position.y=mode.tool==='paint'&&record.color===i?.073:.057
  for(const b of tools.querySelectorAll('[data-tool]'))b.setAttribute('aria-pressed',b.dataset.tool===mode.tool)
  tools.querySelector('[data-width]').textContent='笔触 · '+sizes[mode.width]
  tools.querySelector('[data-back]').disabled=!work.length
  tools.querySelector('[data-forward]').disabled=!history.length
  tools.querySelector('[data-clear]').disabled=!work.length
 }
 function action(label,fn,key){
  const b=document.createElement('button');b.textContent=label;b.onclick=()=>{b.blur();if(!stroke)fn()};tools.append(b)
  if(key)b.dataset[key]=''
  return b
 }
 function edit(redo=false){
  if(stroke||mode.review)return
  const a=redo?history:work,b=redo?work:history
  if(!a.length)return
  b.push(a.pop());model.replay(work);save();foley('leaf')
  if(!model.built||!model.glued&&mode.tool==='paint')tool(model.built?'glue':'build')
  else display()
 }
 function draw(){
  clearTimeout(warning);tools.replaceChildren();buttons.replaceChildren()
  tools.hidden=!!mode.review
  if(mode.review){
   cue.textContent='左右拖动，转一转刚做好的纸塑。'
   button('继续做',()=>{unfold();voice.stop();draw()})
   button(record.piece?'替换收藏，回阁楼':'收进画本，回阁楼',()=>{
    const previous=record.piece
    record.piece=work.slice()
    if(!save()){record.piece=previous;return hint('没有足够的本地空间，请先保留这个页面。')}
    voice.stop();fx('fold');location.assign(workshopPreview?'?attic&homecoming&preview=workshop&v=hands48':'?attic&homecoming')
   },true)
   return
  }
  for(const [key,label] of Object.entries(labels))action(label,()=>tool(key)).dataset.tool=key
  action('',()=>{mode.width=(mode.width+1)%3;record[mode.tool]=mode.width;display()},'width')
  action('撤销',()=>edit(),'back');action('重做',()=>edit(true),'forward')
  action('换张纸',()=>{
   if(!work.length)return
   if(!mode.reset||mode.t>mode.reset){
    mode.reset=mode.t+3
    return hint('再点一次换张纸，画本里已收藏的作品会保留。')
   }
   history.length=0;work.length=0;model.replay(work);tool('build');save()
  },'clear')
  cue.textContent=help[mode.tool]
  button(cues[repeat||mode.tool].file?'重听提示':'重看提示',()=>say(repeat||mode.tool))
  button(workshopPreview?'退出试玩':'先放下',exit)
  button('欣赏作品',()=>{
   if(stroke)endStroke()
   if(!model.built)return hint('先在纸面上揉出一个形状。')
   if(!model.glued)return hint('刷一点白乳胶，让纸塑定型。')
   if(!model.painted)return hint('选一种颜色，给纸塑留下第一笔。')
   mode.review=true;mode.started=mode.t;mode.angle=0;say('finish');draw()
  },true)
  display()
 }
 function start(){
  prepare()
  mode={k:0,mode:'paint',work:true,pressed:false,t:0,from:camera.position.clone(),q:camera.quaternion.clone(),lens:camera.fov}
  record.color??=0
  root.visible=true;chapter.hidden=false;chapter.textContent='《艺术创想》　·　放学后的工作桌'+(workshopPreview?'　·　试玩':'')
  if(workshopPreview)mode.t=.63
  ui.classList.add('reading','working47')
  if(work.length)tool(model.built?(record.tool==='paint'&&!model.glued?'glue':record.tool||'build'):'build')
  else{mode.tool='build';mode.width=record.build??2;mode.pinching=true;draw()}
  if(!work.length){mode.intro=true;say('welcome')}
  foley('leaf')
 }
 function endStroke(){
  if(stroke?.points.length){work.push(stroke);history.length=0;save();display()}
  else if(stroke?.tool==='glue')hint('沿着凸起的纸团刷，让报纸变白。')
  else if(stroke?.tool==='paint')hint('笔尖要落在已刷白的纸面上。')
  stroke=null;mode.pressed=false;mode.id=null
 }
 function exit(){
  endStroke();save();clearTimeout(warning);voice.stop()
  if(workshopPreview)return location.replace('?v=hands48')
  unfold();mode=null;hands(null);tools.hidden=true;root.visible=false;light.intensity=0
  ui.classList.remove('working47')
  finish(work.length?'纸塑留在桌上了。下次接着做。':'报纸还在，等我想好了再来。')
 }
 function pointer(e){
  if(!mode||mode.t<.62)return true
  if(mode.review){
   if(e.type==='pointerdown'){
    mode.drag={id:e.pointerId,x:e.clientX,angle:mode.angle};e.target.setPointerCapture(e.pointerId)
   }else if(mode.drag?.id===e.pointerId){
    if(e.type==='pointermove')mode.angle=mode.drag.angle+(e.clientX-mode.drag.x)*.012
    else mode.drag=null
   }
   return true
  }
  if(mode.id!=null&&mode.id!==e.pointerId)return true
  if(e.type==='pointerup'||e.type==='pointercancel'){
   if(mode.id!=null)endStroke()
   return true
  }
  const r=e.target.getBoundingClientRect()
  const x=(e.clientX-r.left)/r.width-.5,y=.5-(e.clientY-r.top)/r.height
  const span=Math.min(1,camera.aspect/1.55)
  mode.cursor=[x*camera.aspect/span,y/span];mode.touch=mode.t
  ray.setFromCamera({x:2*x,y:2*y},camera)
  if(e.type==='pointerdown'){
   if(stroke)return true
   if(ray.intersectObject(bowl,true).length){tool('glue');fx('brush');return true}
   const cup=ray.intersectObjects(pans,true)[0]?.object
   if(cup){select(pans.indexOf(cup.parent===root?cup:cup.parent));return true}
   const localRay=ray.ray.clone().applyMatrix4(inv)
   const flat=localRay.at(-localRay.origin.y/localRay.direction.y,new V())
   if(flat.x<-.50&&flat.x>-.78&&Math.abs(flat.z)<.32){tool('build');return true}
   if(flat.x>.53&&flat.x<.73&&Math.abs(flat.z)<.35){select(T.MathUtils.clamp(Math.round(flat.z/.096)+3,0,6));return true}
   mode.id=e.pointerId;mode.pressed=true;mode.reset=0
   e.target.setPointerCapture(e.pointerId)
   stroke={tool:mode.tool,width:mode.width,color:record.color,points:[]}
  }
  if(!stroke)return true
  const point=model.hit(ray.ray.clone().applyMatrix4(inv))
  if(point&&model.add(stroke,point)){
   if(mode.intro&&caption.hidden){mode.intro=false;say('build')}
   if(!mode.last||mode.t-mode.last>.19){
    mode.last=mode.t
    if(mode.pinching)foley('leaf');else fx('brush',x)
   }
  }
  return true
 }
 function unfold(){
  mode.review=false;mode.drag=null
  mode.orbit=0
 }
 function cinema(dt){
  mode.t+=dt
  const t=T.MathUtils.smoothstep(mode.t,0,.63)
  avatar.visible=shadow.visible=false
  light.intensity=.046*t
  camera.position.lerpVectors(mode.from,eye,t);camera.quaternion.slerpQuaternions(mode.q,rot,t)
  const lens=2*Math.atan(.51*Math.max(1,1.52/camera.aspect))
  camera.fov=T.MathUtils.lerp(mode.lens,T.MathUtils.radToDeg(lens),t)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  if(mode.intro&&mode.t>5&&caption.hidden){mode.intro=false;say('build')}
  if(!mode.pressed&&(!mode.cursor||mode.t-mode.touch>1.3))mode.cursor=[.31,-.21]
  if(mode.review){
   mode.orbit=T.MathUtils.damp(mode.orbit||0,mode.angle,12,dt)
   const look=root.localToWorld(new V(0,.04,0)),theta=mode.orbit
   const view=root.localToWorld(new V(-.71*Math.sin(theta),.812,.71*Math.cos(theta)))
   const mix=T.MathUtils.smoothstep(mode.t-mode.started,0,.52)
   camera.position.lerp(view,mix);camera.lookAt(target.clone().lerp(look,mix));camera.updateMatrixWorld()
  }
  model.flush()
  hands(mode.review?null:mode,dt,mode.tool==='glue'?'#fff4de':inks[record.color])
 }
 function key(e){
  if(e.code==='Escape'){if(mode.review){unfold();voice.stop();draw()}else exit()}
  if(e.code==='KeyZ')edit(e.shiftKey)
  if(e.code==='KeyY')edit(true)
  return true
 }
 function tag(el){
  el.querySelector('b').textContent='手工馆　·　《艺术创想》'
  el.querySelector('em').textContent=work.length?'回到大木桌，继续做纸塑':'去大木桌，做一件自己的纸塑'
  el.querySelector('i').textContent='点击带路'
 }
 function journal(p,leave,choose){
  p.innerHTML='<button class="close">×</button><h2>放学后的《艺术创想》</h2><p>小时候放学回家，总爱看尼尔在电视里把废纸变成玩具。等我找齐材料，就该收书包了。今天没有铃声。去沾着颜料的大桌子，揉出轮廓，刷白乳胶，再用广告颜料上色。</p><button>选展馆</button>'
  p.firstChild.onclick=leave;p.lastChild.onclick=choose
 }
 return {get objects(){return objects},get busy(){return !!mode},get stage(){return done()?3:work.length?1:0},get done(){return done()},
  get station(){return [4,682,505,20,[721,525,-.26],'走近沾着颜料的大木桌','坐到工作桌前']},
  tag,journal,start,key,pointer,cinema}
}
