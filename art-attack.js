import * as T from 'three'
import {stock} from './patina.js?v=45'

const V=T.Vector3,view=new V(.95,.44,.32).normalize()
const inks=['#247392','#c44b30','#539055','#e39b28']
const names=['湖蓝','砖红','草绿','藤黄']
const titles=['刷白乳胶','糊旧报纸','涂广告颜料','带回阁楼']
const hints=['在肚子右边的棕纸上来回刷白乳胶。','沿湿白的地方拖动，把旧报纸一条条压平。','挑一种广告颜料，在报纸上画自己的花纹。','这一次，节目播完了，我还坐在这里。']
const intro='《艺术创想》是我放学后看的电视手工节目。主持人尼尔把旧报纸糊成各种东西，再用广告颜料上色。那天我的恐龙才糊了一半，就该写作业了。'
const reference=new T.PerspectiveCamera(52,1,.001,2)
reference.position.copy(view).multiplyScalar(.218)
reference.lookAt(0,0,0)
reference.updateMatrixWorld()

// A second set of coordinates on the toy keeps its original painted skin and lighting.
// The same stamps are replayed on the miniature in the attic.
export function dress(toy,center,record){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const g=canvas.getContext('2d'),tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace;tex.flipY=false
 const v=new V()
 toy.updateWorldMatrix(true,true)
 toy.traverse(o=>{
  if(!o.isMesh)return
  const geom=o.geometry=o.geometry.clone(),p=geom.attributes.position
  const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).sub(center).project(reference)
   uv.setXY(i,.5+.5*v.x,.5-.5*v.y)
  }
  geom.setAttribute('pasteUV',uv)
  const m=o.material=o.material.clone()
  m.onBeforeCompile=s=>{
   s.uniforms.paste={value:tex}
   s.vertexShader='attribute vec2 pasteUV; varying vec2 vPaste;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvPaste=pasteUV;')
   s.fragmentShader='uniform sampler2D paste; varying vec2 vPaste;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nvec4 ink=texture2D(paste,vPaste); diffuseColor.rgb=mix(diffuseColor.rgb,ink.rgb,ink.a);')
  }
 })
 g.beginPath()
 g.moveTo(254,269);g.lineTo(307,266);g.lineTo(316,248);g.lineTo(359,250)
 g.lineTo(390,272);g.lineTo(399,304);g.lineTo(353,339);g.lineTo(318,359)
 g.lineTo(275,373);g.lineTo(252,344);g.lineTo(245,307);g.closePath();g.clip()
 stock(g,19,'#be8553')
 const paper=document.createElement('canvas');paper.width=70;paper.height=35
 const c=paper.getContext('2d')
 stock(c,8,'#efe2bf')
 c.font='bold 8px serif';c.fillStyle='#674636';c.fillText('少年报   星期五',4,10)
 for(let i=0;i<7;i++)for(let j=0;j<3;j++)c.fillRect(j*22+3,13+3*i,13+(i*7+j*3)%8,.8)
 function stamp([x,y,k,color]){
  g.save();g.translate(x,y)
  g.rotate(Math.sin(x*.025+y*.038)*.5)
  if(k===1){
   g.beginPath()
   for(let i=-34;i<=34;i+=2)g.lineTo(i,-16+Math.sin(i*6.8+x)*1.6)
   for(let i=34;i>=-34;i-=2)g.lineTo(i,16+Math.sin(i*4.3+y)*1.6)
   g.closePath();g.clip();g.drawImage(paper,-35,-17)
  }else{
   g.fillStyle=k===0?'#fff9e6':inks[color]
   for(let i=-17;i<=17;i++){
    g.globalAlpha=.56+.3*Math.cos(i*2.5)
    const h=(k===0?21:12)*Math.sqrt(1-i*i/300)
    g.fillRect(i,-h+Math.cos(i*3),1.6,h*2)
   }
  }
  g.restore();tex.needsUpdate=true
 }
 record.marks.forEach(stamp)
 return stamp
}

export function workshop({ui,world,camera,avatar,shadow,pos,tone,fx,foley,button,cue,buttons,chapter,finish,data,save}){
 const d=data.paperDino??={stage:0,marks:[],color:0}
 const toy=world.getObjectByName('dinosaur_piggy_bank_3d_model'),center=pos(694,391,-.386)
 const spin=new T.Group(),light=new T.PointLight(0xffd398,0,.55)
 world.add(spin,light);spin.position.copy(center);spin.attach(toy)
 const eye=center.clone().addScaledVector(view,.218)
 light.position.copy(eye);light.position.y+=.05
 let mode,stamp,speech
 window.addEventListener('pagehide',stop)
 function prepare(){
  if(stamp)return
  spin.rotation.y=.75
  stamp=dress(toy,center,d)
 }
 if(d.marks.length)prepare()
 function stop(){
  if(speech){window.speechSynthesis?.cancel();speech=null}
 }
 function exit(){
  stop();camera.fov=mode.lens;camera.updateProjectionMatrix()
  light.intensity=0;mode=null;save();finish('旧报纸还在桌上。')
 }
 const home=()=>{stop();save();location.assign('?attic&homecoming')}
 function start(){
  prepare()
  mode={t:0,lens:camera.fov,from:camera.position.clone(),q:camera.quaternion.clone(),intro:!d.seen}
  chapter.hidden=false;ui.classList.add('reading');foley('leaf')
  show()
 }
 function show(){
  buttons.replaceChildren()
  chapter.textContent='《艺术创想》　·　'+(mode.intro?'放学以后':titles[d.stage])
  if(mode.intro){
   cue.textContent=intro
   const begin=()=>{stop();d.seen=true;mode.intro=false;save();show()}
   button('我看过，动手做',begin,true)
   if(window.speechSynthesis)button('第一次看，听介绍',()=>{
    stop()
    speech=new SpeechSynthesisUtterance(intro);speech.lang='zh-CN';speech.rate=.96
    window.speechSynthesis.speak(speech)
   })
   else button('第一次看，跟着做',begin)
  }else if(d.stage===3){
   cue.textContent=hints[3]
   button('带回阁楼',home,true)
   return
  }else{
   if(d.stage===2)names.forEach((name,i)=>{
    const b=button(name,()=>{d.color=i;show()},d.color===i)
    b.style.borderBottom='4px solid '+inks[i]
   })
   progress()
  }
  button('先放下',exit)
 }
 // Measure actual coverage across the belly. Repeated taps in one spot cannot finish a layer.
 function coverage(){
  const cells=new Set()
  for(const [x,y,k] of d.marks)if(k===d.stage)cells.add(Math.floor(x/22)+32*Math.floor(y/22))
  return Math.min(100,Math.floor(cells.size*100/[13,11,9][d.stage]))
 }
 function progress(){cue.textContent=hints[d.stage]+'　'+coverage()+'%'}
 function pointer(e){
  if(mode.intro||mode.t<.7||d.stage>=3)return true
  if(e.type==='pointerdown'){
   mode.id=e.pointerId;mode.prev=null;mode.last=null
   e.target.setPointerCapture(e.pointerId)
  }
  if(e.pointerId!==mode.id)return true
  if(e.type==='pointerup'||e.type==='pointercancel'){
   mode.id=null
   if(coverage()===100){
    d.stage++;foley('leaf');tone(392+98*d.stage)
    if(d.stage===3){mode.returnIn=5;fx('stamp')}
    show()
   }
   save();return true
  }
  const r=e.target.getBoundingClientRect(),scale=Math.max(1,1.28/camera.aspect)*512/r.height
  const x=256+(e.clientX-r.left-r.width/2)*scale,y=256+(e.clientY-r.top-r.height/2)*scale
  const [a,b]=mode.prev||[x,y];mode.prev=[x,y]
  const len=Math.hypot(x-a,y-b)
  if(!len)return true
  const steps=Math.ceil(len/6)
  for(let i=1;i<=steps;i++){
   const u=Math.round(a+(x-a)*i/steps),v=Math.round(b+(y-b)*i/steps)
   if(((u-316)/78)**2+((v-305)/55)**2>1||v<268&&u<317)continue
   if(mode.last&&Math.hypot(u-mode.last[0],v-mode.last[1])<(d.stage===1?19:5))continue
   const mark=[u,v,d.stage,d.color]
   mode.last=mark
   // Repeated strokes at the same spot must not exhaust the next layer's budget.
   if(d.marks.length>1200&&d.marks.some(([a,b,k,c])=>k===d.stage&&c===d.color&&Math.abs(a-u)<4&&Math.abs(b-v)<4))continue
   d.marks.push(mark);stamp(mark)
   if(!mode.sound||mode.t-mode.sound>.22){mode.sound=mode.t;d.stage===1?foley('leaf'):fx('brush',.1)}
  }
  progress();return true
 }
 function cinema(dt){
  const m=mode;m.t+=dt
  const t=T.MathUtils.smoothstep(m.t,0,.67)
  avatar.visible=shadow.visible=false
  light.intensity=(d.stage===3?.049:.033)*t
  camera.position.lerpVectors(m.from,eye,t)
  camera.quaternion.slerpQuaternions(m.q,reference.quaternion,t)
  camera.fov=T.MathUtils.lerp(m.lens,T.MathUtils.radToDeg(2*Math.atan(Math.tan(26*Math.PI/180)*Math.max(1,1.28/camera.aspect))),t)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  if(m.returnIn!=null&&(m.returnIn-=dt)<=0){m.returnIn=null;home()}
 }
 function key(e){
  if(e.code==='Escape')exit()
  else if(e.code==='KeyE'&&mode.intro)buttons.firstChild.click()
  return true
 }
 function tag(el){
  el.querySelector('b').textContent='手工馆　·　《艺术创想》'
  el.querySelector('em').textContent='去纸恐龙旁，'+titles[d.stage]
  el.querySelector('i').textContent='点击带路'
 }
 function journal(p,leave,choose){
  p.innerHTML='<button class="close">×</button><h2>放学后的《艺术创想》</h2><p>'+intro+'</p><button>选展馆</button>'
  p.firstChild.onclick=leave;p.lastChild.onclick=choose
 }
 return {get objects(){return [toy]},get busy(){return !!mode},get stage(){return d.stage},get done(){return d.stage===3},
  get station(){return [4,694,407,19,[694,391,-.345],'去纸恐龙旁，'+titles[d.stage],d.stage===3?'看纸恐龙':'动手做']},
  tag,journal,start,key,pointer,cinema}
}
