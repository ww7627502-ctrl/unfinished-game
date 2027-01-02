// Cache only the versioned binaries, never HTML, scripts, or player data.
// Start the scene and character in parallel while the renderer initializes.
const gallery=new URLSearchParams(location.search).has('museum')
const files={hero:['hero.glb',5884840],museum:['museum.glb?v=30',26065724],attic:['attic.glb?v=ground30',10793812]}
const pending=new Map()
const cache=Promise.resolve().then(()=>window.caches?.open('unfinished-models-v1')).catch(()=>null)
const progress={}
function report(name,bytes){
 progress[name]=bytes
 const room=gallery?'museum':'attic'
 const total=files.hero[1]+files[room][1],p=Math.min(100,Math.floor(((progress.hero||0)+(progress[room]||0))*100/total))
 const label=document.getElementById('status')
 if(label){
  label.textContent=p===100?'正在布置'+(gallery?'展馆':'阁楼')+'…':'正在打开'+(gallery?'博物馆':'阁楼')+'　'+p+'%'
  document.documentElement.style.setProperty('--load-scene',p+'%')
 }
}
function valid(buffer){
 if(buffer.byteLength<12)return false
 const view=new DataView(buffer)
 return view.getUint32(0,true)===0x46546c67&&view.getUint32(8,true)===buffer.byteLength
}
async function bytes(name,refresh=false){
 const [file,size]=files[name],url=new URL('./assets/'+file,import.meta.url).href
 const bin=await cache
 if(bin&&!refresh){
  try{
   const prior=await bin.match(url)
   if(prior){
    const data=await prior.arrayBuffer()
    if(valid(data)){report(name,data.byteLength);return data}
    await bin.delete(url)
   }
  }catch{}
 }
 const response=await fetch(url,{cache:refresh?'reload':'default'})
 if(!response.ok)throw Error('模型未加载 '+response.status)
 let data
 if(response.body?.getReader){
  const reader=response.body.getReader()
  let bytes=new Uint8Array(size),offset=0,step=-1
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   if(offset+value.length>bytes.length){
    const next=new Uint8Array(Math.max(offset+value.length,bytes.length*1.25))
    next.set(bytes);bytes=next
   }
   bytes.set(value,offset);offset+=value.length
   const percent=Math.floor(offset*100/size)
   if(step!==percent){report(name,offset);step=percent}
  }
  data=bytes.length===offset?bytes.buffer:bytes.buffer.slice(0,offset)
 }else data=await response.arrayBuffer()
 if(!valid(data))throw Error('模型传输不完整')
 report(name,data.byteLength)
 if(bin)bin.put(url,new Response(data)).catch(()=>{})
 return data
}
for(const id of ['hero',gallery?'museum':'attic']){
 pending.set(id,bytes(id).catch(()=>null))
}
export async function loadModel(loader,id){
 const data=await pending.get(id)
 pending.delete(id)
 if(data){
  try{return await loader.parseAsync(data,'./assets/')}catch(error){
   if(!/JSON|parse|offset|length|buffer/i.test(error.message))throw error
  }
 }
 return loader.parseAsync(await bytes(id,true),'./assets/')
}
