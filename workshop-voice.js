// Put cleared dialogue in assets/workshop/ and set file to its filename.
// One complete recording can be reused with different start/end times in seconds.
export const cues={
 welcome:{text:'小时候看《艺术创想》，尼尔用旧报纸做玩具。今天，工作桌归你了。',file:''},
 build:{text:'拿一张旧报纸，沿着你想要的轮廓揉。再叠一层，瞧，它鼓起来了！',file:''},
 cut:{text:'用手指把多出来的纸压回去。想换个形状，随时都可以。',file:''},
 glue:{text:'蘸一点白乳胶，顺着纸的起伏轻轻刷。白色的地方就可以上色了。',file:''},
 paint:{text:'从右边挑一种广告颜料，在刷过胶的地方画。留一点报纸也很好看。',file:''},
 finish:{text:'以前总说等有空再做。今天，我有空。',file:''}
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
