import * as T from 'three'
import {suggestion} from './approach.js?v=50'
import {walnut} from './patina.js?v=45'

// Only one physical ladder, including while previewing a move.
function timber(world,pos){
 const root=new T.Group(),block=new T.BoxGeometry(),pool=[]
 const grain=walnut();grain.repeat.x=.22
 const wood=new T.MeshStandardMaterial({map:grain,color:0xe3b689})
 const brass=new T.MeshStandardMaterial({color:0xe2a34a,roughness:.53,metalness:.27})
 const ink=new T.MeshBasicMaterial({depthTest:false,depthWrite:false,transparent:true,opacity:.9})
 const rim=new T.Mesh(new T.RingGeometry(.054,.057,48),ink)
 rim.rotation.x=-Math.PI/2;rim.position.y=.005;rim.renderOrder=10;root.add(rim)
 root.visible=false;world.add(root)
 let count
 function bar(x,y,z,w,h,d,m=wood,tilt=0,turn=0){
  if(!pool[count]){
   const o=new T.Mesh(block,m);root.add(o);pool.push(o)
  }
  const o=pool[count++]
  o.visible=true;o.material=m;o.renderOrder=m===ink?10:0;o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.set(tilt,turn,0)
 }
 return (aid,preview=false,valid=true)=>{
  root.visible=!!aid
  if(!aid)return
  const {a,b,base,h,dir}=aid,run=aid.run/200
  root.position.copy(pos(a,b,base));root.rotation.y=dir
  count=0;rim.visible=preview
  ink.color.set(valid?0x9bfce3:0xff7157)
  wood.emissive.set(preview?(valid?0x2c2513:0x8f1108):0)
  for(const side of [-1,1]){
   const x=side*.024
   bar(x,h/2,-.006+run/2,.006,Math.hypot(run+.018,h),.008,wood,Math.atan2(run+.018,h))
   bar(x,h/2,.009+run/2,.006,Math.hypot(h,run-.012),.008,wood,Math.atan2(run-.012,h))
   bar(x,h+.003,.003+run,.008,.009,.01,brass)
   bar(x,.005,-.015,.007,.01,.009,brass)
   if(preview)bar(side*.009,.006,.057,.004,.002,.027,ink,0,-side*.82)
  }
  const steps=Math.max(2,Math.round(h/.026))
  for(let i=1;i<steps;i++)bar(0,h*i/steps,-.015+(run+.018)*i/steps,.048,.005,.008)
  bar(0,h-.004,run,.057,.008,.039)
  bar(0,h-.005,run-.02,.058,.004,.002,brass)
  for(let i=count;i<pool.length;i++)pool[i].visible=false
 }
}

export function inventory({ui,world,pos,camera,height,clear,inside,freeBody,collision,passages,read,frame,stand,foley}){
 const show=timber(world,pos),tools=ui.querySelector('.inkTools')
 const toggle=document.createElement('button')
 toggle.title='物品栏';toggle.setAttribute('aria-label','物品栏');toggle.setAttribute('aria-expanded','false')
 toggle.innerHTML='<svg viewBox="0 0 28 28" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M10 7V5Q10 3 14 3T18 5V7M5 13V24H23V13M4 7H24V14L14 17 4 14Z"/><path d="M12 14H16V19H12Z" fill="#60432f"/></svg>'
 tools.prepend(toggle)
 const pouch=document.createElement('section'),editor=document.createElement('section')
 pouch.className='toolPouch';editor.className='setLadder'
 pouch.hidden=editor.hidden=true
 pouch.innerHTML='<svg width="48" height="70" viewBox="0 0 48 70" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M4 63L15 7H35L24 63M35 7L45 61M13 17H32M11 27H30M9 37H28M7 47H26M5 57H24"/><path d="M25 50L42 45" stroke-width="1.5"/></svg><b>折叠木梯</b><span></span><div><button class="unfold"></button><button class="packUp">收回</button></div>'
 editor.innerHTML='<div class="moveLadder"></div><button class="alignLadder">对准展品</button><div class="ladderBar"><div role="status"></div><div><button data-turn="-1" aria-label="向左转">↶</button><button data-turn="1" aria-label="向右转">↷</button><button data-size="-1" aria-label="降低木梯">−</button><span>高度</span><button data-size="1" aria-label="升高木梯">＋</button><button class="putDown">放下</button><button class="keep">取消</button></div></div>'
 ui.append(pouch,editor)
 const find=s=>editor.querySelector(s),unfold=pouch.querySelector('.unfold'),packUp=pouch.querySelector('.packUp')
 const align=find('.alignLadder'),down=find('.putDown'),status=find('[role=status]'),pad=find('.moveLadder')
 let placed=null,draft=null,guide=null,drag=null
 function close(){
  pouch.hidden=true;toggle.setAttribute('aria-expanded','false')
 }
 function open(){
  toggle.blur()
  if(!pouch.hidden)return close()
  const {blocked,climbing}=read()
  if(blocked||draft)return
  toggle.setAttribute('aria-expanded','true');pouch.hidden=false
  pouch.querySelector('span').textContent=climbing?'先按跳跃下梯':placed?'已放在馆内':'随身携带'
  unfold.textContent=placed?'调整':'取出'
  unfold.disabled=packUp.disabled=climbing;packUp.hidden=!placed
  foley('leaf')
 }
 toggle.onclick=open
 document.addEventListener('pointerdown',e=>{
  if(!pouch.hidden&&!pouch.contains(e.target)&&!toggle.contains(e.target))close()
 },true)
 function check({a,b,h,dir,base,endX,endZ}){
  const {x,z,room}=read(),dist=Math.hypot(x-a,z-b)
  if(dist>36)return '太远了，往身边挪一点'
  if(passages[room].some(([u,v])=>Math.hypot(a-u,b-v)<14))return '给门口留条路'
  if(!clear(a,b,base,base)||Math.abs(base-height(x,z))>.026)return '请放在脚边的平地上'
  if(!freeBody(a,b,base,base+h+.078))return '上方有遮挡，试试降低木梯'
  // Surveyed alcoves can have uneven stair and shelf edges.
  if(guide&&a===guide.a&&b===guide.b&&h===guide.h&&dir===guide.dir&&draft.run===guide.run)return ''
  for(let i=1;i<dist;i++){
   const u=x+(a-x)*i/dist,v=z+(b-z)*i/dist
   if(!inside(u,v)||collision.solid(u,v,base+.027,base+.072)||Math.abs(height(u,v)-base)>.026)return '隔着障碍物，换个落点'
  }
  const c=Math.cos(dir),s=Math.sin(dir)
  const mountX=a-7*s,mountZ=b-7*c
  if(!clear(mountX,mountZ,base,base)||Math.abs(height(mountX,mountZ)-base)>.02||!freeBody(mountX,mountZ,base,base+h+.078))return '梯前要留出攀爬的位置'
  for(const side of [-5,5])for(const foot of [-3,3]){
   const u=a+side*c+foot*s,v=b-side*s+foot*c
   if(Math.abs(height(u,v)-base)>.015||collision.solid(u,v,base+.013,base+.035))return '梯脚没站稳，换个方向或位置'
   for(let j=1;j<=5;j++){
    const t=j/5
    if(collision.solid(u+(endX-a+(.6-foot)*s)*t,v+(endZ-b+(.6-foot)*c)*t,base+h*(t-.2)+.012,base+h*t+.012))return '梯身碰到了东西，请转向或挪开'
   }
  }
  return ''
 }
 function redraw(){
  const {a,b,dir,run}=draft
  draft.base=height(a,b)
  draft.endX=a+run*Math.sin(dir);draft.endZ=b+run*Math.cos(dir)
  const error=check(draft)
  align.hidden=!guide||a===guide.a&&b===guide.b&&draft.h===guide.h&&dir===guide.dir&&run===guide.run
  down.disabled=!!error
  status.textContent=error||'拖动摆放 · 箭头朝向展品'
  show(draft,true,!error)
 }
 function begin(){
  const {room,x,z,angle,blocked,climbing}=read()
  if(blocked||climbing||draft)return
  close();guide=suggestion(room,x,z,height)
  const local=placed&&Math.hypot(placed.a-x,placed.b-z)<22
  draft={...((local&&(!guide||Math.hypot(placed.a-guide.a,placed.b-guide.b)<5))?placed:guide||{a:Math.round(x+11*Math.sin(angle)),b:Math.round(z-11*Math.cos(angle)),dir:Math.PI-angle,h:.14,run:0})}
  editor.hidden=false;ui.classList.add('placing');frame(true);redraw()
 }
 function finish(next){
  if(draft)frame(false)
  draft=drag=guide=null;placed=next;show(placed)
  editor.hidden=true;ui.classList.remove('placing');close()
 }
 align.onclick=()=>{draft={...guide};redraw()}
 unfold.onclick=begin
 packUp.onclick=()=>{finish(null);foley('leaf')}
 find('.keep').onclick=()=>finish(placed)
 down.onclick=()=>{if(draft&&!down.disabled){finish(draft);stand(placed);foley('land')}}
 function adjust(turn,size){
  // Positive Y rotation turns local +Z to the viewer's left.
  draft.dir-=turn*Math.PI/12
  draft.h=T.MathUtils.clamp(draft.h+size*.025,.055,.4)
  if(turn)draft.run=0
  redraw()
 }
 for(const btn of editor.querySelectorAll('[data-turn],[data-size]')){
  btn.onclick=()=>{adjust(+btn.dataset.turn||0,+btn.dataset.size||0);btn.blur()}
 }
 const ray=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0))
 function cursor(e){
  const r=pad.getBoundingClientRect()
  camera.updateMatrixWorld()
  ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera)
  return ray.ray.intersectPlane(plane,new T.Vector3())
 }
 function shift(a,b){
  const {x,z}=read(),ratio=Math.min(1,38/Math.max(1,Math.hypot(a-x,b-z)))
  draft.a=Math.round(x+(a-x)*ratio);draft.b=Math.round(z+(b-z)*ratio)
  draft.run=0
  redraw()
 }
 pad.onpointerdown=e=>{
  if(drag)return
  plane.constant=-height(read().x,read().z)
  const point=cursor(e)
  if(!point)return
  drag={id:e.pointerId,point,a:draft.a,b:draft.b}
  pad.setPointerCapture(e.pointerId)
 }
 pad.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return
  const point=cursor(e)
  if(point)shift(drag.a+(point.x-drag.point.x)*200,drag.b+(point.z-drag.point.z)*200)
 }
 pad.onlostpointercapture=()=>drag=null
 function key(e){
  if(!draft){
   if(e.code==='KeyL'&&!e.repeat){open();return true}
   if(!pouch.hidden){
    if(e.code==='Escape'){close();return true}
    if(e.code==='Enter'||e.code==='Space'){
     if(!pouch.contains(document.activeElement)){e.preventDefault();unfold.click()}
     return true
    }
    if(e.code==='Tab')return true
    close()
   }
   return false
  }
  if(e.code==='Tab')return true
  if(e.code==='Enter'&&editor.contains(document.activeElement))return true
  e.preventDefault()
  const {angle}=read(),s=Math.sin(angle),c=Math.cos(angle)
  switch(e.code){
   case 'Escape':case 'KeyL':finish(placed);break
   case 'Enter':down.click();break
   case 'KeyQ':adjust(-1,0);break
   case 'KeyE':adjust(1,0);break
   case 'ArrowUp':case 'KeyW':shift(draft.a+s,draft.b-c);break
   case 'ArrowDown':case 'KeyS':shift(draft.a-s,draft.b+c);break
   case 'ArrowLeft':case 'KeyA':shift(draft.a-c,draft.b-s);break
   case 'ArrowRight':case 'KeyD':shift(draft.a+c,draft.b+s);break
  }
  return true
 }
 function atFoot(){
  const {x,z}=read()
  return placed&&Math.hypot(x-placed.a,z-placed.b)<9&&Math.abs(height(x,z)-placed.base)<.026
 }
 // Use the same small footprint for walking and route planning. While
 // editing, ignore the old position so it can be adjusted in place.
 function occupies(a,b,feet){
  if(!placed||draft||feet>=placed.base+placed.h||feet+.078<placed.base)return false
  const u=a-placed.a,v=b-placed.b
  if(u*u+v*v>98)return false
  const c=Math.cos(placed.dir),s=Math.sin(placed.dir)
  return Math.abs(u*c-v*s)<7&&Math.abs(u*s+v*c)<5.6
 }
 return {key,atFoot,occupies,get placed(){return placed},get editing(){return !!draft},get previewHeight(){return draft?.h||0},
  pack(){finish(null)},
  hint(){
   if(read().climbing)return '按跳跃下梯，再调整木梯。'
   return atFoot()?'按跳跃爬上木梯，站稳再伸手。':placed?'打开物品栏，把木梯调整到这里。':'打开右上角物品栏，取出木梯放稳。'
  }
 }
}
