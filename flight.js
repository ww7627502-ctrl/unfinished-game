import * as T from 'three'
import {stock} from './patina.js?v=45'

export function letterPaper(pen){
  stock(pen,17)
  pen.strokeStyle='#8f513a81';pen.lineWidth=2;pen.strokeRect(16,16,832,508)
  pen.save();pen.translate(755,88);pen.rotate(-.19);pen.strokeStyle='#964538ae'
  for(const r of [46,40]){pen.beginPath();pen.arc(0,0,r,0,Math.PI*2);pen.stroke()}
  pen.fillStyle='#964538c9';pen.font='21px KaiTi,serif';pen.fillText('生 日',-27,5)
  for(let i=0;i<3;i++){pen.beginPath();pen.moveTo(-125,14*i);pen.bezierCurveTo(-94,14*i-20,-69,14*i+12,-37,14*i);pen.stroke()}
  pen.restore()
  pen.fillStyle='#934b34';pen.font='38px KaiTi,serif';pen.fillText('小宇，',55,80)
  pen.font='25px KaiTi,serif';pen.fillText('↶',767,489)
  pen.fillStyle='#90705255'
  for(let y=161;y<446;y+=69)pen.fillRect(54,y,755,2)
  pen.lineCap='round';pen.strokeStyle='#3c4c59';pen.lineWidth=4
}

// Creases run from the nose of the same piece of stationery. Each panel keeps
// its original UVs, including handwriting, when the paper turns over.
const V=T.Vector3, nose=new V(.078,0,0), pi=Math.PI
export function foldedCard(world,map){
 const plane=new T.Group(),panels=[]
 world.add(plane);plane.visible=false
 const material=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.96,emissive:0x392615})
 // Split a polygon in its folded coordinates, carrying the original point
 // through every cut. The second crease crosses both layers of the first.
 function split(faces,slope){
  const n=new V(slope,1,0).normalize(),out=[]
  for(const face of faces)for(const side of [-1,1]){
   const list=[],a=face.list
   for(let i=0;i<a.length;i++){
    const u=a[i],v=a[(i+1)%a.length],du=side*u.p.dot(n),dv=side*v.p.dot(n)
    if(du>=-1e-9)list.push({p:u.p.clone(),src:u.src})
    if(du*dv< -1e-15){
     const t=du/(du-dv)
     list.push({p:u.p.clone().lerp(v.p,t),src:u.src.clone().lerp(v.src,t)})
    }
   }
   if(list.length<3)continue
   if(side>0)for(const v of list)v.p.reflect(n)
   out.push({list,flags:[...face.flags,side>0]})
  }
  return out
 }
 const origin=new V(),length=.156,w=.04875
 const sheet=[origin,new V(-length,0),new V(-length,w),new V(0,w)]
 let faces=[{list:sheet.map(p=>({p,src:p})),flags:[]}]
 const slopes=[1,Math.tan(pi/8),.105]
 for(const slope of slopes)faces=split(faces,slope)
 for(const sign of [-1,1])for(const {list,flags} of faces){
  const verts=[],uv=[],tri=[]
  for(const {src} of list){
   verts.push(src.x,src.y*sign,0)
   uv.push(1+src.x/length,.5+src.y*sign/(2*w))
  }
  for(let i=2;i<list.length;i++)tri.push(0,i-1,i)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(tri);g.computeVertexNormals()
  const panel=new T.Mesh(g,material)
  plane.add(panel);panel.position.copy(nose)
  panels.push({panel,flags,sign,axes:slopes.map(s=>new V(-1,s*sign,0).normalize())})
 }
 const rot=new T.Quaternion()
 let last
 function fold(stage){
  if(last===stage)return
  last=stage
  for(const {panel,flags,sign,axes} of panels){
   const q=panel.quaternion.identity()
   if(flags[0])q.setFromAxisAngle(axes[0],-sign*(pi-.021)*T.MathUtils.smoothstep(stage,sign>0?0:.17,sign>0?.57:.73))
   if(flags[1])q.premultiply(rot.setFromAxisAngle(axes[1],-sign*(pi-.035)*T.MathUtils.smoothstep(stage,.73,1.35)))
   if(flags[2])q.premultiply(rot.setFromAxisAngle(axes[2],sign*1.34*T.MathUtils.smoothstep(stage,2,3)))
   q.premultiply(rot.setFromAxisAngle(new V(1,0,0),sign*1.45*T.MathUtils.smoothstep(stage,1.35,2)))
  }
 }
 return {plane,fold}
}

// The loose letter is a separate practice flight. Lift it from the authored
// prop, then use the same paper rig as the birthday card.
export function practice({world,camera,item,progress,cue,fx}){
 const sheet=document.createElement('canvas');sheet.width=640;sheet.height=400
 const g=sheet.getContext('2d')
 g.fillStyle='#ebd6ac';g.fillRect(0,0,640,400)
 g.fillStyle='#723e31';g.font='25px KaiTi,serif'
 const lines=['小宇，','你还记得我们比过谁的纸飞机飞得远吗？','我的那架一直放在抽屉里。','那时候我怕，扔出去，就再也找不到了。','今天，轮到我了。']
 lines.forEach((line,i)=>{g.fillText(line,i?72:42,65+i*63);g.fillStyle='#96604566';g.fillRect(38,79+i*63,560,1);g.fillStyle='#51392c'})
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace
 const {plane,fold}=foldedCard(world,map)
 const original=item.objects[0],ray=new T.Raycaster(),span=item.span
 let start,stage=-1,position=0,target=0,age=0,flight=0,over=false,side=0
 function input(e){
  if(over||flight)return
  const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height
  if(e.type==='pointerdown'){
   ray.setFromCamera({x:x*2-1,y:1-y*2},camera)
   if(!ray.intersectObject(stage<0?original:plane,true).length||Math.abs(position-target)>.18)return
   if(stage<0){
    stage=0;original.visible=false;plane.visible=true;fx('fold')
    cue.textContent='从上往下折纸角，给它一个尖尖的机头。';return
   }
   start={x,y}
  }
  if(!start)return
  const dist=(stage===1?x-start.x:stage===0?y-start.y:start.y-y)
  if(stage<2)target=stage+T.MathUtils.clamp(dist/.22,0,.99)
  if(e.type!=='pointerup'&&e.type!=='pointercancel')return
  if(dist>.079&&e.type==='pointerup'){
   if(stage<2){
    stage++;fx('fold');cue.textContent=stage===1?'往右压出中折线，展开两边的机翼。':'朝窗户的方向往上甩，松手放飞。'
   }else{side=T.MathUtils.clamp(x-start.x,-.24,.24);flight=.001;fx('glide',side)}
  }
  start=null;target=stage
 }
 function update(dt){
  if(stage<0)return
  age+=dt
  position+=T.MathUtils.clamp(target-position,-1.85*dt,1.85*dt)
  fold(position<=1?position:1+(position-1)*2)
  if(flight&&!over){
   flight=Math.min(1,flight+dt*.69)
   if(flight===1){over=true;progress(true)}
  }
  const u=T.MathUtils.smoothstep(age,0,.48),v=T.MathUtils.smoothstep(flight,0,1)
  const fit=span*Math.min(camera.aspect,1.4)*Math.tan(camera.fov*Math.PI/360)
  plane.scale.setScalar(fit*(5.8+u*.35)*(1-.64*v))
  plane.quaternion.copy(camera.quaternion)
  const shift=new V(v*side*fit*1.7,(.24*v+.29*Math.sin(Math.PI*v))*fit,span*u*(.33-.29*v))
  plane.position.copy(item.center).add(shift.applyQuaternion(plane.quaternion))
  plane.rotateZ(.23*position+v*.37);plane.rotateX(-.25*position-.37*Math.sin(v*6))
 }
 function reset(){
  original.visible=true;plane.removeFromParent();map.dispose()
  plane.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 }
 return {input,update,reset}
}
