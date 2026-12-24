import * as T from 'three'
import {workshop} from './craft.js?v=craft22'
import {stationery,notes} from './postcard.js?v=blue20'

const saveKey='unfinished.museum.blue.1'
const stops=[
 // Room, player approach, interaction radius, physical exhibit, prompt
 [0,76,335,16,[76,335,.115],'爬上窗边展台，找画本','抽出试色纸'],
 [0,150,268,21,[150,261,.173],'到画架前比一比蓝色','对照帆船画'],
 [1,436,138,22,[437,110,.567],'沿左侧楼梯上楼，找木船','把试色纸叠在船前'],
 [2,648,282,20,[646,269,.215],'走到长桌前的黄铜牌旁','翻到明信片背面'],
 [3,724,540,21,[728,539,.186],'爬上行李箱旁的展台，找相册','翻开旅行相册']
]
const memories=[
 '为了考试，我把画收进了纸箱。试色纸竟然还夹在画本里。',
 '第三种蓝。调出它的那天，我把颜料蹭得两只袖口都是。',
 '画到一半，我去做了船模。那年我最喜欢的，其实是给船装帆的下午。',
 '我给那年夏天的自己留了一张明信片。',
 '实习排班出来，青海就没去成。相册里给湖面留的那一页，如今夹着我的画。'
]
const item=['','试色纸','第三种蓝','帆船明信片','未寄的明信片','']
const V=T.Vector3,clamp=T.MathUtils.clamp
export function story({ui,world,camera,avatar,shadow,rooms,passages,pos,sketch,tone,foley,star,paperStar,turn,clear,gesture,lead}){
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(saveKey))||{}}catch{}
 let step=Number.isInteger(saved.step)?clamp(saved.step,0,5):0
 let line=[0,1,2].includes(saved.line)?saved.line:0
 let bonus=!!saved.bonus,stored=true,room=0,near=false,focus=null,mode=null,entry=false
 let ttl=0,toast='',aim=null,choice=0,drag=null,restart=false,last=''
 const paper=stationery(sketch,star)
 const $=s=>ui.querySelector(s)
 ui.insertAdjacentHTML('beforeend',`
 <button class="thread" title="转向当前线索"><img alt=""><span><b></b><em></em><i></i></span></button>
 <button class="journal">随身本　J</button>
 <button class="bearing" aria-label="转向线索"><svg viewBox="0 0 32 38" fill="#ffe69c" stroke="#683914" stroke-width="1"><path d="M16 1Q18 14 29 16Q18 18 16 31Q14 18 3 16Q14 14 16 1Z"/><path d="M10 29L16 35L22 29" fill="none" stroke="#fff0bc" stroke-width="2"/></svg></button>
 <div class="chapter" hidden></div>
 <div class="cue"><p aria-live="polite"></p><div></div></div>
 <div class="booklet" hidden><section role="dialog" aria-label="随身本"></section></div>`)
 const pin=$('.bearing'),tag=$('.thread'),book=$('.booklet'),cue=$('.cue p'),buttons=$('.cue div'),chapter=$('.chapter')
 const craft=workshop({ui,world,camera,avatar,shadow,pos,tone,foley,gesture,paperStar,button,cue,buttons,chapter,
  finish(message){
   if(craft.stage&&!bonus){bonus=true;save()}
   close();say(message,6)
  }})
 const headingToCraft=()=>room===4||step===5&&!craft.done
 const group=new T.Group();world.add(group)
 const face=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false})
 const card=new T.Mesh(new T.PlaneGeometry(1,476/840),face)
 const backing=new T.Mesh(new T.BoxGeometry(1.008,.575,.008),new T.MeshStandardMaterial({color:0xbb885c}))
 backing.position.z=-.0045;card.add(backing);group.add(card)
 const trace=new T.Mesh(new T.PlaneGeometry(1,.56),new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false}))
 trace.renderOrder=90;trace.visible=false;group.add(trace)
 const blank=paper.front(0)
 function texture(m,c){
  if(m.map)m.map.dispose()
  m.map=new T.CanvasTexture(c);m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=4;m.needsUpdate=true
 }
 function place(x,z,h,width,yaw=0,slope=0){
  card.position.copy(pos(x,z,h));card.scale.setScalar(width);card.rotation.set(-slope,yaw,0,'YXZ')
 }
 function resting(){
  trace.visible=false;card.visible=false
  if(room===0){
   card.visible=true
   if(!step){place(76,335,.109,.054,-1.47,Math.PI/2);texture(face,blank)}
   else{place(150.9,257.7,.138,.119,-.40,.29);texture(face,sketch)}
  }
  if(room===3&&step===5){card.visible=true;place(736,531,.181,.093,-1.96,Math.PI/2);texture(face,paper.back(line,true))}
 }
 function save(){
  try{localStorage.setItem(saveKey,JSON.stringify({step,line,bonus}))}catch{stored=false}
 }
 function say(text,duration=5){toast=text;ttl=duration}
 function refresh(){
  const stop=stops[step],done=!stop
  $('.thread b').textContent=done?'第三种蓝　·　已收藏':'第三种蓝　 '+(step+1)+' / 5　'+rooms[stop[0]][0]
  $('.thread em').textContent=done?'翻看那张未寄出的明信片':room===stop[0]?stop[5]:'前往'+rooms[stop[0]][0]+'，'+stop[5]
  $('.thread i').textContent=done?(bonus?'自由参观　·　手工馆回忆已收录':'自由参观　·　另有手工馆回忆'):(item[step]?'带着'+item[step]+'　·　':'')+'点击转向线索'
  const img=$('.thread img')
  img.hidden=step===0
  if(step)img.src=(step>=4?paper.back(line,done):step===3?paper.front(3):blank).toDataURL()
  if(headingToCraft())craft.tag(tag,room!==4)
  resting();near=false;focus=null;last='';buttons.replaceChildren()
 }
 function enter(i){
  room=i;ttl=0;refresh()
  if(i===4&&!craft.stage)say('以前每次放学，我都要在这里多玩五分钟。那只纸恐龙还在吗？',6)
  if(!entry&&!step&&i===0)say('画本里还夹着一张试色纸。记得那天，我调了四种蓝。',6)
  entry=true
 }
 function journal(show=true,side=room===4){
  clear();restart=false;book.hidden=!show
  if(!show)return
  const preview=step>=4?paper.back(line,step===5):step>=3?paper.front(3):step===1?blank:sketch
  const panel=$('.booklet section')
  panel.scrollTop=0
  if(side){
   craft.journal(panel,()=>journal(false),()=>journal(true,false),room===4)
   return
  }
  panel.innerHTML='<button class="close" aria-label="合上随身本">×</button><h2>第三种蓝　·　'+step+' / 5</h2><img alt="随身本插页">'+
   (step?memories.slice(0,step).map((s,i)=>'<p>'+s+(i===3?(notes[line]?'「'+notes[line]+'」':'我把想说的话留成了空白。'):'')+'</p>').join(''):'<p>那年期末，海只涂了一半。那张画就这样进了未完成博物馆。</p>')+
   (bonus?'<p>手工馆　·　纸恐龙的肚子上，还看得见那张旧报纸的日期。</p>':'')+
   '<hr><p>'+(step<5?'下一站　'+rooms[stops[step][0]][0]+'　'+stops[step][5]:'第一章完　·　那半片没涂的海，我想就这样留着。')+'</p>'+
   '<button class="resume">继续参观</button>'+(step?'<button class="again">重玩本章</button>':'')+
   (!stored?'<p>浏览器无法保存进度，关闭网页后会丢失本次记录。</p>':'')
  const img=panel.querySelector('img');img.src=preview.toDataURL()
  if(step>=4){
   let back=true
   img.onclick=()=>{back=!back;img.src=(back?preview:paper.front(3)).toDataURL()}
   img.style.cursor='pointer'
   img.insertAdjacentHTML('afterend','<button class="flip">翻面</button>');$('.flip').onclick=img.onclick
  }
  $('.close').onclick=$('.resume').onclick=()=>journal(false)
  const other=document.createElement('button')
  other.textContent='手工馆 · 再玩五分钟　'+craft.stage+' / 4'
  other.onclick=()=>journal(true,true);$('.close').after(other)
  if(step)$('.again').onclick=()=>{
   if(!restart){restart=true;$('.again').textContent='确认清除本章进度并重玩';return}
   step=line=0;save();journal(false);refresh();say('再去看看画室窗边的那本画本。')
  }
 }
 $('.journal').onclick=()=>journal()
 book.onclick=e=>{if(e.target===book)journal(false)}
 tag.onclick=()=>{if(headingToCraft()?craft.done:step===5)journal();else pointTo()}
 pin.onclick=()=>pointTo()
 function pointTo(){
  if(!aim)return
  turn(...aim)
  if(room===4&&craft.station&&lead(craft.station))return
  if(room!==(headingToCraft()?4:stops[step]?.[0]))say('沿着金色标记去下一道门，也可以从右上角选择展厅。')
 }
 function button(label,action,primary=false){
  const b=document.createElement('button');b.textContent=label
  if(primary)b.className='primary'
  b.onclick=()=>{b.blur();action()};buttons.append(b)
 }
 function close(){
  clear();ui.classList.remove('reading');chapter.hidden=true;mode=null;drag=null
  cue.textContent='';refresh()
 }
 function advance(){
  const old=step
  if(mode.kind===3)line=choice
  step++
  save();close()
  tone(523);foley('leaf')
  say([
   '纸背有一行铅笔字。去画架前，对照那幅没画完的海。',
   '找到了，第三种蓝。后来没再画海，我跑去做木船了。',
   '我把船描在试色纸上。翻过来，正好能写几句话。',
   notes[line]?'没有写地址。先把它夹进那本旅行相册吧。':'我想留白。旅行相册里，有一页也一直空着。',
   '青海湖，我还没去。那一页先放这张画。'
  ][old],6)
 }
 function drawTrace(){
  const c=document.createElement('canvas');c.width=1000;c.height=560
  const ctx=c.getContext('2d')
  function line(x,color,dash){
   ctx.save();ctx.translate(x,0)
   ctx.strokeStyle=color;ctx.lineWidth=4;ctx.lineJoin='round';ctx.setLineDash(dash)
   const p=new Path2D('M151 233 Q419 290 905 222 Q830 390 511 423 Q209 427 151 233 M594 247L597 91 575 91 572 248 M550 107 Q396 161 355 246L550 246Z M609 124L761 226 610 238Z M590 91L666 108 591 122Z')
   ctx.fillStyle=choice===0?'#ffebad26':'#ffedc90c';ctx.fill(p);ctx.stroke(p);ctx.restore()
  }
  line(0,'#fff4ca',[10,9]);line(choice*26,choice===0?'#ffd279':'#9edfea',[])
  texture(trace.material,c)
 }
 function adjust(delta){
  if(!mode||mode.done)return
  const k=mode.kind
  if(k===2){choice=clamp(choice+delta,-8,8);drawTrace()}
  else if(k===1){choice=(choice+delta+4)%4;texture(face,paper.front(1,choice))}
  else if(k===3){choice=(choice+delta+3)%3;texture(face,paper.back(choice))}
  else if(k===4&&!mode.flip){mode.flip=.001}
  else return
  foley('leaf');instructions()
 }
 function instructions(){
  const k=mode.kind
  cue.textContent=[
   '这张纸，竟然还夹在原来的地方。',
   '画的右上角，我用铅笔标出了最喜欢的蓝。',
   choice===0?'两根桅杆重合了。把这艘船描下来。':'左右挪动蓝色描线，让桅杆和虚线重合。',
   choice===2?'这一次，就留白吧。':'要给那年夏天的自己，留一句什么话？',
   '车次都查好了，实习排班一出，青海就没去成。'
  ][k]
 }
 function confirm(){
  if(!mode||mode.done||mode.flip)return
  const k=mode.kind
  if(k===1&&choice!==2){
   cue.textContent=['浅得像窗玻璃上的雾。再往右看看。','还差一点深蓝。铅笔箭头指的是下一格。','','这一格太暗了。试试左边那一格。'][choice]
   tone(220);return
  }
  if(k===2&&choice!==0){
   cue.textContent=choice<0?'蓝线还在左边，向右挪一点。':'蓝线偏右了，再往左一点。';tone(220);return
  }
  mode.done=true;mode.out=0;buttons.replaceChildren()
  if(k===4){texture(face,paper.back(line,true));foley('stamp')}
  if(k===2){cue.textContent='只描下轮廓。船身露出的木骨架，我很喜欢。'}
  if(k===1)cue.textContent='就是它。那天我连袖口都染蓝了。'
  if(k===3)cue.textContent=notes[choice]||'给以后的我，留一点空白。'
  if(k===4)cue.textContent='第一章　·　第三种蓝　　未寄出'
  tone(392)
 }
 function inspect(){
  if(!near||mode||!book.hidden)return
  const k=focus
  clear();ttl=0;choice=k===2?-5:0
  if(k===5){craft.start();return}
  mode={kind:k,t:0,from:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov}
  chapter.hidden=false;chapter.textContent=['画室　·　夹页','画室　·　第三种蓝','机械馆　·　帆影','信件馆　·　给自己','旅行馆　·　青海湖'][k]
  ui.classList.add('reading');buttons.replaceChildren();tone(330);foley('leaf')
  card.visible=k!==2
  if(k===1)texture(face,paper.front(1))
  if(k===2){trace.visible=true;drawTrace()}
  if(k===3){place(649,260,.248,.178,.21,1.23);texture(face,paper.back(0))}
  if(k===4){place(736,531,.253,.146,-1.96,1.24);texture(face,paper.front(3))}
  mode.base=card.position.clone();mode.width=card.scale.x
  instructions()
  if(k===0){confirm();return}
  if(k>0&&k<4)button('A　‹',()=>adjust(-1))
  if(k===4)button('翻面',()=>adjust(1))
  button(['','E　取色','E　描下船影','E　收好','E　夹进相册'][k],confirm,true)
  if(k>0&&k<4)button('›　D',()=>adjust(1))
  button('先放下',close)
 }
 function cinema(dt){
  if(craft.busy)return craft.cinema(dt)
  const m=mode,k=m.kind
  m.t+=dt
  const t=T.MathUtils.smoothstep(m.t,.28,.76)
  const out=m.done?T.MathUtils.smoothstep(m.out+=dt,0,k===0?1.75:k===4?1.85:1.12):0
  const above=card.quaternion
  const target=m.base.clone()
  const view=new V(0,0,1).applyQuaternion(above)
  const width=k===2?.49:m.width
  // Keep the lens on the interior side of the walls, even on portrait screens.
  // Changing focal length preserves the match between the mast and the tracing.
  const dist=width*.96
  const lens=2*Math.atan(Math.tan(26*Math.PI/180)*Math.max(1,1.28/camera.aspect))
  camera.fov=T.MathUtils.lerp(m.fov,T.MathUtils.radToDeg(lens),t)
  if(k===2){target.copy(pos(437,110,.55));view.set(-.42,.15,1).normalize()}
  if(k===0)view.set(.9,1,.1).normalize()
  const dest=target.clone().addScaledVector(view,dist)
  const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(dest,target,new V(0,1,0)))
  camera.position.lerpVectors(m.from,dest,t);camera.quaternion.slerpQuaternions(m.q,q,t)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  if(m.t<.46){
   const amount=T.MathUtils.smoothstep(m.t,0,.39)
   gesture(dt,target,amount,k===0||k===4?.6*amount:0)
  }else{avatar.visible=false;shadow.visible=false}
  if(k===2){
   trace.quaternion.copy(q);trace.scale.setScalar(width*.34)
   trace.position.copy(dest).addScaledVector(view,-dist*.34)
   trace.material.opacity=t*(1-out)
  }
  if(k===0){
   const u=T.MathUtils.smoothstep(m.out,1.2,1.75)
   card.position.copy(m.base).addScaledVector(view,.021*u);card.scale.setScalar(m.width*(1-u*.97))
  }
  if(k===4&&m.flip){
   const before=m.flip
   m.flip=Math.min(1,before+dt/.42)
   if(before<.5&&m.flip>=.5){choice=1-choice;texture(face,choice?paper.back(line):paper.front(3))}
   card.scale.x=m.width*Math.max(.008,Math.abs(Math.cos(Math.PI*m.flip)))
   card.position.y=.253+.028*Math.sin(m.flip*Math.PI)
   if(m.flip===1)m.flip=0
  }
  if(k===4&&m.done){
   card.position.y=.253-.072*out
   card.rotation.x=-1.24-.33*out;card.scale.setScalar(.146-.053*out)
  }
  if(m.done&&out===1)advance()
 }
 function key(e){
  if(craft.busy)return craft.key(e)
  if(!book.hidden){if(['Escape','KeyJ','KeyE'].includes(e.code))journal(false);return true}
  if(mode){
   if(e.code==='Escape'&&!mode.done)close()
   if(['ArrowLeft','KeyA'].includes(e.code))adjust(-1)
   if(['ArrowRight','KeyD'].includes(e.code))adjust(1)
   if(e.code==='KeyE'||e.code==='Enter')confirm()
   return true
  }
  if(e.code==='KeyJ'){journal();return true}
  if(e.code==='KeyE'&&near){inspect();return true}
  return false
 }
 function guide(dt,i,x,z,y,grounded,atDoor){
  ttl-=dt
  const side=room===4
  const goal=headingToCraft()?craft.station:stops[step]
  const station=goal
  const local=station&&room===station[0]
  let text='',mark=null
  near=false;focus=null
  if(local){
   const [,a,b,r,spot]=station
   const floor=side||step===0&&y>.078||step===1||step===2&&y>.34||step===3||step===4&&y>.126
   const d=Math.hypot(x-a,z-b)
   near=grounded&&floor&&d<=r&&!atDoor
   if(near)focus=side?5:step
   mark=spot
   if(!side&&!floor&&step===2){mark=z>251||x>310?[279,249,.132]:[279,165,.409];text='先沿左手边的石阶上楼，再向右走。'}
   else if(!floor&&d<36)text='靠近展台边，轻按空格翻上去。'
   else if(!near&&grounded&&d<r+10)text='再靠近一点。'
  }else if(goal){
   const [a,b]=passages[i].find(p=>p[2]===i+Math.sign(goal[0]-i))||passages[i][0]
   mark=[a,b,rooms[i][2]+.12]
  }
  aim=mark
  pin.hidden=!mark||near||atDoor
  if(!pin.hidden){
   const loc=pos(...mark),behind=loc.clone().sub(camera.position).dot(camera.getWorldDirection(new V()))<0
   const p=loc.project(camera)
   let u=p.x*.5+.5,v=.5-p.y*.5
   if(behind){u=u>.5?.05:.95;v=.5}
   const sx=clamp(u,.045,.955),sy=clamp(v-.045,.29,.73)
   pin.style.left=sx*100+'%';pin.style.top=sy*100+'%'
   pin.style.rotate=(behind||Math.abs(u-sx)>.02?u>.5?-90:90:0)+'deg'
  }
  const label=near?'E　'+station[6]:''
  if(last!==label){buttons.replaceChildren();if(label)button(label,inspect,true);last=label}
  const msg=atDoor||near?'':text|| (ttl>0?toast:'')
  if(cue.textContent!==msg)cue.textContent=msg
  return !!(label||msg)
 }
 return {enter,key,guide,cinema,get busy(){return !!mode||craft.busy},get paused(){return !book.hidden},
  pointer(e){
   if(craft.busy)return craft.pointer(e)
   if(!mode)return false
   if(e.type==='pointerdown'){drag=e.clientX;e.target.setPointerCapture(e.pointerId)}
   else if(e.type==='pointermove'&&drag!==null&&Math.abs(e.clientX-drag)>22){
    adjust(Math.sign(e.clientX-drag));drag=e.clientX
   }else if(e.type==='pointerup'||e.type==='pointercancel')drag=null
   return true
  }}
}
