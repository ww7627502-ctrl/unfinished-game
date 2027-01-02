import {foldedCard,letterPaper} from './flight.js?v=51'
import {stock} from './patina.js?v=45'
import {places} from './keepsakes.js?v=44'
import * as T from 'three'
import {fitPage} from './exhibits.js?v=26'
import {paper} from './ink.js?v=39'
import {theatre} from './theatre.js?v=39'
const V=T.Vector3,clamp=T.MathUtils.clamp
export function pieces({world,pos,camera,data}){
 const model=name=>{
  const m=world.getObjectByName(name)
  if(!m)throw Error('找不到展品 '+name)
  m.updateWorldMatrix(true,true);return m
 }
 function pivot(m,p){
  const g=new T.Group();world.add(g);g.position.copy(p);g.attach(m);return g
 }
 function view(x,z,y,a,b,c,d){
  const target=pos(x,z,y),dir=new V(a,b,c).normalize()
  const cam=new T.PerspectiveCamera(52,660/390,.002,6)
  cam.position.copy(target).addScaledVector(dir,d);cam.lookAt(target);cam.updateMatrixWorld()
  return {cam,target,dir,d}
 }
 const lenses=[view(151,254,.135,.1,.4,1,.25),view(76,263,.261,.354,.085,1,.247),view(359,124,.458,.68,.25,1,.48),view(607,243,.246,.15,.56,1,.2),view(748,179,.115,-.2,1,.55,.22),view(732,540,.168,-1,1,-.4,.29)]
 const ray=new T.Raycaster()
 function sample(index,obj,x,y){
  ray.setFromCamera({x:x/330-1,y:1-y/195},lenses[index].cam)
  return ray.intersectObject(obj,true)[0]?.point
 }
 function hit(e,objects){
  const r=e.target.getBoundingClientRect()
  ray.setFromCamera({x:(e.clientX-r.left)*2/r.width-1,y:1-(e.clientY-r.top)*2/r.height},camera)
  return ray.intersectObjects(objects,true)[0]
 }
 const art=model('ancient_village_street_3d_model')
 const street=paper({objects:[art],id:'street',kind:'water',eye:lenses[0].cam,scale:1.1})
 // Keep the original projector for saved strokes, and a wider lens for the replay.
 const overShoulder=view(148,257,.102,-.26,.12,1,.247)
 lenses[0]=view(151,254,.135,.1,.4,1,.136)
 const red=model('red_curtain_3d_model'),cream=model('beige_curtain_3d_model')
 const frame=model('wooden_shelf_3d_model')
 const show=theatre(world,frame,red,cream,street,data)
 const left=model('mechanical_wing_3d_model'),right=model('mechanical_wing_3d_model001')
 const axle=pos(351,124,.488)
 const wings=[pivot(left,axle),pivot(right,axle)]
 const panels=[]
 const swatch=document.createElement('canvas')
 swatch.width=128;swatch.height=192
 const fabric=swatch.getContext('2d')
 const wash=fabric.createLinearGradient(0,0,128,0)
 for(const [x,c] of [[0,'#997f66'],[.15,'#d9c6ae'],[.53,'#f2e5d0'],[.9,'#d5bfa1'],[1,'#947961']])wash.addColorStop(x,c)
 fabric.fillStyle=wash;fabric.fillRect(0,0,128,192)
 for(let n=0;n<4200;n++){
  fabric.fillStyle=n%2?'#51361e1a':'#fff5de30'
  fabric.fillRect(n*71.17%128,n*n*3.12%192,1.8,2.2)
 }
 fabric.setLineDash([5,4]);fabric.strokeStyle='#6b472b99';fabric.lineWidth=1.6
 fabric.strokeRect(6,7,116,178)
 const linen=new T.CanvasTexture(swatch);linen.colorSpace=T.SRGBColorSpace
 const ribs=[[330,162,364,195],[351,154,396,197],[374,145,425,191],[397,138,452,182],[422,133,475,175],[443,131,498,170],[464,130,515,168],[484,133,528,166],[500,137,536,166]]
 function pickRib(x,y){
  for(let n=0;n<12;n++)for(const [i,j] of [[0,n],[0,-n],[-n,0],[n,0]]){
   const p=sample(2,right,x+i,y+j)
   if(p)return p.sub(axle)
  }
  return new V(x/330-1,1-y/195,.3).unproject(lenses[2].cam).sub(lenses[2].cam.position).normalize().multiplyScalar(.48).add(lenses[2].cam.position).sub(axle)
 }
 const knots=ribs.map(([x,y,u,v])=>[pickRib(x,y),pickRib(u,v)])
 for(let i=0;i<knots.length-1;i++){
  const g=new T.PlaneGeometry(1,1,10,10),{position:p,uv}=g.attributes
  for(let j=0;j<p.count;j++){
   const u=uv.getX(j),v=uv.getY(j)
   const at=n=>knots[n][1].clone().lerp(knots[n][0],v)
   const q=at(i).lerp(at(i+1),u)
   q.y+=.002*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)-.0055
   p.setXYZ(j,q.x,q.y,q.z)
  }
  g.computeVertexNormals()
  const m=new T.Mesh(g,new T.MeshStandardMaterial({map:linen,color:[0xe3c692,0xf0d5a6,0xb47053,0x7692a4,0xf4d6ac,0xeed4a5,0xe7c896,0xd8ac7b][i],side:T.DoubleSide,roughness:1}))
  wings[1].add(m);panels.push(m)
 }
 const card=model('生日快乐_3d模型'),lid=model('给小宇_3d模型'),box=model('cardboard_box_3d_model001')
 const gift=pivot(lid,pos(748,179,.115)),greeting=pivot(card,pos(607,240,.25235))
 // A writing surface on the reverse of Xiaoyu's card, in the card close-up.
 const reverse=document.createElement('canvas');reverse.width=864;reverse.height=540
 const pen=reverse.getContext('2d'),backMap=new T.CanvasTexture(reverse)
 backMap.colorSpace=T.SRGBColorSpace
 const {plane,fold}=foldedCard(world,backMap)
 const back=new T.Mesh(new T.BoxGeometry(.156,.0975,.001),new T.MeshBasicMaterial({map:backMap}))
 back.visible=false;world.add(back)
 function letterhead(){
  letterPaper(pen)
  backMap.needsUpdate=true
 }
 letterhead()
 if(data.handwriting){
  const old=new Image()
  old.onload=()=>{pen.drawImage(old,0,0);backMap.needsUpdate=true}
  old.src=data.handwriting
 }
 function write(e,m){
  back.updateWorldMatrix(true,false)
  const uv=hit(e,[back])?.uv
  if(!uv){m.prev=null;return}
  const x=uv.x*864,y=(1-uv.y)*540
  if(x>580&&y>440){m.prev=null;return 'turn'}
  const [a,b]=m.prev||[x-.1,y]
  pen.beginPath();pen.moveTo(a,b);pen.lineTo(x,y);pen.stroke();backMap.needsUpdate=true
  m.prev=[x,y]
  return 'ink'
 }
 const star=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,toneMapped:false,depthWrite:false}))
 const canvas=document.createElement('canvas');canvas.width=canvas.height=384
 const ctx=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace
 star.material.map=texture
 const corners=[[274,146],[434,146],[274,302],[434,302]].map(([x,y])=>[x*640/660,y*380/390])
 if(!fitPage(star,lid,lenses[4].cam,corners))throw Error('盒盖定位失败')
 world.add(star);gift.attach(star)
 const outline=new Path2D('M54 219L135 155 134 52 216 102 285 69 283 145 355 198 246 226 187 340 156 241Z')
 const ink=['#d5982c','#bb4e43','#3c8e80']
 function paint(){
  ctx.clearRect(0,0,384,384);ctx.save();ctx.clip(outline)
  for(const [x,y,i] of data.dots){
   ctx.fillStyle=ink[i];ctx.globalAlpha=.66;ctx.beginPath();ctx.arc(x,y,18,0,Math.PI*2);ctx.fill()
  }
  for(let i=0;i<1500;i++){
   ctx.fillStyle=i%2?'#fef1bc':'#80482c';ctx.globalAlpha=.2
   ctx.globalCompositeOperation='source-atop';ctx.fillRect(i*179.7%384,i*i*3.06%384,3,2)
  }
  ctx.restore();texture.needsUpdate=true
 }
 function brush(e,color,prev){
  const pt=hit(e,[star])
  if(!pt)return
  const x=Math.round(pt.uv.x*384),y=Math.round((1-pt.uv.y)*384)
  if(!ctx.isPointInPath(outline,x,y))return
  const [a,b]=prev||[x,y],n=Math.max(1,Math.ceil(Math.hypot(x-a,y-b)/9))
  for(let i=1;i<=n;i++){
   const u=Math.round(a+(x-a)*i/n),v=Math.round(b+(y-b)*i/n)
   if(!data.dots.some(([j,k,c])=>c===color&&Math.hypot(j-u,k-v)<6))data.dots.push([u,v,color])
  }
  paint()
  return [x,y]
 }
 paint()
 const album=model('vintage_photo_album_3d_model'),cam=model('explorer_gear_3d_model059')
 const original=cam.position.clone(),away=cam.parent.worldToLocal(cam.getWorldPosition(new V()).add(new V(.111,-.016,.073)))
 const photo=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false}))
 world.add(photo)
 photo.visible=false
 if(!fitPage(photo,album,lenses[5].cam,[[356,159],[449,162],[359,219],[468,217]]))throw Error('相册定位失败')
 const stub=photo.clone()
 const stubCanvas=document.createElement('canvas');stubCanvas.width=560;stubCanvas.height=320
 const cardInk=stubCanvas.getContext('2d'),ticketMap=new T.CanvasTexture(stubCanvas)
 ticketMap.colorSpace=T.SRGBColorSpace
 stub.material=new T.MeshBasicMaterial({map:ticketMap,side:T.DoubleSide})
 stub.visible=false;world.add(stub)
 const acrossPage=new V(1,0,0).applyQuaternion(lenses[5].cam.quaternion)
 let route,source,photoShift=0
 function stamp(place){
  if(place===route)return
  route=place
  const g=cardInk
  stock(g,37,'#e0c696')
  g.strokeStyle='#815139';g.lineWidth=3;g.strokeRect(14,14,532,292)
  g.fillStyle='#884330';g.font='bold 40px KaiTi,serif';g.fillText('单 程 客 票',51,72)
  g.fillStyle='#46332d';g.font='bold 58px KaiTi,serif';g.fillText('本站 → '+places[place],44,177)
  g.font='36px KaiTi,serif';g.fillText('末班车　当日有效',49,264)
  g.setLineDash([7,8]);g.beginPath();g.moveTo(430,0);g.lineTo(430,320);g.stroke();g.setLineDash([])
  g.save();g.translate(503,52);g.rotate(Math.PI/2);g.font='bold 31px Georgia';g.fillStyle='#a54833';g.fillText('Nº  071925',0,0);g.restore()
  ticketMap.needsUpdate=true
 }
 function loadPhoto(){
  const next=data.progress[3]===2?data.snapshot:data.photo
  if(!next||next===source)return
  source=next
  new T.TextureLoader().load(source,map=>{
   if(source!==next){map.dispose();return}
   map.colorSpace=T.SRGBColorSpace
   photo.material.map?.dispose();photo.material.map=map;photo.material.needsUpdate=true
  })
 }
 const objects=[[art],[red,cream,frame],[left,right],[card],[lid,box],[cam,album]]
 const playLight=new T.PointLight(0xffcc80,0,.25)
 playLight.position.copy(pos(77,281,.294));world.add(playLight)
 const lamp=new T.PointLight(0xffe1ae,0,.88);world.add(lamp)
 let spread=0,slide=0,raise=0,roll=0
 let redOpen=0,creamOpen=0
 function update(dt,m){
  const stage=data.progress
  const factor=dt?1-Math.exp(-dt*8):1
  const k=m?.k,at=m?.t||0
  const part=data.curtains||[data.open,data.open]
  redOpen+=((stage[0]===2?part[0]:0)-redOpen)*factor
  creamOpen+=((stage[0]===2?part[1]:0)-creamOpen)*factor
  spread=(redOpen+creamOpen)*.5
  show(dt,redOpen,creamOpen)
  playLight.intensity=(stage[0]===2?.005:0)+spread*.013
  roll+=(stage[1]*(knots.length-1)/3-roll)*factor
  panels.forEach((v,i)=>{v.visible=roll>i+.08;v.geometry.setDrawRange(0,60*Math.floor(10*clamp(roll-i+.04,0,1)))})
  const flap=k===2?m.flap||0:0
  wings.forEach((w,i)=>w.quaternion.setFromAxisAngle(new V(.65,0,1).normalize(),(i?1:-1)*flap))
  slide+=((stage[2]>=3?1:0)-slide)*factor
  gift.position.copy(pos(748,179,.115)).add(new V(-.098*slide,.032*slide,.006*slide))
  const flight=k===4&&m.end&&data.choices.letter?.action==='fly'
  plane.visible=!!(flight||k===3&&m.folding)
  greeting.visible=stage[2]===0&&!plane.visible||stage[2]===3&&slide>.5&&(data.choices.letter?.action==='keep'||k===4&&m.end&&!flight)
  greeting.position.copy(stage[2]>=3?pos(748,168,.115+.17*(1-slide)):pos(607,240,.25235))
  greeting.rotation.set(stage[2]>=3?-1.19:0,stage[2]>=3?-.26:0,0);greeting.scale.setScalar(stage[2]>=3?.62:1)
  back.visible=k===3&&!!m.writing
  if(back.visible){
   const {target,dir,cam:eye}=lenses[3]
   const u=T.MathUtils.smoothstep(m.t-m.flipped,0,.4)
   back.position.copy(target).addScaledVector(dir,.044+.018*Math.sin(u*Math.PI))
   back.quaternion.copy(eye.quaternion);back.rotateY((1-u)*Math.PI/2)
   greeting.visible=false
  }
  if(k===3&&m.grab){
   greeting.position.x+=m.shiftX*.11;greeting.position.y-=m.shiftY*.1
   greeting.rotation.z=-m.shiftX*.7
  }
  if(k===4&&m.grab&&!m.grab.ink)gift.position.y+=Math.max(0,-m.shiftY)*.07
  if(k===4&&m.end&&data.choices.letter.action==='send'){
   const t=1-m.end/3.5
   greeting.position.y+=t*t*.26;greeting.position.x+=t*.19
   greeting.rotation.z=t*1.8
  }
  if(plane.visible){
   const lens=lenses[k]
   plane.quaternion.copy(lens.cam.quaternion)
   if(flight){
    const t=1-m.end/3.5,launch=T.MathUtils.smoothstep(t,.27,.95)
    fold(3)
    plane.scale.setScalar((.53+.27*T.MathUtils.smoothstep(t,0,.35))*(1-.7*launch))
    plane.position.copy(lens.target).addScaledVector(lens.dir,.067)
    plane.position.add(new V(-.062+.36*launch,.004+.057*T.MathUtils.smoothstep(t,0,.4)+.027*Math.sin(launch*5),0).applyQuaternion(plane.quaternion))
    plane.rotateZ(.25+.22*Math.sin(launch*6));plane.rotateX(-.54+.4*Math.sin(launch*8))
   }else{
    const f=m.foldValue,turn=T.MathUtils.smoothstep(m.t-m.foldStart,0,.42)
    fold(f);plane.scale.setScalar(1)
    plane.position.copy(lens.target).addScaledVector(lens.dir,.044+.009*Math.sin(turn*Math.PI))
    plane.rotateY((1-turn)*1.45);plane.rotateZ(.24*T.MathUtils.smoothstep(f,1,3))
    plane.rotateX(-.52*T.MathUtils.smoothstep(f,1,3))
   }
  }
  const choosing=k===5&&m.destination&&stage[3]===0
  stub.visible=!!choosing
  if(choosing)stamp(m.destination)
  raise+=((stage[3]||choosing?1:0)-raise)*factor
  cam.position.lerpVectors(original,away,raise)
  cam.visible=stage[3]!==1
  if(!choosing&&k===5&&m.grab&&stage[3]===0){cam.position.x+=m.shiftX*.035;cam.position.y+=Math.abs(m.shiftY)*.06}
  photo.visible=stage[3]===3&&!!data.photo||k===5&&stage[3]===2&&!!data.snapshot
  const shift=k===5&&stage[3]===2?-.04+clamp(m.shiftX||0,0,.1)*.4:0
  photoShift=T.MathUtils.damp(photoShift,shift,m?.grab?35:14,dt)
  photo.position.copy(acrossPage).multiplyScalar(photoShift)
  photo.position.y+=Math.abs(photoShift)*.15
  if(photo.visible)loadPhoto()
  if(!m){
   lamp.position.copy(pos(710,554,.48));lamp.intensity=stage[3]===1?.38:0;lamp.distance=1.2
   return
  }
  const {cam:eye,target,dir,d}=k===0&&m.mode==='memory'?overShoulder:lenses[k]
  const u=T.MathUtils.smoothstep(at,.08,.68)
  const dist=k===4&&slide>.05?.31:d
  const aim=target.clone()
  if(k===4)aim.x-=.036*slide
  camera.position.lerpVectors(m.eye,aim.clone().addScaledVector(dir,dist),u)
  camera.quaternion.slerpQuaternions(m.rot,eye.quaternion,u)
  camera.fov=T.MathUtils.lerp(m.fov,T.MathUtils.radToDeg(2*Math.atan(Math.tan(26*Math.PI/180)*Math.max(1,1.55/camera.aspect))),u)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  lamp.position.copy(aim).addScaledVector(dir,dist*.72);lamp.position.y+=dist*.22
  lamp.intensity=dist*dist*(k===0?1.14:k===2?1.39:k===3?.68:k===5?1.13:1.48)*u;lamp.distance=dist*2.1
  const palette={sea:0x8cdaff,city:0xffad72,forest:0xb8efa0,home:0xffd398}
  lamp.color.set(k===5?palette[m.destination||data.trip?.destination]||0xffe1ae:k===0&&m.mode==='dry'?data.show38.pigment||0xffe1ae:k===4&&m.end?ink[data.choices.letter.color]||0xffe1ae:0xffe1ae)
 }
 update(0)
 return {photo,plane,write,reverse,letterhead,update,objects,lenses,hit,brush,street,paint,rig:show.rig,wing:panels,show}
}
