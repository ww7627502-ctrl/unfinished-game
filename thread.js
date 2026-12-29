import * as T from 'three'
// A loose thread across the current exhibit. The camera stays at the
// unfinished gesture until the player joins the ends or tucks it away.
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
export function looseThread(ui,foley,tone,camera,world){
 const lamp=new T.PointLight(0xffc777,0,.22)
 world.add(lamp)
 function findKnot(objects){
  const ray=new T.Raycaster()
  camera.updateMatrixWorld()
  const targets=objects||world.children.filter(o=>o.isGroup)
  for(const [x,y] of [[-.22,.04],[-.12,.08],[0,0],[.07,-.05]]){
   ray.setFromCamera({x,y},camera)
   const hit=ray.intersectObjects(targets,true).find(hit=>hit.object.isMesh&&hit.object.visible&&hit.distance<1.1)
   if(hit)return hit.point
  }
 }
 let state=null
 const stage=document.createElement('div')
 stage.className='looseThread';stage.hidden=true
 stage.innerHTML=`<header><small></small><p></p></header>
 <svg width="100%" height="100%" aria-hidden="true" fill="none" stroke-linecap="round">
 <path class="still"/><path class="loose"/>
 <g class="eye"><circle r="15" stroke-dasharray="2 5"/><ellipse rx="7" ry="11"/><path d="M0 -12v24M-4 0h8"/></g>
 <g class="tip"><circle r="10" stroke-width="1"/><path d="M-6 0Q0 -1 0 -8Q1 0 6 0Q0 1 0 8Q-1 0 -6 0" fill="#fff2bd"/></g>
 </svg>
 <div class="pullHint" aria-live="polite"></div><div class="otherWays"></div>`
 ui.append(stage)
 const el=s=>stage.querySelector(s),eye=el('.eye'),tip=el('.tip'),prompt=el('.pullHint')
 const ways=el('.otherWays')
 function start(from,msg,thought,finish,side,objects){
  state={finish,time:0,hand:null,side,knot:findKnot(objects)}
  ui.classList.add('distracted')
  stage.hidden=false
  el('small').textContent=from
  el('p').textContent=msg
  ways.textContent='线头往上拉，留下原样　·　往下拉，夹上书签'
  prompt.textContent=thought
  foley('leaf')
  tick(0)
 }
 function settle(k){
  const t=state
  if(!t||t.done)return
  t.done=k;t.after=0
  prompt.textContent={stay:'再给我五分钟。我还记得刚才做到哪儿了。',keep:'那就把它停在这一刻。',pause:'折一个角。下次，就从这里接着做。'}[k]
  ways.textContent=''
  foley('leaf');tone(k==='stay'?524:341)
 }
 function tick(dt){
  const t=state
  if(!t)return
  t.time+=dt
  if(t.done){
   t.after+=dt
   if(t.after>=.95){
    state=null;lamp.intensity=0;stage.hidden=true;ui.classList.remove('distracted')
    t.finish(t.done);return
   }
  }
  const w=stage.clientWidth,h=stage.clientHeight,L=Math.min(w*.21,h*.27,225)
  const drift=reduced.matches?0:Math.sin(t.time*2.6)
  const X=w*.5,Y=h*.49
  const dx=L*.68,dy=L*.12
  const q=t.knot?.clone().project(camera)
  const a=t.a=q?T.MathUtils.clamp(w*(1+q.x)/2,X-L,X-.4*dx):X-dx
  const b=t.b=(q?h*(1-q.y)/2:Y-dy)+(t.side?drift*L*.14:0)
  let x=X+dx+drift*L*.05,y=Y+dy+drift*L*.085
  if(t.hand){x=t.hand.x;y=t.hand.y}
  if(t.done){
   const u=Math.min(1,t.after*3)
   x+=(a-x)*u*(t.done==='stay'?1:.36)
   y+=((t.done==='stay'?b:t.done==='keep'?h*.18:h*.82)-y)*u
  }
  t.x=x;t.y=y
  if(t.knot){
   const d=camera.position.distanceTo(t.knot)
   lamp.position.set(x/w*2-1,1-y/h*2,q.z).unproject(camera).lerp(camera.position,.15)
   lamp.distance=d*.58
   lamp.intensity=d*d*(t.done?.1*(1-t.after):.048)
  }
  const sway=drift*L*.06
  el('.still').setAttribute('d',`M${X-L*1.74} ${Y+dy} Q${X-L*1.26} ${Y+dy*2+sway} ${a} ${b}`)
  el('.loose').setAttribute('d',`M${X+L*1.74} ${Y-dy} C${X+L*1.37} ${Y+L*.22+sway} ${x+L*.32} ${y+L*.31} ${x} ${y}`)
  eye.setAttribute('transform',`translate(${a},${b})`)
  tip.setAttribute('transform',`translate(${x},${y})`)
  if(!t.done&&(t.time>1.8||t.hand||t.help)){
   prompt.textContent=t.hand?result(t.hand.x,t.hand.y)[1]:'把右边的金色线头拖进针眼，接着做'
  }
 }
 function result(x,y){
  const t=state
  if(Math.hypot(x-t.a,y-t.b)<Math.max(27,stage.clientWidth*.033))return ['stay','松手，接上刚才那一笔']
  if(y<stage.clientHeight*.30)return ['keep','松手，把未完成的样子留下']
  if(y>stage.clientHeight*.69)return ['pause','松手，夹上书签，待会儿再来']
  return [null,'靠近发光的针眼再松手']
 }
 stage.onpointerdown=e=>{
  const t=state
  if(!t||t.done||t.hand&&t.hand.id!==-1)return
  t.help=true
  if(Math.hypot(e.clientX-t.x,e.clientY-t.y)>Math.max(48,stage.clientWidth*.055))return
  stage.setPointerCapture(e.pointerId)
  t.hand={id:e.pointerId,x:e.clientX,y:e.clientY}
 }
 stage.onpointermove=e=>{
  if(state?.hand?.id!==e.pointerId)return
  state.hand.x=e.clientX;state.hand.y=e.clientY
 }
 stage.onpointerup=e=>{
  if(state?.hand?.id!==e.pointerId)return
  const [out]=result(e.clientX,e.clientY)
  if(!out)state.hand=null
  else state.hand={id:-2,x:e.clientX,y:e.clientY}
  if(out)settle(out)
 }
 stage.onlostpointercapture=stage.onpointercancel=e=>{if(state?.hand?.id===e.pointerId)state.hand=null}
 function key(e){
  const k=e.code,t=state
  if(!t||t.done)return
  if(k==='Escape'||k==='ArrowDown'||k==='KeyS')return settle('pause')
  if(k==='ArrowUp'||k==='KeyW')return settle('keep')
  if(k==='ArrowLeft'||k==='KeyA'||k==='KeyE'||k==='Enter'){
   t.help=true
   if(t.hand?.id!==-1)t.hand={id:-1,x:t.x,y:t.y}
   t.hand.x+=(t.a-t.hand.x)/Math.max(1,3-(t.n||0));t.hand.y=t.b
   if((t.n=(t.n||0)+1)>=3)settle('stay')
  }
 }
 return {start,tick,key,get active(){return !!state}}
}
