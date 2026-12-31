import {stock} from './patina.js?v=45'
import * as T from 'three'
import {fitPage,lens} from './exhibits.js?v=26'
import {symbols,puzzle} from './scraps.js?v=44'

const keyName='unfinished.museum.craft.1',V=T.Vector3
const notes=[0,1,2,1],names=['月亮','星星','太阳'],tune=notes.map(i=>names[i]).join(' · ')
const initial=[4,2,5,0,3,1]
const stations=[
 [4,694,407,19,[694,391,-.345],'转动纸恐龙，找背面的图案','查看纸恐龙'],
 [4,654,530,18,[643,563,-.405],'去红色怪兽盒前，敲出暗号','轻敲怪兽盒'],
 [4,691,514,14,[718,521,-.26],'到手工桌前，拼起撕开的照片','铺开碎片'],
 [4,694,407,19,[694,391,-.345],'带着纸星星回到恐龙身边','取出纸星星']
]
const memories=[
 '另一面还没涂。报纸边上有我画的暗号，'+tune+'。',
 '怪兽一张嘴，吐出了一张撕成六块的旧照片。我小时候总把宝贝藏在它嘴里。',
 '照片里，恐龙背上开了一道小口。我管它叫时间存钱罐。'
]
const endings=['星星落进去了。五分钟，刚好够我陪它再玩一次。','这颗星星先收着。下次想玩的时候，还能再来。']
const closeups=[
 [694,391,-.386,.50,.31,1,.24],
 [644,565,-.422,.94,.30,.3,.365],
 [722,523,-.26,-1,1.55,-.4,.215],
 [694,391,-.386,.50,1.3,1,.246]
]
function sheet(canvas){
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(new T.PlaneGeometry(1,canvas.height/canvas.width),new T.MeshBasicMaterial({map,transparent:true,alphaTest:.08,opacity:canvas.width===1260?1:.93,toneMapped:false,side:T.DoubleSide}))
 mesh.visible=false
 return mesh
}
export function workshop({ui,world,camera,avatar,shadow,pos,tone,fx,foley,gesture,paperStar,button,cue,buttons,chapter,finish}){
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(keyName))||{}}catch{}
 let stage=[0,1,2,3,4].includes(saved.stage)?saved.stage:0
 let end=saved.end===1?1:0,stored=true
 let order=Array.isArray(saved.order)&&saved.order.slice().sort().join(',')==='0,1,2,3,4,5'&&saved.order.every(Number.isInteger)?saved.order:initial.slice()
 let mode=null,tiles,board
 // The print is a photograph of this exact toy, captured in the 3D hall.
 const art=document.createElement('canvas'),photo=new Image()
 art.width=1200;art.height=720
 const g=art.getContext('2d')
 function print(){
  stock(g,52)
  if(photo.naturalWidth){
   g.save();g.filter='sepia(24%) brightness(118%)'
   g.drawImage(photo,145,67,650,390,31,28,1138,654);g.restore()
  }
  g.font='34px KaiTi,serif';g.fillStyle='#f6dfb6'
  g.fillText('放学后',70,106);g.fillText('再玩五分钟',940,655)
  for(const [x,y,t] of [[88,53,-.41],[1110,655,-.48]]){
   g.save();g.translate(x,y);g.rotate(t);g.fillStyle='#cab17aaf';g.fillRect(-80,-24,160,48);g.restore()
  }
  if(board){tiles.paint(order,-1,-1,false,stage>2);board.material.map.needsUpdate=true}
 }
 print();photo.onload=print;photo.src='./assets/after-school44.jpg'
 const ray=new T.Raycaster(),toy=world.getObjectByName('dinosaur_piggy_bank_3d_model')
 const lid=world.getObjectByName('cardboard_monster_3d_model')
 function mount(object,center){
  const pivot=new T.Group();world.add(pivot);pivot.position.copy(center);pivot.attach(object)
  return pivot
 }
 const spin=mount(toy,pos(694,391,-.386)),hinge=mount(lid,new V(1.35,-.418,1.819))
 const displayTurn=Math.atan(.50)-Math.atan(-.35)
 const strip=sheet(symbols(notes))
 const pads=names.map((_,i)=>sheet(symbols([i])))
 const fill=new T.PointLight(0xffd398,0,.55)
 world.add(...pads,paperStar,fill);paperStar.visible=false
 function padLayout(){
  const box=world.getObjectByName('cardboard_box_3d_model001')
  box.updateWorldMatrix(true,true)
  const view=new V(1,0,0)
  pads.forEach((pad,i)=>{
   const center=new V(1.42,-.453,1.708+(1-i)*.057)
   ray.set(center.clone().addScaledVector(view,.3),view.clone().negate())
   const hit=ray.intersectObject(box,true)[0]
   pad.position.copy(hit?.point||center).addScaledVector(view,.005)
   pad.rotation.set(0,Math.PI/2,(i-1)*.12)
   pad.scale.setScalar(.029)
  })
 }
 padLayout()
 // Sample the curved newspaper surface from the inspection camera.
 function fitLabel(){
  spin.rotation.y=Math.PI;spin.updateMatrixWorld(true)
  const view=new V(-.35,.31,1).normalize()
  const right=new V().crossVectors(new V(0,1,0),view).normalize(),up=new V().crossVectors(view,right)
  strip.geometry.dispose();strip.geometry=new T.PlaneGeometry(.066,.019,20,6)
  const points=strip.geometry.attributes.position
  for(let i=0;i<points.count;i++){
   const p=spin.position.clone().addScaledVector(right,points.getX(i)-.007).addScaledVector(up,points.getY(i)-.018)
   ray.set(p.clone().addScaledVector(view,.20),view.clone().negate())
   const hit=ray.intersectObject(toy,true)[0]
   const v=spin.worldToLocal((hit?hit.point:p).addScaledVector(view,.0015))
   points.setXYZ(i,v.x,v.y,v.z)
  }
  spin.add(strip);spin.rotation.y=0;spin.updateMatrixWorld(true)
 }
 fitLabel()
 function save(){
  try{localStorage.setItem(keyName,JSON.stringify({stage,end,order}));stored=true}catch{stored=false}
 }
 function tag(el,away){
  el.querySelector('b').textContent='手工馆　·　再玩五分钟'
  el.querySelector('em').textContent=stage===4?'翻看时间存钱罐':(away?'去手工馆，':'')+stations[stage][5]
  el.querySelector('i').textContent=stage===4?(end?'纸星星　·　留在随身本':'纸星星　·　已存入'):(['手工馆','带着图案暗号','带着六块碎片','带着纸星星'][stage]+(away?'　·　点击转向线索':'　·　点击带路'))
  const icon=el.querySelector('img')
  icon.hidden=!stage
  if(stage)icon.src='./assets/after-school44.jpg'
 }
 function getBoard(){
  if(!board){
   tiles=puzzle(art);board=sheet(tiles.canvas)
   const [x,z,y,a,b,c,d]=closeups[2]
   const cam=lens(pos(x,z,y),new V(a,b,c).normalize(),d)
   const notebook=world.getObjectByName('art_supplies_3d_model001')
   if(!fitPage(board,notebook,cam,[[201,167],[444,137],[188,263],[480,239]])){
    // The outer cover is a separate mesh on some exports.
    board.position.copy(pos(721,524,-.249));board.rotation.set(-Math.PI/2,0,-1.88);board.scale.setScalar(.107)
   }
   world.add(board)
   tiles.paint(order,-1,-1,false,stage>2)
  }
  return board
 }
 function journal(panel,leave,back,local){
  panel.innerHTML='<button class="close" aria-label="合上随身本">×</button><button class="mainStory">选展馆</button><h2>再玩五分钟　·　'+stage+' / 4</h2>'+
   (stage?'<img alt="手工馆收藏">':'')+
   '<p>放学回家，书包还没放下，我就趴在地板上糊那只纸恐龙。</p>'+
   memories.slice(0,stage).map(text=>'<p>'+text+'</p>').join('')+
   '<hr><p>'+(stage===4?endings[end]+' 那半张旧报纸，我没舍得涂掉。':'手工馆　·　'+stations[stage][5])+'</p>'+
   (!stored?'<p>这次进度只能保留到关闭网页。</p>':'')+
   '<button class="visit">'+(local?'继续参观':'前往手工馆')+'</button>'+(stage?'<button class="reset">重玩手工馆</button>':'')
  if(stage)panel.querySelector('img').src=(stage===1?strip.material.map.image:stage===2?getBoard().material.map.image:art).toDataURL()
  panel.querySelector('.close').onclick=leave
  panel.querySelector('.mainStory').onclick=back
  panel.querySelector('.visit').onclick=()=>{
   leave()
   if(!local){const select=ui.querySelector('select');select.value='4';select.onchange()}
  }
  if(stage){
   const reset=panel.querySelector('.reset')
   reset.onclick=()=>{
    reset.textContent='确认只重置手工馆'
    reset.onclick=()=>{stage=end=0;order=initial.slice();save();leave();finish('回到纸恐龙身边，再玩一回吧。')}
   }
  }
 }
 function leave(text=''){
  mode=null;spin.rotation.y=hinge.rotation.z=hinge.rotation.x=0
  fill.color.setHex(0xffd398)
  strip.visible=paperStar.visible=false
  for(const pad of pads)pad.visible=false
  if(board)board.visible=false
  fill.intensity=0
  finish(text)
 }
 function accept(message,seconds=1.55){
  mode.after=seconds;mode.duration=seconds;cue.textContent=message;buttons.replaceChildren()
  stage++;save();tone(659);foley('leaf')
 }
 function start(){
  const [x,z,y,a,b,c,d]=closeups[stage],target=pos(x,z,y),view=new V(a,b,c).normalize()
  const dest=target.clone().addScaledVector(view,d)
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(dest,target,new V(0,1,0)))
  mode={k:stage,t:0,from:camera.position.clone(),rot:camera.quaternion.clone(),lens:camera.fov,target,view,dest,q,
   turn:0,aligned:false,count:0,pulse:0,cursor:0,selected:-1,hint:false,drag:null}
  fill.position.copy(target).addScaledVector(view,.2);fill.position.y+=.05
  chapter.hidden=false;chapter.textContent='再玩五分钟　·　'+['纸恐龙的背面','怪兽的暗号','撕开的相片','时间存钱罐'][stage]
  ui.classList.add('reading');buttons.replaceChildren();foley('leaf')
  if(stage===0){
    spin.rotation.y=displayTurn
   strip.visible=true;cue.textContent='左右拖动纸恐龙，看看没涂颜色的那一面。'
    // The toy settles with the newspaper facing the player.
  }else if(stage===1){
   cue.textContent='按暗号点盒身上的图案，敲四下。'
   for(const pad of pads)pad.visible=true
   button('看暗号',hint)
  }else if(stage===2){
   getBoard();paint()
   button('看拼对的部分',hint);button('重新打散',shuffle)
   if(order.every((p,i)=>p===i))solved()
  }else{
   cue.textContent='把星星拖到背上的投币口，或者留到下次。'
    button('留到下次',()=>choose(1))
  }
  if(!mode.after)button('先放下',()=>leave())
 }
 function turn(n){mode.turn+=n*Math.PI/4;foley('leaf')}
 function remember(){
  if(!mode.aligned){cue.textContent='再转一点，让报纸上的图案正对着我。';return}
  fx('fold');  accept('记下了。'+tune+'。这是我和怪兽盒的暗号。',2.2)
 }
 function hint(){
  const m=mode
  if(m.k===1){cue.textContent=tune;m.hint=true}
  if(m.k===2){m.hint=!m.hint;paint()}
 }
 function knock(n){
  const m=mode
  fx('cog',(n-1)*.55);m.pulse=.29;m.pad=n
  if(n!==notes[m.count]){
   m.count=0;m.hint=true;cue.textContent='咦，它摇头了。再从头来。　'+tune
   return
  }
  m.count++
  cue.textContent=(m.hint?tune+'　　':'')+notes.slice(0,m.count).map(i=>names[i]).join(' · ')+'　'+m.count+' / 4'
  if(m.count===4){
   getBoard();tiles.paint(order,-1,-1,false,false);board.material.map.needsUpdate=true
   accept('它还认得我！嘴里藏着撕碎的照片，带去桌上拼拼看。',2)
  }
 }
 function paint(){
  const m=mode
  tiles.paint(order,m.cursor,m.selected,m.hint,false);board.material.map.needsUpdate=true
  cue.textContent=(m.hint?'绿色边框表示位置正确。':'')+(m.selected<0?'拖动相片，或点两块交换位置。':'再选一块互换。点同一块放回。')
 }
 function shuffle(){
  do{
   for(let i=5;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  }while(order.every((n,i)=>n===i))
  mode.selected=-1;paint();save();foley('leaf')
 }
 function solved(){
  tiles.paint(order,-1,-1,false,true);board.material.map.needsUpdate=true
  fx('fold');accept('看，背上有个投币口。相片后面还粘着一颗纸星星。',3.5)
 }
 function pick(n){
  const m=mode
  m.cursor=n
  if(m.selected===-1)m.selected=n
  else{
   const i=m.selected;[order[i],order[n]]=[order[n],order[i]];m.selected=-1
   if(order.every((p,i)=>p===i)){solved();return}
   save()
  }
  foley('leaf');paint()
 }
 function choose(n){
  end=n
  fx(n?'fold':'cog');  accept(endings[n],2.6)
 }
 function key(e){
  const m=mode,k=e.code
  if(m.after)return true
  if(k==='Escape'){leave();return true}
  const delta=['ArrowLeft','KeyA'].includes(k)?-1:['ArrowRight','KeyD'].includes(k)?1:0
  const ok=k==='KeyE'||k==='Enter',n=Number(k.match(/^(?:Digit|Numpad)([123])$/)?.[1])-1
  if(m.k===0){if(delta)turn(delta);if(ok)remember()}
  if(m.k===1&&n>=0)knock(n)
  if(k==='KeyH')hint()
  if(m.k===2){
   if(delta||['ArrowDown','ArrowUp','KeyW','KeyS'].includes(k)){m.cursor=(m.cursor+(delta||3)+6)%6;paint()}
   if(ok)pick(m.cursor)
  }
  if(m.k===3&&n>=0&&n<2)choose(n)
  return true
 }
 function pointer(e){
  const m=mode
  if(m.after)return true
  const rect=e.target.getBoundingClientRect()
  function point(){
   ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera)
  }
  function hit(){
   point()
   const uv=ray.intersectObject(board)[0]?.uv
   return uv?Math.min(2,Math.floor(uv.x*3))+(uv.y<.5?3:0):-1
  }
  if(e.type==='pointerdown'){
   if(m.k===1){
    point()
    const hit=ray.intersectObjects(pads)[0]
    if(hit)knock(pads.indexOf(hit.object))
    return true
   }
   if(m.k===3){
    point()
    if(!paperStar.visible||!ray.intersectObject(paperStar,true).length)return true
   }
   e.target.setPointerCapture(e.pointerId)
   m.drag={x:e.clientX,start:m.turn,index:m.k===2?hit():-1,id:e.pointerId}
  }else if(m.drag?.id===e.pointerId){
   const d=m.drag
   if(e.type==='pointermove'){
    if(m.k===0)m.turn=d.start+(e.clientX-d.x)*Math.PI*2/Math.min(580,rect.width)
    else if(m.k===3){
     point()
     const plane=new T.Plane().setFromNormalAndCoplanarPoint(m.view,m.target.clone().addScaledVector(m.view,.103))
     d.at=ray.ray.intersectPlane(plane,new V())
    }else{
     const n=hit()
     if(n>=0&&n!==m.cursor){m.cursor=n;paint()}
    }
   }else{
    m.drag=null
    if(m.k===3&&d.at&&e.type==='pointerup'){
     const local=d.at.clone().sub(m.target).applyQuaternion(m.q.clone().invert())
     if(Math.hypot(local.x-.012,local.y-.002)<.019){m.drop=local;choose(0)}
     else cue.textContent='对准恐龙背上那条棕色的小缝再松手。'
    }
    if(e.type==='pointerup'&&m.k===2&&d.index>=0){
     const n=hit()
     if(n>=0){if(n!==d.index)m.selected=d.index;pick(n)}
    }
   }
  }
  return true
 }
 function cinema(dt){
  const m=mode
  m.t+=dt
  const t=T.MathUtils.smoothstep(m.t,.26,.72),u=m.after?1-m.after/m.duration:0
  const {k,dest,view,q,target}=m
  fill.intensity=.033*t
  const lens=2*Math.atan(Math.tan(26*Math.PI/180)*Math.max(1,1.28/camera.aspect))
  camera.fov=T.MathUtils.lerp(m.lens,T.MathUtils.radToDeg(lens),t)
  if(m.t>=.44){camera.position.copy(dest);camera.quaternion.copy(q)}
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  if(m.t<.44)gesture(dt,target,T.MathUtils.smoothstep(m.t,0,.38),.35*t)
  else avatar.visible=shadow.visible=false
  if(k===0){
   spin.rotation.y=T.MathUtils.damp(spin.rotation.y,m.turn+displayTurn,12,dt)
   const aligned=Math.cos(spin.rotation.y-displayTurn)<-.87
   if(!m.after&&aligned!==m.aligned){
     m.aligned=aligned
    cue.textContent=aligned?'旧报纸上画了四个图案。　'+tune:'转到纸恐龙没涂颜色的那一面。'
    if(aligned){tone(523);m.still=0}
   }
   if(aligned&&!m.drag&&!m.after){
    m.turn=Math.round((m.turn-Math.PI)/(2*Math.PI))*2*Math.PI+Math.PI
    if((m.still+=dt)>.85)remember()
   }
  }else if(k===1){
   m.pulse=Math.max(0,m.pulse-dt)
   pads.forEach((pad,i)=>pad.scale.setScalar(.033+(m.pad===i?.005*Math.sin(m.pulse/.29*Math.PI):0)))
   hinge.rotation.z=Math.sin(m.pulse/.29*Math.PI)*.17+T.MathUtils.smoothstep(u,0,.34)*.58
   hinge.rotation.x=!m.count?Math.sin(m.pulse/.29*Math.PI*2)*.07:0
  }else if(k===2){
   board.visible=m.t>=.44
   board.updateMatrixWorld()
  }else{
   paperStar.visible=t>.58;paperStar.quaternion.copy(q)
   const v=T.MathUtils.smoothstep(u,0,.62)
   const up=new V(0,1,0).applyQuaternion(q),right=new V(1,0,0).applyQuaternion(q)
   const x=m.drop?.x??-.032,y=m.drop?.y??.034
   paperStar.position.copy(target).addScaledVector(view,.103-.046*v)
    .addScaledVector(right,T.MathUtils.lerp(x,end?-.14:.016,v))
    .addScaledVector(up,T.MathUtils.lerp(y,end?-.08:.003,v)+(m.drop?0:.014*Math.sin(Math.PI*v)))
   if(m.drag?.at)paperStar.position.copy(m.drag.at)
   paperStar.scale.setScalar(.39*(1-v));paperStar.rotateZ(Math.sin(m.t*3)*.14+v*.6)
   spin.rotation.y=displayTurn
   if(m.after&&!end){
    spin.rotation.z=.065*Math.sin(Math.max(0,v-.68)*Math.PI/.32)
    const glow=T.MathUtils.smoothstep(u,.28,.64)
    fill.color.setHex(0xffb663);fill.intensity=.033+.042*glow
    if(u>.42&&!m.chimed){m.chimed=true;fx('chime')}
   }
  }
  if(m.after&&(m.after-=dt)<=0){
   spin.rotation.z=0
   leave([null,'怪兽盒在工作台旁边，红色的那只。','找到桌上的空位，把照片铺开。','把星星带回纸恐龙身边。',end?'星星先夹在这儿。下次从这里接着玩。':'门外又喊了一声。这回，我说「再玩五分钟」。'][stage])
  }
 }
 return {get objects(){
  if(stage===1)return [lid,world.getObjectByName('cardboard_box_3d_model001')]
  if(stage===2)return [world.getObjectByName('art_supplies_3d_model001'),world.getObjectByName('wooden_workbench_3d_model')]
  return [toy]
 },get busy(){return !!mode},get stage(){return stage},get done(){return stage===4},get deposited(){return !end},get station(){return stations[stage]},tag,journal,start,key,pointer,cinema}
}
