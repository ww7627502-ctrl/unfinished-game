import * as T from 'three'

// A side-on run through the real space between the paint table and the cabinets.
// Coordinates use the same survey units as museum movement.
export function roofs({world,sky,camera,pos,pose,foley,avatar,shadow,chapter,cue,button,buttons,finish,cancel}){
 const group=new T.Group(),keys=new Set()
 const {clamp,lerp,smoothstep}=T.MathUtils
 const stops=[[78,.03,0],[108,.075,0],[136,.119,5],[105,.16,7],[76,.197,0]]
 const paper=new T.MeshStandardMaterial({color:0xffe1a4,side:T.DoubleSide})
 const sheet=document.createElement('canvas');sheet.width=384;sheet.height=256
 const image=new T.CanvasTexture(sheet)
 image.colorSpace=T.SRGBColorSpace
 const painted=new T.MeshStandardMaterial({map:image})
 function print(){
  const c=sheet.getContext('2d')
  c.fillStyle='#f7deb0';c.fillRect(0,0,384,256)
  c.strokeStyle='#9d765659';c.lineWidth=2
  for(let y=26;y<250;y+=27){c.beginPath();c.moveTo(6,y);c.lineTo(378,y);c.stroke()}
  c.strokeStyle='#a2453d';c.strokeRect(14,12,356,232)
  c.drawImage(sky,300,205,218,350,0,0,384,256)
  image.needsUpdate=true
 }
 const ink=new T.MeshStandardMaterial({color:0x883721})
 const light=new T.MeshBasicMaterial({color:0xffdb79})
 const star=new T.Shape()
 for(let i=0;i<10;i++){
  const r=i%2?.006:.013,t=i*Math.PI/5
  star[i?'lineTo':'moveTo'](r*Math.sin(t),r*Math.cos(t))
 }
 const marker=new T.Mesh(new T.ExtrudeGeometry(star,{depth:.002,bevelEnabled:false}),light)
 group.add(marker)
 const decks=stops.map(([a,h],i)=>{
  const g=new T.Group()
  function plank(w,d,b,y,z,mat){
   const o=new T.Mesh(new T.BoxGeometry(w,d,b),mat)
   o.position.set(0,y,z);g.add(o)
   return o
  }
  plank(.095,.004,.065,-.002,0,paper)
  const page=new T.Mesh(new T.PlaneGeometry(.094,.064),painted)
  page.rotation.x=-Math.PI/2;page.position.y=.00016;g.add(page)
  plank(.096,.002,.066,-.005,0,ink)
  for(const sign of [-1,1]){
   const fold=plank(.048,.003,.064,-.011,0,paper)
   fold.position.x=.023*sign;fold.rotation.z=sign*.24
   const tape=plank(.012,.0005,.045,.0003,0,ink)
   tape.position.x=.035*sign
  }
  if(i)group.add(g)
  return g
 })
 const dots=Array.from({length:10},()=>{
  const o=new T.Mesh(new T.SphereGeometry(.002,6,5),light);group.add(o);return o
 })
 const eye=new T.Vector3(),rot=new T.Quaternion(),origin=new T.Vector3()
 let t,index,x,y,vx,vy,flying,drag,face,delay,fov,miss,arrive
 const track=280
 const span=(i,at)=>stops[i][0]+stops[i][2]*Math.sin(2.3*at+i)
 function begin(){
  t=index=delay=miss=arrive=0;x=78;y=.03;vx=vy=0;face=1
  flying=false;drag=null;keys.clear()
  eye.copy(camera.position);rot.copy(camera.quaternion);origin.copy(avatar.position);fov=camera.fov
  print();world.add(group);buttons.replaceChildren()
  button('先下来',cancel)
  cue.textContent='小废稿把画折成了屋檐。向星星拖动，松手跳。也可以左右移动，按空格跳。'
 }
 function stop(){group.removeFromParent();keys.clear();drag=null}
 function launch(speed){
  if(flying||t<.55||delay||arrive)return
  vx=speed;vy=.54;flying=true;foley('leaf')
 }
 function key(e){
  const k=e.code
  if(e.type==='keyup'){keys.delete(k);return}
  if(k==='Escape'){cancel();return}
  if(!flying&&['KeyA','ArrowLeft'].includes(k))face=-1
  if(!flying&&['KeyD','ArrowRight'].includes(k))face=1
  keys.add(k)
  if(k==='Space'&&!arrive&&!drag)launch((axis()||face)*65)
 }
 function axis(){return Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))}
 function pointer(e){
  if(flying||arrive||delay||t<.55)return true
  if(e.type==='pointerdown'&&!drag){
   e.target.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,x:e.clientX,v:0}
  }
  if(drag?.id!==e.pointerId)return true
  drag.v=clamp((e.clientX-drag.x)*390/Math.min(innerHeight,innerWidth*.7),-94,94)
  if(e.type==='pointercancel')drag=null
  if(e.type==='pointerup'){if(Math.abs(drag.v)>12)launch(drag.v);drag=null}
  return true
 }
 function tick(dt){
  t+=dt
  const start=smoothstep(t,0,.58),base=stops[index][1]
  const dir=axis(),walk=dir&&!flying&&start===1&&!delay&&!arrive
  const mid=span(index,t)
  if(arrive){
   arrive+=dt
   if(arrive>.72){stop();finish();return}
  }else if(delay){
   delay=Math.max(0,delay-dt)
   if(!delay){x=mid;y=base;flying=false;vy=vx=0}
  }else if(flying){
   if(dir)vx=T.MathUtils.damp(vx,dir*79,5,dt)
   const before=y,from=x
   x+=vx*dt;y+=vy*dt-dt*dt;vy-=2*dt
   const target=stops[index+1][1]
   const crossing=before>y?clamp((before-target)/(before-y),0,1):1
   const landing=lerp(from,x,crossing)
   if(before>=target&&y<=target&&Math.abs(landing-span(index+1,t-dt+dt*crossing))<=9.8){
    x=landing
    index++;y=target;flying=false;vx=vy=0;foley('land');miss=0
    cue.textContent=['','下一张被风吹动了，等它靠近。','转身向左跳，跟着纸星星折回来。','最后一跳，赶在开场前。','第一排，还空着。'][index]
    if(index===4)arrive=.001
   }else if(y<base-.012||Math.abs(x-mid)>54){
    miss++;delay=.22;cue.textContent=miss>1?'向星星的方向拖，虚线末端落在纸上就松手。':'纸折了一下。回到刚才的屋檐，再试一次。'
   }
  }else{
   x=mid+clamp(x-span(index,t-dt)+(walk?dir*dt*36:0),-8,8)
   if(!index&&t<.58)x=78
  }
  if(walk||vx)face=Math.sign(vx||dir)
  const target=Math.min(4,index+1)
  const pulse=.5+.5*Math.sin(t*4)
  decks.forEach((g,i)=>{
   g.visible=i>0&&i<=target&&i>=index
   g.position.copy(pos(span(i,t),track,stops[i][1]))
   g.scale.y=start||.001
   if(i===target&&!arrive)g.rotation.z=.018*Math.sin(3*t)
  })
  marker.visible=!arrive;marker.position.copy(decks[target].position);marker.position.y+=.026+.004*Math.sin(t*5)
  marker.rotation.y=Math.sin(t*4)*.68
  marker.scale.setScalar(.84+.14*pulse)
  dots.forEach((o,i)=>{
   o.visible=!!drag&&index<4&&!flying&&!arrive
   if(!o.visible)return
   const u=(.27+Math.sqrt(.27**2-(stops[index+1][1]-base)))*(i+1)/10
   o.position.copy(pos(x+drag.v*u,track,base+.54*u-u*u))
  })
  chapter.textContent='纸上的屋檐　·　'+index+' / 4'
  const foot=origin.clone().lerp(pos(x,track,Math.min(y,stops[index][1])),start)
  pose(dt,!!walk,foot,face*Math.PI/2,Math.max(0,y-foot.y),0,false,{run:true})
  avatar.visible=true;shadow.visible=!flying
  const focus=pos(105,track,.14)
  camera.position.copy(focus).add(new T.Vector3(0,.077,.204))
  camera.lookAt(focus)
  camera.position.lerp(eye,1-start);camera.quaternion.slerp(rot,1-start)
  camera.fov=lerp(fov,2*Math.atan(Math.max(.84,1.07/camera.aspect))*180/Math.PI,start)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 return {begin,stop,tick,key,pointer}
}
