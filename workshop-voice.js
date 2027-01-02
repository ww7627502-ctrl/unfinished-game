// Put cleared dialogue in assets/workshop/ and set file to its filename.
// One complete recording can be reused with different start/end times in seconds.
export const cues={
 welcome:{text:'那年放学，我跟着《艺术创想》揉了一团报纸。还没拼出第一个字母，就被喊去写作业了。',file:''},
 roll:{text:'拿起旧报纸，揉成团，再搓长、弯一弯。第一笔放哪儿，由你来。',file:''},
 tape:{text:'一松手，字母就要散了。用胶带缠牢接头，让字母一个挨着一个。',file:''},
 tissue:{text:'抽一张纸巾，轻轻包住报纸。别把字母中间的小洞堵住啦。',file:''},
 glue:{text:'用笔蘸点白乳胶，把纸巾刷平。还有没刷到的地方吗？',file:''},
 paint:{text:'纸巾干了。还记得那一排塑料杯吗？挑一杯广告颜料，试试颜色吧。',file:''},
 finish:{text:'连起来了！还记得阁楼那扇小门吗？我们把名字贴在那儿吧。',file:''}
}
export function narration(channel,caption){
 const cache=new Map()
 let source,sequence=0,timeout
 function stop(){
  sequence++;clearTimeout(timeout)
  if(source){source.onended=null;source.stop();source.disconnect();source=null}
  caption.hidden=true
 }
 async function play(id){
  stop()
  const seq=sequence,{text,file,start=0,end}=cues[id]
  caption.textContent=text;caption.hidden=false
  timeout=setTimeout(()=>caption.hidden=true,5000)
  if(!file)return
  const output=channel()
  if(!output)return
  try{
   if(!cache.has(file))cache.set(file,fetch('./assets/workshop/'+encodeURIComponent(file))
    .then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()})
    .then(bytes=>output.context.decodeAudioData(bytes)))
   const buffer=await cache.get(file)
   if(sequence!==seq||!channel())return
   source=output.context.createBufferSource()
   source.buffer=buffer;source.connect(output)
   source.onended=()=>{if(seq===sequence)stop()}
   source.start(0,start,(end??buffer.duration)-start)
   clearTimeout(timeout)
  }catch{cache.delete(file)}
 }
 return {stop,play}
}
