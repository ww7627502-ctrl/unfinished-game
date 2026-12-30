import * as T from 'three'
import {workshop} from './craft.js?v=31'
import {fragments} from './fragments.js?v=38'
import {evening} from './evening.js?v=38'
import {conversation} from './dialogue.js?v=34'
import {visits,key as slot,read,pick} from './visits.js?v=41'
import {pieces} from './pieces.js?v=41'
import {rehearsal} from './rehearsal.js?v=42'
import {roofs} from './roofs.js?v=42'

// Main stories. The two positions describe the standing spot and the prop.
const stops=[
 [0,149,277,20,[151,254,.135],'在画架上，补几笔屋顶的夜色','拿起画笔'],
 [0,78,289,19,[76,267,.27],'走到左边的小剧场，拉开幕布','跳上戏台'],
 [1,343,162,27,[351,124,.49],'上左边的石阶，把布铺回木翼','试试木翼'],
 [2,608,280,19,[607,243,.252],'读长桌左边的生日卡','读生日卡'],
 [2,733,200,23,[748,179,.157],'找墙角的白色礼盒','给盒盖上色'],
 [3,694,544,24,[730,541,.185],'去展台上拿相机','拿起相机']
]
export function story(args){
 const {ui,world,camera,avatar,shadow,pos,turn,clear,gesture,lead,home,capture,tone,foley}=args
 const data={progress:[0,0,0,0],done:[],open:0,dots:[],photo:'',...read()}
 const notes=data.notes??={marks:{},found:{},spark:0,stress:0,calls:{},ends:[]}
 const s=data.progress
 const show=data.show38??={}
 if(!show.paint){s[0]=0;data.curtains=[0,0];data.open=0}
 if(!show.linen)s[1]=0
 let selected=null,nearby=null
 const {keeper}=args
 let inReach=false,chatting=false
 const words=[
  null,null,
  '每年我都替你把这张卡翻一面，免得那句生日快乐晒褪了色。',
  '实习那年，你退掉了车票。可你在地图上走过的路，我都留着。',
  '小时候你说要把五分钟存起来。我找了很久，才在纸恐龙背上找到那个小口。'
 ]
 let room=0,near=false,m=null,notice='',ttl=0,last='',goal=null,aim=null,menu=false,shot=false
 const $=q=>ui.querySelector(q)
 ui.insertAdjacentHTML('beforeend',`
 <button class="thread"><img alt=""><span><b></b><em></em><i>点击带路</i></span></button>
 <button class="journal">随身本</button>
 <button class="bearing" aria-label="带路"><svg viewBox="0 0 32 38" fill="#ffe69c" stroke="#683914"><path d="M16 1Q18 14 29 16Q18 18 16 31Q14 18 3 16Q14 14 16 1Z"/></svg></button>
 <div class="chapter" hidden></div><div class="photoFrame" hidden></div>
 <div class="cue"><p aria-live="polite"></p><div></div></div>
 <div class="booklet" hidden><section role="dialog" aria-label="随身本"></section></div>`)
 const tag=$('.thread'),book=$('.booklet'),chapter=$('.chapter'),pin=$('.bearing'),cue=$('.cue p'),buttons=$('.cue div')
 const after=fragments({...args,chapter,cue,buttons,button,notes,save,easel:c=>{props.street.pick(c);follow(104)},interruption:(...a)=>night.interruption(...a),finish:close})
 const props=pieces({...args,data})
 const craft=workshop({...args,button,cue,buttons,chapter,finish:msg=>{
  close(msg)
  if(craft.stage===1)pauseStory()
  if(craft.done)reward()
 }})
 const night=evening({...args,notes,save,book,craft,data,follow,say})
 const play=rehearsal({...args,data,props,chapter,cue,buttons,button,save,reward,
  leave:close,travel(i,project=false){
   close()
   if(room!==i)home(i,project)
   if(project)focus(1)
   else follow(null)
  }
 })
 const run=roofs({...args,sky:props.street.sky,chapter,cue,buttons,button,
  finish(){show.roofs=true;save();focus(1)},
  cancel(){close('小废稿把纸收好了。下次从第一片屋檐起跳。')}
 })
 function pauseStory(){
  notes.last=visits[room][1]
  const focus=room===4?null:props.objects[[0,2,3,5][room]]
  night.interruption(room,'main',notes.last,()=>{if(m)close()},focus)
 }
 function reward(){
  if((notes.completed??=[])[room])return
  notes.completed[room]=true;notes.spark++;save()
 }
 function follow(id){
  selected=after.exhibits.find(o=>o.room===room&&o.id===id)||null
  if(shot&&selected){s[3]=data.photo?2:0;save()}
  refresh()
  if(goal)guideMe()
 }
 function save(){
  try{localStorage.setItem(slot,JSON.stringify(data))}catch{say('当前浏览器无法保存，离开网页前请留意。')}
 }
 function say(msg){notice=msg;ttl=5}
 function button(label,fn,primary=false){
  const b=document.createElement('button');b.textContent=label;b.classList.toggle('primary',primary)
  b.onclick=()=>{b.blur();fn()};buttons.append(b);return b
 }
 const index=()=>[show.paint&&!show.round?1:0,2,s[2]?4:3,5][room]
 function refresh(){
  inReach=chatting=near=false;nearby=null;last='';buttons.replaceChildren();pin.hidden=true;aim=null
  goal=selected?.goal??(room===4?craft.station:stops[index()])
  shot=room===3&&s[3]===1;ui.classList.toggle('taking',shot)
  $('.photoFrame').hidden=!shot
  if(selected){
   $('.thread b').textContent=visits[room][0]+'　·　拾回记忆'
   $('.thread em').textContent=selected.goal[5]
   return
  }
  if(room===4){craft.tag(tag,false);return}
  const img=$('.thread img')
  img.hidden=false;img.src=room===3&&s[3]===2?data.photo:'./assets/visit'+room+'.jpg'
  $('.thread b').textContent=visits[room][0]+'　·　'+visits[room][1]
  $('.thread em').textContent=data.done[room]?'翻随身本，探索或收馆':shot?'拖动取景，拍下照片':room===3&&s[3]===2?'回到相册，放入照片':goal[5]
  $('.thread i').textContent=data.done[room]?'点击选展馆':shot?'点击拍照':'点击带路'
  if(room<2){
   $('.thread em').textContent=play.goal(room,goal[5])
   $('.thread i').textContent='点击带路'
  }
 }
 function enter(i){
  selected=null;room=i;ttl=0;cue.textContent='';refresh()
  if(i===4&&!craft.stage)say('放学后只剩五分钟。那只纸恐龙，我只涂了半边。')
  if(i===4?craft.done:data.done[i])say('随身本里还有别的旧物。也可以翻到今夜的尾声。')
  if((i===2||i===3)&&!data.done[i]&&!s[i])say(i===2?'礼物做好那天，我忘了把卡片放进去。':'实习提前了。旅行没去成，相册也就停在了这一页。')
  if(!notes.opened){notes.opened=true;save();say('纸箱里搁下的东西，都在这里。翻开右上角的随身本，挑一件接着做吧。')}
  if(i<2)say(play.line(i))
 }
 function choose(){
  if(m||craft.busy||after.busy||menu)return
  clear();book.hidden=true;menu=true;pick(home,()=>menu=false)
 }
 function journal(){
  if(chatting)refresh()
  clear();book.hidden=false
  const p=$('.booklet section');p.scrollTop=0
  const leave=()=>book.hidden=true
  if(room===4){craft.journal(p,leave,choose,true);night.addJournal(room);return}
  const [name,title,body,after]=visits[room]
  p.innerHTML='<button class="close">×</button><h2>'+name+'　·　'+title+'</h2><img alt=""><p></p><hr><button class="resume">继续逛</button><button class="pick">选展馆</button>'
  p.querySelector('img').src=room===3&&data.photo?data.photo:'./assets/visit'+room+'.jpg'
  p.querySelector('p').textContent=data.done[room]?after:body
  if(room<2)p.querySelector('p').textContent=play.line(room)
  if(!room&&(show.results||show.paint||show.round)){
   const names={art:'把灯点亮',exam:'满分的星期一',both:'星星和红勾',late:'两处留白'}
   for(const [id,item] of Object.entries(show.results||{})){
    const row=document.createElement('p')
    row.textContent=names[id]+'　·　数学 '+item.math+'/3　布景 '+item.art+'%'
    p.querySelector('hr').before(row)
   }
   const revisit=document.createElement('button')
   revisit.textContent=show.round?'回到试卷':'回画架，重过这 75 秒'
   revisit.onclick=()=>{leave();follow(104)}
   p.querySelector('hr').after(revisit)
  }
  $('.close').onclick=$('.resume').onclick=leave;$('.pick').onclick=choose
  night.addJournal(room)
 }
 function close(msg=''){
  if(m?.roofs)run.stop()
  else if(m?.k<=2)play.end(m)
  clear();m=null;ui.classList.remove('reading');chapter.hidden=true;cue.textContent=''
  selected=null;props.update(.05);refresh();if(msg)say(msg)
 }
 $('.journal').onclick=journal;book.onclick=e=>{if(e.target===book)book.hidden=true}
 function guideMe(){
  if(chatting)refresh()
  if(!goal)return journal()
  if(shot)return snap()
  turn(...goal[4])
  if(near)return inspect()
  if(!lead(goal,room===1&&goal[2]<190?.32:-2))say('这边走不过去。可以退一步，或从菜单回到入口。')
 }
 tag.onclick=()=>room>1&&!selected&&(room===4?craft.done:data.done[room])?journal():guideMe()
 pin.onclick=guideMe
 function snap(){
  if(!shot||m||!book.hidden)return
  capture(canvas=>{
   if(!shot||room!==3)return
   const c=document.createElement('canvas');c.width=550;c.height=380
   const g=c.getContext('2d');g.fillStyle='#fff2d1';g.fillRect(0,0,550,380)
   const w=Math.min(canvas.width*.74,canvas.height*.85),h=w/1.48
   g.drawImage(canvas,(canvas.width-w)/2,(canvas.height-h)/2,w,h,10,10,530,358)
   data.photo=c.toDataURL('image/jpeg',.9);s[3]=2;foley('click');save();refresh();say('拍到了。可以重拍，也可以夹进相册。')
   pauseStory()
  })
 }
 function inspectSide(item){
  if(!item||after.busy||m||craft.busy||menu||!book.hidden)return
  clear();ttl=0;notes.last=item.name;pin.hidden=true
  if(item.id===104)return focus(0)
  after.start(item)
 }
 function inspect(){
  if(!near||!goal||menu||m||craft.busy||!book.hidden)return
  if(selected)return inspectSide(selected)
  notes.last=visits[room][1]
  clear();ttl=0
  if(room===4){craft.start();return}
  if(index()===1&&!show.roofs)return climbStage()
  focus(index())
 }
 function climbStage(){
  clear();ttl=0;pin.hidden=true;chapter.hidden=false;ui.classList.add('reading')
  m={roofs:true};run.begin()
 }
 function focus(k){
  clear();ttl=0;pin.hidden=true
  m={k,t:0,eye:camera.position.clone(),rot:camera.quaternion.clone(),fov:camera.fov,flap:0,color:0}
  chapter.hidden=false;chapter.textContent=visits[room][0]+'　·　'+visits[room][1]
  ui.classList.add('reading');foley('leaf')
  if(k<3)play.begin(m)
  else controls()
 }
 function controls(){
  const k=m.k;buttons.replaceChildren()
  const ok=label=>button(label,act,true)
  if(k===3){cue.textContent='「盒子是我自己做的。盖子有点紧，打开轻一点。」';ok('带上生日卡')}
  if(k===4){
   cue.textContent=s[2]===3?'留给你的那一面，我终于涂上了颜色。':'选颜色，在盖子的星星里涂。'
   if(s[2]!==3){
    ;['姜黄','朱红','湖绿'].forEach((name,i)=>button(name,()=>{m.color=i;controls()},i===m.color))
    button('擦掉',()=>{data.dots=[];props.paint();save()})
    ok('放入生日卡')
   }else ok('再涂一次')
  }
  if(k===5){
   cue.textContent=['可以留一张今天的照片。拿起相机，自己找个角度。','','这张照片，要夹在右边吗？','今天也算去过一个地方了。'][s[3]]
   if(s[3]===2)button('重新取景',reshoot)
   ok(s[3]===2?'夹进相册':s[3]===3?'再拍一张':'拿起相机')
  }
  button('先放下',()=>close())
 }
 function reshoot(){s[3]=1;data.done[3]=false;save();close('边走边取景，拍下喜欢的角度。');turn(801,567,.43)}
 function done(){
  data.done[room]=true;reward();save();buttons.replaceChildren();m.end=1.9;cue.textContent=visits[room][3];tone(524)
 }
 function act(){
  if(!m||m.end)return
  foley('leaf')
  switch(m.k){
   case 3:s[2]=1;save();close('带上卡片，去找墙角的白色礼盒。');pauseStory();break
   case 4:
    if(s[2]===3){s[2]=1;data.done[2]=false;data.dots=[];props.paint();save();controls();return}
    if(!data.dots.length){cue.textContent='先给星星涂一点颜色。';return}
    s[2]=3;done();break
   case 5:if(s[3]!==2)reshoot();else{s[3]=3;done()};break
  }
 }
 function cinema(dt){
  if(m?.roofs)return run.tick(dt)
  if(after.busy)return after.cinema(dt)
  if(craft.busy)return craft.cinema(dt)
  if(m.k<3)return play.tick(m,dt)
  m.t+=dt
  if(m.t<.38)gesture(dt,props.lenses[m.k].target,T.MathUtils.smoothstep(m.t,0,.32),.28)
  else avatar.visible=shadow.visible=false
  props.update(dt,m)
  if(m.end!=null&&(m.end-=dt)<=0)close(visits[room][3])
 }
 function key(e){
  const k=e.code
  if(m?.roofs){run.key(e);return true}
  if(after.busy)return after.key(e)
  if(menu)return true
  if(craft.busy)return craft.key(e)
  if(!book.hidden){if(['Escape','KeyJ','KeyE'].includes(k))book.hidden=true;return true}
  if(m){
   if(m.k===0&&play.key(m,e))return true
   if(k==='Escape')close()
   else if(m.k<3||m.end)return true
   else if(k==='KeyE'||k==='Enter')act()
   return true
  }
  if(k==='KeyM'){choose();return true}
  if(k==='KeyJ'){journal();return true}
  if(k==='KeyG'){guideMe();return true}
  if(k==='KeyE'&&(shot||near)){shot?snap():inspect();return true}
  if(k==='KeyE'&&nearby){inspectSide(nearby);return true}
  if(k==='KeyE'&&inReach){greet();return true}
  return false
 }
 function greet(){
  if(!inReach||chatting)return
  clear();ttl=0;chatting=true;keeper.greet();foley('leaf')
  if(ui.querySelector('.view')?.textContent.includes('正面'))ui.querySelector('.view').click()
  const complete=room===4?craft.done:data.done[room]
  const memory={
   stay:['那天的声音又响了。这一次，你接住了线头。','我还以为，一停下来就得从头再做。','你看，手还记得刚才停在了哪儿。'],
   keep:['你留的那一处空白，我没有替你填。','以前我总把没做完的那一面藏起来。','今晚展出的，就是你决定停手的那一刻。'],
   pause:['我看见你折的那个小角了。','原来上次放下的东西，还能接着做。','顺着书签找吧。手里的那一步还在。']
  }[notes.calls['main'+room]]
  const replies=[
   null,null,
   ['现在才送，会不会太晚了？','翻开那张卡吧。写下今天的日期就好。'],
   ['可我一张照片也没带回来。','那就从这张地图出发，看看你最想在哪儿停下。'],
   ['我攒的那五分钟，还能用吗？','去问问那只纸恐龙。它一直替你存着呢。']
  ]
  const [line,reply,hint]=room<2?play.dialogue(room):complete?['你回来了。要把今天的故事收起来吗？','要是明天还有没做完的呢？','那就留到明天。馆里的灯，我替你关。']:
   memory||[words[room],...replies[room]]
  cue.textContent='';buttons.replaceChildren()
  const choices=[['翻随身本',journal],['今夜收馆',()=>{book.hidden=false;night.wrap(room)}],['再逛逛']]
  if(!complete||room<2)choices.unshift(['去看看',()=>follow(null)])
  conversation.show([['keeper',line],['hero',reply],['keeper',hint,()=>keeper.greet()]],choices,refresh)
 }
 function guide(dt,i,x,z,y,ground,door){
  ttl-=dt;props.update(dt)
  inReach=ground&&!door&&!shot&&keeper.root.visible&&pos(x,z,y).distanceTo(keeper.root.position)<.155
  if(chatting)return true
  near=false;pin.hidden=true
  if(goal&&!shot){
   const [,a,b,r,spot]=goal
   near=ground&&!door&&Math.hypot(x-a,z-b)<r&&(room!==1||b>=190||y>.32)
   aim=room===1&&b<190&&y<.32?[279,230,.21]:spot
   if(!near&&!door){
    const p=pos(...aim).project(camera),u=p.z>1?(p.x>0?.06:.94):p.x*.5+.5
    pin.hidden=false;pin.style.left=T.MathUtils.clamp(u,.045,.955)*100+'%'
    pin.style.top=T.MathUtils.clamp(p.z>1?.5:.44-p.y*.5,.28,.74)*100+'%'
   }
  }
  nearby=null
  let best=16
  const entry=args.rooms[room][5]
  const welcome=inReach&&!selected&&Math.hypot(x-entry[0],z-entry[1])<7
  if(ground&&!door&&!shot&&!near&&!welcome)for(const item of after.exhibits){
   if(item.room!==room||room===1&&item.z<190&&y<.32)continue
   const d=Math.hypot(x-item.x,z-item.z)
   if(d<best){nearby=item;best=d}
  }
  const label=shot?'拍照':near?(selected?selected.name:room===3&&s[3]>=2?'翻开相册':room===2&&s[2]===3?'查看礼物':goal===stops[1]&&show.roofs?'走近戏台':goal[6]):nearby?.name||(inReach?'和馆长说话':'')
  if(last!==label){
   buttons.replaceChildren();if(label)button(label,shot?snap:near?inspect:nearby?()=>inspectSide(nearby):greet,true)
   if(near&&!selected&&goal===stops[1]&&show.roofs)button('再跳一次',climbStage)
   if(shot)button('放回相机',()=>{s[3]=data.photo?3:0;data.done[3]=!!data.photo;save();refresh()})
   last=label
  }
  const text=!door&&ttl>0&&!shot?notice:''
  if(cue.textContent!==text)cue.textContent=text
  return !!(label||cue.textContent)
 }
 function pointer(e){
  if(!book.hidden||menu||night.thread.active)return true
  if(after.busy)return after.pointer(e)
  if(craft.busy)return craft.pointer(e)
  if(!m)return false
  if(m.roofs)return run.pointer(e)
  if(m.k<3)return play.pointer(m,e)
  if(m.t<.55||m.end)return true
  if(e.type==='pointerdown'){m.drag=e.pointerId;e.target.setPointerCapture(m.drag)}
  if(m.drag!==e.pointerId)return true
  if(e.type==='pointercancel'||e.type==='pointerup'){
   m.drag=null;m.flap=0;m.prev=null
   if(m.k===4)save()
   return true
  }
  const first=e.type==='pointerdown',k=m.k
  if(k===4&&s[2]!==3){m.prev=props.brush(e,m.color,m.prev);return true}
  if(first&&props.hit(e,props.objects[k]))act()
  return true
 }
 return {release(e){if(m?.roofs)run.key(e)},enter,choose,key,cinema,guide,pointer,thread:night.thread,get shooting(){return shot},get busy(){return !!m||craft.busy||after.busy},get paused(){return menu||!book.hidden},
  get conversation(){return chatting},
  touchExhibit(e){
   if(inReach&&keeper.hit(e,camera))return greet()
   if(chatting)return
   if(near&&!m&&!craft.busy&&props.hit(e,selected?.objects??(room===4?craft.objects:props.objects[index()])))return inspect()
   if(shot)return
   const items=after.exhibits.filter(o=>o.room===room)
   const hit=props.hit(e,items.flatMap(o=>o.objects))
   if(!hit)return
   const item=items.find(o=>o.objects.some(obj=>obj===hit.object||obj.getObjectById(hit.object.id)))
   if(item)nearby===item?inspectSide(item):follow(item.id)
  }}
}
