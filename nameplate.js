import * as T from 'three'
import {stock} from './patina.js?v=45'
import {inks} from './papier.js?v=49'

const V=T.Vector3
const mat=(color,opts)=>new T.MeshStandardMaterial({color,roughness:.91,...opts})
function mesh(parent,geometry,material,x=0,y=0,z=0){
 const o=new T.Mesh(geometry,material)
 parent.add(o);o.position.set(x,y,z);return o
}
// Each space starts a separate newspaper roll. The coordinates describe
// hand-bent centrelines on a six by eight grid, never a font or a backing.
const alphabet={
 A:'083068 1555',B:'0800 00405162634404 044465664808',
 C:'6150100107175867',D:'0800 00305162663808',E:'60000868 0444',F:'600008 0444',
 G:'61501001071757676434',H:'0008 6068 0464',I:'0060 3038 0868',
 J:'1060 5057281706',K:'0008 600468',L:'000868',M:'0800346068',N:'08006860',
 O:'30100107185867615030',P:'0800 005061635404',Q:'30100107184857615030 4568',
 R:'0800 005061635404 3468',S:'615010010314546567581807',T:'0060 3038',
 U:'00061728586760',V:'003860',W:'0018335860',X:'0068 6008',Y:'003460 3438',Z:'00600868'
}

function texture(tissue=false){
 const c=document.createElement('canvas');c.width=512;c.height=256
 const g=c.getContext('2d')
 stock(g,56,tissue?'#fff7e3':'#e2cfaa')
 if(!tissue){
  g.fillStyle='#493a2c';g.font='bold 30px KaiTi,serif'
  g.fillText('少 年 报　　 美 术 角　 星期六',9,36)
  for(let i=0;i<3;i++)for(let y=50;y<250;y+=13)for(let x=8;x<163;x+=10)
   g.fillRect(x+i*170,y,8,Math.sin(x*y)>0?8:5)
 }
 for(let i=0;i<90;i++){
  const x=(i*179)%512,y=(i*47)%256
  g.strokeStyle=tissue?'#9f805621':'#703a2044';g.beginPath();g.moveTo(x,y);g.lineTo(x+31,y+16*Math.sin(x));g.stroke()
 }
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
let paper,fibre
function materials(){paper??=texture();fibre??=texture(true)}
function tube(parent,points,r,m){
 return mesh(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),40,r,8),m)
}
function rough(geo,amplitude){
 const {position:p,normal:n}=geo.attributes
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const k=amplitude*(Math.sin(167*x+58*y+74*z)+.6*Math.sin(392*y-138*x+65*z)+.5*Math.sin(515*z+98*x))
  p.setXYZ(i,x+n.getX(i)*k,y+n.getY(i)*k,z+n.getZ(i)*k)
 }
 geo.computeVertexNormals()
 return geo
}
export function plaque(record){
 materials()
 const group=new T.Group(),parts=[],joins=[]
 const width=Math.min(.345,.99/record.name.length),unit=width/8.35,r=unit*.84
 const tape=mat(0xe6b363,{roughness:.44}),guide=new T.MeshBasicMaterial({color:0xffe3af,transparent:true,opacity:.38,depthWrite:false})
 for(let i=0;i<record.name.length;i++){
  const x=(i-(record.name.length-1)/2)*width
  for(const roll of alphabet[record.name[i]].split(' ')){
   const pts=roll.match(/../g).map(pair=>new V(x+(+pair[0]-3)*unit,(4-pair[1])*unit,0))
   const curve=new T.CurvePath()
   for(let j=1;j<pts.length;j++)curve.add(new T.LineCurve3(pts[j-1],pts[j]))
   const path=new T.CatmullRomCurve3(curve.getSpacedPoints(Math.ceil(curve.getLength()/r*1.8)))
   const count=Math.max(14,Math.ceil(path.getLength()/r*3))
   const g=new T.TubeGeometry(path,count,r,12)
   const attr=g.attributes
   const samples=path.getSpacedPoints(count)
   // Round both ends, and leave slight ridges where fingers shaped the rolls.
   for(let j=0;j<=count;j++){
    const tip=Math.min(j,count-j),cap=tip===0?.018:tip===1?.79:tip===2?.97:1
    const radius=r*cap*(1+.071*Math.sin(j*1.11))
    const center=samples[j].clone().addScaledVector(path.getTangentAt(j/count),tip<3?(j<count/2?-1:1)*r*[.93,.39,.04][tip]:0)
    for(let q=0;q<=12;q++){
     const k=j*13+q,v=new V().fromBufferAttribute(attr.normal,k).multiplyScalar(radius).add(center)
     attr.position.setXYZ(k,v.x,v.y,v.z);attr.uv.setXY(k,j/33,q/12)
    }
   }
   rough(g,r*.053)
   const colors=new T.BufferAttribute(new Float32Array(attr.position.count*3).fill(1),3)
   g.setAttribute('color',colors)
   const skin=mat(0xffffff,{map:paper,vertexColors:true,side:T.DoubleSide})
   const bundle=mesh(group,g,skin)
   const bands=new T.Group();group.add(bands)
   const marks=pts.length===2?[.18,.82]:[.075,.50,.925]
   for(const t of marks){
    const band=mesh(bands,new T.CylinderGeometry(r*1.14,r*1.16,r*.92,15),tape)
    band.position.copy(path.getPointAt(t));band.quaternion.setFromUnitVectors(new V(0,1,0),path.getTangentAt(t))
   }
   const id=parts.length
   const part={id,letter:i,bundle,bands,samples,skin,colors}
   parts.push(part)
  }
  if(i){
   // Join the nearest actual strokes. A fixed baseline misses glyphs like T and Y.
   let best=Infinity,pair
   for(const a of parts.filter(o=>o.letter===i-1))for(const b of parts.filter(o=>o.letter===i)){
    for(const l of a.samples)for(const r of b.samples){
     const d=l.distanceToSquared(r)+.07*(l.y*l.y+r.y*r.y)
     if(d<best){best=d;pair={a,b,l,r}}
    }
   }
   const {l,r:right}=pair
   const center=l.clone().lerp(right,.5);center.z=-r*.29
   pair.joint=tube(group,[l,center,right],r*.68,mat(0xe6b873,{map:paper}))
   joins.push(pair)
  }
 }
 const wet=new T.Color('#adccca'),dry=new T.Color('#fff6df'),bare=new T.Color(0xffffff),paints=inks.map(v=>new T.Color(v))
 function update(only){
  const dried=record.parts.length>0&&record.parts.every(d=>d.glued)
  for(const p of parts){
   if(only&&p!==only)continue
   const d=record.parts[p.id]||{}
   p.bundle.material=d.placed?p.skin:guide
   p.bands.visible=!!d.taped&&!d.tissue
   p.skin.map=d.tissue?fibre:paper
   p.skin.color.set(d.glued?0xfff8e6:0xffffff)
   p.skin.roughness=d.glued?.55:.93
   for(let j=0;j<p.samples.length;j++){
    const shade=paints[d.paint?.[j]]||(dried?dry:d.wet?.[j]?wet:bare)
    for(let q=0;q<13;q++)p.colors.setXYZ(j*13+q,shade.r,shade.g,shade.b)
   }
   p.colors.needsUpdate=true
  }
  for(const {a,b,joint} of joins){
   const l=record.parts[a.id],r=record.parts[b.id]
   joint.visible=!!(l?.taped&&r?.taped)
   const covered=l?.tissue&&r?.tissue
   joint.material.map=covered?fibre:paper
   joint.material.color.copy(paints[l?.paint?.find(n=>n!=null)]||paints[r?.paint?.find(n=>n!=null)]||(covered?dry:tape.color))
  }
 }
 function closest(pt,accept=()=>true){
  let dist=Math.max(.064,r*1.9),chosen
  for(const o of parts)if(accept(o.id))for(const v of o.samples){
   const d=Math.hypot(pt.x-v.x,pt.y-v.y)
   if(d<dist){dist=d;chosen=o}
  }
  return chosen
 }
 function dispose(){
  const mats=new Set()
  group.traverse(o=>{o.geometry?.dispose();if(o.material)mats.add(o.material)})
  parts.forEach(p=>mats.add(p.skin));mats.forEach(m=>m.dispose())
 }
 update()
 return {group,parts,closest,update,dispose,r}
}

export function supplies(root){
 materials()
 const pans=[],white=mat(0xfaf1db),news=mat(0xffffff,{map:paper})
 mesh(root,new T.BoxGeometry(1.07,.011,.635),mat(0x35524b),0,.005,.017)
 const strokes=[]
 for(let i=-10;i<=10;i++)strokes.push(i*.05,.011,-.28,i*.05,.011,.31)
 for(let i=-5;i<=5;i++)strokes.push(-.51,.011,.017+i*.05,.51,.011,.017+i*.05)
 root.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(strokes,3)),new T.LineBasicMaterial({color:0x9baf92,transparent:true,opacity:.35})))
 function cup(x,z,r,h,color){
  const group=new T.Group();root.add(group);group.position.set(x,0,z)
  const profile=[[0,0],[.73,0],[.77,.12],[1,.96],[1,1],[.89,1],[.83,.82],[0,.82]]
  mesh(group,new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*h)),28),mat(0xfff8e7,{transparent:true,opacity:.77,roughness:.34}))
  mesh(group,new T.CylinderGeometry(.85*r,.69*r,.77*h,24),mat(color,{roughness:.3}),0,.48*h,0)
  for(const k of [.27,.36,.45,.97]){
   const lip=mesh(group,new T.TorusGeometry(r*(.76+.245*k),r*.04,6,24),white,0,k*h,0);lip.rotation.x=Math.PI/2
  }
  return group
 }
 inks.forEach((color,i)=>pans.push(cup(.611,(i-3)*.094,.045,.089,color)))
 const bowl=cup(-.61,-.236,.076,.088,'#fffbea')
 const scrap=new T.Group(),tissue=new T.Group()
 root.add(scrap,tissue)
 scrap.position.set(-.613,0,-.068);tissue.position.set(-.616,0,.25)
 for(let j=0;j<6;j++){
  mesh(scrap,new T.BoxGeometry(.154,.005,.15),news,0,.005*j,0).rotation.y=j*.083
  mesh(tissue,new T.BoxGeometry(.145,.004,.105),white,0,.004*j,0).rotation.y=-.03*j
 }
 const tape=mesh(root,new T.CylinderGeometry(.068,.068,.047,32,1,true),mat(0xb87927),-.618,.027,.104)
 const coil=mesh(tape,new T.RingGeometry(.041,.068,32),mat(0xe7af4a),0,.024,0);coil.rotation.x=-Math.PI/2
 mesh(tape,new T.CylinderGeometry(.041,.041,.047,32,1,true),mat(0xe8c59a,{side:T.DoubleSide}))
 const ball=mesh(root,rough(new T.IcosahedronGeometry(.062,3),.006),news)
 ball.visible=false
 const sheet=mesh(root,new T.BoxGeometry(.156,.008,.117),white.clone())
 sheet.visible=false
 return {pans,bowl,scrap,tape,tissue,ball,sheet}
}
