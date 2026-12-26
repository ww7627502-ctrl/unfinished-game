import {memory} from './memory.js?v=memory25'
import {exhibits} from './exhibits.js?v=25'
import * as T from 'three'
import {workshop} from './craft.js?v=memory25'
import {stationery,notes} from './postcard.js?v=memory25'

const saveKey='unfinished.museum.blue.1'
const stops=[
 // Room, player approach, interaction radius, physical exhibit, prompt
 [0,76,335,16,[76,335,.115],'爬上窗边展台，找画本','对照两页水彩'],
 [0,108,274,19,[100,258,.139],'到木桌前，找水彩盒','从颜料盒取色'],
 [1,436,138,22,[437,110,.567],'沿左侧楼梯上楼，找木船','沿着木船描边'],
 [2,648,282,20,[646,269,.215],'到长桌上的绿皮本旁','在右页留字'],
 [3,724,540,21,[728,539,.186],'爬上行李箱旁的展台，找相册','翻开旅行相册']
]
const memories=[
 '为了考试，我把画收进了纸箱。画本里留下了两次试色。',
 '第三种蓝。调出它的那天，我把颜料蹭得两只袖口都是。',
 '画到一半，我去做了船模。那年我最喜欢的，其实是给船装帆的下午。',
 '我给那年夏天的自己留了一张明信片。',
 '实习排班出来，青海就没去成。相册里给湖面留的那一页，如今夹着我的画。'
]
const item=['','试色纸','第三种蓝','帆船明信片','未寄的明信片','']
const V=T.Vector3,clamp=T.MathUtils.clamp
export function story({ui,world,camera,avatar,shadow,rooms,passages,pos,sketch,tone,foley,star,paperStar,home,turn,clear,gesture,lead}){
 let saved={}
 try{saved=JSON.parse(localStorage.getItem(saveKey))||{}}catch{}
 let step=Number.isInteger(saved.step)?clamp(saved.step,0,5):0
 let line=[0,1,2].includes(saved.line)?saved.line:0
 let bonus=!!saved.bonus,stored=true,room=0,near=false,focus=null,mode=null,entry=false
 let ttl=0,toast='',aim=null,choice=0,drag=null,restart=false,last=''
 const paper=stationery(sketch,star,()=>record.ink)
 const $=s=>ui.querySelector(s)
 ui.insertAdjacentHTML('beforeend',`
 <button class="thread" title="转向当前线索"><img alt=""><span><b></b><em></em><i></i></span></button>
 <button class="journal">随身本　J</button>
 <button class="bearing" aria-label="转向线索"><svg viewBox="0 0 32 38" fill="#ffe69c" stroke="#683914" stroke-width="1"><path d="M16 1Q18 14 29 16Q18 18 16 31Q14 18 3 16Q14 14 16 1Z"/><path d="M10 29L16 35L22 29" fill="none" stroke="#fff0bc" stroke-width="2"/></svg></button>
 <div class="chapter" hidden></div>
 <div class="cue"><p aria-live="polite"></p><div></div></div>
 <div class="booklet" hidden><section role="dialog" aria-label="随身本"></section></div>`)
 const pin=$('.bearing'),tag=$('.thread'),book=$('.booklet'),cue=$('.cue p'),buttons=$('.cue div'),chapter=$('.chapter')
 const diary=memory({ui,sketch,saved,step,clear,home,save,tone,foley})
 const record=diary.data
 const craft=workshop({ui,world,camera,avatar,shadow,pos,tone,foley,gesture,paperStar,button,cue,buttons,chapter,
  finish(message){
   if(craft.stage)diary.discover("toy");if(craft.stage&&!bonus){bonus=true;save()}
   close();say(message,6)
  }})
 let returnToShip=false
 const revisit=()=>returnToShip&&room===1&&step>2&&record.ink<10
 const headingToCraft=()=>room===4
 const blank=paper.front(0)
 const props=exhibits({world,pos,camera,paper,notes})
 function resting(){props.reset(step===5,line,record.ink,record.events[4])}
 function save(){
  try{localStorage.setItem(saveKey,JSON.stringify({step,line,bonus,record}))}catch{stored=false}
 }
 function say(text,duration=5){toast=text;ttl=duration}
 function refresh(){
  const stop=stops[step],done=!stop
  $('.thread b').textContent=done?'第三种蓝　·　已收藏':'未竟之物　·　'+rooms[stop[0]][0]
  $('.thread em').textContent=done?'翻看那张未寄出的明信片':room===stop[0]?stop[5]:'前往'+rooms[stop[0]][0]+'，'+stop[5]
  $('.thread i').textContent=done?(bonus?'自由参观　·　手工馆回忆已收录':'自由参观　·　另有手工馆回忆'):(item[step]?'带着'+item[step]+'　·　':'')+'点击转向线索'
  const img=$('.thread img')
  img.hidden=step===0
  if(step)img.src=(step>=4?paper.back(line,done):step===3?paper.front(3):blank).toDataURL()
  if(step===2&&record.ink)$('.thread em').textContent='回到木船，接着描那条蓝线'
  if(revisit()){
   $('.thread b').textContent='船影　·　留在船上的笔迹'
   $('.thread em').textContent='想再添几笔吗？木船在楼上'
   $('.thread i').textContent='也可以保留原样，去'+(step===3?'信件馆':step===4?'旅行馆':'中央大厅')
  }
  if(headingToCraft())craft.tag(tag,room!==4)
  resting();near=false;focus=null;last='';buttons.replaceChildren()
 }
 function enter(i){
  returnToShip=i===1&&step>2;room=i;ttl=0;refresh();cue.textContent='';pin.hidden=true;aim=null
  if(i===4&&!craft.stage)say('以前每次放学，我都要在这里多玩五分钟。那只纸恐龙还在吗？',6)
  if(!entry&&!step&&i===0)say('我画了两次同一座拱门。记得那天，我一直在找一种蓝。',6)
  if(i===0)entry=true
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
  panel.innerHTML='<button class="close" aria-label="合上随身本">×</button><h2>未竟之物　·　第三种蓝</h2><p>'+diary.entry()+'</p><img alt="随身本插页">'+
   (step?memories.slice(0,step).map((s,i)=>'<p>'+s+(i===3?(notes[line]?'「'+notes[line]+'」':'我把想说的话留成了空白。'):'')+'</p>').join(''):'<p>那年期末，海只涂了一半。那张画就这样进了未完成博物馆。</p>')+
   (bonus?'<p>手工馆　·　纸恐龙的肚子上，还看得见那张旧报纸的日期。</p>':'')+
   '<hr><p>'+(step<5?'想接着画的话，去'+rooms[stops[step][0]][0]+'　'+stops[step][5]:'那半片没涂的海，我想就这样留着。')+'</p>'+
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
   step=line=0;diary.reset();save();journal(false);refresh();say('再去看看画室窗边的那本画本。')
  }
 }
 $('.journal').onclick=()=>journal()
 book.onclick=e=>{if(e.target===book)journal(false)}
 tag.onclick=()=>{if(revisit()){pointTo();return}if(headingToCraft()?craft.done:step===5)journal();else pointTo()}
 pin.onclick=()=>pointTo()
 function pointTo(){
  if(!aim)return
  turn(...aim)
  if(room===4&&craft.station&&lead(craft.station))return
  if(!revisit()&&room!==(headingToCraft()?4:stops[step]?.[0]))say('沿着金色标记去下一道门，也可以从右上角选择展厅。')
 }
 function button(label,action,primary=false){
  const b=document.createElement('button');b.textContent=label
  if(primary)b.className='primary'
  b.onclick=()=>{b.blur();action()};buttons.append(b)
 }
 function close(){
  if(mode?.kind===2)returnToShip=false
  clear();ui.classList.remove('reading');chapter.hidden=true;mode=null;drag=null
  cue.textContent='';refresh()
 }
 function advance(){
  if(mode.kind===2&&step>2){
   returnToShip=false;save();close();say('我又在船上留了一笔。明信片也跟着变了。');return
  }
  const old=step
  if(mode.kind===3)line=choice
  step++;diary.discover(old)
  save();close()
  tone(523);foley('leaf')
  say([
   '这片蓝，和阁楼里那片海好像。去木桌上找找当年的水彩盒。',
   '找到了，第三种蓝。后来没再画海，我跑去做木船了。',
   record.ink<10?'只有半截船影，也能寄出去。去信件馆，翻到背面看看。':'我把船描在试色纸上。翻过来，正好能写几句话。',
   notes[line]?'没有写地址。先把它夹进那本旅行相册吧。':'我想留白。旅行相册里，有一页也一直空着。',
   '青海湖，我还没去。那一页先放这张画。'
  ][old],6)
 }
 function instructions(){
  const k=mode.kind
  if(k===2&&$('.collect'))$('.collect').hidden=!choice||choice===10
  cue.textContent=[
   choice?'第二遍，我把拱门后的天涂得更蓝了。':'点画本另一页，找找我改过的地方。',
   '在水彩盒里，找出画天空用的那格湖蓝。',
   choice===10?'轮廓描好了。船还没有帆。':'沿船身向右拖动，或按 D 描一笔。随时可以停下。',
   notes[choice]||'最后一行，还是留白吧。',
   mode.moved?'把帆船画夹进右页。':'相机压住了相册。点它，挪出一块空位。'
  ][k]
 }
 function pauseForLife(k){
  return diary.interrupt(k,()=>{
   instructions()
   if(k===1)confirm()
  },msg=>{close();say(msg,6)})
 }
 function brush(n){
  choice=n;diary.write(choice);instructions()
  if(choice>=4)pauseForLife(2)
 }
 function adjust(delta){
  if(!mode||mode.done)return
  const k=mode.kind
  if(k===4){mode.moved=true;pauseForLife(4)}
  else if(k===2){brush(clamp(choice+delta*2,step>2?1:0,10));return}
  else choice=(choice+delta+[2,4,0,3][k])%[2,4,1,3][k]
  foley('leaf');instructions()
 }
 function confirm(keep=false){
  if(!mode||mode.done)return
  const k=mode.kind
  if(k===0&&!choice||k===4&&!mode.moved){adjust(1);return}
  if(k===1&&choice!==2){
   cue.textContent=['这一格太暖了。','这格像傍晚的天。再亮一点。','','这格偏绿了。'][choice];return
  }
  if(k===1&&pauseForLife(k))return
  if(k===2&&choice<10&&(!keep||!choice)){adjust(1);return}
  mode.done=true;mode.out=0;buttons.replaceChildren()
  cue.textContent=['两张画之间，藏着同一个下午。','就是它。那天我连袖口都染蓝了。',choice<10?'这半截蓝线，我想留着。':'这艘没装帆的船，先画进明信片。',notes[choice]||'给以后的我，留一点空白。','青海湖，我还没去。这一页先放我的画。'][k]
  foley('leaf')
 }
 function inspect(){
  if(!near||mode||!book.hidden)return
  const k=focus
  clear();ttl=0;choice=0
  if(k===5){craft.start();return}
  if(k===2)choice=record.ink
  if(k===1&&record.events[1])choice=2
  const moved=k===4&&!!record.events[4]
  mode={kind:k,t:0,line,moved,slide:moved?1:0}
  chapter.hidden=false;chapter.textContent=['画室　·　两次试色','画室　·　第三种蓝','机械馆　·　船影','信件馆　·　写给自己','旅行馆　·　青海湖'][k]
  ui.classList.add('reading');buttons.replaceChildren();foley('leaf')
  instructions()
  if(k<4)button('A　‹',()=>adjust(-1))
  button(['E　对照 / 记下','E　取色','E　描下船影','E　收好','E　挪开 / 夹入'][k],confirm,true)
  if(k<4)button('›　D',()=>adjust(1))
  if(k===2){
   button(step===2?'C　收下半张画':'C　收好这几笔',()=>confirm(true))
   buttons.lastChild.className='collect';instructions()
  }
  button(k===2?'先搁下':'先放下',close)
  if(record.events[k]==='waiting')pauseForLife(k)
 }
 function cinema(dt){
  if(craft.busy)return craft.cinema(dt)
  const m=mode,k=m.kind
  m.t+=dt
  if(m.t<.34){gesture(dt,props.scenes[k].target,T.MathUtils.smoothstep(m.t,0,.33),.28);return}
  avatar.visible=shadow.visible=false
  props.display(m,choice,m.t,dt)
  if(m.done&&(m.out+=dt)>1.25)advance()
 }
 function key(e){
  if(diary.paused){diary.key(e);return true}
  if(craft.busy)return craft.key(e)
  if(!book.hidden){if(['Escape','KeyJ','KeyE'].includes(e.code))journal(false);return true}
  if(mode){
   if(e.code==='Escape'&&!mode.done)close()
   if(['ArrowLeft','KeyA'].includes(e.code))adjust(-1)
   if(['ArrowRight','KeyD'].includes(e.code))adjust(1)
   if(e.code==='KeyC'&&mode.kind===2&&choice>0&&choice<10)confirm(true)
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
  const targetStep=revisit()?2:step
  const goal=headingToCraft()?craft.station:stops[targetStep]
  const station=goal
  const local=station&&room===station[0]
  let text='',mark=null
  near=false;focus=null
  if(local){
   const [,a,b,r,spot]=station
   const floor=side||targetStep===0&&y>.078||targetStep===1||targetStep===2&&y>.34||targetStep===3||targetStep===4&&y>.126
   const d=Math.hypot(x-a,z-b)
   near=grounded&&floor&&d<=r&&!atDoor
   if(near)focus=side?5:targetStep
   mark=spot
   if(!side&&!floor&&targetStep===2){mark=z>251||x>310?[279,249,.132]:[279,165,.409];text='先沿左手边的石阶上楼，再向右走。'}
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
  const msg=atDoor?'':ttl>0?toast:near?'':text
  if(cue.textContent!==msg)cue.textContent=msg
  return !!(label||msg)
 }
 return {enter,key,guide,cinema,stroke:props.stroke,caption:diary.caption,time:diary.time,nextRoom:()=>stops[step]?.[0]??(record.ink<10?1:3),get busy(){return !!mode||craft.busy},get paused(){return !book.hidden},
  touchExhibit(e){
   if(!near||mode||craft.busy||!book.hidden)return
   const rect=e.target.getBoundingClientRect(),ray=new T.Raycaster()
   ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},camera)
   const nodes=focus===5?craft.objects:focus===4?[props.scenes[4].model,props.photo]:[props.scenes[focus].model]
   if(ray.intersectObjects(nodes.filter(Boolean),true).length)inspect()
  },
  pointer(e){
   if(craft.busy)return craft.pointer(e)
   if(!mode)return false
   if(diary.paused||mode.done||mode.t<.34)return true
   if(e.type==='pointerdown'){drag=e.pointerId;e.target.setPointerCapture(drag)}
   else if(e.type==='pointercancel'||e.type==='pointerup'){drag=null;return true}
   if(e.pointerId!==drag||e.type!=='pointerdown'&&mode.kind!==2)return true
   const hit=props.pointer(e,mode)
   if(hit===null)return true
   if(mode.kind===2){
    if(hit>=choice&&hit<=choice+3){brush(hit)}
   }else if(mode.kind===1){
    if(hit<0){cue.textContent='往蓝色和绿色的颜料格里找一找。';return true}
    choice=hit;confirm()
   }else if(mode.kind===4&&mode.moved)confirm()
   else adjust(1)
   return true
  }}
}
