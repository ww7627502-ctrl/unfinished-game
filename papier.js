import * as T from 'three'
import {stock} from './patina.js?v=45'

// One sheet is one local unit wide. The same relief is replayed at both scales.
const W=156,H=104,N=W+1, size=N*(H+1)
export const inks=['#b53926','#eca021','#397858','#255a97','#75416b','#352830','#fff3d2']
function paper(w,h,tint,seed){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d');stock(g,seed,tint);return g
}
function texture(c){
 const t=new T.CanvasTexture(c)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 return t
}
let fibre,news
function materialSheets(){
 if(fibre)return
 const g=paper(780,520,'#ebd5ae',84)
 g.strokeStyle='#93734b80';g.lineWidth=1;g.strokeRect(14,14,752,492)
 g.fillStyle='#936c4b';g.font='16px KaiTi,serif';g.fillText('放 学 后　 /　 创 想 簿',28,42)
 g.font='italic 16px Georgia';g.fillText('No.  01',694,490)
 fibre=g.canvas
 const p=paper(780,520,'#cbb897',83)
 let seed=57
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=-40;y<620;y+=65)for(let x=-80;x<920;x+=110){
  p.save();p.translate(x+38*rnd(),y+Math.sin(x)*15);p.rotate((rnd()-.5)*1.9)
  p.beginPath()
  for(let j=0;j<166;j+=3)p.lineTo(j,6*rnd())
  for(let j=165;j>=0;j-=3)p.lineTo(j,99+5*rnd())
  p.closePath();p.fillStyle=rnd()<.6?'#e0c699':'#f0dfbd';p.fill()
  p.strokeStyle='#71482966';p.stroke();p.clip()
  p.fillStyle='#604933';p.font='bold 15px KaiTi,serif'
  p.fillText(['少年报　手工栏','放学以后','美术角　星期六','校园周刊'][Math.floor(rnd()*4)],6,23)
  p.fillRect(6,28,151,1)
  for(let i=0;i<3;i++)for(let j=0;j<12;j++){
   p.fillStyle=rnd()<.4?'#453729ad':'#6c5248bb'
   for(let k=0;k<8;k++)p.fillRect(6+i*52+k*5.6,34+j*5,2+rnd()*3,1+rnd()*2.6)
  }
  p.restore()
 }
 news=p.canvas
}
export function relief(strokes=[]){
 materialSheets()
 const group=new T.Group()
 const sheet=paper(780,520,'#e9d3b4',15),map=texture(sheet.canvas)
 map.generateMipmaps=false;map.minFilter=T.LinearFilter
 const geo=new T.PlaneGeometry(1,H/W,W,H);geo.rotateX(-Math.PI/2)
 const mat=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.88,vertexColors:true})
 const mesh=new T.Mesh(geo,mat);group.add(mesh)
 const back=new T.Mesh(new T.BoxGeometry(1.007,.016,H/W+.008),new T.MeshStandardMaterial({color:0x97633c}))
 back.position.y=-.009;group.add(back)
 const colors=new T.BufferAttribute(new Float32Array(size*3).fill(1),3)
 geo.setAttribute('color',colors)
 const heights=new Float32Array(size),glue=new Uint8Array(size)
 const pos=geo.attributes.position
 const radius=[3.4,7,12]
 let dirty=false,count=0,stuck=0,painted=0
 const grain=Float32Array.from({length:size},(_,i)=>.925+.092*((Math.imul(i^(i>>>5),0x5bd1e995)>>>0)/4294967296))
 function reset(){
  heights.fill(0);glue.fill(0);count=stuck=0;painted=0
  sheet.drawImage(fibre,0,0);dirty=true
 }
 function stamp(s,x,y){
  const {tool,width,color}=s,r=radius[width]*(tool==='paint'?.68:1)
  let change=false
  for(let j=Math.max(2,Math.ceil(y-r));j<=Math.min(H-2,y+r);j++){
   for(let i=Math.max(2,Math.ceil(x-r));i<=Math.min(W-2,x+r);i++){
    const idx=j*N+i,u=1-((i-x)**2+(j-y)**2)/(r*r)
    if(u<=0)continue
    const h=heights[idx],old=glue[idx]
    if(old===2&&(tool==='build'||tool==='cut'))painted--
    if(tool==='build'){
     heights[idx]=Math.min(20,h+(.26+u*1.35)*grain[idx])
     if(!h)count++
     if(old){stuck--;glue[idx]=0}
    }else if(tool==='cut'){
     if(!h)continue
     heights[idx]=Math.max(0,h-1.2-u*4)
     if(!heights[idx])count--
     if(old){stuck--;glue[idx]=0}
    }else if(tool==='glue'){
     if(!h||old)continue
     stuck++;glue[idx]=1
    }else if(tool==='paint'){
     if(!old)continue
     if(old!==2){painted++;glue[idx]=2}
    }
    const a=i*5,b=j*5
    if(tool==='build'||tool==='cut')sheet.drawImage(heights[idx]?news:fibre,a,b,5,5,a,b,5,5)
    else{
     if(tool==='glue'){
      sheet.globalAlpha=.72;sheet.fillStyle='#fffaeb';sheet.fillRect(a,b,5,5)
     }else{
      // Clip the round bristle stamp to sealed paper along the lifted edges.
      sheet.globalAlpha=.76
      sheet.fillStyle=inks[color]
      if(u>.57)sheet.fillRect(a,b,5,5)
      else{
       sheet.save();sheet.beginPath();sheet.rect(a,b,5,5);sheet.clip()
       sheet.beginPath();sheet.arc(x*5+2.5,y*5+2.5,r*5,0,2*Math.PI);sheet.fill();sheet.restore()
      }
     }
     sheet.globalAlpha=1
    }
    change=dirty=true
   }
  }
  return change
 }
 function flush(){
  if(!dirty)return
  for(let i=0;i<size;i++){
   const h=heights[i],adj=(heights[i+1]||0)+(heights[i-1]||0)+(heights[i-N]||0)+(heights[i+N]||0)
   pos.setY(i,(h*.68+adj*.08+(h?2.6*(grain[i]-.85):0))/W)
   const light=h?grain[i]:1-Math.min(.26,adj*.04)
   colors.setXYZ(i,light,light,light)
  }
  colors.needsUpdate=pos.needsUpdate=map.needsUpdate=true
  geo.computeVertexNormals();dirty=false
 }
 function replay(list){
  reset()
  for(const s of list)for(let k=0;k<s.points.length;k+=2)stamp(s,s.points[k],s.points[k+1])
  flush()
 }
 replay(strokes)
 // Trace along the pointer ray so raised paper stays under the brush tip.
 function hit(ray){
  const o=ray.origin,v=ray.direction
  if(v.y>=0)return null
  for(let z=21;z>=0;z-=.5){
   const t=(z/W-o.y)/v.y
   const x=(o.x+v.x*t+.5)*W,y=(o.z+v.z*t)*W+H/2
   if(x<0||x>W||y<0||y>H)continue
   if(heights[Math.round(y)*N+Math.round(x)]>=z)return [Math.round(x),Math.round(y)]
  }
  return null
 }
 function add(s,[x,y]){
  const a=s.points.at(-2)??x,b=s.points.at(-1)??y
  const n=Math.ceil(Math.hypot(x-a,y-b)/Math.max(1,Math.floor(radius[s.width]*.44)))
  if(!n&&s.points.length)return false
  let changed=false
  for(let i=1;i<=Math.max(1,n);i++){
   const u=Math.round(a+(x-a)*i/(n||1)),v=Math.round(b+(y-b)*i/(n||1))
   if(stamp(s,u,v)){s.points.push(u,v);changed=true}
  }
  return changed
 }
 return {group,hit,add,flush,replay,get built(){return count>0},get glued(){return stuck>0},get painted(){return painted>0&&stuck>0}}
}

// The tray sits on the actual cutting mat. The pans are raycast targets.
export function supplies(group){
 const meshes=[]
 const clay=new T.MeshStandardMaterial({color:0xb78e5e,roughness:.82})
 const box=new T.Mesh(new T.BoxGeometry(.156,.069,.69),new T.MeshStandardMaterial({color:0x622f1c}))
 box.position.set(.624,.008,0);group.add(box)
 const rim=new T.CylinderGeometry(.047,.044,.038,20),well=new T.CylinderGeometry(.039,.04,.01,20)
 inks.forEach((color,i)=>{
  const cup=new T.Mesh(rim,clay),paint=new T.Mesh(well,new T.MeshStandardMaterial({color,roughness:.32}))
  cup.position.set(.626,.057,(i-3)*.096)
  paint.position.y=.017;cup.add(paint);group.add(cup);meshes.push(cup)
 })
 for(let i=0;i<3;i++){
  const scrap=new T.Mesh(new T.PlaneGeometry(.196,.39),new T.MeshStandardMaterial({map:texture(news)}))
  scrap.rotation.set(-Math.PI/2,0,.17-i*.22)
  scrap.position.set(-.622,.002+i*.002,-.047+i*.04);group.add(scrap)
 }
 const bowl=new T.Mesh(new T.LatheGeometry([[0,0],[.066,0],[.084,.026],[.098,.063],[.095,.069],[.085,.068],[.077,.052],[0,.052]].map(([x,y])=>new T.Vector2(x,y)),32),new T.MeshStandardMaterial({color:0x9f472d,roughness:.55}))
 const milk=new T.Mesh(new T.CylinderGeometry(.087,.078,.012,32),new T.MeshStandardMaterial({color:0xfff7e8,roughness:.24}))
 const lip=new T.Mesh(new T.TorusGeometry(.09,.006,8,32),clay)
 lip.rotation.x=Math.PI/2;lip.position.y=.067;milk.position.y=.055
 bowl.add(milk,lip);bowl.position.set(-.605,.008,-.245);group.add(bowl)
 return {pans:meshes,bowl}
}
