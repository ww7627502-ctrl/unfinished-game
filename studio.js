import * as T from 'three'
import {workshop} from './craft.js?v=studio26'
import {visits,key as slot,read,pick} from './visits.js?v=studio26'
import {pieces} from './pieces.js?v=studio26'

// One independent activity per room. The two positions describe the standing spot and the prop.
const stops=[
 [0,149,277,20,[151,254,.135],'从画架上取一张街景','查看画架'],
 [0,78,289,19,[76,267,.27],'去左边的小剧场，挂上布景','试演小剧场'],
 [1,343,162,27,[347,124,.53],'上左边的石阶，找木翼','试试木翼'],
 [2,608,280,19,[607,243,.252],'读长桌左边的生日卡','读生日卡'],
 [2,733,200,23,[748,179,.157],'找墙角的白色礼盒','给盒盖上色'],
 [3,694,544,24,[730,541,.185],'去展台上拿相机','拿起相机']
]
export function story(args){
 const {ui,world,camera,avatar,shadow,pos,turn,clear,gesture,lead,home,capture,tone,foley}=args
 const data={progress:[0,0,0,0],done:[],open:0,dots:[],photo:'',...read()}
 const s=data.progress,props=pieces({...args,data})
 let room=0,near=false,m=null,notice='',ttl=0,last='',goal=null,aim=null,menu=false,shot=false
 const $=q=>ui.querySelector(q)
 ui.insertAdjacentHTML('beforeend',`
 <button class="thread"><img alt=""><span><b></b><em></em><i>点击带路　G</i></span></button>
 <button class="journal">随身本　J</button>
 <button class="bearing" aria-label="带路"><svg viewBox="0 0 32 38" fill="#ffe69c" stroke="#683914"><path d="M16 1Q18 14 29 16Q18 18 16 31Q14 18 3 16Q14 14 16 1Z"/></svg></button>
 <div class="chapter" hidden></div><div class="photoFrame" hidden></div>
 <div class="cue"><p aria-live="polite"></p><div></div></div>
 <div class="booklet" hidden><section role="dialog" aria-label="随身本"></section></div>`)
 const tag=$('.thread'),book=$('.booklet'),chapter=$('.chapter'),pin=$('.bearing'),cue=$('.cue p'),buttons=$('.cue div')
 const craft=workshop({...args,button,cue,buttons,chapter,finish:close})
 function save(){
  try{localStorage.setItem(slot,JSON.stringify(data))}catch{say('当前浏览器无法保存，离开网页前请留意。')}
 }
 function say(msg){notice=msg;ttl=5}
 function button(label,fn,primary=false){
  const b=document.createElement('button');b.textContent=label;b.classList.toggle('primary',primary)
  b.onclick=()=>{b.blur();fn()};buttons.append(b);return b
 }
 const index=()=>[s[0]?1:0,2,s[2]?4:3,5][room]
 function refresh(){
  near=false;last='';buttons.replaceChildren();pin.hidden=true;aim=null
  goal=room===4?craft.station:stops[index()]
  shot=room===3&&s[3]===1;ui.classList.toggle('taking',shot)
  $('.photoFrame').hidden=!shot
  if(room===4){craft.tag(tag,false);return}
  const img=$('.thread img')
  img.hidden=false;img.src=room===3&&s[3]===2?data.photo:'./assets/visit'+room+'.jpg'
  $('.thread b').textContent=visits[room][0]+'　·　'+visits[room][1]
  $('.thread em').textContent=data.done[room]?'已留在馆里　·　G 再玩':shot?'拖动取景，按 E 拍照':room===3&&s[3]===2?'回到相册，放入照片':goal[5]
  $('.thread i').textContent=data.done[room]?'点击选展馆　M':shot?'点击拍照':'点击带路　G'
 }
 function enter(i){
  room=i;ttl=0;cue.textContent='';refresh()
  if(!data.done[i]&&i!==4&&!s[i])say(['以前想把画里的街道做成一场纸戏。','一边糊好了，另一边还只剩骨架。','礼物做好那天，我忘了把卡片放进去。','旅行没去成，相册也就停在了这一页。'][i])
 }
 function choose(){
  if(m||craft.busy||menu)return
  clear();book.hidden=true;menu=true;pick(home,()=>menu=false)
 }
 function journal(){
  clear();book.hidden=false
  const p=$('.booklet section');p.scrollTop=0
  const leave=()=>book.hidden=true
  if(room===4){craft.journal(p,leave,choose,true);return}
  const [name,title,body,after]=visits[room]
  p.innerHTML='<button class="close">×</button><h2>'+name+'　·　'+title+'</h2><img alt=""><p></p><hr><button class="resume">继续逛</button><button class="pick">选展馆</button>'
  p.querySelector('img').src=room===3&&data.photo?data.photo:'./assets/visit'+room+'.jpg'
  p.querySelector('p').textContent=data.done[room]?after:body
  $('.close').onclick=$('.resume').onclick=leave;$('.pick').onclick=choose
 }
 function close(msg=''){
  clear();m=null;ui.classList.remove('reading');chapter.hidden=true;cue.textContent=''
  props.update(.05);refresh();if(msg)say(msg)
 }
 $('.journal').onclick=journal;book.onclick=e=>{if(e.target===book)book.hidden=true}
 function guideMe(){
  if(!goal)return journal()
  if(shot)return snap()
  turn(...goal[4])
  if(near)return inspect()
  if(!lead(goal,room===1?.32:-2))say(room===1?'从左边石阶上去，靠近木翼。':'对准星标靠近展品，遇到高台轻按空格。')
 }
 tag.onclick=()=>data.done[room]?choose():guideMe()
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
  })
 }
 function inspect(){
  if(!near||!goal||menu||m||craft.busy||!book.hidden)return
  clear();ttl=0
  if(room===4){craft.start();return}
  m={k:index(),t:0,eye:camera.position.clone(),rot:camera.quaternion.clone(),fov:camera.fov,flap:0,color:0}
  chapter.hidden=false;chapter.textContent=visits[room][0]+'　·　'+visits[room][1]
  ui.classList.add('reading');foley('leaf');controls()
 }
 function controls(){
  const k=m.k;buttons.replaceChildren()
  const ok=label=>button('E　'+label,act,true)
  if(k===0){cue.textContent='这张老街的画，大小刚好能做一张布景。';ok('取下布景')}
  if(k===1){
   cue.textContent=s[0]===1?'把老街挂到两片幕布后面。':data.open>.91?'巷口亮起来了。原来这就是第一幕。':'向两边拖开幕布，或按 D。'
   if(s[0]===1)ok('挂上布景')
   else{button('A　合幕',()=>move(-1));ok(data.open>.91?'谢幕':'拉开');button('D　拉开',()=>move(1))}
  }
  if(k===2){
   cue.textContent=s[1]<3?'从靠近轴心的地方开始。点右边木翼，给空着的骨架铺布。':'上下拖动翅膀，或按 E 扇动。'
   if(s[1])button('拆下一块',()=>{s[1]--;data.done[1]=false;save();controls()})
   ok(s[1]<3?'铺下一块布':'扇动木翼')
  }
  if(k===3){cue.textContent='「盒子是我自己做的。盖子有点紧，打开轻一点。」';ok('带上生日卡')}
  if(k===4){
   cue.textContent=s[2]===3?'留给你的那一面，我终于涂上了颜色。':'选颜色，在盖子的星星里涂。也可以按空格填色。'
   if(s[2]!==3){
    ;['姜黄','朱红','湖绿'].forEach((name,i)=>button(name,()=>{m.color=i;controls()},i===m.color))
    button('填色',fill);button('擦掉',()=>{data.dots=[];props.paint();save()})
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
 function fill(){props.fill(m.color);save();foley('leaf')}
 function move(dir){
  data.open=T.MathUtils.clamp(data.open+.25*dir,0,1)
  data.done[0]=data.open>=.92
  save();controls()
 }
 function reshoot(){s[3]=1;data.done[3]=false;save();close('边走边取景，按 E 拍下喜欢的角度。');turn(801,567,.43)}
 function done(){
  data.done[room]=true;save();buttons.replaceChildren();m.end=1.9;cue.textContent=visits[room][3];tone(524)
 }
 function act(){
  if(!m||m.end)return
  foley('leaf')
  switch(m.k){
   case 0:s[0]=1;save();close('布景收好了。再按 G 去找那两片幕布。');break
   case 1:if(s[0]===1){s[0]=2;save();controls()}else if(data.open<.92)move(1);else close();break
   case 2:if(s[1]<3){s[1]++;save();controls()}else{m.test=0;done()};break
   case 3:s[2]=1;save();close('带上卡片，再按 G 去找墙角的白色礼盒。');break
   case 4:
    if(s[2]===3){s[2]=1;data.done[2]=false;data.dots=[];props.paint();save();controls();return}
    if(!data.dots.length){cue.textContent='先给星星涂一点颜色，或者按空格填色。';return}
    s[2]=3;done();break
   case 5:if(s[3]!==2)reshoot();else{s[3]=3;done()};break
  }
 }
 function cinema(dt){
  if(craft.busy)return craft.cinema(dt)
  m.t+=dt
  if(m.t<.38)gesture(dt,props.lenses[m.k].target,T.MathUtils.smoothstep(m.t,0,.32),.28)
  else avatar.visible=shadow.visible=false
  if(m.test!=null){m.test+=dt;m.flap=.32*Math.sin(10*m.test)*Math.min(1,m.end*3)}
  props.update(dt,m)
  if(m.end!=null&&(m.end-=dt)<=0)close(visits[room][3])
 }
 function key(e){
  const k=e.code
  if(menu)return true
  if(craft.busy)return craft.key(e)
  if(!book.hidden){if(['Escape','KeyJ','KeyE'].includes(k))book.hidden=true;return true}
  if(m){
   if(k==='Escape')close()
   else if(m.end)return true
   else if(k==='KeyE'||k==='Enter')act()
   else if(m.k===4&&s[2]!==3&&k==='Space')fill()
   else if(m.k===1&&s[0]===2&&['KeyA','KeyD','ArrowLeft','ArrowRight'].includes(k))move(['KeyA','ArrowLeft'].includes(k)?-1:1)
   return true
  }
  if(k==='KeyM'){choose();return true}
  if(k==='KeyJ'){journal();return true}
  if(k==='KeyG'){guideMe();return true}
  if(k==='KeyE'&&(shot||near)){shot?snap():inspect();return true}
  return false
 }
 function guide(dt,i,x,z,y,ground,door){
  ttl-=dt;props.update(dt)
  near=false;pin.hidden=true
  if(goal&&!shot){
   const [,a,b,r,spot]=goal
   near=ground&&!door&&Math.hypot(x-a,z-b)<r&&(room!==1||y>.32)
   aim=room===1&&y<.32?[279,230,.21]:spot
   if(!near&&!door){
    const p=pos(...aim).project(camera),u=p.z>1?(p.x>0?.06:.94):p.x*.5+.5
    pin.hidden=false;pin.style.left=T.MathUtils.clamp(u,.045,.955)*100+'%'
    pin.style.top=T.MathUtils.clamp(p.z>1?.5:.44-p.y*.5,.28,.74)*100+'%'
   }
  }
  const label=shot?'E　拍照':near?'E　'+(room===3&&s[3]>=2?'翻开相册':room===2&&s[2]===3?'查看礼物':goal[6]):''
  if(last!==label){
   buttons.replaceChildren();if(label)button(label,shot?snap:inspect,true)
   if(shot)button('放回相机',()=>{s[3]=data.photo?3:0;data.done[3]=!!data.photo;save();refresh()})
   last=label
  }
  const text=!door&&ttl>0&&!shot?notice:''
  if(cue.textContent!==text)cue.textContent=text
  return !!(label||cue.textContent)
 }
 function pointer(e){
  if(craft.busy)return craft.pointer(e)
  if(!m)return false
  if(m.t<.55||m.end)return true
  if(e.type==='pointerdown'){m.drag=e.pointerId;e.target.setPointerCapture(m.drag)}
  if(m.drag!==e.pointerId)return true
  if(e.type==='pointercancel'||e.type==='pointerup'){m.drag=null;m.flap=0;return true}
  const first=e.type==='pointerdown',k=m.k
  if(k===4&&s[2]!==3){if(props.brush(e,m.color))save();return true}
  if(k===1&&s[0]===2){
   const rect=e.target.getBoundingClientRect()
   data.open=T.MathUtils.clamp(Math.abs((e.clientX-rect.left)/rect.width-.5)*5.7,0,1);move(0);return true
  }
  if(k===2&&s[1]===3){
   const rect=e.target.getBoundingClientRect()
   m.flap=T.MathUtils.clamp((.47-(e.clientY-rect.top)/rect.height)*1.55,-.28,.38)
   if(Math.abs(m.flap)>.17){data.done[1]=true;save()}
   return true
  }
  if(first&&props.hit(e,props.objects[k]))act()
  return true
 }
 return {enter,key,cinema,guide,pointer,get shooting(){return shot},get busy(){return !!m||craft.busy},get paused(){return menu||!book.hidden},
  touchExhibit(e){
   if(near&&!m&&!craft.busy&&props.hit(e,room===4?craft.objects:props.objects[index()]))inspect()
  }}
}
