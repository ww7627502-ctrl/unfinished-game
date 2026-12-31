import * as T from 'three'
import {lens} from './exhibits.js?v=26'
import {places,names} from './keepsakes.js?v=43'
const V=T.Vector3,{clamp,smoothstep,lerp}=T.MathUtils
const hue={sea:'#3d8196',forest:'#557350',city:'#af5b33',home:'#936245'}
const endings=['终于完成了','明天再做吧','另一种答案','未完成博物馆']
const last=['小时候的我，大概会很喜欢它。','这次，我知道自己还会回来。','换个方向，原来还能搭出一条路。','馆长把钥匙放在那间小阁楼前。“以后，换你来保管。”']

export function tabletop({world,camera,pos,avatar,shadow,data,props,cue,chapter,button,buttons,fx,save,close}){
 const station=[4,691,514,14,[718,521,-.26],'到工作台，把四件信物拼回来','摊开画本']
 const book=world.getObjectByName('art_supplies_3d_model001')
 const root=new T.Group(),ray=new T.Raycaster(),light=new T.PointLight(0xffdc9c,0,.37)
 const state=data.final,choices=data.choices
 let eye,q,fov,t,drag,turn,roll,beat,stage,ending,anim,burst
 const sockets=[[-.355,.085],[-.122,.085],[.122,.085],[.355,.085]]
 const slots=[2,0,3,1],items=[],loose=[],wells=[]
 const paper=document.createElement('canvas');paper.width=1200;paper.height=600
 function plane(w,h,x,y,z,canvas,parent=root){
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,side:T.DoubleSide}))
  parent.add(o);o.position.set(x,y,z);return o
 }
 const page=plane(1,.5,0,0,0,paper)
 function solid(parent,g,color,x,y,z){
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.79}))
  mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 function box(parent,color,w,h,d,x,y,z){return solid(parent,new T.BoxGeometry(w,h,d),color,x,y,z)}
 function disk(parent,color,r,x,y,z){
  const o=solid(parent,new T.CylinderGeometry(r,r,.012,32),color,x,y,z)
  o.rotation.x=Math.PI/2;return o
 }
 const brass=0xc18745,red=0xa23b26,walnut=0x61351d,cream=0xffe6b6
 for(let i=0;i<4;i++){
  const g=new T.Group();items.push(g);root.add(g)
  wells.push(solid(root,new T.RingGeometry(.082,.085,48),brass,...sockets[i],.001))
  if(i===0){
   const drop=solid(g,new T.SphereGeometry(.054,24,18),brass,0,0,.022)
   drop.scale.set(.91,1.15,.52)
   disk(g,cream,.009,-.016,.023,.051)
  }else if(i===1){
   disk(g,walnut,.058,0,0,.014)
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    box(g,walnut,.021,.022,.014,.062*Math.cos(a),.062*Math.sin(a),.014).rotation.z=a
   }
   disk(g,brass,.043,0,0,.022);disk(g,walnut,.013,0,0,.03);disk(g,cream,.009,0,.036,.033)
  }else if(i===2){
   box(g,cream,.094,.118,.01,0,0,.01)
   box(g,red,.08,.098,.008,0,0,.02)
   for(let j=0;j<5;j++)box(g,cream,.008,.036,.005,0,.008,.029).rotation.z=j*Math.PI/5
   box(g,cream,.05,.005,.004,0,-.032,.03)
  }else{
   box(g,brass,.146,.082,.012,0,0,.01)
   box(g,cream,.137,.071,.006,0,0,.02)
   for(let j=0;j<4;j++)box(g,walnut,.003,.009,.003,.03,j*.016-.024,.025)
   for(const y of [-.02,0,.02])box(g,walnut,.064,.004,.003,-.019,y,.025)
  }
 }
 const starShape=new T.Shape()
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5,r=i%2?.028:.062
  starShape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
 }
 const star=solid(root,new T.ExtrudeGeometry(starShape,{depth:.014,bevelEnabled:false}),0xf7ac37,0,-.12,.032)
 const strip=new T.Group();root.add(strip)
 // Paper buildings unfold along the book crease in order of the four memories.
 const lanes=[]
 function leaf(parent,x,y,z,points,color){
  const shape=new T.Shape(points.map(([u,v])=>new T.Vector2(u,v)))
  shape.closePath()
  return solid(parent,new T.ExtrudeGeometry(shape,{depth:.004,bevelEnabled:false}),color,x,y,z)
 }
 for(let i=0;i<4;i++){
  const lane=new T.Group();lane.position.set(sockets[i][0],-.142,.005)
  strip.add(lane);lanes.push(lane)
 }
 const roofs=[]
 for(const [x,h] of [[-.061,.068],[.006,.101],[.071,.057]]){
  const lane=lanes[0]
  box(lane,cream,.059,h,.017,x,h/2,.012)
  roofs.push(leaf(lane,x,h,.024,[[-.041,0],[0,.036],[.041,0]],red))
  for(const side of [-1,1]){
   box(lane,walnut,.013,.022,.004,x+side*.013,h*.61,.024)
   box(lane,0xffbf54,.009,.016,.004,x+side*.013,h*.61,.027)
  }
 }
 const wings=[-1,1].map(sign=>{
  const g=new T.Group();lanes[1].add(g);g.position.set(0,.056,.035);g.scale.x=sign
  leaf(g,0,0,0,[[0,0],[.04,.046],[.106,.042],[.085,.009],[.048,.004]],cream)
  for(let i=0;i<3;i++)box(g,brass,.004,.037,.003,.038+i*.023,.024,.005).rotation.z=-.26
  return g
 })
 disk(lanes[1],walnut,.014,0,.055,.044)
 box(lanes[1],walnut,.009,.052,.01,0,.026,.025)
 const envelope=new T.Group();lanes[2].add(envelope)
 const letterPage=plane(.161,.101,0,0,.029,props.reverse,envelope)
 box(envelope,cream,.126,.077,.009,0,0,.015)
 leaf(envelope,0,0,.022,[[-.063,.038],[.063,.038],[0,-.008]],0xd9b67e)
 disk(envelope,red,.011,0,0,.027)
 for(const yy of [-.17,-.188])box(strip,walnut,.82,.004,.003,0,yy,.008)
 for(let i=0;i<26;i++)box(strip,brass,.007,.035,.003,-.4+i*.032, -.179,.006)
 const track=box(strip,brass,.49,.004,.005,-.228,-.018,.012)
 const border=box(strip,cream,.185,.119,.008,.35,-.076,.016)
 const train=new T.Group();strip.add(train)
 box(train,red,.085,.038,.032,0,0,.021)
 box(train,walnut,.028,.021,.033,.03,.021,.021)
 for(const x of [-.026,.026])disk(train,walnut,.012,x,-.02,.038)
 const sail=box(strip,cream,.047,.038,.009,.27,-.095,.02)
 sail.rotation.z=-.23
 const home=new T.Group();root.add(home)
 box(home,cream,.104,.077,.029,0,0,.03)
 for(const s of [-1,1])box(home,walnut,.082,.013,.032,s*.03,.055,.03).rotation.z=-s*.58
 box(home,red,.028,.043,.007,0,-.016,.048)
 home.position.set(0,-.106,0)
 const photo=plane(.158,.103,.35,-.076,.024,document.createElement('canvas'),strip)
 function draw(){
  const c=paper.getContext('2d'),color=hue[choices.travel.destination]
  c.fillStyle='#ebd6aa';c.fillRect(0,0,1200,600)
  c.strokeStyle='#a88756';c.lineWidth=2;c.strokeRect(15,15,1170,570)
  for(let y=30;y<590;y+=25){c.fillStyle='#83553516';c.fillRect(16,y,1168,1)}
  c.drawImage(props.street.sky,300,215,210,325,30,38,280,242)
  c.fillStyle='#533224';c.font='bold 34px KaiTi,serif';c.textAlign='center'
  names.forEach((n,i)=>c.fillText(n,600+sockets[i][0]*1200,59))
  c.strokeStyle=color;c.setLineDash([9,7]);c.beginPath();c.moveTo(45,319);c.lineTo(1155,319);c.stroke();c.setLineDash([])
  c.fillStyle=color
  if(stage==='build')c.fillText('未 完 成   /   第 一 排',600,567)
  else if(stage==='star'){
   c.fillText('留 白                         改 道',600,481)
   c.strokeStyle='#84372c';c.lineWidth=4;c.beginPath();c.arc(600,68,31,Math.PI,2*Math.PI);c.lineTo(631,112);c.lineTo(569,112);c.lineTo(569,68);c.stroke()
  }
  else if(stage==='done')c.fillText('《'+endings[ending]+'》',600,568)
  else if(stage==='crank')c.fillText('转 动 木 齿 轮',600,490)
  else c.fillText('小宇　·　'+places[choices.travel.destination]+' 站',600,566)
  page.material.map.needsUpdate=true
 }
 // Fit the tabletop to the existing workbook with four rays from its original lens.
 function fit(){
  const cam=lens(pos(722,523,-.26),new V(-1,1.55,-.4).normalize(),.215)
  book.updateWorldMatrix(true,true)
  const pts=[[201,167],[444,137],[188,263],[480,239]].map(([a,b])=>{
   ray.setFromCamera({x:a/320-1,y:1-b/190},cam)
   return ray.intersectObject(book,true)[0]?.point
  })
  if(pts.some(p=>!p))throw Error('未找到工作台的画本')
  const [a,b,c,d]=pts,x=b.clone().sub(a).normalize(),normal=x.clone().cross(a.clone().sub(c)).normalize()
  const y=normal.clone().cross(x)
  root.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,normal))
  root.scale.setScalar((a.distanceTo(b)+c.distanceTo(d))*.48)
  root.position.copy(a).add(b).add(c).add(d).multiplyScalar(.25).addScaledVector(normal,.0035)
  root.updateMatrixWorld(true)
  light.position.copy(root.localToWorld(new V(-.16,.14,.6)))
 }
 function hint(){
  if(state.assembled.length===4){stage='crank';cue.textContent='按住木齿轮，绕轴转一圈。'}
  else cue.textContent='拖动下排信物，对准上方的名字。松手放下。'
  chapter.textContent='手工馆　·　'+state.assembled.length+' / 4'
  draw()
 }
 function begin(){
  world.add(root,light);fit()
  eye=camera.position.clone();q=camera.quaternion.clone();fov=camera.fov
  t=turn=roll=anim=burst=0;beat=-1;stage='build';drag=null
  items[0].children[0].material.color.set(choices.paint.color)
  roofs.forEach(o=>o.material.color.set(choices.paint.color))
  photo.visible=border.visible=!!data.photo
  letterPage.visible=!!data.handwriting
  letterPage.material.map.needsUpdate=true
  items[3].children[1].material.color.set(hue[choices.travel.destination])
  const canvas=photo.material.map.image
  canvas.width=300;canvas.height=196
  const c=canvas.getContext('2d');c.fillStyle=hue[choices.travel.destination];c.fillRect(0,0,300,196)
  photo.material.map.needsUpdate=true
  if(data.photo){
   const img=new Image()
   img.onload=()=>{c.drawImage(img,4,4,292,188);photo.material.map.needsUpdate=true}
   img.src=data.photo
  }
  buttons.replaceChildren();button('先放下',()=>close());hint()
 }
 function stop(){root.removeFromParent();light.removeFromParent();light.intensity=0;drag=null}
 function finish(i){
  stage='done';ending=i;state.ending='《'+endings[i]+'》'
  if(!state.endings.includes(state.ending))state.endings.push(state.ending)
  save();fx('chime');chapter.textContent=state.ending;cue.textContent=last[i];draw()
  buttons.replaceChildren();button('回到馆里',()=>close(last[i]));button('再拼一次',()=>{state.assembled=[];save();begin()})
 }
 function pointer(e){
  if(t<.65||stage==='film'||stage==='done')return true
  const r=e.target.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
  const local=ray.ray.clone().applyMatrix4(root.matrixWorld.clone().invert())
  const p=local.at(-local.origin.z/local.direction.z,new V())
  const angle=Math.atan2(p.y-.085,p.x+.122)
  if(e.type==='pointerdown'&&!drag){
   const i=stage==='star'?4:stage==='crank'?1:items.findIndex(o=>!state.assembled.includes(items.indexOf(o))&&o.position.distanceTo(p)<.11)
   if(i<0||(i===4?star:items[i]).position.distanceTo(p)>.137)return true
   drag={id:e.pointerId,i,angle};e.target.setPointerCapture(e.pointerId)
  }
  if(!drag||drag.id!==e.pointerId)return true
  if(e.type==='pointercancel'){drag=null;return true}
  const release=e.type==='pointerup',i=drag.i
  if(stage==='crank'){
   const delta=angle-drag.angle
   turn+=Math.atan2(Math.sin(delta),Math.cos(delta));drag.angle=angle
   if(Math.abs(turn)>roll+.47){roll=Math.abs(turn);fx('cog',-.25)}
   if(Math.abs(turn)>5.65){stage='film';roll=0;drag=null;draw()}
  }else{
   drag.x=clamp(p.x,-.52,.52);drag.y=clamp(p.y,-.32,.32)
   if(release&&i===4){
    if(p.y>.19&&Math.abs(p.x)<.13)finish(3)
    else if(p.y>.005)finish(0)
    else if(p.x<-.12)finish(1)
    else if(p.x>.12)finish(2)
   }else if(release){
    if(Math.hypot(p.x-sockets[i][0],p.y-sockets[i][1])<.118){
     state.assembled.push(i);burst=.42;save();fx(['brush','cog','stamp','fold'][i],p.x);hint()
    }else cue.textContent='把'+names[i]+'放到写着它名字的圆圈里。'
   }
  }
  if(release)drag=null
  return true
 }
 function tick(dt){
  t+=dt;burst=Math.max(0,burst-dt)
  const u=smoothstep(t,0,.65)
  avatar.visible=shadow.visible=false
  const {paint,machine,letter,travel}=choices
  if(stage==='film'){
   roll+=dt
   const b=Math.floor(roll/2.9)
   if(b!==beat){
    beat=b
    if(b>=4){
     stage='star';draw();chapter.textContent='最后一格'
     cue.textContent='拖动纸星星。向上补完，向左留白，向右改道。两枚信物间还有一道门。'
    }else{
     const lines=[
      paint.outcome==='exam'?'我交了卷。小宇替我记住了那天的晚霞。':'那天的铃声响了。画纸上，颜色还没有干。',
      '木翼'+({fast:'急急',steady:'一下下',gentle:'慢慢'}[machine.motion])+'扇动。第一排有人在等风。',
      ({send:'回信上只有一句「我也是」。',keep:'盒子里的卡片还写着「'+letter.message+'」。',fly:'那句「'+letter.message+'」飞过了车站。'}[letter.action]),
      '我带着'+travel.luggage+'，'+(travel.departed?'坐上了去':'错过了去')+places[travel.destination]+'的车。'
     ]
     cue.textContent=lines[b];chapter.textContent='记忆重现　·　'+names[b]
     fx(['bell','wind','post','train'][b],sockets[b][0]);burst=.7
    }
   }
  }
  const running=['film','star','done'].includes(stage)
  if(running)anim+=dt*({fast:4,steady:2,gentle:.96}[machine.motion])
  light.intensity=.006*u+.009*burst;light.color.set(stage==='film'&&beat===3?hue[travel.destination]:0xffdc9c)
  items.forEach((o,i)=>{
   const fixed=state.assembled.includes(i),held=drag?.i===i&&stage==='build'
   const [x,y]=fixed?sockets[i]:[sockets[slots[i]][0],-.105]
   o.position.set(held?drag.x:x,held?drag.y:y,held?.043:.002)
   if(i===1)o.rotation.z=turn+anim
   if(i===2)o.rotation.z=running&&letter.action==='fly'?Math.sin(anim)*.4:0
   o.scale.setScalar(stage==='film'&&beat===i?1+.14*Math.sin(roll*5):1)
   wells[i].material.color.set(held?0xfff2ac:brass)
  })
  strip.visible=stage==='film'||stage==='done'
  const steps=stage==='done'?4:beat
  lanes.forEach((g,i)=>{
   const rise=smoothstep(roll-i*2.9,0,.65)
   g.visible=steps>=i
   g.scale.y=stage==='done'?1:Math.max(.001,rise)
   g.position.x=sockets[ending===2&&stage==='done'?2-i:i]?.[0]??0
  })
  wings.forEach((g,i)=>g.rotation.z=(i?1:-1)*(.28*Math.sin(anim*2.7)-.05))
  envelope.position.y=.056+(letter.action==='fly'?.025*Math.sin(anim):0)
  envelope.rotation.z=letter.action==='keep'?-.14:.18
  envelope.scale.setScalar(stage==='done'&&ending!==0?.74:1)
  train.visible=steps>=3
  track.visible=steps>=1
  photo.visible=border.visible=steps>=3&&!!data.photo
  train.position.set(travel.departed?-.36+anim*.095%.71:-.31,-.151,.024)
  sail.visible=steps>=3&&!!data.notes.sailRaised;sail.rotation.z=-.23+.12*Math.sin(anim)
  home.visible=stage==='done'&&ending===3
  home.position.set(.006,-.024,.052)
  home.scale.setScalar(.64)
  sail.position.set(.242,-.105,.04)
  star.visible=stage==='star'||stage==='done'&&ending!==3
  star.scale.setScalar(stage==='done'?.52:1)
  star.position.set(drag?.i===4?drag.x:stage==='done'?[0,-.418,.12][ending]||0:0,drag?.i===4?drag.y:stage==='done'&&ending===0?.15:stage==='done'?-.011:-.116,.074)
  const focus=root.localToWorld(new V(0,0,.015))
  const dst=root.localToWorld(new V(0,-.24,.73))
  camera.position.copy(dst);camera.up.set(0,1,0).applyQuaternion(root.quaternion);camera.lookAt(focus);camera.up.set(0,1,0)
  camera.position.lerp(eye,1-u);camera.quaternion.slerp(q,1-u)
  camera.fov=lerp(fov,2*Math.atan(Math.max(.54,.81/camera.aspect))*180/Math.PI,u)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 return {station,objects:[book],begin,tick,pointer,stop}
}
