import {stock} from './patina.js?v=45'
import * as T from 'three'
import {remember} from './keepsakes.js?v=44'
import {resident} from './residents.js?v=32'
import {exam} from './exam.js?v=39'
import {grip} from './grip.js?v=51'
const V=T.Vector3,{smoothstep:ease,clamp,lerp}=T.MathUtils
const up=new V(0,1,0)
const title='纸影戏　·　等风的猫'

// All props share the hall camera. Screen coordinates are used only for
// grabbing a prop, then each drag is measured in its own work plane.
function brush(world){
 const pen=new T.Group()
 function part(start,end,r,s,color){
  const o=new T.Mesh(new T.CylinderGeometry(s,r,end-start,10),new T.MeshStandardMaterial({color,roughness:.71}))
  o.position.y=(end+start)*.5;pen.add(o);return o
 }
 part(-.024,.0,.0011,.0017,0x663529)
 part(0,.055,.00165,.00195,0xab452d)
 part(.045,.047,.002,.002,0xffbd60)
 part(.055,.065,.002,.0025,0xe2b978)
 part(.065,.071,.0023,.0029,0x613728)
 const tip=part(.071,.081,.0029,.00018,0x302040)
 pen.name='长柄水彩笔';pen.visible=false;world.add(pen)
 return {pen,point(grip,hit,pigment){
  pen.visible=true;pen.position.copy(grip)
  const d=hit.clone().sub(grip)
  pen.scale.y=d.length()/.081
  pen.quaternion.setFromUnitVectors(up,d.normalize())
  tip.material.color.set(pigment)
 }}
}

function timetable(world,map){
 const g=new T.PlaneGeometry(.108,.077,28,16),v=g.attributes.position
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),y=v.getY(i)
  v.setZ(i,.0019*Math.sin(x*128)+.012*ease(x-y,.055,.095))
 }
 g.computeVertexNormals()
 const o=new T.Mesh(g,new T.MeshStandardMaterial({color:0xc9b498,map,side:T.DoubleSide,roughness:1}))
 o.name='那年的考试安排';o.visible=false;world.add(o)
 return o
}

export function rehearsal(args){
 const {props,ui,chapter,buttons,cue,button,leave,replay,world,pos,camera,avatar,shadow,
  paintPose,paperStar,schedule,data,save,reward,tone,foley}=args
 const {street,rig,show,lenses}=props
 const f=data.show38,s=data.progress
 const brushRig=brush(world),note=timetable(world,schedule)
 const quiz=exam(args,f,prompt,painted,tray)
 const hands=grip(world,camera,avatar)
 const effort=()=>4
 const meter=document.createElement('div')
 meter.className='bellows'
 meter.innerHTML='<b></b><i></i><span></span>'
 const paths={
  both:['两边都赶上了。三颗红勾，我把它们画成了星星。','我把卷子推到一边，趁墨没干，又算完了最后一题。','那晚，三颗星和三盏灯，一起亮了。','两件都做完了。可那只猫，还是想等一阵自己的风。'],
  art:['三盏灯都亮了。卷子没答完，放学后要留下来补考。','卷子还空着。可我舍不得让第一排一直等。','我把灯都点亮了，却在补考时错过了开场。','小废稿把第一排留给了我。原来我也能做一回观众。'],
  exam:['答卷全对。颜料干了，布景里只亮了一盏灯。','我放下画笔，把每一道题都验算了一遍。','那天带回家的是满分卷，屋檐还只有一根铅笔线。','小废稿说，一盏灯也照得见回家的路。'],
  late:['铃响了。试卷和布景都没赶完，街灯没亮。','一会儿看卷子，一会儿看画。铃声比我先到了。','两张纸都留了白。小废稿摸黑坐进第一排。','原来摸着黑，戏也可以开场。']
 }
 const memory=i=>paths[f.outcome]?.[i]
 const star=paperStar
 star.visible=false;star.rotation.set(0,0,0);star.scale.setScalar(55);rig.add(star)
 star.traverse(o=>{o.material=o.material.clone();o.material.emissive.setHex(0xd5882d);o.material.emissiveIntensity=.42})
 const hand=avatar.getObjectByName('Right_Hand')
 let guest
 function firstRow(){
  if(guest)return
  guest=resident(world,shadow,'scrap',.029)
  guest.move(rig.localToWorld(new V(-8.2,40.16,11.9)))
 }
  const clip=note.clone()
  const paper=document.createElement('canvas');paper.width=512;paper.height=366
  const pencil=paper.getContext('2d')
  stock(pencil,48)
  pencil.fillStyle='#503624';pencil.font='bold 55px KaiTi,serif';pencil.fillText('第七次试飞',52,97)
  pencil.strokeStyle='#866443';pencil.lineWidth=3
  for(let j=0;j<3;j++){
   pencil.beginPath();pencil.moveTo(46,132+j*78);pencil.lineTo(468,129+j*78);pencil.stroke()
  }
  pencil.font='bold 42px KaiTi,serif';pencil.fillText('松手之后，',52,197);pencil.fillText('它还能动几下？',52,277)
  const slip=new T.CanvasTexture(paper);slip.colorSpace=T.SRGBColorSpace
  note.material=note.material.clone();note.name='试飞记录'
 world.add(clip)
 clip.position.copy(pos(145,252,.181));clip.rotation.set(-.29,-.05,.08)
 clip.scale.set(.26,.12,.24);clip.visible=!!f.folded
 const opening='那晚，我请小废稿坐第一排。它是我唯一的观众。'

 const beam=new T.PointLight(0xffbe69,0,.24)
 world.add(beam)
 const ray=new T.Raycaster()
 function grab(e,o,pad=0){
  if(!o.visible)return false
  o.updateWorldMatrix(true,true)
  const h=props.hit(e,[o])
  if(h)return true
  if(!pad)return false
  const p=o.getWorldPosition(new V()).project(camera)
  const r=e.target.getBoundingClientRect()
  return Math.hypot((p.x+1)*r.width*.5-e.clientX+r.left,(1-p.y)*r.height*.5-e.clientY+r.top)<pad
 }
 function local(e){
  const r=e.target.getBoundingClientRect()
  const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  ray.setFromCamera({x:2*x-1,y:1-2*y},camera)
  const a=rig.worldToLocal(ray.ray.origin.clone())
  const b=rig.worldToLocal(ray.ray.at(1,new V())).sub(a)
  return a.addScaledVector(b,(3.85-a.z)/b.z)
 }
 function line(i){
  if(i===1)return f.air?'松开手，它自己又扇了两下。我把第七次试飞的日期写了上去。':f.unjammed?'纸条上写着「第七次」。这回我想听听它自己能响几下。':'六次试飞，六次都摔在地上。第七次，我连转轴里的纸都忘了抽。'
  if(!i&&f.round)return Date.now()>=f.round.due?'铃响了。回到画架，看看刚才留下的两张纸。':'试卷还摊在画架上，铃声可不会等我。'
  if(!i&&f.outcome&&!f.stage)return memory(0)+' 沿纸屋檐跳上左边的小剧场。'
  if(f.ending==='wait')return '小废稿把星星夹在这一幕。明天，猫还是从这块瓦片起跳。'
  if(f.ending==='across')return '那只猫过了街。屋顶右边还空着一块，正好留给下一场。'
  if(f.stage)return '小废稿把第一排留给了我。回到戏台，看看那天没演完的结尾。'
  if(f.paint)return '屋檐画好了。去左边揭开幕布，看看猫还在不在。'
  return f.slipped?'停笔的地方还在。再画一笔，把老街带回戏台。':'小废稿说，纸猫得趁晚风跳过两片屋顶。可我的老街还停在白天。'
 }
 function goal(i,fallback){
  if(!i&&f.round)return '回画架，看看随堂卷'
  if(i===0&&f.stage)return f.ending?'回到小剧场，重新排演':'回到小剧场，找回那一晚'
  if(i===1&&f.air)return '再试飞一次，听木翼的节奏'
  return fallback
 }
 function dialogue(i){
  if(i===1&&f.air)return [line(i),"可是它一次都没飞起来。","松手以后那两下，你也听见了吧？"]
  if(i===0&&f.ending)return [line(i),'以前我以为，停在这里就不能展出了。','你的手离开纸面时，故事还可以继续。']
  return i===1?['这架机器从没有飞离过桌面。','小时候，我把它的翅膀拆了一半。','你在找的也许正是它扇出来的风。']:
  ['你带来的那颗星，背面还有字。','“第一排，留给小废稿。”我答应给它演一出戏。',line(0)]
 }
 function prompt(text){if(cue.textContent!==text)cue.textContent=text}
 function begin(m){
  ui.classList.add('rehearsing')
  buttons.replaceChildren()
  note.material.map=m.k===2?slip:schedule
  button('先放下',()=>leave(m.k<2&&f.round?'铃声不会等人。回画架还能接着做。':'停在这里。回来还能继续。'))
  m.drag=null;m.time=0;m.shift=0;m.flow=0
  if(m.k<2)firstRow()
  if(m.k===0){
   m.tip=pos(145,260,.107);m.foot=pos(139,266,.03)
   m.mode='paint'
   if(f.round||f.blocked)quiz.begin(m)
   else{
    tray(m)
    prompt(f.outcome?'再落一笔，重试这 75 秒。原来的画会留下。':'给右边的铅笔稿添夜色。落笔后，75 秒内还能赶一场随堂测验。')
   }
  }
  if(m.k===1){
   const replay=f.stage
   m.mode=replay?'memory':'open'
   if(replay){
    chapter.textContent='记忆重现　·　周一的铃声'
    star.visible=false
    show.jump=show.rest=0
    data.curtains=[0,0]
    m.k=0;m.tip=pos(145,260,.107);m.foot=pos(139,266,.03)
    m.replay=street.rehearsal()
    prompt(opening)
   }
   else prompt('捏住幕布的内沿，分别向两边拉。')
  }else if(m.k===2){
   ui.append(meter)
   m.mode=f.unjammed?'pump':s[1]>=3?'jam':'sew'
   if(m.mode==='sew')prompt('从中间向右边的翼尖抹，把布展平。')
   else if(m.mode==='jam')prompt('纸卡在转轴上了。压低右边木翼，松开纸角。')
   else prompt('抓住木翼，上下扇出一阵风。')
  }
 }
 function tray(m){
  if(m.mode==='paint'&&!m.removeTools)m.removeTools=street.tools(ui,()=>{
   if(!street.made)m.distance=0
   if(f.round){
    f.round.start=Math.min(f.round.start,street.strokeCount)
    quiz.mark(m);save()
   }
  })
  if(m.mode!=='paint'&&m.removeTools){m.removeTools();m.removeTools=null}
 }
 function end(m){
  quiz.hide()
  hands(null)
  meter.remove()
  ui.classList.remove('rehearsing')
  m.removeTools?.()
  if(m.tip){street.end();show.dry()}
  brushRig.pen.visible=note.visible=false
  if(guest)guest.root.visible=false
  ui.style.removeProperty('--exposure');clip.visible=!!f.folded
  beam.intensity=0
  delete show.jump;delete show.rest
  if(f.stage)data.curtains=[1,1]
  restStar()
  save()
 }
 function restStar(){
  star.visible=!!f.ending
  star.position.set(f.ending==='across'?5:-5.3,f.ending==='across'?59.7:44,2.12)
  star.rotation.z=-.15
 }
 restStar()
 function paintPoseAt(m,dt,down){
  const goal=m.tip.clone()
  const speed=1-Math.exp(-dt*11)
  m.lift=down?0:lerp(m.lift??1,1,speed)
  goal.z+=m.lift*.02
  goal.y+=.002*Math.sin(m.t*3)*m.lift
  const x=clamp(goal.x-.047,pos(137,260,0).x,pos(155,260,0).x)
  const step=clamp(x-m.foot.x,-dt*.075,dt*.075)
  m.foot.x+=step
  const heading=Math.atan2(goal.x-m.foot.x,goal.z-m.foot.z)
  if(m.face!=null)m.face=heading+Math.atan2(Math.sin(m.face-heading),Math.cos(m.face-heading))
  m.face=lerp(m.face??heading,heading,speed)
  paintPose(dt,m.foot,m.face,goal,.09+.35*(1-ease(goal.y,.085,.158)),Math.abs(step)>.0007)
  const grip=hand.getWorldPosition(new V())
  brushRig.point(grip,goal,m.ink||street.pigment)
 }
 function deskPaper(m,u){
  const fold=clamp(-m.shift,0,1),drop=Math.max(m.shift,0)
  note.visible=true;note.scale.set(.94-.63*fold,.94-.8*fold,.94)
  note.rotation.set(-.12,-.08,-.16+.18*u+.06*fold)
  note.position.copy(pos(151-6*fold,264-12*fold,.141+.171*(1-u)-.113*drop+.04*fold))
  note.position.z+=.038*drop
 }
 function change(m,mode,text){
  m.mode=mode;m.time=0;m.drag=null;m.pressed=false
  if(text)prompt(text)
 }
 function painted(m){
  const q=f.round
  street.end()
  const math=q.solved.filter(Boolean).length,art=q.paint[0]+q.paint[1]
  f.outcome=art===100?(math===3?'both':'art'):(math===3?'exam':'late')
  f.results??={}
  f.results[f.outcome]={math,art,wrong:q.wrong,seconds:Math.max(0,Math.ceil((q.due-Date.now())/1000))}
  delete f.round
  f.folded=clip.visible=art<100
  f.paint=f.slipped=true;s[0]=2;f.blocked=false
  f.pigment=m.lastPaint||f.pigment||street.pigment
  if(f.stage)remember(data,'paint',{color:f.pigment,outcome:f.outcome})
  args.fx('bell')
  data.notes.marks[104]=3;data.notes.found[104]=true
  quiz.hide()
  chapter.textContent='数学 '+math+'/3　·　布景 '+art+'%'
  show.dry();tone(f.outcome==='both'?740:335);foley('leaf');save()
  change(m,'dry',memory(0));tray(m)
 }
 function paintDrag(m,e,y,first){
  if(first){m.prev=null;m.pressed=false}
  const drawn=street.paint(e,camera,p=>{
   if(m.prev)m.distance=(m.distance||0)+Math.min(.025,p.distanceTo(m.prev))
   m.prev=p.clone();m.tip.copy(p);m.pressed=true
   m.lastPaint=street.pigment;args.fx('brush')
  })
  if(drawn&&m.distance>.036&&street.made&&!f.round){
   street.end();m.prev=null;m.pressed=false;quiz.begin(m);args.fx('bell',-.4)
  }
 }
 function tugWing(m,x,y,first){
  if(first){
   if(x<-.12||x>.74||y<-.32||y>.23){m.drag=null;return}
   m.lastX=x;m.lastY=y
   return
  }
  const dx=x-m.lastX,dy=y-m.lastY
  m.lastX=x;m.lastY=y
  if(m.mode==='sew'){
   s[1]=clamp(s[1]+dx*7.3,0,3)
   f.linen=true
   if(s[1]>=2.94){
    s[1]=3;save()
    args.fx('jam');    change(m,'jam','转轴卡住了。按住右边木翼，往下压。');foley('leaf')
   }
  }else if(m.mode==='jam'){
   m.flap=clamp(m.flap-dy*2.2,-.33,.03)
   if(m.flap<-.245){
    f.loose=true;save()
    change(m,'pull','露出来了！捏住纸角，往上抽。');foley('click')
   }
  }else if(m.mode==='pump'){
   m.flap=clamp(m.flap-dy*2.6,-.36,.36)
   if(!m.direction&&Math.abs(m.flap)>.19)m.direction=Math.sign(m.flap)
   if(m.flap*m.direction<-.17){
    m.direction*=-1
    m.flow+=1;foley('leaf')
    m.firstFlap??=m.t;args.fx('cog',m.direction*.35)
    if(m.flow===1)prompt('转轴动了。再扇几下，让它自己转。')
    const needed=effort()
    if(m.flow===3)prompt('最后一下，然后松手。')
    if(m.flow>=needed){
     const interval=(m.t-m.firstFlap)/Math.max(1,m.flow-1)
     remember(data,'machine',{motion:interval<.38?'fast':interval<.86?'steady':'gentle',beats:m.flow})
     args.fx('wind')
     f.air=data.done[1]=true;reward();save();tone(420)
     change(m,'send','松手。听……它自己又扇了两下。')
    }
   }
  }
 }
 function stageDrag(m,e,first){
  const p=local(e)
  if(m.mode==='open'){
   const a=data.curtains
   if(first){
    if(Math.abs(p.x)>18||p.y<39||p.y>66){m.drag=null;return}
    m.side=+(p.x>0);m.anchor=p.x;m.orig=a[m.side]
   }
   const j=m.side
   a[j]=clamp(m.orig+(j?1:-1)*(p.x-m.anchor)/11,0,1)
   if(a[j]>.86)a[j]=1
   data.open=Math.min(...a)
   if(data.open===1){
    remember(data,'paint',{color:f.pigment||street.pigment,outcome:f.outcome||'old'})
    args.fx('fold')
    f.stage=true;save()
    change(m,'wind','它跑到屋檐边，停住了。');foley('leaf')
   }else if(a[j]===1)prompt(j?'还有左边的红幕布。':'再把右边的白幕拉开。')
  }else if(m.mode==='star'){
   if(first&&!grab(e,star,26)){m.drag=null;return}
   star.position.set(clamp(p.x,-12,12),clamp(p.y,41,62),3.85)
   if(p.y>56||p.y<45){
    const fly=p.y>56
    f.ending=fly?'across':'wait'
    data.done[0]=true;reward()
    m.from=star.position.clone()
    f.endings=[...new Set([...(f.endings||[]),f.ending])]
    save();tone(fly?550:320)
    change(m,'last',fly?'小废稿　快看，它跳起来了！':'我把星星夹在这一页。明天，就从这里演。')
   }
  }
 }
 function pointer(m,e){
  if(m.t<.59)return true
  const first=e.type==='pointerdown',r=e.target.getBoundingClientRect()
  const span=Math.min(r.height,r.width/1.55)
  const x=(e.clientX-r.left-r.width/2)/span,y=(e.clientY-r.top-r.height/2)/span
  if(m.k===0&&quiz.pointer(m,e,x,y))return true
  if(m.k===0&&m.mode==='paint'&&(m.drag===null||m.drag===e.pointerId))m.cursor=e.pointerType==='touch'&&/up|cancel/.test(e.type)?null:[x,-y]
  if(first){
   if(m.drag!==null)return true
   m.drag=e.pointerId;m.anchorY=y;m.startShift=m.shift
   e.target.setPointerCapture(e.pointerId)
  }
  if(m.drag!==e.pointerId)return true
  if(e.type==='pointerup'||e.type==='pointercancel'){
   m.drag=null
   if(m.mode==='paint'){
    street.end()
    quiz.mark(m)
    m.pressed=false
   }
   save();return true
  }
  if(m.mode==='pull'){
   if(first&&!grab(e,note,26)){m.drag=null;return true}
   m.shift=clamp(m.startShift-(y-m.anchorY)*5,0,1)
   if(m.shift>.78){
    m.shift=0;note.visible=false;foley('leaf')
    f.unjammed=true;m.direction=0
    change(m,'pump','上面写着“第七次试飞”。抓住木翼，来回扇几下。')
    save()
   }
  }else if(m.mode==='paint'){
   paintDrag(m,e,y,first)
  }else if(m.k===2)tugWing(m,x,y,first)
  else if(m.k===1)stageDrag(m,e,first)
  return true
 }
 function tick(m,dt){
  m.t+=dt;m.time+=dt
  const t=m.time
  note.visible=brushRig.pen.visible=avatar.visible=shadow.visible=false
  const dim=m.mode==='memory'?Math.max(1-ease(t,.08,.8),1-ease(Math.abs(t-4.9),0,.52)):
   m.mode==='send'?ease(t,4,4.4):m.mode==='wind'?ease(t,4.45,4.9):0
  ui.style.setProperty('--exposure',String(dim))
  if(m.mode==='memory'){
   const cut=t>=4.9
   m.k=cut?1:0
   m.t=cut?Math.max(.7,t-4.9):t
   if(cut){
    clip.visible=!!f.folded
    const amount=ease(t,5.1,6.85)
    data.curtains=[amount,amount]
    prompt(t<7.35?(memory(2)||'我说，考完就接着演。'):'后来搬家了。纸箱一合，它就等到了今天。')
    if(t>9.3){
     chapter.textContent=title+'　·　今夜'
     star.visible=true;star.position.set(.1,52,3.85)
     change(m,'star','拖起纸星星。举到夜空送它过街，或夹在台沿，明晚再演。')
    }
   }else{
    if(t<2.1&&m.replay)m.ink=m.replay(ease(t,.46,1.88),m.tip)
    else if(!m.replay)m.tip.copy(pos(149+Math.sin(t*3.5)*4,256,.132+.009*Math.cos(t*6)))
    if(t>=1.94){
     m.shift=f.folded?-ease(t,2.6,3.6):0;clip.visible=false;deskPaper(m,ease(t,1.94,2.48))
     prompt(memory(1)??(f.folded?'灯灭了。我折了个角，怕明天找不到停笔的地方。':'有人喊我去复习。我拿考试表盖住了没干的画。'))
    }
   }
  }
  if(m.mode==='dry'&&t>4.7)return leave(f.stage?'回左边的戏台，看看这一次的街灯。':'左手边的戏台上，猫还在等。')
  if(m.mode==='wind'){
   if(t>2.6)prompt('小废稿　“灯灭之前，我想再看一遍。”')
   if(t>4.9)return replay()
  }
  if(m.k===2){
   if(m.mode==='jam'&&f.loose)change(m,'pull','捏住卡在轴里的纸角，往上抽。')
   if(m.mode==='pull'||m.mode==='jam'){
    const u=m.mode==='pull'?1:clamp(-m.flap*3,0,.74)
    note.visible=true;note.scale.setScalar(.5+.5*u)
    note.position.copy(lenses[2].target).addScaledVector(lenses[2].dir,.065)
    note.position.x-=.023
    note.position.y+=.02+.048*u+.12*m.shift
    note.quaternion.copy(lenses[2].cam.quaternion);note.rotateZ(-.39+.3*m.shift)
   }
   if(m.mode==='send'){
    const rate=({fast:1.28,steady:1,gentle:.82})[data.choices.machine?.motion]||1
    const beat=Math.min(2,t*rate)
    m.flap=.31*Math.sin(beat*Math.PI*2)*(1-beat*.38)
    if(beat>=1&&!m.echo){m.echo=true;args.fx('cog',-.22)}
    if(beat>=2)prompt('第七次。没飞起来。松手以后，自己动了。')
    if(t>4.4)return leave('我在试飞本上写下了这两下。第八次那一栏，先空着。')
   }
  }
  if(m.mode==='star'&&m.drag===null){
   star.position.lerp(new V(0,52+.45*Math.sin(t*3),3.85),1-Math.exp(-dt*7))
   star.rotation.z=.14*Math.sin(t*2)
  }
  if(m.mode==='last'){
   const fly=f.ending==='across'
   const u=ease(t,0,1.3)
   star.position.lerpVectors(m.from,new V(fly?5:-5.3,fly?59.7:44,2.12),u)
   if(t>1.12&&!m.cheer){m.cheer=true;guest?.greet()}
   if(t>1.7&&!m.keepsake){
    m.keepsake=true
    const ending=f.ending
    args.capture(canvas=>{
     const out=document.createElement('canvas'),g=out.getContext('2d')
     out.width=480;out.height=340
     const h=Math.min(canvas.height,canvas.width/1.55),w=h*480/340
     g.drawImage(canvas,(canvas.width-w)/2,(canvas.height-h)/2,w,h,0,0,480,340)
     try{localStorage.setItem('unfinished.matinee.'+ending,out.toDataURL('image/jpeg',.85))}catch{}
    })
   }
   star.rotation.z=lerp(-.55,-.15,u)
   show.jump=fly?ease(t,.2,1.48):0
   show.rest=fly?0:ease(t,.5,1.8)
   if(t>2)prompt(memory(3)??(fly?'街还没画完。可小废稿跳起来的那一刻，我知道，戏已经演了。':'小废稿　“那我还坐第一排。你给我留着。”'))
   if(t>5.5)return leave(fly?'散场了。第一排那张小小的票，我还留着。':'《等风的猫》　未完待续。')
  }
  props.update(dt,m)
  if(m.mode==='test')m.cursor=null
  hands(m,dt,street.pigment)
  if(m.k===2){
   const stage=m.mode
   const v=stage==='sew'?s[1]/3:stage==='jam'?-m.flap/.245:stage==='pull'?m.shift/.78:stage==='pump'?m.flow/effort():1
   meter.style.setProperty('--turn',clamp(stage==='pump'?.5+m.flap*1.38:v,0,1)*144-72+'deg')
   meter.style.setProperty('--load',clamp(v,0,1)*100+'%')
   if(meter.dataset.step!==stage){
    meter.dataset.step=stage
    meter.firstChild.textContent=({sew:'张 布',jam:'压 轴',pull:'抽 纸',pump:'风 量',send:'满 风'})[stage]||'风 箱'
   }
  }
  if(m.k===0){
   if(m.mode==='memory')paintPoseAt(m,dt,t<2)
   quiz.tick(m,dt)
   if(m.mode==='memory'){
    const d=ease(t,0,4.9)
    camera.position.lerp(lenses[0].target,d*.22)
    camera.updateMatrixWorld()
   }
  }
  if(guest){
   const watch=rig.localToWorld(new V(0,50,0))
   guest.update(dt,m.mode==='last'&&t>1.5?camera.position:watch,m.k===1)
  }
  if(m.k===1&&star.visible){
   star.getWorldPosition(beam.position);beam.position.z+=.02;beam.intensity=.003
  }else beam.intensity=0
 }
 return {key:quiz.key,begin,tick,pointer,end,goal,line,dialogue}
}
