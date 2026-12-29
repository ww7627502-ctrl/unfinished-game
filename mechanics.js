import * as T from 'three'
const V=T.Vector3,clamp=T.MathUtils.clamp,pi=Math.PI
function mount(world,o,x,z,heading){
 const rig=new T.Group()
 rig.position.set((x-360)/200,0,(z-220)/200)
 rig.rotation.y=-heading;rig.scale.setScalar(.005)
 world.add(rig);o.attach(rig);rig.updateWorldMatrix(true,false)
 return rig
}
function part(parent,geometry,mat,x,y,z){
 const mesh=new T.Mesh(geometry,mat)
 mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh)
 return mesh
}
function rod(parent,mat,x,y,z,r,h){
 const m=part(parent,new T.CylinderGeometry(r,r,h,20),mat,x,y,z)
 m.rotation.x=pi/2
 return m
}
function painted(color,brass=false){
 return new T.MeshStandardMaterial({color,roughness:brass?.48:.84,metalness:brass?.32:0})
}
function grain(color){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const a=canvas.getContext('2d')
 a.fillStyle=color;a.fillRect(0,0,256,256)
 for(let i=0;i<410;i++){
  a.strokeStyle=i%3?'#431e0913':'#ffdda228';a.beginPath()
  const start=i*83%312-82
  for(let j=start;j<start+12+i%95;j+=2)a.lineTo(j,i*91.4%256+Math.sin(j/14+i)*1.3)
  a.stroke()
 }
 const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(.051,.051);map.colorSpace=T.SRGBColorSpace
 return new T.MeshStandardMaterial({map,roughness:.88})
}
function screen(rig,camera,x,y,z){
 const p=rig.localToWorld(new V(x,y,z)).project(camera)
 return new T.Vector2(p.x*camera.aspect,p.y)
}
function point(e,camera){
 const b=e.target.getBoundingClientRect()
 return new T.Vector2(((e.clientX-b.left)*2/b.width-1)*camera.aspect,1-(e.clientY-b.top)*2/b.height)
}
const gap=21.2,large=26,small=16,pitch=2*gap/(large+small)
function wheel(n){
 const r=n*pitch*.5,shape=new T.Shape()
 for(let i=0;i<n;i++){
  for(const [t,d] of [[-.5,-1.12],[-.34,-1.12],[-.235,0],[-.135,.81],[.135,.81],[.235,0],[.34,-1.12]]){
   const a=(i+t)*2*pi/n
   shape[i===0&&t===-.5?'moveTo':'lineTo']((r+d)*Math.cos(a),(r+d)*Math.sin(a))
  }
 }
 shape.closePath()
 const count=n===large?6:5
 for(let i=0;i<count;i++){
  const a=2*pi*i/count,b=2*pi*(i+1)/count,hole=new T.Path()
  hole.absarc(0,0,r-2.95,a+.13,b-.13,false)
  hole.absarc(0,0,3.35,b-.28,a+.28,true);hole.closePath();shape.holes.push(hole)
 }
 const g=new T.ExtrudeGeometry(shape,{depth:3,bevelSegments:2,bevelSize:.055,bevelThickness:.13,curveSegments:10})
 return g.translate(0,0,-1.5)
}
function gears(world,source,camera,foley,progress){
 const rig=mount(world,source,399,228,pi/2+.795)
 // The wheels are fused with their supports in the export. Keep the base
 // and rebuild everything above its top face on the two measured axes.
 const geometry=source.geometry.clone(),attr=geometry.attributes.position
 const toRig=rig.matrixWorld.clone().invert().multiply(source.matrixWorld)
 const v=new V()
 const heights=Float32Array.from({length:attr.count},(_,i)=>v.fromBufferAttribute(attr,i).applyMatrix4(toRig).y)
 const keep=[]
 const ids=geometry.index?.array||Array.from(heights.keys())
 for(let j=0;j<ids.length;j+=3){
  const a=ids[j],b=ids[j+1],c=ids[j+2]
  if((heights[a]+heights[b]+heights[c])/3<=17.9)keep.push(a,b,c)
 }
 geometry.setIndex(keep);source.geometry=geometry
 const gold=painted(0xda9c4e,true),edge=painted(0x784122),oak=grain('#c48550')
 part(rig,new T.BoxGeometry(45.6,.75,17.8),grain('#b37443'),-2.5,17.95,-2.15)
 const wheels=[]
 for(const [i,x,n] of [[0,-13.4,large],[1,7.8,small]]){
  const g=new T.Group();rig.add(g);g.position.set(x,35.7,0);wheels.push(g)
  part(g,wheel(n),i?oak:grain('#dca660'),0,0,-4.1)
  for(const z of [-9.7,2.4]){
   const s=new T.Shape()
   s.moveTo(-4,-17.95);s.lineTo(4,-17.95);s.lineTo(3.55,0);s.absarc(0,0,3.55,0,pi);s.closePath()
   part(rig,new T.ExtrudeGeometry(s,{depth:3.85,bevelSize:.17,bevelThickness:.15,bevelSegments:2}),oak,x,35.7,z-1.925)
   part(rig,new T.BoxGeometry(9,1.2,5.1),edge,x,18.7,z)
   part(rig,new T.BoxGeometry(8.55,.37,4.8),gold,x,19.4,z)
   rod(rig,edge,x,35.7,z,2.33,4.75)
  }
  rod(g,gold,0,0,-3.6,1.54,18.4)
  rod(g,edge,0,0,-4.1,2.52,4.6)
  rod(g,edge,0,0,5.65,1.17,.3)
 }
 const crank=wheels[1]
 part(crank,new T.BoxGeometry(10,2.1,1.28),edge,5,0,6.1)
 for(const x of [0,10]){
  rod(crank,edge,x,0,6.1,1.5,1.33);rod(crank,gold,x,0,6.9,.92,.38)
 }
 rod(crank,oak,10,0,9.3,1.15,4.55);rod(crank,gold,10,0,11.6,1.22,.42)
 let angle=0,speed=0,held=false,prev,center,ratio,done=false
 function rotate(step){
  angle+=step;crank.rotation.z=angle
  wheels[0].rotation.z=(pi-angle*small)/large
 }
 rotate(0)
 function input(e){
  const p=point(e,camera)
  if(e.type==='pointerdown'){
   const a=screen(rig,camera,-13.4,35.7,-4),b=screen(rig,camera,7.8,35.7,6)
   const grip=screen(rig,camera,7.8+10*Math.cos(angle),35.7+10*Math.sin(angle),11)
   const left=p.distanceTo(grip)>.143&&p.distanceTo(a)<p.distanceTo(b)
   center=left?a:b;ratio=left?-large/small:1
   held=p.distanceTo(center)<a.distanceTo(b)*(left?.82:.77)
   prev=p.sub(center);speed=0
  }else if(e.type==='pointermove'&&held){
   const next=p.sub(center)
   const da=Math.atan2(prev.cross(next),prev.dot(next))
   if(Math.abs(da)<1.45&&next.length()>.043){
    rotate(da*ratio);speed=clamp(.49*speed+da*ratio*14,-7,7)
   }
   prev=next
  }else held=false
 }
 function update(dt){
  if(!held){rotate(speed*dt);speed*=Math.exp(-dt*3.2)}
  if(!done&&Math.abs(angle)>=pi*2){
   done=true;held=false;foley('click');progress(true)
  }
 }
 return {input,update,reset(){held=done=false;speed=angle=0;rotate(0)}}
}

function ship(world,o,camera,foley,progress,cue,notes){
 const rig=mount(world,o,428,108,.52)
 const wood=painted(0x805032),gold=painted(0xca8b46,true)
 // The new masthead is socketed into the existing mast. The hull stays
 // in its cradle. Only the head, the clew and the cloth respond to dragging.
 const pole=rod(rig,wood,9.15,121.6,2.44,.67,6.9);pole.rotation.x=0
 for(const y of [119,124.5,109.9]){
  const collar=rod(rig,gold,9.15,y,2.44,1.05,.79);collar.rotation.x=0
 }
 const spar=rod(rig,wood,-1.8,110,2.44,.41,22.6)
 spar.rotation.set(0,0,pi/2)
 const flag=new T.PlaneGeometry(1,1,15,3)
 const ribbon=part(rig,flag,new T.MeshStandardMaterial({color:0xbb412a,roughness:1,side:T.DoubleSide}),0,0,0)
 ribbon.frustumCulled=false
 const c=document.createElement('canvas');c.width=c.height=512
 const a=c.getContext('2d')
 a.fillStyle='#fff1cc';a.fillRect(0,0,512,512)
 a.fillStyle='#ad4932';a.fillRect(0,448,512,12);a.fillRect(0,467,512,4)
 a.save();a.translate(133,312);a.scale(.67,1)
 a.fillStyle='#246261';a.beginPath();a.arc(0,0,55,0,pi*2);a.fill()
 a.fillStyle='#fff0bb';a.fill(new Path2D('M0 -48 L10 -10 46 0 10 10 0 48 -10 10 -46 0 -10 -10 Z'))
 a.restore()
 for(let i=0;i<512;i++){
  a.fillStyle=i%3?'#50331f09':'#fff7de1f';a.fillRect(i,0,1,512);a.fillRect(0,i,512,1)
 }
 a.setLineDash([5,4]);a.strokeStyle='#775538';a.lineWidth=1.5
 for(let y=96;y<=504;y+=102){a.beginPath();a.moveTo(0,y);a.lineTo(512,y);a.stroke()}
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 const cloth=new T.PlaneGeometry(1,1,26,18)
 part(rig,cloth,new T.MeshStandardMaterial({map:tex,roughness:.92,side:T.DoubleSide}),0,0,0)
 const {position:v,uv}=cloth.attributes
 const fraction=uv.clone()
 for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*(1-uv.getY(i)))
 const clew=part(rig,new T.SphereGeometry(.85,16,10),gold,0,0,0)
 const head=part(rig,new T.SphereGeometry(.9,16,10),gold,0,0,0)
 const line=rod(rig,wood,0,0,0,.11,1)
 let lift=0,spread=0,clock=0,wind=0,step=0,drag,done=false
 function pose(){
  const x=8.58,h=1.2+12.9*lift,w=4.3+16.9*spread
  for(let i=0;i<v.count;i++){
   const u=fraction.getX(i),t=uv.getY(i),s=1-t
   const fold=Math.sin(u*pi)*s
   const belly=wind*(2.6+.38*Math.sin(4*clock+5*t))*Math.sin(pi*t)*s
   const z=3.13+fold*(belly*3+.38*Math.sin(u*9*pi+clock)*(1.1-spread))
   v.setXYZ(i,x-u*w*s,110.22+t*h+(1-lift)*fold*.22,z)
  }
  v.needsUpdate=true;cloth.computeVertexNormals();cloth.computeBoundingSphere()
  const f=flag.attributes
  for(let i=0;i<f.position.count;i++){
   const u=f.uv.getX(i),t=f.uv.getY(i)
   const wave=Math.sin(clock*7-6*u)*wind
   f.position.setXYZ(i,9.18+u*(3+5*wind),124.55-u*(1-wind)*4.4+(t-1)*(2.63-.94*u)+u*wave*.42,2.42+u*wave)
  }
  f.position.needsUpdate=true;flag.computeVertexNormals()
  clew.position.set(x-w,110.22,3.13);head.position.set(x,110.22+h,3.13)
  const end=new V(9.15,124.7,2.44),d=end.clone().sub(head.position)
  line.position.copy(head.position).lerp(end,.5);line.scale.y=d.length()
  line.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize())
 }
 function reset(replay=false){
  const full=!replay&&!!notes.sailRaised
  spread=lift=wind=full?1:0;clock=step=0;drag=null;done=false;pose()
 }
 function input(e){
  if(e.type==='pointercancel'||e.type==='pointerup'){drag=null;return}
  const p=point(e,camera),from=step?clew:head
  // Measure each stroke from the starting position of its own brass eye.
  const start=step?screen(rig,camera,4.28,110.22,3.13):screen(rig,camera,8.58,111.42,3.13)
  if(step===2){
   if(e.type==='pointerdown'){
    const center=screen(rig,camera,1,114.7,3.2)
    if(p.distanceTo(center)<.38)drag={p,n:wind}
   }else if(drag){
    wind=clamp(drag.n+p.distanceTo(drag.p)*2.9,0,1)
    if(wind>=.84){step=3;drag=null;foley('leaf')}
   }
   return
  }
  if(step>2)return
  const end=step?screen(rig,camera,-12.62,110.22,3.13):screen(rig,camera,8.58,124.32,3.13)
  const axis=end.sub(start)
  if(e.type==='pointerdown'){
   if(p.distanceTo(screen(rig,camera,...from.position.toArray()))<.21||(!step&&Math.abs(p.x-start.x)<.16&&p.y>=start.y-.14&&p.y<=start.y+axis.y+.1)){
    drag={p,n:step?spread:lift}
   }else cue.textContent=step?'抓住帆脚的铜环，沿横杆向左拉。':'从桅杆下方的铜环起，向上拉到杆顶。'
  }
  if(!drag)return
  const n=clamp(drag.n+p.sub(drag.p).dot(axis)/axis.lengthSq(),0,1)
  if(!step)lift=n;else spread=n
  if(n>.86){
   foley('click');drag=null
   if(!step){lift=1;step=1;cue.textContent='帆顶扣住了。再把帆脚的铜环沿横杆拉向船尾。'}
   else {spread=1;step=2;cue.textContent='掠过帆面，送它一阵风。'}
  }
  pose()
 }
 function update(dt){
  clock+=dt
  if(step===3){
   wind=Math.min(1,wind+dt*.67)
   if(wind===1&&!done){done=true;notes.sailRaised=true;progress(true)}
  }
  pose()
 }
 reset()
 return {input,update,reset}
}
export function machinery({world,nodes,camera,foley,progress,cue,notes}){
 return {
  180:gears(world,nodes.get(180),camera,foley,progress),
  23:ship(world,nodes.get(23),camera,foley,progress,cue,notes)
 }
}
