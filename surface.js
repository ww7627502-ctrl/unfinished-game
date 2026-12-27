// Baked from the triangles of museum.glb. A separate top layer per storey
// lets the workshop and the travel room share the same plan.
export async function surfaces(){
 const response=await fetch('./assets/surfaces.bin?v=27')
 if(!response.ok)throw Error('展品碰撞数据读取失败')
 const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const count=900*800,top=new Int16Array(raw,0,count*2),vox=new Uint8Array(raw,count*4)
 function solid(x,z,lo,hi){
  const k=(Math.round(x)+900*Math.round(z))*22
  const start=Math.max(0,Math.floor((lo*200+106)/2)),last=Math.min(175,Math.floor((hi*200+106)/2))
  for(let i=start;i<=last;i++)if(vox[k+(i>>3)]&(1<<(i&7)))return true
  return false
 }
 function surface(x,z,room){
  return top[(room===4?count:0)+Math.round(x)+Math.round(z)*900]/200
 }
 return {solid,surface}
}
