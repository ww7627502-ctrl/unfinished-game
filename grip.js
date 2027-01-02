import * as T from 'three'

const rigs=new WeakMap()
// Coordinates are measured in picture heights, with the brush tip at the origin.
export function grip(world,camera,avatar){
 if(rigs.has(avatar))return rigs.get(avatar)
 const root=new T.Group(),left=new T.Group(),right=new T.Group()
 world.add(root);root.add(left,right);root.visible=false
 const gold=0xe3aa53
 const mats=new Map()
 function tube(parent,color,path,flat=.72){
  if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.84,emissive:color,emissiveIntensity:.18,side:T.DoubleSide}))
  const pts=[],tri=[],N=12
  path.forEach(([x,y,z,r],i)=>{
   const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)]
   const angle=Math.atan2(b[1]-a[1],b[0]-a[0])
   for(let j=0;j<N;j++){
    const t=2*Math.PI*j/N,h=r*Math.cos(t)
    pts.push(x-h*Math.sin(angle),y+h*Math.cos(angle),z+r*flat*Math.sin(t))
    if(i){const k=i*N+j,l=i*N+(j+1)%N;tri.push(k-N,l-N,k,k,l-N,l)}
   }
  })
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(tri);g.computeVertexNormals()
  const mesh=new T.Mesh(g,mats.get(color));parent.add(mesh);return mesh
 }
 // Extract the authored hands and sleeves in wrist space. Share the hero's UVs
 // and material, but bake a local pose so the walking rig remains untouched.
 function sleeve(side,parent){
  let body
  avatar.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton.bones.some(b=>b.name===side+'_Hand'))body=o})
  const {geometry:g,skeleton:s}=body
  const wrist=s.bones.findIndex(b=>b.name===side+'_Hand')
  const local=s.boneInverses[wrist].clone().multiply(body.bindMatrix)
  const points=[],tex=[],ids=[],map=new Map(),p=new T.Vector3()
  const {position,uv,skinWeight,skinIndex}=g.attributes
  const owned=s.bones.map(b=>b.name.startsWith(side+'_')&&/Arm|Hand|Thumb|Index|Middle|Ring|Pinky/.test(b.name))
  for(let i=0;i<position.count;i++){
   let weight=0
   for(let j=0;j<4;j++)if(owned[skinIndex.getComponent(i,j)])weight+=skinWeight.getComponent(i,j)
   if(weight<.34)continue
   p.fromBufferAttribute(position,i).applyMatrix4(local)
   if(p.y<-.172||Math.abs(p.x)>.072||Math.abs(p.z)>.079)continue
   const {y,z}=p
   if(y<-.078)p.y-=(Math.abs(y)-.078)*6.8
   if(side==='Right'&&y>.038){
    const a=(y-.038)*33
    p.y=.038+Math.sin(a)/33-z*Math.sin(a)
    p.z=(1-Math.cos(a))/33+z*Math.cos(a)
   }
   map.set(i,points.length/3);points.push(p.x,p.y,p.z);tex.push(uv.getX(i),uv.getY(i))
  }
  for(let i=0;i<(g.index?.count??position.count);i+=3){
   const tri=[0,1,2].map(j=>map.get(g.index?g.index.getX(i+j):i+j))
   if(tri.every(n=>n!==undefined))ids.push(...tri)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  geo.setIndex(ids);geo.computeVertexNormals()
  const limb=new T.Mesh(geo,body.material)
  parent.add(limb);limb.scale.setScalar(2.4)
  // Bend the authored sleeve in wrist space. The hand stays on the tool;
  // the elbow trails the stroke and the upper arm turns back to the shoulder.
  const attr=geo.attributes.position,rest=attr.clone()
  const elbow=new T.Vector3(0,-.157,0),cuff=new T.Vector3(0,-.042,0)
  const forward=new T.Vector3(0,-1,0),axis=new T.Vector3()
  const fore=new T.Quaternion(),upper=new T.Quaternion(),joint=new T.Vector3()
  const localQ=new T.Quaternion(),bent=new T.Vector3()
  limb.frustumCulled=false
  limb.bend=(s,x,y,lag)=>{
   localQ.copy(parent.quaternion).multiply(limb.quaternion).invert()
   axis.set(s*(.56-.37*x+.13*lag),-.68-.31*y,.017).normalize().applyQuaternion(localQ)
   fore.setFromUnitVectors(forward,axis)
   const portrait=T.MathUtils.smoothstep(1-camera.aspect,0,.55)
   axis.set(s*(.11-.3*x+portrait*.54),-1,.012).normalize().applyQuaternion(localQ)
   upper.setFromUnitVectors(forward,axis)
   joint.copy(elbow).sub(cuff).applyQuaternion(fore).add(cuff)
   for(let i=0;i<attr.count;i++){
    if(rest.getY(i)>=cuff.y)continue
    p.fromBufferAttribute(rest,i)
    const w=T.MathUtils.smoothstep(-p.y,.131,.18)
    bent.copy(p).sub(elbow).applyQuaternion(upper).add(joint)
    p.sub(cuff).applyQuaternion(fore).add(cuff).lerp(bent,w)
    attr.setXYZ(i,p.x,p.y,p.z)
   }
   attr.needsUpdate=true;geo.computeVertexNormals()
  }
  return limb
 }
 const palm=sleeve('Left',left),hand=sleeve('Right',right)
 palm.rotation.set(0,0,0,'ZXY')
 hand.position.set(.216,-.145,.018)
 hand.rotation.set(.28,Math.PI-1.03,.97,'ZXY')
 const brush=new T.Group();right.add(brush)
 const shaft=(c,...a)=>tube(brush,c,a.map(([s,r])=>[s,-s*.39,Math.max(0,s-.132)*.29,r]),1)
 const nib=shaft(0x382338,[0,.0003],[.023,.007],[.036,.006])
 nib.material=nib.material.clone()
 shaft(gold,[.034,.007],[.036,.008],[.062,.008],[.065,.007])
 shaft(0x5b211b,[.062,.007],[.074,.009],[.305,.006],[.312,0])
 shaft(gold,[.076,.0093],[.08,.0093])
 let press=0,elbowX=.2,elbowY=-.12,lastGrip
 const move=(m,dt,pigment)=>{
  root.visible=m?.k===0&&m.mode==='paint'&&m.t>.4
  if(!root.visible)return
  if(m!==lastGrip){press=0;[elbowX,elbowY]=m.cursor||[.2,-.12];lastGrip=m}
  const d=.038,span=Math.min(1,camera.aspect/1.55)
  root.scale.setScalar(2*d*Math.tan(camera.fov*Math.PI/360)*span)
  root.position.set(0,0,-d).applyQuaternion(camera.quaternion).add(camera.position)
  root.quaternion.copy(camera.quaternion)
  press=T.MathUtils.damp(press,m.pressed?1:0,20,dt)
  const [x,y]=m.cursor||[.18,-.09],lift=m.pressed?0:.014*(1-press),intro=.6*(1-T.MathUtils.smoothstep(m.t,.4,.85))
  brush.visible=!m.pinching
  const pinch=m.pinching?1:0
  right.position.set(x-.125*pinch,y+(.065-.012*press)*pinch+lift-intro,0)
  elbowX=T.MathUtils.damp(elbowX,x,8,dt);elbowY=T.MathUtils.damp(elbowY,y,8,dt)
  const lag=T.MathUtils.clamp((elbowX-x)*2,-.8,.8)
  right.rotation.z=.27*x-.19*y+lift*3-.16*press+.22*lag
  hand.rotation.x=.24+.16*press+.18*(elbowY-y)
  hand.rotation.y=Math.PI-1.03+.17*lag-.1*x
  hand.bend(1,elbowX,elbowY,lag)
  left.position.set(m.work?-.463:-.35,(m.work?-.302:-.271)-intro-.008*press,.001)
  left.rotation.z=.18+Math.sin(m.t*2)*.022+.082*press
  left.position.x+=.037*press+.035*elbowX
  palm.bend(-1,.3-elbowX*.15,-.18,0)
  left.scale.setScalar(m.work?.83:.89);right.scale.setScalar(.91)
  nib.material.color.set(pigment)
 }
 rigs.set(avatar,move);return move
}
