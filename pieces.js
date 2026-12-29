import * as T from 'three'
import {fitPage} from './exhibits.js?v=26'
import {paper} from './ink.js?v=36'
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
 const lenses=[view(151,254,.135,.1,.4,1,.25),view(76,267,.268,.36,.12,1,.24),view(359,124,.458,.68,.25,1,.48),view(607,243,.246,.15,.56,1,.2),view(748,179,.115,-.2,1,.55,.22),view(732,540,.168,-1,1,-.4,.29)]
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
 const red=pivot(model('red_curtain_3d_model'),pos(58,258,.32))
 const cream=pivot(model('beige_curtain_3d_model'),pos(91,255,.32))
 const little=art.clone(),frame=new T.Group()
 art.matrixWorld.decompose(little.position,little.quaternion,little.scale)
 little.position.sub(new T.Box3().setFromObject(art).getCenter(new V()))
 frame.add(little);world.add(frame);frame.position.copy(pos(75,257,.266))
 frame.rotation.set(.24,.78,0,"YXZ");frame.rotation.z=.14;frame.scale.setScalar(.92);frame.position.z+=.012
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
 let source
 function loadPhoto(){
  if(!data.photo||data.photo===source)return
  source=data.photo
  new T.TextureLoader().load(source,map=>{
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
 // A pleated lining runs behind the tied fabric. Keep each half on its own rail.
 function lining(side,color){
  const rows=12,cols=88
  const g=new T.PlaneGeometry(1,1,cols,rows)
  const v=g.attributes.position
  const o=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.84,side:T.DoubleSide}))
  const eye=lenses[1].cam
  o.quaternion.copy(eye.quaternion)
  o.position.copy(new V(.006,0,-.18).applyQuaternion(o.quaternion)).add(eye.position)
  world.add(o)
  let last=-1
  return function(open){
   if(Math.abs(last-open)<.001)return
   last=open;o.visible=open<.995
   for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,h=j/rows,w=Math.sin(u*Math.PI*14+.48*h)
    const x=side*(.054-(1-u)*(.0548-.051*open)*(1-.12*open*Math.sin(Math.PI*h)))
    const y=.039-h*(.081+w*.0012)
    v.setXYZ(j*(cols+1)+i,x,y,w*.0016+.0005*side)
   }
   v.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
  }
 }
 const liningL=lining(-1,0x812d20),liningR=lining(1,0xc39565)
 function update(dt,m){
  const stage=data.progress
  const factor=dt?1-Math.exp(-dt*8):1
  const k=m?.k,at=m?.t||0
  frame.visible=!!stage[0]
  const part=data.curtains||[data.open,data.open]
  redOpen+=((stage[0]===2?part[0]:0)-redOpen)*factor
  creamOpen+=((stage[0]===2?part[1]:0)-creamOpen)*factor
  spread=(redOpen+creamOpen)*.5
  red.scale.x=1.06-.22*redOpen;cream.scale.x=1.06-.22*creamOpen
  liningL(redOpen);liningR(creamOpen)
  playLight.intensity=spread*.018
  red.rotation.z=(redOpen-part[0])*.12
  cream.rotation.z=(part[1]-creamOpen)*.12
  frame.position.y=.265-(1-spread)*.015
  roll+=(Math.floor(stage[1]*knots.length/3)-roll)*factor
  panels.forEach((v,i)=>{v.visible=roll>i+.08;v.geometry.setDrawRange(0,60*Math.floor(10*clamp(roll-i+.04,0,1)))})
  const flap=k===2?m.flap||0:0
  wings.forEach((w,i)=>w.quaternion.setFromAxisAngle(new V(.65,0,1).normalize(),(i?1:-1)*flap))
  slide+=((stage[2]>=3?1:0)-slide)*factor
  gift.position.copy(pos(748,179,.115)).add(new V(-.098*slide,.032*slide,.006*slide))
  greeting.visible=stage[2]===0||stage[2]===3&&slide>.5
  greeting.position.copy(stage[2]>=3?pos(748,168,.115+.17*(1-slide)):pos(607,240,.25235))
  greeting.rotation.set(stage[2]>=3?-1.19:0,stage[2]>=3?-.26:0,0);greeting.scale.setScalar(stage[2]>=3?.62:1)
  raise+=((stage[3]?1:0)-raise)*factor
  cam.position.lerpVectors(original,away,raise)
  cam.visible=stage[3]!==1
  photo.visible=stage[3]===3&&!!data.photo
  if(photo.visible)loadPhoto()
  if(!m){
   lamp.position.copy(pos(710,554,.48));lamp.intensity=stage[3]===1?.38:0;lamp.distance=1.2
   return
  }
  const {cam:eye,target,dir,d}=lenses[k]
  const u=T.MathUtils.smoothstep(at,.08,.68)
  const dist=k===4&&slide>.05?.31:d
  const aim=target.clone()
  if(k===4)aim.x-=.036*slide
  camera.position.lerpVectors(m.eye,aim.clone().addScaledVector(dir,dist),u)
  camera.quaternion.slerpQuaternions(m.rot,eye.quaternion,u)
  camera.fov=T.MathUtils.lerp(m.fov,T.MathUtils.radToDeg(2*Math.atan(Math.tan(26*Math.PI/180)*Math.max(1,1.55/camera.aspect))),u)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  lamp.position.copy(aim).addScaledVector(dir,dist*.72);lamp.position.y+=dist*.22
  lamp.intensity=dist*dist*2.28*u;lamp.distance=dist*2.1
 }
 update(0)
 return {update,objects,lenses,hit,brush,street,paint}
}
