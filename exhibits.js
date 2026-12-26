import * as T from 'three'

// All the anchors below pick triangles of the GLB, including on curved pages.
// Coordinates are in the reference lens, never the user's screen size.
const views=[
 ['sketchbook_3d_model',76,335,.10,.35,1,.1,.131],
 ['watercolor_paint_set_3d_model',100,258,.12,.13,1,.42,.098],
 ['wooden_boat_3d_model',437,110,.55,-.42,.15,1,.39],
 ['dinosaur_drawing_3d_model',655,255,.21,.1,1,.31,.22],
 ['vintage_photo_album_3d_model',732,540,.168,-1,1,-.4,.29]
]
const V=T.Vector3
export function lens(target,view,distance){
 const cam=new T.PerspectiveCamera(52,640/380,.001,3)
 cam.position.copy(target).addScaledVector(view,distance);cam.lookAt(target);cam.updateMatrixWorld()
 return cam
}
function cast(cam,model,x,y){
 const ray=new T.Raycaster()
 ray.setFromCamera({x:x/320-1,y:1-y/190},cam)
 return ray.intersectObject(model,true)[0]
}
export function fitPage(mesh,model,cam,corners){
 const g=new T.PlaneGeometry(1,1,12,8),{position,uv}=g.attributes
 model.updateWorldMatrix(true,true)
 for(let i=0;i<position.count;i++){
  const u=uv.getX(i),v=1-uv.getY(i)
  const at=j=>(corners[0][j]*(1-u)+corners[1][j]*u)*(1-v)+(corners[2][j]*(1-u)+corners[3][j]*u)*v
  const hit=cast(cam,model,at(0),at(1))
  if(!hit){g.dispose();return false}
  const p=hit.point.lerp(cam.position,.012)
  position.setXYZ(i,p.x,p.y,p.z)
 }
 mesh.geometry.dispose();mesh.geometry=g;mesh.position.setScalar(0);mesh.rotation.set(0,0,0);mesh.scale.setScalar(1)
 return true
}
export function exhibits({world,pos,camera,paper,notes}){
 const scenes=views.map(([name,x,z,y,a,b,c,d])=>{
  const model=world.getObjectByName(name),target=pos(x,z,y),view=new V(a,b,c).normalize()
  model.updateWorldMatrix(true,true)
  return {model,target,view,cam:lens(target,view,d)}
 })
 const photo=world.getObjectByName('explorer_gear_3d_model059')
 const rest=photo.position.clone(),off=rest.clone()
 photo.updateWorldMatrix(true,false)
 off.copy(photo.parent.worldToLocal(photo.getWorldPosition(new V()).add(new V(.111,-.016,.073))))
 const marker=new T.Mesh(new T.TorusGeometry(1,.12,8,48),new T.MeshBasicMaterial({color:0xfff2ac,toneMapped:false}))
 const stroke=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({color:0x5cadae,toneMapped:false}))
 const page=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({transparent:true,toneMapped:false,side:T.DoubleSide}))
 world.add(marker,stroke,page)
 const samples=(k,points)=>points.map(([x,y])=>{
  const {cam,model}=scenes[k],hit=cast(cam,model,x,y)
  return hit?.point.lerp(cam.position,k===2?.011:.013)
 })
 const pigments=samples(1,[[349,196],[398,176],[254,269],[288,255]])
 const blue=samples(0,[[337,128],[362,215]])
 const rail=samples(2,Array.from({length:38},(_,i)=>[163+i*9,197+Math.sin(i/37*Math.PI)*27])).filter(Boolean)
 stroke.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(rail),72,.00142,6,false)
 function lettering(text){
  const c=document.createElement('canvas');c.width=480;c.height=570
  const ctx=c.getContext('2d');ctx.font='46px KaiTi,serif';ctx.fillStyle='#283e55'
  for(let i=0;i<text.length;i+=8)ctx.fillText(text.slice(i,i+8),27,125+Math.floor(i/8)*76)
  return c
 }
 let pageID=''
 function write(k,line,ink=0){
  const id=k+'-'+line+'-'+ink
  if(pageID===id){page.visible=true;return}
  const {model,cam}=scenes[k]
  const corners=k===3?[[365,126],[483,146],[310,272],[437,311]]:[[356,159],[449,162],[359,219],[468,217]]
  if(!fitPage(page,model,cam,corners))return
  page.material.map?.dispose()
  page.material.map=new T.CanvasTexture(k===3?lettering(notes[line]):paper.front(3))
  page.material.map.colorSpace=T.SRGBColorSpace;page.material.needsUpdate=true
  pageID=id;page.visible=true
 }
 function reset(done,line,ink,moved){
  marker.visible=stroke.visible=page.visible=false
  stroke.visible=ink>0;stroke.geometry.setDrawRange(0,Math.floor(ink*72/10)*36)
  photo.position.copy(done||moved?off:rest)
  if(done)write(4,line,ink)
 }
 function pointer(e,m){
  const rect=e.target.getBoundingClientRect(),k=m.kind
  const ray=new T.Raycaster()
  ray.setFromCamera({x:(e.clientX-rect.left)/rect.width*2-1,y:1-(e.clientY-rect.top)/rect.height*2},camera)
  if(k===4&&!m.moved)return ray.intersectObject(photo,true).length?1:null
  const hit=ray.intersectObject(scenes[k].model,true)[0]
  if(!hit)return null
  if(k===1||k===2){
   const points=k===1?pigments:rail
   let best=-1,dist=k===1?.0042:.045
   points.forEach((v,i)=>{if(v&&hit.point.distanceTo(v)<dist){best=i;dist=hit.point.distanceTo(v)}})
   if(best<0)return -1
   return k===1?best:Math.round(best*10/(rail.length-1))
  }
  return 0
 }
 function display(m,choice,t,dt){
  const k=m.kind,{cam}=scenes[k]
  const fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(26*Math.PI/180)*Math.max(1,1.54/camera.aspect)))
  camera.fov=fov
  camera.position.copy(cam.position);camera.quaternion.copy(cam.quaternion)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  marker.visible=k<3&&!m.done
  if(k<3){
   const p=k===0?blue[choice]:k===1?pigments[choice]:rail[Math.round(choice*(rail.length-1)/10)]
   if(p)marker.position.copy(p);else marker.visible=false
   marker.quaternion.copy(cam.quaternion)
   marker.scale.setScalar([.006,.0027,.008][k]*(1+.1*Math.sin(t*5)))
  }
  if(k===2){
   stroke.visible=true
   stroke.geometry.setDrawRange(0,Math.floor(choice*72/10)*36)
  }
  if(k===3)write(k,choice)
  if(k===4){
   m.slide=Math.min(1,(m.slide||0)+(m.moved?dt*1.6:0))
   photo.position.lerpVectors(rest,off,T.MathUtils.smoothstep(m.slide,0,1))
   photo.position.y+=Math.sin(Math.PI*m.slide)*.055
   if(m.done)write(k,m.line)
  }
 }
 return {stroke,scenes,display,reset,pointer,photo}
}
