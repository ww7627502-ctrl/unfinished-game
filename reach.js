import * as T from 'three'

// Grid cells are 5 mm across. Test the actual triangles against a short
// reach from the torso. A long bounding box may include an empty corner.
export function reachTest(pos,collision){
 const cache=new WeakMap(),boxPoint=new T.Vector3(),point=new T.Vector3(),tri=new T.Triangle()
 function parts(root){
  if(cache.has(root))return cache.get(root)
  const list=[]
  root.updateWorldMatrix(true,true)
  root.traverse(o=>{
   if(!o.isMesh||!o.geometry.attributes.position)return
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   list.push({o,box:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)})
  })
  cache.set(root,list);return list
 }
 const last=new WeakMap()
 return function distance(objects,x,z,y){
  const prev=last.get(objects)
  if(prev&&prev.x===x&&prev.y===y&&prev.z===z)return prev.result
  const result=measure(objects,x,z,y)
  last.set(objects,{x,z,y,result})
  return result
 }
 function measure(objects,x,z,y){
  const hand=pos(x,z,y+.049)
  let best=.077
  for(const root of objects)for(const {o,box} of parts(root)){
   if(box.clampPoint(hand,boxPoint).distanceTo(hand)>best||box.max.y<y-.012||box.min.y>y+.103)continue
   const {attributes:{position},index}=o.geometry
   const vertex=(p,j)=>p.fromBufferAttribute(position,index?index.getX(j):j).applyMatrix4(o.matrixWorld)
   for(let i=0,n=index?index.count:position.count;i<n;i+=3){
    vertex(tri.a,i);vertex(tri.b,i+1);vertex(tri.c,i+2)
    tri.closestPointToPoint(hand,point)
    if(point.y<y-.012||point.y>y+.103)continue
    const d=point.distanceTo(hand)
    if(d>=best)continue
    const dx=(point.x-hand.x)*200,dz=(point.z-hand.z)*200,len=Math.hypot(dx,dz)
    let blocked=false
    for(let j=2;j<len-2;j++){
     const h=y+.067+(point.y-y-.067)*j/len
     if(collision.solid(x+dx*j/len,z+dz*j/len,h-.002,h+.002)){blocked=true;break}
    }
    if(!blocked)best=d
    if(best<.023)return best
   }
  }
  return best<.077?best:Infinity
 }
}
