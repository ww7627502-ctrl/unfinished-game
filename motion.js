import * as T from 'three'
const V=T.Vector3,Q=T.Quaternion,clamp=T.MathUtils.clamp
const track=new T.CatmullRomCurve3([[354.3,281.1],[352.5,286.8],[349,291.6],[344.5,294.1],[339,295.5],[331,292.4],[322,288.3]].map(([x,z])=>new V((x-360)/200,.124,(z-220)/200)))
const axle=new V(.94,0,.342),Y=new V(0,1,0)
const rot=(axis,a)=>new Q().setFromAxisAngle(axis,a)

export function mechanism({item,camera,nodes,eye,span,foley,tone,progress,cue}){
 const {kind,id}=item
 const rail=kind==='station'||kind==='train'
 const ids=rail?[18,19,20,21,22]:id===44?[45]:id===177?[177]:id===81?[85,86,88]:kind==='pack'?[item.ids[1]]:item.ids
 const parts=ids.map(n=>{
  const o=nodes.get(n),box=new T.Box3().setFromObject(o,true)
  return {o,n,box,center:box.getCenter(new V()),base:o.matrixWorld.clone(),inv:o.parent.matrixWorld.clone().invert()}
 })
 const look=eye.getWorldDirection(new V()),right=new V(1,0,0).applyQuaternion(eye.quaternion),up=new V(0,1,0).applyQuaternion(eye.quaternion)
 const axis=look.clone().negate()
 function pose(part,pivot,delta=new V(),q=new Q()){
  const m=new T.Matrix4().makeRotationFromQuaternion(q)
  m.setPosition(pivot.clone().sub(pivot.clone().applyQuaternion(q)).add(delta))
  m.premultiply(part.inv).multiply(part.base).decompose(part.o.position,part.o.quaternion,part.o.scale)
  part.o.updateMatrixWorld(true)
 }
 const home=parts[0].center,foot=home.clone().setY(parts[0].box.min.y)
 let t=0,held=false,prev,start,age=0,v=0,pos=0,result=false,side=0,turns=0,settle=0,launched=false,offset=new V(),max=0
 const pulse=parts.map(()=>0)
 const center=p=>p.clone().project(camera)
 const haptic=()=>foley('leaf')
 function win(){
  if(result)return
  result=true;held=false;progress(true)
 }
 function reset(){for(const a of parts)pose(a,a.center)}
 function point(e){
  const r=e.target.getBoundingClientRect()
  return new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height)
 }
 function delta(p,b){return new T.Vector2((p.x-b.x)*camera.aspect,p.y-b.y)}
 function hit(p,targets){
  const ray=new T.Raycaster();ray.setFromCamera(p,camera)
  return ray.intersectObjects(targets,true)[0]
 }
 function input(e){
  if(result)return
  const p=point(e),down=e.type==='pointerdown',end=e.type==='pointerup'
  if(e.type==='pointercancel'){held=false;return}
  if(down){
   if(kind==='throw'&&launched){
    if(id===44&&delta(p,center(home.clone().add(offset))).length()<.28){haptic();win()}
    return
   }
   if(kind==='pack'&&!hit(p,[parts[0].o])){cue.textContent=id===100?'先按住箱子旁边的卷轴。':'先按住桌上的小物件。';return}
   held=true;age=0;prev=start=p
   if(kind==='train'&&Math.abs(v)>.02){v=0;held=false;haptic();return}
   if(rail&&pos>.96){pos=0;v=0}
  }
  if(!held)return
  const d=delta(p,prev),total=delta(p,start)
  prev=p
  if(kind==='station'){
   let best=Infinity,where=pos
   for(let i=0;i<=80;i++){
    const dist=delta(p,center(track.getPointAt(i/80))).length()
    if(dist<best){best=dist;where=i/80}
   }
   if(best<.43){const diff=clamp(where-pos,-.092,.092);v=v*.55+diff*5;pos+=diff}
  }else if(kind==='boat'||kind==='level'){
   pos=clamp(pos-d.x*.68,-.52,.52);turns+=Math.abs(d.x);v*=.52
  }else if(kind==='spin'){
   const c=center(home),a=delta(p,c),b=a.clone().sub(d)
   const da=id===180?Math.atan2(b.cross(a),b.dot(a)):d.x*4
   if(Math.abs(da)<1.7){
    pos+=da;v=clamp(v*.55+da*15,-9,9);turns+=Math.abs(da)
   }
  }else if(kind==='dance'||kind==='sort'||kind==='swing'){
   pos=clamp(pos+d.x*2.5,-.48,.48);v=clamp(d.x*34,-4,4)
   if(Math.abs(pos)>.23&&side!==Math.sign(pos)){
    side=Math.sign(pos);turns++;haptic()
    cue.textContent=kind==='dance'?'跟着它的脚步，向另一边摆。':kind==='sort'?'再往反方向摇，听木块滚动。':'让它们再荡回来。'
   }
  }else if(kind==='pull'){
   pos=clamp(pos-d.y*1.8,0,1);max=Math.max(max,pos)
   if(max>.8)cue.textContent='纸片还在。往上推，把抽屉轻轻合上。'
   if(max>.8&&pos<.12)win()
  }else if(kind==='pack'){
   const k=2*camera.position.distanceTo(home)*Math.tan(camera.fov*Math.PI/360)/2
   offset.copy(right).multiplyScalar(total.x*k).addScaledVector(up,total.y*k).addScaledVector(axis,.06*span)
   if(end){
    if(hit(p,[item.objects[0]])){haptic();win()}
    else{offset.setScalar(0);cue.textContent='松手时要对准'+(id===100?'箱子。':'旅包。')}
   }
  }else if(kind==='chime'){
   const h=hit(p,parts.map(a=>a.o))
   const index=h?parts.findIndex(a=>a.o===h.object||a.o.getObjectById(h.object.id)):-1
   if(index!==-1&&index!==side-1){
    side=index+1;pulse[index]=1;tone(270+index*117);turns++;max|=1<<index
    if(turns>=5&&max===7)win()
   }
  }else if(kind==='drum'&&end){
   const heavy=age>.32,index=+(p.x>0)
   pulse[index]=1;tone(heavy?195:365)
   if(side&&side!==index+1&&heavy!==!!max)win()
   else cue.textContent=heavy?'换另一侧，轻轻敲一下。':'换另一侧，按住一会儿再松手。'
   max=+heavy;side=index+1
  }else if(kind==='throw'){
   offset.copy(up).multiplyScalar(clamp(total.y,-.05,.2)*span*.42)
   if(end&&total.y>.12){launched=true;age=0;v=clamp(total.y,.3,1);side=clamp(total.x,-.5,.5);haptic()}
  }
  if(end){
   if(kind==='train'){v=clamp(age*.55,.28,.91);cue.textContent='车头进站时，再按一下刹车。'}
   held=false
  }
 }
 function update(dt){
  t+=dt;age+=dt
  if(rail){
   if(!held&&!result){
    pos=clamp(pos+dt*v,0,1)
    v*=Math.exp(-dt*(kind==='train'?.24:3.6))
    if(pos>=1||pos<=0){v=0;if(pos===1)cue.textContent='开过站了。再碰一下车头，重新出发。'}
   }
   if(Math.abs(v)<.035&&pos>.56&&pos<.93&&!held)win()
   const p=track.getPointAt(pos),dir=track.getTangentAt(pos)
   const yaw=rot(Y,Math.atan2(dir.x,dir.z)+.349+Math.PI)
   const origin=track.getPointAt(0)
   for(const a of parts){
    const spin=a.n===18?new Q():rot(axle,pos*28)
    const move=a.center.clone().sub(origin).applyQuaternion(yaw).add(p).sub(a.center)
    if(a.n===18)move.y+=span*.009*Math.sin(pos*79)*Math.abs(v)+(held&&kind==='train'?span*.008*Math.sin(age*34):0)
    pose(a,a.center,move,spin.premultiply(yaw))
   }
   if(Math.floor(pos*19)!==side){side=Math.floor(pos*19);haptic()}
  }else if(kind==='boat'||kind==='level'){
   const boat=kind==='boat'
   if(t===dt)pos=.37
   if(!result){
    v+=((boat?.85*Math.sin(t*3.4)+.42*Math.sin(t*6):0)-pos*.7)*dt
    v*=Math.exp(-dt*3)
    pos=clamp(pos+v*dt,-.55,.55)
    settle=Math.abs(pos)<.13&&turns>.14?settle+dt:0
    if(settle>0)cue.textContent=boat?'稳住，现在让风从桅杆边过去。':'镜头平了，松开手试试。'
    else if(turns>.1)cue.textContent=pos>0?'往右扶一点。':'往左扶一点。'
    if(settle>(boat?.9:.5)&&(boat||!held))win()
   }else pos*=Math.exp(-dt*5)
   pose(parts[0],foot,new V(0,Math.abs(pos)*span*.2,0),rot(axis,pos))
  }else if(kind==='spin'){
   if(!held){pos+=v*dt;turns+=Math.abs(v)*dt;v*=Math.exp(-dt*1.4)}
   if(turns>Math.PI*2)win()
   pose(parts[0],home,new V(),rot(id===180?axis:Y,pos))
  }else if(kind==='throw'){
   if(launched&&!result){
    const f=clamp(age/1.38,0,1)
    offset.copy(up).multiplyScalar((.34+v*.22)*span*4*f*(1-f)).addScaledVector(right,side*span*f).addScaledVector(axis,span*f*.11)
    if(id===29&&f>.72&&v>.54)win()
    if(f===1){launched=false;offset.setScalar(0);cue.textContent=id===29?'向上甩得再远一点。':'再抛一次，趁它还在空中点住纸团。'}
   }
   pose(parts[0],home,offset,rot(axis,launched?age*4:0))
  }else if(kind==='pack')pose(parts[0],home,offset,rot(axis,.15*offset.length()/span))
  else if(kind==='pull'){
   for(const a of parts)pose(a,home,axis.clone().setY(0).multiplyScalar(pos*span*.41))
  }else if(kind==='drum'||kind==='chime'){
   parts.forEach((a,i)=>{
    pulse[i]*=Math.exp(-dt*6)
    pose(a,a.center,new V(0,pulse[i]*span*.06,0),rot(axis,Math.sin(t*39)*pulse[i]*.19))
   })
  }else{
   if(!held){
    v-=pos*37*dt;v*=Math.exp(-dt*4);pos+=v*dt
   }
   if(turns>=4)win()
   parts.forEach((a,i)=>{
    const swing=kind==='swing',angle=swing?pos*Math.cos(i*2):pos
    const pivot=a.center.clone().setY(swing?a.box.max.y:a.box.min.y)
    const lift=swing?0:Math.abs(pos)*span*(kind==='dance'?.26:.14)
    pose(a,pivot,new V(0,lift,0),rot(axis,-angle))
   })
  }
 }
 return {input,update,reset}
}
