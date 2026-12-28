import * as T from 'three'
import {GLTFLoader} from './assets/GLTFLoader.js'
import {MeshoptDecoder} from './assets/meshopt_decoder.mjs'

const V=T.Vector3
// The FBX rigs have different local axes. Cache rotations in the parent's
// bind space so the paper folds and the curator's sleeves keep their weights.
export function resident(world,shadow,name,size){
 const little=name==='scrap',root=new T.Group(),body=new T.Group()
 const shade=shadow.clone()
 shade.material=shadow.material.clone()
 shade.scale.set(size*6.3,size*6.3,1)
 shade.position.set(0,.00065,0);shade.visible=true
 root.visible=false;root.add(body,shade);world.add(root)
 const joints=new Map(),q=new T.Quaternion(),ray=new T.Raycaster()
 let ready=false,t=0,react=0,lastYaw=0
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 loader.loadAsync('./assets/'+name+'.glb?v=32').then(({scene})=>{
  scene.scale.setScalar(size);body.add(scene)
  scene.updateWorldMatrix(true,true)
  scene.traverse(o=>{
   if(o.isMesh){
    o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false
    o.material.emissiveMap=o.material.map
    o.material.emissive.setHex(0xffe5bc);o.material.emissiveIntensity=little?.48:.15
   }
   if(!o.isBone)return
   const inverse=o.parent.getWorldQuaternion(new T.Quaternion()).invert()
   joints.set(o.name,{o,rest:o.quaternion.clone(),axes:[new V(1,0,0),new V(0,1,0),new V(0,0,1)].map(a=>a.applyQuaternion(inverse))})
  })
  ready=true
 }).catch(e=>console.warn('角色暂未载入',name,e))
 function bend(key,x=0,y=0,z=0){
  const bone=joints.get(key)
  if(!bone)return
  const {o,axes,rest}=bone
  o.quaternion.copy(rest)
  if(x)o.quaternion.premultiply(q.setFromAxisAngle(axes[0],x))
  if(y)o.quaternion.premultiply(q.setFromAxisAngle(axes[1],y))
  if(z)o.quaternion.premultiply(q.setFromAxisAngle(axes[2],z))
 }
 function move(point){
  root.position.copy(point);root.visible=false;lastYaw=null;react=0
 }
 function update(dt,player,visible){
  const dx=player.x-root.position.x,dz=player.z-root.position.z
  const distance=Math.hypot(dx,dz)
  root.visible=ready&&visible
  if(!root.visible)return
  t+=dt;react=Math.max(0,react-dt)
  const facing=Math.atan2(dx,dz)
  if(lastYaw===null)lastYaw=facing
  const delta=facing-lastYaw
  lastYaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*6))
  body.rotation.y=lastYaw
  const wave=Math.sin(Math.PI*react/1.6)
  const breath=Math.sin(t*2.45),nod=Math.sin(t*5.6)
  const pitch=T.MathUtils.clamp(Math.atan2(root.position.y+size*.83-player.y-(little?.095:.052),distance),-.4,.4)
  if(little){
   const hop=Math.pow(Math.max(0,Math.sin(t*2.1)),4)*(.04+.16*wave)
   body.position.y=hop*size;shade.material.opacity=.85-hop*2.4
   bend('Spine01',.045*breath,0,.062*Math.sin(t*2.1))
   bend('Head',.44*pitch+.14*wave*nod,.13*Math.sin(t*1.8),.11*Math.cos(t*1.93))
   bend('L_Thigh',-.65*hop);bend('R_Thigh',.65*hop)
   bend('L_Calf',.85*hop);bend('R_Calf',.35*hop)
  }else{
   shade.material.opacity=.85
   bend('Chest',.025*breath+.055*wave)
   bend('Head',.54*pitch+.065*wave*nod,.08*Math.sin(t*1.47),.035*breath)
   bend('Right_UpperArm',-.58*wave,0,.27-.42*wave)
   bend('Right_LowerArm',-.13-1.35*wave,0,.18*Math.sin(t*9)*wave)
   bend('Left_UpperArm',.04*breath,0,-.25)
   bend('Left_LowerArm',-.15-.04*breath)
  }
 }
 function hit(e,camera){
  if(!root.visible)return false
  const r=e.target.getBoundingClientRect()
  ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
  return ray.intersectObject(body,true).length>0
 }
 return {root,move,update,hit,greet(){react=1.6},get ready(){return ready}}
}
