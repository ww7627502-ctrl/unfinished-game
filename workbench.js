import * as T from 'three'
import {grip} from './grip.js?v=51'
import {inks} from './papier.js?v=49'
import {narration,cues} from './workshop-voice.js?v=51'
import {workshopPreview} from './visits.js?v=51'

import {plaque,supplies} from './nameplate.js?v=51'
const V=T.Vector3
const titles={sign:'门上空着的名字',roll:'揉报纸，拼字母',tape:'胶带固定',tissue:'包上纸巾',glue:'刷白乳胶',paint:'广告颜料',finish:'连成一个名字'}
const help={sign:'用拼音或首字母，给阁楼小门做一块名牌',roll:'从左边报纸堆拖出纸团，放到一段浅色轮廓上，松手拼成笔画',tape:'从左侧胶带卷拉出胶带，缠牢笔画，连起相邻字母',tissue:'从左下角抽纸巾，拖过每个字母，包住报纸',glue:'蘸左上角的白乳胶，来回刷湿纸巾',paint:'点右边塑料杯蘸颜料，在字母上涂色',finish:'拖动看看接缝。带回阁楼，亲手贴上门。'}
export function workshop({ui,world,camera,avatar,shadow,pos,fx,foley,button,cue,buttons,chapter,finish,data,save,voiceChannel}){
 const empty=()=>({name:'',parts:[],joined:false,color:-1})
 const archive=data.letters??={},record=archive.draft??=empty()
 // A v49 draft used tied for the inspection step. Keep its colors and progress.
 if(record.tied){record.joined=true;delete record.tied}
 const objects=[]
 world.traverse(o=>{if(o.userData.sourceId===66)objects.push(o)})
 const root=new T.Group(),ray=new T.Raycaster(),light=new T.PointLight(0xffdcaa,0,.52)
 world.add(root,light)
 root.visible=false
 root.position.copy(pos(721,525,-.249));root.rotation.y=-1.96;root.scale.setScalar(.204)
 root.updateMatrixWorld()
 const eye=root.localToWorld(new V(0,.923,.44)),target=root.localToWorld(new V(0,0,.036))
 light.position.copy(root.localToWorld(new V(-.49,.85,-.25)))
 const rot=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye,target,new V(0,1,0)))
 const inv=root.matrixWorld.clone().invert()

 const tools=document.createElement('div'),caption=document.createElement('div')
 tools.className='benchTools';caption.className='benchVoice';caption.setAttribute('aria-live','polite')
 tools.hidden=caption.hidden=true;ui.append(tools,caption)
 const voice=narration(voiceChannel,caption)
 let mode,model,hands,warning,repeat
 const done=()=>!!archive.piece

 let drag,angle=0,kit,loaded=false
 const history=[]
 function instruction(){
  const k=mode.tool,key={roll:'placed',tape:'taped',tissue:'tissue',glue:'glued'}[k]
  if(!key)return help[k]
  const count=record.parts.filter(p=>p[key]).length
  return help[k]+'　'+count+' / '+record.parts.length
 }
 const input=document.createElement('input')
 input.placeholder='例如 XIAO';input.maxLength=6;input.autocomplete='off';input.spellcheck=false
 input.setAttribute('aria-label','1 到 6 个英文字母')
 input.style.cssText='width:9em;padding:6px;font:bold 16px Georgia;color:#49251b;background:#ffe7b8;pointer-events:auto;border:1px solid #824929;text-align:center;text-transform:uppercase'
 input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.isComposing)sign()}
 const say=id=>{repeat=id;voice.play(id)}
 window.addEventListener('pagehide',()=>voice.stop())
 function prepare(){
  if(kit)return
  kit=supplies(root);hands=grip(world,camera,avatar)
 }
 function hint(msg){
  cue.textContent=msg;clearTimeout(warning)
  warning=setTimeout(()=>{if(mode)cue.textContent=instruction()},2800)
  return true
 }
 function set(tool,speak=true){
  mode.tool=tool;mode.pinching=!['paint','glue'].includes(tool)
  if(speak)say(tool)
  draw()
 }
 function action(text,fn){
  const b=document.createElement('button');b.textContent=text
  b.onclick=()=>{if(!mode.pressed){fn();b.blur()}};tools.append(b)
 }
 function backup(){
  history.push(structuredClone(record.parts));if(history.length>32)history.shift()
 }
 function stage(){
  if(!record.name)return 'sign'
  if(record.joined)return 'finish'
  for(const [key,stage] of [['placed','roll'],['taped','tape'],['tissue','tissue'],['glued','glue']])
   if(record.parts.some(o=>!o[key]))return stage
  return 'paint'
 }
 function draw(){
  clearTimeout(warning);tools.replaceChildren();buttons.replaceChildren()
  const k=mode.tool
  tools.hidden=mode.review||k==='sign'
  cue.textContent=instruction()
  chapter.textContent='《艺术创想》　·　'+titles[k]+(workshopPreview?'　/　试玩':'')
  if(mode.review){
   button('继续上色',()=>{record.joined=false;layout(false);model.update();save();set('paint')})
   button('带回阁楼',()=>{
    const prior=archive.piece
    const unchanged=prior?.mounted&&prior.name===record.name&&JSON.stringify(prior.parts)===JSON.stringify(record.parts)
    archive.piece={...structuredClone(record),mounted:!!unchanged}
    if(!save()){archive.piece=prior;return hint('本地存储空间不足，请先保留这个页面。')}
    voice.stop();fx('fold')
    location.assign(workshopPreview?'?attic&homecoming&preview=workshop&v=room51':'?attic&homecoming')
   },true)
   return
  }
  if(k==='paint')action(mode.fine?'细笔':'宽笔',()=>{mode.fine=!mode.fine;draw()})
  if(history.length)action('撤销',()=>{
   record.parts=history.pop();model.update();save();set(stage())
  })
  action('重新拼',()=>{
   if(!mode.reset||mode.t>mode.reset){mode.reset=mode.t+3;return hint('再点一次清空草稿，阁楼里的收藏会保留。')}
   Object.assign(record,empty());history.length=0;loaded=false
   model.group.removeFromParent();model.dispose();model=null;save();set('sign')
  })
  if(k==='sign'){
   input.enterKeyHint='done';input.autocapitalize='characters'
   input.value=''
   buttons.append(input)
   button('开始拼',sign,true)
  }else{
   button(cues[repeat||k].file?'重听提示':'重看提示',()=>say(repeat||k))
   if(k==='paint')button('拿起来看看',()=>{
    if(record.parts.some(d=>!d.paint?.some(v=>v!=null)))return hint('还有报纸笔画没沾到颜色，给它也添一笔吧。')
    record.joined=true;model.update();layout(true);save();fx('chime');set('finish')
   },true)
  }
  button(workshopPreview?'退出试玩':'先放下',exit)
 }
 function sign(){
  const name=input.value.trim().toUpperCase()
  if(!/^[A-Z]{1,6}$/.test(name))return hint('请用 1 到 6 个英文字母，可以是拼音缩写。')
  record.name=name;model=plaque(record)
  record.parts=model.parts.map(()=>({}));layout(false);save();fx('fold');set('roll')
 }
 function layout(up){
  mode.review=up;mode.started=mode.t;angle=0
  root.add(model.group);model.group.position.set(0,.012+model.r,.016)
  model.group.rotation.set(-Math.PI/2,0,0,'YXZ')
 }
 function start(){
  prepare()
  mode={k:0,mode:'paint',work:true,pressed:false,t:workshopPreview?.64:0,from:camera.position.clone(),q:camera.quaternion.clone(),lens:camera.fov}
  root.visible=true;chapter.hidden=false;ui.classList.add('reading','working47')
  if(record.name){model??=plaque(record);layout(record.joined)}
  const k=stage()
  set(k,false);say(k==='sign'?'welcome':k);foley('leaf')
 }
 function exit(){
  if(mode.pressed)endStroke()
  save();clearTimeout(warning);voice.stop()
  if(workshopPreview)return location.replace('?v=room51')
  mode=null;hands(null);tools.hidden=true;root.visible=false;light.intensity=0
  ui.classList.remove('working47')
  finish('报纸和胶带都留在这里。下次还可以接着拼。')
 }
 function endStroke(){
  if(mode.tool==='roll'&&drag?.part){
   backup();record.parts[drag.part.id].placed=true;foley('leaf');mode.changed=true
  }
  kit.ball.visible=kit.sheet.visible=false
  if(model){
   for(const p of model.parts)p.bundle.scale.setScalar(1)
   model.update()
  }
  if(mode.changed){
   save()
   const next=stage()
   if(next===mode.tool)draw()
   else set(next)
  }
  mode.id=null;mode.pressed=false;mode.changed=false;drag=null
 }
 function brush(pt){
  const k=mode.tool
  if(k==='roll'){
   drag.part=model.closest(pt,id=>!record.parts[id].placed)
   for(const p of model.parts)if(!record.parts[p.id].placed){
    p.bundle.material=p===drag.part?p.skin:mode.ghost
   }
   kit.ball.visible=!drag.part;kit.ball.position.set(pt.x,.105,.016-pt.y)
   const squeeze=T.MathUtils.smoothstep(Math.hypot(pt.x+.61,pt.y-.08),0,.18)
   kit.ball.scale.set(1.38-.41*squeeze,.14+.74*squeeze,1.13-.22*squeeze)
   kit.ball.rotation.x=.42*squeeze;kit.ball.rotation.z=pt.x*4
   return
  }
  if(k==='tissue'||k==='tape'){
   kit.sheet.visible=true;kit.sheet.position.set(pt.x+.045,.115,.048-pt.y)
   kit.sheet.rotation.y=k==='tape'?-.3:-.1
  }
  const part=model.closest(pt)
  if(!part)return
  const d=record.parts[part.id]
  if(k==='tape'&&d.taped||k==='tissue'&&d.tissue)return
  if(!mode.changed){backup();mode.changed=true}
  if(k==='tape'){d.taped=true;fx('tape',pt.x)}
  if(k==='tissue')d.tissue=true
  if(k==='glue'){
   d.wet??=[]
   part.samples.forEach((v,i)=>{if(Math.hypot(pt.x-v.x,pt.y-v.y)<.099)d.wet[i]=true})
   d.glued=d.wet.filter(Boolean).length>=part.samples.length*.82
  }
  if(k==='paint'){
   d.paint??=[]
   part.samples.forEach((v,i)=>{
    if(Math.hypot(pt.x-v.x,pt.y-v.y)<(mode.fine?.045:.085))d.paint[i]=record.color
   })
  }
  model.update(part)
  if(!mode.last||mode.t-mode.last>.17){mode.last=mode.t;if(mode.pinching)foley('leaf');else fx('brush',pt.x)}
 }
 function pointer(e){
  if(!mode||mode.t<.62||mode.id!=null&&mode.id!==e.pointerId)return true
  const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=.5-(e.clientY-r.top)/r.height
  const span=Math.min(1,camera.aspect/1.55)
  mode.cursor=[x*camera.aspect/span,y/span];mode.touch=mode.t
  ray.setFromCamera({x:2*x,y:2*y},camera)
  const down=e.type==='pointerdown',up=e.type==='pointerup'||e.type==='pointercancel'
  if(mode.review){
   if(down){drag=x;mode.id=e.pointerId;e.target.setPointerCapture(e.pointerId)}
   if(drag!=null){angle=T.MathUtils.clamp(angle+(x-drag)*3,-.88,.88);drag=x}
   if(up){mode.id=null;drag=null}
   return true
  }
  const k=mode.tool
  if(k==='sign')return true
  const line=ray.ray.clone().applyMatrix4(inv)
  const p=line.at((.012+2*model.r-line.origin.y)/line.direction.y,new V())
  const point={x:p.x,y:.016-p.z}
  if(down){
   const source={roll:kit.scrap,tape:kit.tape,tissue:kit.tissue,glue:kit.bowl}[k]
   const cup=kit.pans.findIndex(o=>ray.intersectObject(o,true).length)
   if(cup>=0){
    if(k!=='paint')return hint('先拼好字母，等纸巾和白乳胶定型再上色。')
    record.color=cup
    kit.pans.forEach((o,i)=>o.position.y=i===cup?.016:0)
    fx('dip',.6);save();return true
   }
   if(source&&!ray.intersectObject(source,true).length&&Math.hypot(p.x-source.position.x,p.z-source.position.z)>.098&&!(k==='glue'&&loaded))return hint(help[k])
   if(k==='glue'&&!loaded){loaded=true;fx('dip',-.6)}
   if(k==='paint'&&record.color<0)return hint('先在右边的塑料杯里蘸一种颜色。')
   mode.id=e.pointerId;mode.pressed=true;mode.reset=0;e.target.setPointerCapture(e.pointerId)
   drag={};mode.ghost=model.parts.find(p=>!record.parts[p.id].placed)?.bundle.material
   if(k==='tape'||k==='tissue'){
    kit.sheet.material.color.set(k==='tape'?0xe7aa4e:0xfff6db)
    kit.sheet.scale.z=k==='tape'?.32:1
   }
   if(mode.pinching)foley('leaf')
  }
  if(mode.id==null)return true
  if(e.type==='pointercancel'){drag.part=null;endStroke();return true}
  const last=drag.pt||point
  const n=k==='roll'?1:Math.min(36,Math.max(1,Math.ceil(Math.hypot(point.x-last.x,point.y-last.y)/.023)))
  for(let j=1;j<=n;j++)brush({x:last.x+(point.x-last.x)*j/n,y:last.y+(point.y-last.y)*j/n})
  drag.pt=point
  if(up)endStroke()
  return true
 }
 function cinema(dt){
  mode.t+=dt
  const t=T.MathUtils.smoothstep(mode.t,0,.63)
  avatar.visible=shadow.visible=false;light.intensity=.046*t
  camera.position.lerpVectors(mode.from,eye,t);camera.quaternion.slerpQuaternions(mode.q,rot,t)
  const lens=2*Math.atan(.51*Math.max(1,1.52/camera.aspect))
  camera.fov=T.MathUtils.lerp(mode.lens,T.MathUtils.radToDeg(lens),t)
  if(mode.review){
   const mix=T.MathUtils.smoothstep(mode.t-mode.started,0,.62)
   const obj=model.group
   obj.position.y=.012+model.r+.13*mix
   obj.rotation.x=-Math.PI/2+.45*mix
   obj.rotation.y=T.MathUtils.damp(obj.rotation.y,angle,10,dt)
   camera.lookAt(target.clone().lerp(obj.getWorldPosition(new V()),mix))
  }
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  if(!mode.pressed&&(!mode.cursor||mode.t-mode.touch>1.3))mode.cursor=[.41,-.26]
  hands(mode.review||mode.tool==='sign'?null:mode,dt,mode.tool==='glue'?'#fff4de':inks[record.color]||"#f5dfad")
 }
 function key(e){
  if(e.code==='Escape')exit()
  return true
 }
 function tag(el){
  el.querySelector('b').textContent='手工馆　·　《艺术创想》'
  el.querySelector('em').textContent=record.name?'回到大木桌，继续做名牌':'去大木桌，做一块自己的名牌'
  el.querySelector('i').textContent='点击带路'
 }
 function journal(p,leave,choose){
  p.innerHTML='<button class="close">×</button><h2>放学后的《艺术创想》</h2><p>小时候放学回家，总爱看尼尔在电视里把废纸变成玩具。等我找齐材料，就该收书包了。今天没有铃声。去沾着颜料的大桌子，把旧报纸揉成名字，用胶带缠好，包上纸巾刷白乳胶，再蘸广告颜料。字母一个挨一个，贴在小门上。门后面，终于有一间写着我名字的屋子。</p><button>选展馆</button>'
  p.firstChild.onclick=leave;p.lastChild.onclick=choose
 }
 return {get objects(){return objects},get busy(){return !!mode},get stage(){return done()?3:record.name?1:0},get done(){return done()},
  get station(){return [4,682,505,20,[721,525,-.26],'走近沾着颜料的大木桌','坐到工作桌前']},
  tag,journal,start,key,pointer,cinema}
}
